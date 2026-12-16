import { NextRequest, NextResponse } from "next/server";
import { getAppDb } from "@/lib/appDb";
import { EMAIL_RE, checkSameOrigin, clientIp, hashPassword, startSession, tooManyAttempts } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const bad = checkSameOrigin(req);
  if (bad) return bad;

  if (tooManyAttempts(`registro:${clientIp(req)}`)) {
    return NextResponse.json({ error: "Demasiados intentos. Prueba más tarde." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!EMAIL_RE.test(email) || email.length > 200) {
    return NextResponse.json({ error: "Email no válido" }, { status: 400 });
  }
  if (password.length < 8 || password.length > 200) {
    return NextResponse.json({ error: "La contraseña debe tener al menos 8 caracteres" }, { status: 400 });
  }

  const db = getAppDb();
  const existe = db.prepare("SELECT 1 FROM usuarios WHERE email = ?").get(email);
  if (existe) {
    return NextResponse.json({ error: "Ya existe una cuenta con ese email" }, { status: 409 });
  }

  const hash = await hashPassword(password);
  const { lastInsertRowid } = db
    .prepare("INSERT INTO usuarios (email, password_hash) VALUES (?, ?)")
    .run(email, hash);

  const res = NextResponse.json({ id: Number(lastInsertRowid), email }, { status: 201 });
  startSession(res, Number(lastInsertRowid));
  return res;
}
