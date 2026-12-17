/* Productos del menú y sus fotos. El menú de fábrica no se edita ni se borra;
   los productos creados por el administrador sí (propio = true). */
const crypto = require('crypto');
const express = require('express');
const { consulta, transaccion } = require('./db');
const { requiereRol } = require('./auth');
const { fallo } = require('./errores');

const CATEGORIAS = ['combos', 'hamburguesas', 'acompanamientos', 'bebidas', 'postres'];
const NOMBRE_MAX = 40;
const DESC_MAX = 60;
const PRECIO_MAX = 9999;
const MAX_PROPIOS = 200;
const IMAGEN_MAX_BYTES = 2 * 1024 * 1024;

const normalizar = (t) => String(t == null ? '' : t).trim().replace(/\s+/g, ' ');

function validarProducto(datos) {
  datos = datos || {};
  const nombre = normalizar(datos.nombre);
  const desc = normalizar(datos.desc);
  const precioTexto = String(datos.precio == null ? '' : datos.precio).trim().replace(',', '.');
  const precio = Number(precioTexto);
  if (!nombre) throw fallo(400, 'Escribe el nombre del producto.');
  if (nombre.length > NOMBRE_MAX) throw fallo(400, `El nombre admite hasta ${NOMBRE_MAX} caracteres.`);
  if (!CATEGORIAS.includes(datos.cat)) throw fallo(400, 'Elige una categoría.');
  if (!precioTexto || !Number.isInteger(precio) || precio < 1 || precio > PRECIO_MAX) {
    throw fallo(400, `El precio va en bolivianos enteros, de 1 a ${PRECIO_MAX}.`);
  }
  if (desc.length > DESC_MAX) throw fallo(400, `La descripción admite hasta ${DESC_MAX} caracteres.`);
  return { nombre, cat: datos.cat, precio, desc };
}

const SELECT_PRODUCTO = `
  SELECT p.id, p.nombre, p.cat, p.precio, p.descripcion, p.propio, i.version AS imagen_version
  FROM productos p LEFT JOIN producto_imagenes i ON i.producto_id = p.id`;

function aJson(fila) {
  return {
    id: fila.id,
    nombre: fila.nombre,
    cat: fila.cat,
    precio: fila.precio,
    desc: fila.descripcion,
    propio: fila.propio,
    imagen: fila.imagen_version
      ? `api/productos/${encodeURIComponent(fila.id)}/imagen?v=${fila.imagen_version}`
      : null
  };
}

async function buscar(id, db = { query: consulta }) {
  const { rows } = await db.query(`${SELECT_PRODUCTO} WHERE p.id = $1`, [id]);
  return rows[0] || null;
}

async function buscarPropio(id) {
  const fila = await buscar(id);
  if (!fila) throw fallo(404, 'Ese producto ya no existe.');
  if (!fila.propio) throw fallo(403, 'Solo se pueden editar los productos creados aquí.');
  return fila;
}

function nombreRepetido(e, nombre) {
  if (e && e.code === '23505') return fallo(409, `Ya existe un producto llamado “${nombre}”.`);
  return e;
}

/* Reconoce el formato por sus primeros bytes, sin confiar en el Content-Type. */
function tipoImagen(buf) {
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.toString('hex', 0, 8) === '89504e470d0a1a0a') return 'image/png';
  return null;
}

const rutas = express.Router();
const soloAdmin = requiereRol('admin');

rutas.get('/productos', async (req, res) => {
  const { rows } = await consulta(`${SELECT_PRODUCTO} ORDER BY p.propio, p.orden, p.creado_en, p.id`);
  res.json(rows.map(aJson));
});

rutas.post('/productos', soloAdmin, async (req, res) => {
  const datos = validarProducto(req.body);
  const { rows } = await consulta('SELECT count(*) AS n FROM productos WHERE propio');
  if (rows[0].n >= MAX_PROPIOS) throw fallo(409, `Se alcanzó el máximo de ${MAX_PROPIOS} productos creados.`);
  const id = 'p-' + crypto.randomBytes(6).toString('hex');
  try {
    await consulta(
      `INSERT INTO productos (id, nombre, cat, precio, descripcion, propio, orden)
       VALUES ($1, $2, $3, $4, $5, true, 1000)`,
      [id, datos.nombre, datos.cat, datos.precio, datos.desc]);
  } catch (e) {
    throw nombreRepetido(e, datos.nombre);
  }
  res.status(201).json(aJson(await buscar(id)));
});

rutas.put('/productos/:id', soloAdmin, async (req, res) => {
  await buscarPropio(req.params.id);
  const datos = validarProducto(req.body);
  try {
    await consulta(
      `UPDATE productos SET nombre = $2, cat = $3, precio = $4, descripcion = $5, actualizado_en = now()
       WHERE id = $1`,
      [req.params.id, datos.nombre, datos.cat, datos.precio, datos.desc]);
  } catch (e) {
    throw nombreRepetido(e, datos.nombre);
  }
  res.json(aJson(await buscar(req.params.id)));
});

rutas.delete('/productos/:id', soloAdmin, async (req, res) => {
  await buscarPropio(req.params.id);
  await consulta('DELETE FROM productos WHERE id = $1 AND propio', [req.params.id]);
  res.status(204).end();
});

/* ---------- fotos ---------- */

rutas.get('/productos/:id/imagen', async (req, res) => {
  const { rows } = await consulta(
    'SELECT tipo, datos, version FROM producto_imagenes WHERE producto_id = $1', [req.params.id]);
  const img = rows[0];
  if (!img) throw fallo(404, 'Ese producto no tiene foto.');
  const etiqueta = `"${img.version}"`;
  res.set('Cache-Control', 'private, max-age=31536000, immutable');
  res.set('ETag', etiqueta);
  if (req.get('if-none-match') === etiqueta) return res.status(304).end();
  res.type(img.tipo).send(img.datos);
});

rutas.put('/productos/:id/imagen', soloAdmin,
  express.raw({ type: () => true, limit: IMAGEN_MAX_BYTES }),
  async (req, res) => {
    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (!buf.length) throw fallo(400, 'No llegó ninguna imagen.');
    const tipo = tipoImagen(buf);
    if (!tipo) throw fallo(415, 'Elige un archivo de imagen (JPG, PNG o WebP).');
    const fila = await transaccion(async (c) => {
      if (!(await buscar(req.params.id, c))) throw fallo(404, 'Ese producto ya no existe.');
      await c.query(
        `INSERT INTO producto_imagenes (producto_id, tipo, datos, version) VALUES ($1, $2, $3, $4)
         ON CONFLICT (producto_id) DO UPDATE SET tipo = EXCLUDED.tipo, datos = EXCLUDED.datos, version = EXCLUDED.version`,
        [req.params.id, tipo, buf, Date.now()]);
      return buscar(req.params.id, c);
    });
    res.json(aJson(fila));
  });

rutas.delete('/productos/:id/imagen', soloAdmin, async (req, res) => {
  await consulta('DELETE FROM producto_imagenes WHERE producto_id = $1', [req.params.id]);
  res.status(204).end();
});

rutas.delete('/imagenes', soloAdmin, async (req, res) => {
  const r = await consulta('DELETE FROM producto_imagenes');
  res.json({ borradas: r.rowCount });
});

module.exports = { rutas, CATEGORIAS };
