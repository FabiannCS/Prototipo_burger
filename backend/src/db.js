/* Conexión a PostgreSQL, transacciones y migración del esquema. */
const fs = require('fs');
const path = require('path');
const { Pool, types } = require('pg');
const config = require('./config');

/* bigint (count, versiones) como número de JS. */
types.setTypeParser(20, (v) => Number(v));

const pool = new Pool({ connectionString: config.databaseUrl, max: 10 });
pool.on('error', (e) => console.error('[db] conexión inactiva con error:', e.message));

const consulta = (sql, params) => pool.query(sql, params);

async function transaccion(fn) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const resultado = await fn(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (e) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    cliente.release();
  }
}

/* La base puede tardar unos segundos en aceptar conexiones al arrancar el compose. */
async function esperarBase(intentos = 30) {
  for (let i = 1; i <= intentos; i++) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (e) {
      if (i === intentos) throw e;
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

async function migrar() {
  const sql = fs.readFileSync(path.join(__dirname, 'esquema.sql'), 'utf8');
  await transaccion(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(724011)');
    await c.query(sql);
  });
}

module.exports = { pool, consulta, transaccion, esperarBase, migrar };
