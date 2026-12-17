/* Datos iniciales: menú de fábrica, usuarios y ventas de ejemplo de los últimos 7 días.
   Las fechas usan la hora local del servidor (TZ=America/La_Paz en el contenedor). */
const bcrypt = require('bcryptjs');
const config = require('./config');

const PRODUCTOS_BASE = [
  { id: 'combo-stop', nombre: 'Combo Stop', cat: 'combos', precio: 45, desc: 'Clásica + papas + refresco' },
  { id: 'combo-doble', nombre: 'Combo Doble', cat: 'combos', precio: 55, desc: 'Doble carne + papas + refresco' },
  { id: 'combo-pollo', nombre: 'Combo Pollo', cat: 'combos', precio: 42, desc: 'Pollo crispy + papas + refresco' },
  { id: 'clasica', nombre: 'Clásica', cat: 'hamburguesas', precio: 25, desc: 'Carne, queso, lechuga, tomate' },
  { id: 'doble-queso', nombre: 'Doble Queso', cat: 'hamburguesas', precio: 32, desc: 'Dos carnes, doble cheddar' },
  { id: 'bacon-bbq', nombre: 'Bacon BBQ', cat: 'hamburguesas', precio: 35, desc: 'Bacon, salsa BBQ, cebolla' },
  { id: 'veggie', nombre: 'Veggie', cat: 'hamburguesas', precio: 28, desc: 'Medallón de garbanzo' },
  { id: 'papas-fritas', nombre: 'Papas Fritas', cat: 'acompanamientos', precio: 12, desc: 'Porción regular' },
  { id: 'papas-queso', nombre: 'Papas con Queso', cat: 'acompanamientos', precio: 18, desc: 'Cheddar fundido' },
  { id: 'aros-cebolla', nombre: 'Aros de Cebolla', cat: 'acompanamientos', precio: 15, desc: '8 unidades' },
  { id: 'nuggets', nombre: 'Nuggets x6', cat: 'acompanamientos', precio: 20, desc: 'Con salsa a elección' },
  { id: 'refresco', nombre: 'Refresco 500 ml', cat: 'bebidas', precio: 10, desc: 'Cola, naranja o lima' },
  { id: 'agua', nombre: 'Agua', cat: 'bebidas', precio: 6, desc: 'Botella 600 ml' },
  { id: 'limonada', nombre: 'Limonada', cat: 'bebidas', precio: 12, desc: 'Vaso 400 ml' },
  { id: 'sundae', nombre: 'Sundae', cat: 'postres', precio: 12, desc: 'Chocolate o fresa' },
  { id: 'brownie', nombre: 'Brownie', cat: 'postres', precio: 15, desc: 'Con nuez' }
];

const PLANTILLAS = [
  { items: [['combo-stop', 1], ['refresco', 1]], tipo: 'llevar', pago: 'efectivo', recibido: 60 },
  { items: [['clasica', 2], ['papas-fritas', 1], ['limonada', 2]], tipo: 'mesa', mesa: 2, pago: 'efectivo', recibido: 100 },
  { items: [['combo-doble', 1], ['sundae', 1]], tipo: 'llevar', pago: 'tarjeta' },
  { items: [['bacon-bbq', 1], ['papas-queso', 1], ['agua', 1]], tipo: 'llevar', pago: 'qr' },
  { items: [['combo-pollo', 1], ['brownie', 1]], tipo: 'domicilio', pago: 'efectivo', recibido: 100 },
  { items: [['doble-queso', 2], ['aros-cebolla', 1], ['refresco', 2]], tipo: 'mesa', mesa: 5, pago: 'efectivo', recibido: 100 },
  { items: [['veggie', 1], ['papas-fritas', 1], ['limonada', 1]], tipo: 'llevar', pago: 'tarjeta' },
  { items: [['nuggets', 2], ['refresco', 2]], tipo: 'llevar', pago: 'efectivo', recibido: 100 },
  { items: [['combo-stop', 2]], tipo: 'mesa', mesa: 7, pago: 'efectivo', recibido: 100 },
  { items: [['clasica', 1], ['brownie', 1]], tipo: 'llevar', pago: 'qr' },
  { items: [['combo-doble', 1], ['papas-queso', 1], ['limonada', 1]], tipo: 'mesa', mesa: 3, pago: 'efectivo', recibido: 100 },
  { items: [['bacon-bbq', 1], ['aros-cebolla', 1], ['agua', 1]], tipo: 'llevar', pago: 'efectivo', recibido: 60 },
  { items: [['combo-pollo', 1], ['refresco', 1]], tipo: 'llevar', pago: 'tarjeta' },
  { items: [['doble-queso', 1], ['papas-fritas', 1], ['limonada', 1]], tipo: 'domicilio', pago: 'efectivo', recibido: 60 }
];
const DIAS = [6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0, 0];
const HORAS = [[12, 5], [18, 40], [13, 10], [19, 15], [12, 30], [20, 5], [13, 45], [18, 20], [14, 5], [19, 40], [12, 15], [20, 30], [13, 25], [18, 50]];
const MINUTO = 60000;

