import { randomBytes } from "crypto";
import { getAppDb } from "./appDb";
import { hashPassword, hashToken } from "./auth";

const VALIDEZ_MIN = 60;

function sqlFecha(d: Date): string {
  return d.toISOString().replace("T", " ").slice(0, 19);
}

/** Crea un token de recuperación (anula los anteriores del usuario). Devuelve el token en claro. */
export function crearTokenRecuperacion(usuarioId: number): string {
  const token = randomBytes(32).toString("base64url");
  const db = getAppDb();
  db.transaction(() => {
    db.prepare("DELETE FROM recuperaciones WHERE usuario_id = ? OR expires_at < datetime('now')").run(usuarioId);
    db.prepare(
      "INSERT INTO recuperaciones (token_hash, usuario_id, expires_at) VALUES (?, ?, ?)"
    ).run(hashToken(token), usuarioId, sqlFecha(new Date(Date.now() + VALIDEZ_MIN * 60_000)));
  })();
  return token;
}

/** ¿El token existe y no ha caducado? */
export function tokenValido(token: string): boolean {
  if (!token) return false;
  return !!getAppDb()
    .prepare("SELECT 1 FROM recuperaciones WHERE token_hash = ? AND expires_at > datetime('now')")
    .get(hashToken(token));
}

/**
 * Cambia la contraseña si el token es válido. El token se consume y se cierran
 * todas las sesiones abiertas del usuario. Devuelve el id del usuario o null.
 */
export async function restablecerPassword(token: string, password: string): Promise<number | null> {
  const db = getAppDb();
  const row = db
    .prepare("SELECT usuario_id FROM recuperaciones WHERE token_hash = ? AND expires_at > datetime('now')")
    .get(hashToken(token)) as { usuario_id: number } | undefined;
  if (!row) return null;

  const hash = await hashPassword(password);
  // Se vuelve a comprobar dentro de la transacción: un token solo puede usarse una vez
  const usado = db.transaction(() => {
    const borrado = db.prepare("DELETE FROM recuperaciones WHERE token_hash = ?").run(hashToken(token));
    if (borrado.changes === 0) return false;
    db.prepare("UPDATE usuarios SET password_hash = ? WHERE id = ?").run(hash, row.usuario_id);
    db.prepare("DELETE FROM recuperaciones WHERE usuario_id = ?").run(row.usuario_id);
    db.prepare("DELETE FROM sesiones WHERE usuario_id = ?").run(row.usuario_id);
    return true;
  })();
  return usado ? row.usuario_id : null;
}

export const VALIDEZ_RECUPERACION_MIN = VALIDEZ_MIN;
