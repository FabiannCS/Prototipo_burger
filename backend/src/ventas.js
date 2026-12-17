/* Ventas: el servidor pone los precios, calcula total y cambio, y asigna el folio. */
const express = require('express');
const { consulta, transaccion } = require('./db');
const { requiereRol } = require('./auth');
const { fallo } = require('./errores');
const { sembrarVentasDemo } = require('./semilla');

const TIPOS = ['mesa', 'llevar', 'domicilio'];
const PAGOS = ['efectivo', 'tarjeta', 'qr'];
const MAX_LINEAS = 50;
const MAX_QTY = 30;
const MAX_RECIBIDO = 9999999;
const DIR_MAX = 120;
const LIMITE_LISTA = 5000;

const SELECT_VENTA = `
  SELECT v.folio, v.fecha, v.tipo, v.mesa, v.direccion, v.total, v.pago, v.recibido, v.cambio, v.cajero,
    COALESCE((
      SELECT json_agg(json_build_object('id', i.producto_id, 'nombre', i.nombre, 'precio', i.precio, 'qty', i.qty)
                      ORDER BY i.linea)
      FROM venta_items i WHERE i.folio = v.folio
    ), '[]'::json) AS items
  FROM ventas v`;

const entero = (v) => (typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v) : NaN);

function fechaParam(valor, nombre) {
  if (valor == null || valor === '') return null;
  const d = new Date(String(valor));
  if (Number.isNaN(d.getTime())) throw fallo(400, `La fecha "${nombre}" no es válida.`);
  return d;
}

async function siguienteFolio() {
  const { rows } = await consulta('SELECT last_value, is_called FROM ventas_folio_seq');
  return rows[0].is_called ? rows[0].last_value + 1 : rows[0].last_value;
}

const rutas = express.Router();

rutas.get('/ventas', async (req, res) => {
  const desde = fechaParam(req.query.desde, 'desde');
  const hasta = fechaParam(req.query.hasta, 'hasta');
  const limite = Math.min(LIMITE_LISTA, Math.max(1, entero(req.query.limite) || LIMITE_LISTA));
  const { rows } = await consulta(
    `${SELECT_VENTA}
     WHERE ($1::timestamptz IS NULL OR v.fecha >= $1) AND ($2::timestamptz IS NULL OR v.fecha < $2)
     ORDER BY v.fecha DESC, v.folio DESC LIMIT $3`,
    [desde, hasta, limite]);
  res.json(rows);
});

rutas.get('/ventas/siguiente-folio', async (req, res) => {
  res.json({ folio: await siguienteFolio() });
});

rutas.get('/ventas/ultima', async (req, res) => {
  const { rows } = await consulta(`${SELECT_VENTA} ORDER BY v.fecha DESC, v.folio DESC LIMIT 1`);
  if (!rows[0]) throw fallo(404, 'Todavía no hay ventas.');
  res.json(rows[0]);
});

rutas.get('/ventas/:folio', async (req, res) => {
  const folio = entero(req.params.folio);
  if (!Number.isInteger(folio) || folio > 2147483647) throw fallo(404, 'No existe ese ticket.');
  const { rows } = await consulta(`${SELECT_VENTA} WHERE v.folio = $1`, [folio]);
  if (!rows[0]) throw fallo(404, `No existe el ticket #${folio}.`);
  res.json(rows[0]);
});

