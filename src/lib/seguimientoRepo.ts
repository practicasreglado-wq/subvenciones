import { getAppDb } from "./appDb";
import { getDb, DbConvocatoria } from "./db";
import { ESTADOS, Seguimiento } from "./empresa";

interface SeguimientoRow {
  id: number;
  convocatoria_id: number;
  estado: string;
  importe_solicitado: number | null;
  importe_concedido: number | null;
  fecha_presentacion: string | null;
  fecha_justificacion: string | null;
  notas: string | null;
  created_at: string;
  updated_at: string;
}

function convocatoriasPorId(ids: number[]): Map<number, DbConvocatoria> {
  const map = new Map<number, DbConvocatoria>();
  if (!ids.length) return map;
  try {
    const placeholders = ids.map(() => "?").join(",");
    const rows = getDb()
      .prepare(`SELECT * FROM convocatorias WHERE id IN (${placeholders})`)
      .all(...ids) as DbConvocatoria[];
    for (const r of rows) map.set(r.id, r);
  } catch (err) {
    console.error("[seguimientos] no se pudo leer bdns.db", err);
  }
  return map;
}

function toSeguimiento(r: SeguimientoRow, c: DbConvocatoria | undefined): Seguimiento {
  return {
    id: r.id,
    convocatoriaId: r.convocatoria_id,
    estado: r.estado as Seguimiento["estado"],
    importeSolicitado: r.importe_solicitado,
    importeConcedido: r.importe_concedido,
    fechaPresentacion: r.fecha_presentacion,
    fechaJustificacion: r.fecha_justificacion,
    notas: r.notas ?? "",
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    convocatoria: c
      ? {
          numeroConvocatoria: c.numeroConvocatoria,
          descripcion: c.descripcion,
          nivel1: c.nivel1,
          nivel2: c.nivel2,
          fechaFinSolicitud: c.fechaFinSolicitud,
          textFin: c.textFin,
          presupuestoTotal: c.presupuestoTotal,
        }
      : null,
  };
}

export function listarSeguimientos(empresaId: number): Seguimiento[] {
  const rows = getAppDb()
    .prepare("SELECT * FROM seguimientos WHERE empresa_id = ? ORDER BY updated_at DESC")
    .all(empresaId) as SeguimientoRow[];
  const convs = convocatoriasPorId(rows.map((r) => r.convocatoria_id));
  return rows.map((r) => toSeguimiento(r, convs.get(r.convocatoria_id)));
}

export function getSeguimiento(empresaId: number, id: number): Seguimiento | null {
  const row = getAppDb()
    .prepare("SELECT * FROM seguimientos WHERE id = ? AND empresa_id = ?")
    .get(id, empresaId) as SeguimientoRow | undefined;
  if (!row) return null;
  return toSeguimiento(row, convocatoriasPorId([row.convocatoria_id]).get(row.convocatoria_id));
}

export function existeConvocatoria(id: number): boolean {
  return convocatoriasPorId([id]).has(id);
}

/** Crea el seguimiento (o devuelve el existente) para una convocatoria. */
export function crearSeguimiento(empresaId: number, convocatoriaId: number): Seguimiento {
  const db = getAppDb();
  db.prepare(
    "INSERT OR IGNORE INTO seguimientos (empresa_id, convocatoria_id) VALUES (?, ?)"
  ).run(empresaId, convocatoriaId);
  const row = db
    .prepare("SELECT id FROM seguimientos WHERE empresa_id = ? AND convocatoria_id = ?")
    .get(empresaId, convocatoriaId) as { id: number };
  return getSeguimiento(empresaId, row.id)!;
}

// ── Actualización ───────────────────────────────────────────────────────────

const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validarCambios(
  input: unknown
): { ok: true; cambios: Record<string, string | number | null> } | { ok: false; error: string } {
  const d = (input ?? {}) as Record<string, unknown>;
  const cambios: Record<string, string | number | null> = {};

  if ("estado" in d) {
    if (!ESTADOS.some((e) => e.value === d.estado)) return { ok: false, error: "Estado no válido" };
    cambios.estado = d.estado as string;
  }
  for (const [campo, col] of [
    ["importeSolicitado", "importe_solicitado"],
    ["importeConcedido", "importe_concedido"],
  ] as const) {
    if (campo in d) {
      const v = d[campo];
      if (v === null || v === "") cambios[col] = null;
      else {
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0 || n > 1e13) return { ok: false, error: "Importe no válido" };
        cambios[col] = n;
      }
    }
  }
  for (const [campo, col] of [
    ["fechaPresentacion", "fecha_presentacion"],
    ["fechaJustificacion", "fecha_justificacion"],
  ] as const) {
    if (campo in d) {
      const v = d[campo];
      if (v === null || v === "") cambios[col] = null;
      else if (typeof v === "string" && FECHA_RE.test(v)) cambios[col] = v;
      else return { ok: false, error: "Fecha no válida" };
    }
  }
  if ("notas" in d) {
    cambios.notas = typeof d.notas === "string" ? d.notas.slice(0, 5000) : null;
  }
  return { ok: true, cambios };
}

export function actualizarSeguimiento(
  empresaId: number,
  id: number,
  cambios: Record<string, string | number | null>
): Seguimiento | null {
  const cols = Object.keys(cambios);
  if (cols.length) {
    // Las columnas vienen de la lista blanca de validarCambios
    const set = cols.map((c) => `${c} = @${c}`).join(", ");
    getAppDb()
      .prepare(
        `UPDATE seguimientos SET ${set}, updated_at = datetime('now')
         WHERE id = @id AND empresa_id = @empresaId`
      )
      .run({ ...cambios, id, empresaId });
  }
  return getSeguimiento(empresaId, id);
}

export function borrarSeguimiento(empresaId: number, id: number): boolean {
  const r = getAppDb()
    .prepare("DELETE FROM seguimientos WHERE id = ? AND empresa_id = ?")
    .run(id, empresaId);
  return r.changes > 0;
}
