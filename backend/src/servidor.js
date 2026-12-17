/* StopBurger API. Rutas bajo /api; en desarrollo también sirve el frontend. */
const path = require('path');
const express = require('express');
const config = require('./config');
const db = require('./db');
const auth = require('./auth');
const productos = require('./productos');
const ventas = require('./ventas');
const { sembrar } = require('./semilla');
const { ErrorUsuario } = require('./errores');

const app = express();
app.disable('x-powered-by');
/* Detrás de Caddy (un salto): req.ip es la IP real del cliente. */
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});

const api = express.Router();
api.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
api.use(express.json({ limit: '100kb' }));
api.use(auth.mismoOrigen);

api.get('/salud', async (req, res) => {
  await db.consulta('SELECT 1');
  res.json({ ok: true });
});

api.use(auth.rutas);
api.use(auth.requiereSesion);
api.use(productos.rutas);
api.use(ventas.rutas);
api.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

app.use('/api', api);

if (config.servirEstaticos) {
  /* Nunca servir el backend, la herramienta de ilustraciones ni documentos internos. */
  app.use((req, res, next) => {
    if (/^\/(backend|herramientas|node_modules)(\/|$)|(^|\/)\.|\.md$/i.test(req.path)) return res.status(404).end();
    next();
  });
  app.use(express.static(config.carpetaEstaticos, {
    dotfiles: 'ignore',
    setHeaders: (res, archivo) => {
      if (/\.(html|css|js)$/.test(archivo)) res.set('Cache-Control', 'no-cache');
    }
  }));
}

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof ErrorUsuario) return res.status(err.estado).json({ error: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Los datos enviados no son válidos.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'El archivo pesa demasiado (máximo 2 MB).' });
  console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
  res.status(500).json({ error: 'Error interno del servidor. Intenta de nuevo.' });
});

async function iniciar() {
  await db.esperarBase();
  await db.migrar();
  await sembrar(db.transaccion);
  const servidor = app.listen(config.puerto, () => {
    console.log(`[api] StopBurger escuchando en el puerto ${config.puerto}` +
      (config.servirEstaticos ? ` (sirve ${path.relative(process.cwd(), config.carpetaEstaticos) || '.'})` : ''));
  });
  const cerrar = () => {
    servidor.close(() => db.pool.end().finally(() => process.exit(0)));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', cerrar);
  process.on('SIGINT', cerrar);
}

iniciar().catch((e) => {
  console.error('[api] no se pudo iniciar:', e.message);
  process.exit(1);
});