rutas.post('/ventas', async (req, res) => {
  const b = req.body || {};

  const tipo = TIPOS.includes(b.tipo) ? b.tipo : null;
  if (!tipo) throw fallo(400, 'Elige el tipo de orden.');
  let mesa = null;
  if (tipo === 'mesa') {
    mesa = entero(b.mesa);
    if (!Number.isInteger(mesa) || mesa < 1 || mesa > 20) throw fallo(400, 'La mesa va del 1 al 20.');
  }
  let direccion = '';
  if (tipo === 'domicilio') {
    direccion = String(b.direccion || '').trim().replace(/\s+/g, ' ');
    if (!direccion) throw fallo(400, 'Agrega la dirección de entrega antes de cobrar.');
    if (direccion.length > DIR_MAX) throw fallo(400, `La dirección admite hasta ${DIR_MAX} caracteres.`);
  }

  const pago = PAGOS.includes(b.pago) ? b.pago : null;
  if (!pago) throw fallo(400, 'Elige el método de pago.');

  /* Junta líneas repetidas del mismo producto. */
  if (!Array.isArray(b.items) || !b.items.length) throw fallo(400, 'La orden está vacía.');
  if (b.items.length > MAX_LINEAS) throw fallo(400, 'La orden tiene demasiadas líneas.');
  const cantidades = new Map();
  for (const l of b.items) {
    const id = typeof (l && l.id) === 'string' ? l.id : '';
    const qty = entero(l && l.qty);
    if (!id || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw fallo(400, `Cada producto va de 1 a ${MAX_QTY} unidades.`);
    cantidades.set(id, Math.min(MAX_QTY, (cantidades.get(id) || 0) + qty));
  }

  const clave = typeof b.clave === 'string' && /^[\w-]{8,64}$/.test(b.clave) ? b.clave : null;

  const venta = await transaccion(async (c) => {
    if (clave) {
      const previa = await c.query(`${SELECT_VENTA} WHERE v.clave_idem = $1`, [clave]);
      if (previa.rows[0]) return previa.rows[0];
    }

    const ids = [...cantidades.keys()];
    const { rows: productos } = await c.query('SELECT id, nombre, precio FROM productos WHERE id = ANY($1)', [ids]);
    const porId = new Map(productos.map((p) => [p.id, p]));
    const faltan = ids.filter((id) => !porId.has(id));
    if (faltan.length) throw fallo(409, 'Un producto de la orden ya no existe. Quítalo e intenta de nuevo.');

    const items = ids.map((id) => ({ ...porId.get(id), qty: cantidades.get(id) }));
    const total = items.reduce((s, l) => s + l.precio * l.qty, 0);

    /* Si el precio cambió mientras se armaba la orden, el cajero debe verlo antes de cobrar. */
    if (b.total != null && entero(b.total) !== total) {
      throw fallo(409, 'Los precios cambiaron mientras armabas la orden. Revisa el total y cobra de nuevo.');
    }

    let recibido = total;
    if (pago === 'efectivo') {
      recibido = entero(b.recibido);
      if (!Number.isInteger(recibido) || recibido > MAX_RECIBIDO) throw fallo(400, 'Ingresa el efectivo recibido.');
      if (recibido < total) throw fallo(400, 'El efectivo recibido no alcanza el total.');
    }

    const { rows } = await c.query(
      `INSERT INTO ventas (tipo, mesa, direccion, total, pago, recibido, cambio, usuario_id, cajero, clave_idem)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING folio`,
      [tipo, mesa, direccion, total, pago, recibido, recibido - total, req.usuario.id, req.usuario.nombre, clave]);
    const folio = rows[0].folio;
    for (let i = 0; i < items.length; i++) {
      await c.query(
        'INSERT INTO venta_items (folio, linea, producto_id, nombre, precio, qty) VALUES ($1, $2, $3, $4, $5, $6)',
        [folio, i + 1, items[i].id, items[i].nombre, items[i].precio, items[i].qty]);
    }
    return (await c.query(`${SELECT_VENTA} WHERE v.folio = $1`, [folio])).rows[0];
  });

  res.status(201).json(venta);
});

/* Borra todas las ventas y vuelve a cargar las de ejemplo (solo administrador). */
rutas.post('/demo/reiniciar', requiereRol('admin'), async (req, res) => {
  await transaccion(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(724012)');
    await c.query('DELETE FROM ventas');
    await c.query("SELECT setval('ventas_folio_seq', 1001, false)");
    await sembrarVentasDemo(c);
  });
  res.json({ ok: true, siguienteFolio: await siguienteFolio() });
});

module.exports = { rutas };
