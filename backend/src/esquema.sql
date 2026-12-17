-- Esquema de StopBurger. Idempotente: se ejecuta en cada arranque.

CREATE TABLE IF NOT EXISTS usuarios (
  id              serial PRIMARY KEY,
  usuario         text NOT NULL UNIQUE,
  nombre          text NOT NULL,
  rol             text NOT NULL CHECK (rol IN ('admin', 'cajero')),
  clave_hash      text NOT NULL,
  activo          boolean NOT NULL DEFAULT true,
  sesion_version  integer NOT NULL DEFAULT 1,
  creado_en       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS productos (
  id              text PRIMARY KEY,
  nombre          text NOT NULL CHECK (length(nombre) BETWEEN 1 AND 40),
  cat             text NOT NULL CHECK (cat IN ('combos', 'hamburguesas', 'acompanamientos', 'bebidas', 'postres')),
  precio          integer NOT NULL CHECK (precio BETWEEN 1 AND 9999),
  descripcion     text NOT NULL DEFAULT '' CHECK (length(descripcion) <= 60),
  propio          boolean NOT NULL DEFAULT false,
  orden           integer NOT NULL DEFAULT 1000,
  creado_en       timestamptz NOT NULL DEFAULT now(),
  actualizado_en  timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS productos_nombre_unico ON productos (lower(nombre));

-- Fotos aparte, para que listar productos no arrastre los bytes.
CREATE TABLE IF NOT EXISTS producto_imagenes (
  producto_id  text PRIMARY KEY REFERENCES productos (id) ON DELETE CASCADE,
  tipo         text NOT NULL CHECK (tipo IN ('image/webp', 'image/jpeg', 'image/png')),
  datos        bytea NOT NULL,
  version      bigint NOT NULL
);

CREATE SEQUENCE IF NOT EXISTS ventas_folio_seq START 1001;

CREATE TABLE IF NOT EXISTS ventas (
  folio       integer PRIMARY KEY DEFAULT nextval('ventas_folio_seq'),
  fecha       timestamptz NOT NULL DEFAULT now(),
  tipo        text NOT NULL CHECK (tipo IN ('mesa', 'llevar', 'domicilio')),
  mesa        integer CHECK (mesa BETWEEN 1 AND 20),
  direccion   text NOT NULL DEFAULT '',
  total       integer NOT NULL CHECK (total >= 0),
  pago        text NOT NULL CHECK (pago IN ('efectivo', 'tarjeta', 'qr')),
  recibido    integer NOT NULL,
  cambio      integer NOT NULL CHECK (cambio >= 0),
  usuario_id  integer REFERENCES usuarios (id) ON DELETE SET NULL,
  cajero      text NOT NULL DEFAULT '',
  -- Evita registrar dos veces la misma venta si el cobro se reintenta.
  clave_idem  text UNIQUE
);

ALTER SEQUENCE ventas_folio_seq OWNED BY ventas.folio;
CREATE INDEX IF NOT EXISTS ventas_fecha ON ventas (fecha);

CREATE TABLE IF NOT EXISTS venta_items (
  folio        integer NOT NULL REFERENCES ventas (folio) ON DELETE CASCADE,
  linea        smallint NOT NULL,
  producto_id  text NOT NULL,
  nombre       text NOT NULL,
  precio       integer NOT NULL,
  qty          integer NOT NULL CHECK (qty BETWEEN 1 AND 30),
  PRIMARY KEY (folio, linea)
);

CREATE TABLE IF NOT EXISTS ajustes (
  clave  text PRIMARY KEY,
  valor  text NOT NULL
);
