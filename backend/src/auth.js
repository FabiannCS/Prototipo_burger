/* Sesión con cookie httpOnly firmada (JWT), roles y límite de intentos de ingreso. */
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('./config');
const { consulta } = require('./db');
const { fallo } = require('./errores');

const COOKIE = 'sb_sesion';
const ROLES = ['admin', 'cajero'];
/* Hash de relleno: el tiempo de respuesta no delata si el usuario existe. */
const HASH_RELLENO = bcrypt.hashSync('relleno-para-usuarios-inexistentes', 10);

const hashClave = (clave) => bcrypt.hash(clave, 10);

function validarClave(clave) {
  if (typeof clave !== 'string' || clave.length < 8) throw fallo(400, 'La contraseña debe tener al menos 8 caracteres.');
  if (clave.length > 72) throw fallo(400, 'La contraseña admite hasta 72 caracteres.');
}

const usuarioPublico = (u) => ({ id: u.id, usuario: u.usuario, nombre: u.nombre, rol: u.rol });

/* ---------- límite de intentos (en memoria) ---------- */

const VENTANA_MS = 15 * 60 * 1000;
const MAX_POR_IP = 20;
const MAX_POR_USUARIO = 5;
const intentos = new Map();

function registro(clave) {
  const ahora = Date.now();
  const r = intentos.get(clave);
  if (!r || ahora - r.desde > VENTANA_MS) {
    const nuevo = { desde: ahora, fallos: 0 };
    intentos.set(clave, nuevo);
    return nuevo;
  }
  return r;
}

function bloqueado(ip, usuario) {
  const porIp = registro('ip:' + ip);
  const porUsuario = registro('u:' + usuario);
  if (porIp.fallos >= MAX_POR_IP || porUsuario.fallos >= MAX_POR_USUARIO) {
    const desde = Math.max(porIp.fallos >= MAX_POR_IP ? porIp.desde : 0, porUsuario.fallos >= MAX_POR_USUARIO ? porUsuario.desde : 0);
    return Math.max(1, Math.ceil((desde + VENTANA_MS - Date.now()) / 60000));
  }
  return 0;
}

function anotarFallo(ip, usuario) {
  registro('ip:' + ip).fallos += 1;
  registro('u:' + usuario).fallos += 1;
}

setInterval(() => {
  const ahora = Date.now();
  for (const [k, r] of intentos) if (ahora - r.desde > VENTANA_MS) intentos.delete(k);
}, 60 * 1000).unref();

/* ---------- cookie ---------- */

function leerCookie(req, nombre) {
  const crudo = req.headers.cookie || '';
  for (const parte of crudo.split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nombre) {
      try { return decodeURIComponent(parte.slice(i + 1).trim()); } catch (e) { return null; }
    }
  }
  return null;
}

function opcionesCookie() {
  return {
    httpOnly: true,
    secure: config.cookieSegura,
    sameSite: 'strict',
    path: '/',
    maxAge: config.sesionHoras * 3600 * 1000
  };
}

/* ---------- middleware ---------- */

async function requiereSesion(req, res, next) {
  const token = leerCookie(req, COOKIE);
  if (!token) throw fallo(401, 'Inicia sesión para continuar.');
  let datos;
  try {
    datos = jwt.verify(token, config.jwtSecreto, { algorithms: ['HS256'] });
  } catch (e) {
    throw fallo(401, 'Tu sesión terminó. Vuelve a ingresar.');
  }
  const { rows } = await consulta(
    'SELECT id, usuario, nombre, rol, activo, sesion_version FROM usuarios WHERE id = $1', [datos.sub]);
  const u = rows[0];
  if (!u || !u.activo || u.sesion_version !== datos.v) throw fallo(401, 'Tu sesión terminó. Vuelve a ingresar.');
  req.usuario = usuarioPublico(u);
  next();
}

const requiereRol = (...roles) => (req, res, next) => {
  if (!req.usuario || !roles.includes(req.usuario.rol)) throw fallo(403, 'Solo el administrador puede hacer esto.');
  next();
};

/* Rechaza pedidos que cambian datos desde otro sitio (además de SameSite=Strict). */
function mismoOrigen(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('sec-fetch-site') === 'cross-site') throw fallo(403, 'Origen no permitido.');
  const origen = req.get('origin');
  if (origen) {
    let host = '';
    try { host = new URL(origen).host; } catch (e) { /* origen inválido */ }
    const esperado = req.get('x-forwarded-host') || req.get('host');
    if (host !== esperado) throw fallo(403, 'Origen no permitido.');
  }
  next();
}

/* ---------- rutas ---------- */

const rutas = express.Router();

rutas.post('/auth/ingresar', async (req, res) => {
  const usuario = String((req.body && req.body.usuario) || '').trim().toLowerCase().slice(0, 60);
  const clave = String((req.body && req.body.clave) || '');
  if (!usuario || !clave) throw fallo(400, 'Ingresa tu usuario y contraseña.');

  const minutos = bloqueado(req.ip, usuario);
  if (minutos) throw fallo(429, `Demasiados intentos fallidos. Espera ${minutos} min e intenta de nuevo.`);

  const { rows } = await consulta(
    'SELECT id, usuario, nombre, rol, activo, clave_hash, sesion_version FROM usuarios WHERE usuario = $1', [usuario]);
  const u = rows[0];
  const ok = await bcrypt.compare(clave.slice(0, 72), u ? u.clave_hash : HASH_RELLENO);
  if (!u || !ok || !u.activo) {
    anotarFallo(req.ip, usuario);
    throw fallo(401, 'Usuario o contraseña incorrectos.');
  }

  const token = jwt.sign({ sub: u.id, v: u.sesion_version }, config.jwtSecreto, {
    algorithm: 'HS256',
    expiresIn: config.sesionHoras * 3600
  });
  res.cookie(COOKIE, token, opcionesCookie());
  res.json({ usuario: usuarioPublico(u) });
});

rutas.post('/auth/salir', (req, res) => {
  const { maxAge, ...opciones } = opcionesCookie();
  res.clearCookie(COOKIE, opciones);
  res.status(204).end();
});

rutas.get('/auth/sesion', requiereSesion, (req, res) => {
  res.json({ usuario: req.usuario });
});

module.exports = { rutas, requiereSesion, requiereRol, mismoOrigen, hashClave, validarClave, ROLES };
