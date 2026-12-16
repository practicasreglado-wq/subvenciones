import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

/**
 * Base de datos de la aplicación (cuentas, perfiles de empresa y seguimientos).
 * Separada de data/bdns.db, que es de solo lectura y la regenera el scraper.
 */
const APP_DB_PATH = path.resolve(
  process.cwd(),
  process.env.APP_DB_PATH ?? "data/app.db"
);

let _db: Database.Database | null = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS usuarios (
  id            INTEGER PRIMARY KEY,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sesiones (
  token_hash  TEXT    PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expires_at  TEXT    NOT NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones(usuario_id);

CREATE TABLE IF NOT EXISTS recuperaciones (
  token_hash  TEXT    PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expires_at  TEXT    NOT NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_recuperaciones_usuario ON recuperaciones(usuario_id);

CREATE TABLE IF NOT EXISTS empresas (
  id                  INTEGER PRIMARY KEY,
  usuario_id          INTEGER NOT NULL UNIQUE REFERENCES usuarios(id) ON DELETE CASCADE,
  razon_social        TEXT    NOT NULL,
  cif                 TEXT    NOT NULL,
  forma_juridica      TEXT    NOT NULL,
  tamano              TEXT    NOT NULL,
  empleados           INTEGER,
  facturacion         REAL,
  anio_constitucion   INTEGER,
  sector              TEXT    NOT NULL,
  cnae                TEXT,
  comunidad_autonoma  TEXT    NOT NULL,
  provincia           TEXT,
  municipio           TEXT,
  actividad           TEXT,
  intereses           TEXT    NOT NULL DEFAULT '[]',
  palabras_clave      TEXT,
  persona_contacto    TEXT,
  telefono            TEXT,
  created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seguimientos (
  id                   INTEGER PRIMARY KEY,
  empresa_id           INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  convocatoria_id      INTEGER NOT NULL,
  estado               TEXT    NOT NULL DEFAULT 'interesa',
  importe_solicitado   REAL,
  importe_concedido    REAL,
  fecha_presentacion   TEXT,
  fecha_justificacion  TEXT,
  notas                TEXT,
  created_at           TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at           TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (empresa_id, convocatoria_id)
);
CREATE INDEX IF NOT EXISTS idx_seguimientos_empresa ON seguimientos(empresa_id);
`;

export function getAppDb(): Database.Database {
  if (_db) return _db;

  fs.mkdirSync(path.dirname(APP_DB_PATH), { recursive: true });
  _db = new Database(APP_DB_PATH);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");
  _db.exec(SCHEMA);
  return _db;
}
