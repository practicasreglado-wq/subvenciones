import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from "crypto";
import { promisify } from "util";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getAppDb } from "./appDb";

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: Buffer,
  keylen: number
) => Promise<Buffer>;

export const SESSION_COOKIE = "reglado_session";
const SESSION_DAYS = 30;
const KEY_LEN = 64;

export interface SessionUser {
  id: number;
  email: string;
}

// ── Contraseñas ──────────────────────────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, KEY_LEN);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltHex, keyHex] = stored.split("$");
  if (algo !== "scrypt" || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// ── Sesiones ─────────────────────────────────────────────────────────────────

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Crea una sesión y fija la cookie en la respuesta. */
export function startSession(res: NextResponse, usuarioId: number): void {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  const db = getAppDb();
  db.prepare("DELETE FROM sesiones WHERE expires_at < datetime('now')").run();
  db.prepare(
    "INSERT INTO sesiones (token_hash, usuario_id, expires_at) VALUES (?, ?, ?)"
  ).run(hashToken(token), usuarioId, expires.toISOString().replace("T", " ").slice(0, 19));

  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export function endSession(res: NextResponse): void {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (token) {
    getAppDb().prepare("DELETE FROM sesiones WHERE token_hash = ?").run(hashToken(token));
  }
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
}

/** Usuario de la sesión actual, o null. */
export function getSessionUser(): SessionUser | null {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = getAppDb()
    .prepare(
      `SELECT u.id, u.email FROM sesiones s
       JOIN usuarios u ON u.id = s.usuario_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')`
    )
    .get(hashToken(token)) as SessionUser | undefined;
  return row ?? null;
}

// ── Protección de peticiones ────────────────────────────────────────────────

/**
 * Rechaza peticiones que modifican datos si vienen de otro origen (CSRF).
 * Devuelve una respuesta de error, o null si la petición es válida.
 */
export function checkSameOrigin(req: NextRequest): NextResponse | null {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) {
    return NextResponse.json({ error: "Origen no válido" }, { status: 403 });
  }
  try {
    if (new URL(origin).host !== host) {
      return NextResponse.json({ error: "Origen no válido" }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Origen no válido" }, { status: 403 });
  }
  return null;
}

export function unauthorized(): NextResponse {
  return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
}

// Límite sencillo de intentos de login por IP+email (en memoria del proceso).
const attempts = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60_000;
const MAX_ATTEMPTS = 10;

export function tooManyAttempts(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.first > WINDOW_MS) {
    attempts.set(key, { count: 1, first: now });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

export function clearAttempts(key: string): void {
  attempts.delete(key);
}

export function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? req.ip ?? "local";
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
