/* Gestión de usuarios desde la terminal del servidor.
   Uso (la clave se lee de la variable CLAVE o se pide por teclado):
     node src/usuarios-cli.js listar
     node src/usuarios-cli.js crear <usuario> <admin|cajero> <nombre...>
     node src/usuarios-cli.js clave <usuario>
     node src/usuarios-cli.js activar <usuario> | desactivar <usuario>
   En el VPS: docker compose -f docker-compose.prod.yml exec api node src/usuarios-cli.js listar */
const readline = require('readline');
const db = require('./db');
const { hashClave, validarClave, ROLES } = require('./auth');

function pedirClave() {
  if (process.env.CLAVE) return Promise.resolve(process.env.CLAVE);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolver) => rl.question('Nueva contraseña: ', (r) => { rl.close(); resolver(r); }));
}

async function principal() {
  const [orden, usuario, ...resto] = process.argv.slice(2);
  await db.migrar();

  if (orden === 'listar') {
    const { rows } = await db.consulta('SELECT usuario, nombre, rol, activo FROM usuarios ORDER BY id');
    console.table(rows);
    return;
  }
  if (!usuario) throw new Error('Falta el usuario. Mira el uso al inicio de este archivo.');
  const login = usuario.trim().toLowerCase();

  if (orden === 'crear') {
    const [rol, ...nombre] = resto;
    if (!ROLES.includes(rol)) throw new Error('El rol debe ser admin o cajero.');
    if (!/^[a-z0-9._-]{3,30}$/.test(login)) throw new Error('Usuario: 3 a 30 letras minúsculas, números, punto, guion.');
    const clave = await pedirClave();
    validarClave(clave);
    await db.consulta('INSERT INTO usuarios (usuario, nombre, rol, clave_hash) VALUES ($1, $2, $3, $4)',
      [login, nombre.join(' ') || login, rol, await hashClave(clave)]);
    console.log(`Usuario ${login} creado (${rol}).`);
  } else if (orden === 'clave') {
    const clave = await pedirClave();
    validarClave(clave);
    const r = await db.consulta(
      'UPDATE usuarios SET clave_hash = $2, sesion_version = sesion_version + 1 WHERE usuario = $1',
      [login, await hashClave(clave)]);
    if (!r.rowCount) throw new Error(`No existe el usuario ${login}.`);
    console.log(`Contraseña de ${login} cambiada; sus sesiones abiertas se cerraron.`);
  } else if (orden === 'activar' || orden === 'desactivar') {
    const r = await db.consulta(
      'UPDATE usuarios SET activo = $2, sesion_version = sesion_version + 1 WHERE usuario = $1',
      [login, orden === 'activar']);
    if (!r.rowCount) throw new Error(`No existe el usuario ${login}.`);
    console.log(`Usuario ${login} ${orden === 'activar' ? 'activado' : 'desactivado'}.`);
  } else {
    throw new Error('Orden desconocida. Usa listar, crear, clave, activar o desactivar.');
  }
}

principal()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.pool.end());
