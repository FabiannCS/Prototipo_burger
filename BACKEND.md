# Backend de StopBurger

API en `backend/` (Node.js 22 + Express 5 + PostgreSQL 16). Guarda usuarios, productos, fotos y ventas,
así que todas las cajas ven el mismo menú y las mismas ventas. El frontend sigue siendo HTML/CSS/JS
sin build; habla con la API en `/api` (mismo dominio, cookie de sesión).

## Qué hace el servidor

- **Ingreso con usuario y contraseña** (`login.html`). Contraseñas con bcrypt, sesión en cookie
  `httpOnly` + `SameSite=Strict` firmada (JWT, 12 h). 5 intentos fallidos por usuario bloquean 15 min.
- **Roles**: `admin` (todo) y `cajero` (vende, ve tickets, ventas y reportes; ve el menú sin poder cambiarlo).
- **Precios en el servidor**: al cobrar, el frontend manda solo productos y cantidades; el servidor pone
  precios, calcula total y cambio y asigna el folio. Si un precio cambió mientras se armaba la orden,
  responde 409 y la caja muestra el total nuevo antes de cobrar.
- **Sin ventas duplicadas**: cada cobro lleva una clave única; reintentarlo tras un corte devuelve la misma venta.
- **Fotos** recortadas y comprimidas en el navegador (WebP 480 px) y guardadas en la base (máx. 2 MB,
  se verifica el formato real del archivo).
- **Datos de ejemplo**: la primera vez carga el menú de fábrica y 14 ventas de los últimos 7 días.
  El administrador puede borrarlas con “Reiniciar datos demo” (Reportes).

En el navegador solo queda la orden en curso (borrador), para no perderla al recargar.

## Probar en tu PC

Necesitas Node 20+ y PostgreSQL. Con Docker es un solo comando:

```bash
docker compose up --build
# abre http://localhost:3000  ·  usuarios de desarrollo: admin / admin123 y cajero / cajero123
```

Sin Docker, con un PostgreSQL propio:

```bash
cd backend
npm install
DATABASE_URL=postgres://usuario:clave@localhost:5432/stopburger SERVIR_ESTATICOS=true npm run dev
```

## Variables de entorno

| Variable | Para qué | Por defecto |
|---|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL | obligatoria |
| `JWT_SECRETO` | Firma de la sesión (32+ caracteres) | obligatoria en producción |
| `CLAVE_ADMIN`, `CLAVE_CAJERO` | Contraseñas de los usuarios `admin` y `cajero` la **primera** vez | `admin123` / `cajero123` solo fuera de producción |
| `PUERTO` | Puerto HTTP | `3000` |
| `SERVIR_ESTATICOS` | La API también sirve el frontend (desarrollo) | `false` |
| `COOKIE_SEGURA` | Cookie solo por HTTPS | `true` en producción |
| `SESION_HORAS` | Duración de la sesión | `12` |
| `SEMBRAR_DEMO` | Cargar ventas de ejemplo la primera vez | `true` |

## Usuarios

No hay pantalla de usuarios todavía: se gestionan desde la terminal del servidor.

```bash
node src/usuarios-cli.js listar
node src/usuarios-cli.js crear maria cajero María López   # pide la contraseña
node src/usuarios-cli.js clave admin                      # cambia la contraseña y cierra sus sesiones
node src/usuarios-cli.js desactivar maria
```

En el VPS: `docker compose -f docker-compose.prod.yml exec api node src/usuarios-cli.js listar`.

## API

Todas las rutas (menos ingresar y salud) piden sesión. Errores: `{ "error": "mensaje para el usuario" }`.

| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /api/auth/ingresar` `{usuario, clave}` | todos | Abre sesión (cookie) |
| `POST /api/auth/salir` | todos | Cierra sesión |
| `GET /api/auth/sesion` | sesión | Usuario actual |
| `GET /api/productos` | sesión | Menú completo |
| `POST /api/productos` · `PUT/DELETE /api/productos/:id` | admin | Crear, editar, borrar (solo productos propios) |
| `GET /api/productos/:id/imagen` | sesión | Foto del producto |
| `PUT /api/productos/:id/imagen` (cuerpo = imagen) · `DELETE` | admin | Subir o quitar foto |
| `DELETE /api/imagenes` | admin | Quitar todas las fotos |
| `GET /api/ventas?desde=ISO&hasta=ISO` | sesión | Ventas del rango (más recientes primero) |
| `GET /api/ventas/:folio` · `/api/ventas/ultima` | sesión | Un ticket |
| `GET /api/ventas/siguiente-folio` | sesión | Folio del próximo ticket |
| `POST /api/ventas` `{tipo, mesa, direccion, items:[{id,qty}], pago, recibido, total, clave}` | sesión | Cobrar |
| `POST /api/demo/reiniciar` | admin | Borrar ventas y cargar las de ejemplo |
| `GET /api/salud` | todos | Estado de la API y la base |