async function asegurarProductosBase(c) {
  for (let i = 0; i < PRODUCTOS_BASE.length; i++) {
    const p = PRODUCTOS_BASE[i];
    await c.query(
      `INSERT INTO productos (id, nombre, cat, precio, descripcion, propio, orden)
       VALUES ($1, $2, $3, $4, $5, false, $6) ON CONFLICT (id) DO NOTHING`,
      [p.id, p.nombre, p.cat, p.precio, p.desc, i + 1]);
  }
}

async function asegurarUsuarios(c) {
  const { rows } = await c.query('SELECT count(*) AS n FROM usuarios');
  if (rows[0].n > 0) return;
  if (!config.claveAdmin || !config.claveCajero) {
    throw new Error('Primera ejecución: define CLAVE_ADMIN y CLAVE_CAJERO para crear los usuarios iniciales.');
  }
  const iniciales = [
    { usuario: 'admin', nombre: 'Administrador', rol: 'admin', clave: config.claveAdmin },
    { usuario: 'cajero', nombre: 'Cajero 1', rol: 'cajero', clave: config.claveCajero }
  ];
  for (const u of iniciales) {
    await c.query('INSERT INTO usuarios (usuario, nombre, rol, clave_hash) VALUES ($1, $2, $3, $4)',
      [u.usuario, u.nombre, u.rol, await bcrypt.hash(u.clave, 10)]);
  }
  console.log('[semilla] usuarios iniciales creados: admin y cajero');
}

/* Ventas de ejemplo repartidas en los últimos 7 días, con los precios actuales del menú. */
async function sembrarVentasDemo(c) {
  const { rows } = await c.query('SELECT id, nombre, precio FROM productos WHERE NOT propio');
  const porId = new Map(rows.map((p) => [p.id, p]));
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  for (let i = 0; i < PLANTILLAS.length; i++) {
    const p = PLANTILLAS[i];
    const items = p.items.filter(([id]) => porId.has(id)).map(([id, qty]) => ({ ...porId.get(id), qty }));
    if (!items.length) continue;
    const f = new Date(base);
    f.setDate(f.getDate() - DIAS[i]);
    if (DIAS[i] === 0) f.setTime(Date.now() - (i === PLANTILLAS.length - 1 ? 25 : 90) * MINUTO);
    else f.setHours(HORAS[i][0], HORAS[i][1], 0, 0);

    const total = items.reduce((s, l) => s + l.precio * l.qty, 0);
    const recibido = p.pago === 'efectivo' ? Math.max(p.recibido || total, total) : total;
    const { rows: nueva } = await c.query(
      `INSERT INTO ventas (fecha, tipo, mesa, direccion, total, pago, recibido, cambio, cajero)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Demo') RETURNING folio`,
      [f, p.tipo, p.mesa || null, p.tipo === 'domicilio' ? 'Av. Principal 123, Zona Central' : '',
        total, p.pago, recibido, recibido - total]);
    for (let j = 0; j < items.length; j++) {
      await c.query(
        'INSERT INTO venta_items (folio, linea, producto_id, nombre, precio, qty) VALUES ($1, $2, $3, $4, $5, $6)',
        [nueva[0].folio, j + 1, items[j].id, items[j].nombre, items[j].precio, items[j].qty]);
    }
  }
}

async function sembrar(transaccion) {
  await transaccion(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(724012)');
    await asegurarProductosBase(c);
    await asegurarUsuarios(c);
    if (!config.sembrarDemo) return;
    const { rows } = await c.query("SELECT 1 FROM ajustes WHERE clave = 'demo_sembrado'");
    if (rows.length) return;
    const { rows: ventas } = await c.query('SELECT count(*) AS n FROM ventas');
    if (ventas[0].n === 0) {
      await sembrarVentasDemo(c);
      console.log('[semilla] ventas de ejemplo cargadas');
    }
    await c.query("INSERT INTO ajustes (clave, valor) VALUES ('demo_sembrado', now()::text)");
  });
}

module.exports = { sembrar, sembrarVentasDemo, PRODUCTOS_BASE };
