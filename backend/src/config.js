/* Configuración leída de variables de entorno (ver BACKEND.md). */
const path = require('path');

const produccion = process.env.NODE_ENV === 'production';

function entero(valor, alterno) {
  const n = Number.parseInt(valor, 10);
  return Number.isFinite(n) ? n : alterno;
}

const config = {
  produccion,
  puerto: entero(process.env.PUERTO, 3000),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecreto: process.env.JWT_SECRETO || '',
  /* En producción la cookie solo viaja por HTTPS. */
  cookieSegura: process.env.COOKIE_SEGURA ? process.env.COOKIE_SEGURA === 'true' : produccion,
  sesionHoras: entero(process.env.SESION_HORAS, 12),
  /* En desarrollo la API también sirve el frontend (en el VPS lo sirve Nginx). */
  servirEstaticos: process.env.SERVIR_ESTATICOS === 'true',
  carpetaEstaticos: process.env.CARPETA_ESTATICOS || path.resolve(__dirname, '..', '..'),
  /* Ventas de ejemplo de los últimos 7 días, solo la primera vez que arranca la base. */
  sembrarDemo: process.env.SEMBRAR_DEMO !== 'false',
  /* Claves de los usuarios iniciales (solo se usan al crearlos por primera vez). */
  claveAdmin: process.env.CLAVE_ADMIN || '',
  claveCajero: process.env.CLAVE_CAJERO || ''
};

if (!config.databaseUrl) {
  throw new Error('Falta DATABASE_URL (ej. postgres://usuario:clave@localhost:5432/stopburger).');
}

if (config.jwtSecreto.length < 32) {
  if (produccion) throw new Error('JWT_SECRETO debe tener al menos 32 caracteres.');
  config.jwtSecreto = 'solo-para-desarrollo-no-usar-en-produccion-0123456789';
  console.warn('[config] JWT_SECRETO no definido: se usa uno de desarrollo.');
}

if (!produccion) {
  config.claveAdmin = config.claveAdmin || 'admin123';
  config.claveCajero = config.claveCajero || 'cajero123';
}

module.exports = config;
