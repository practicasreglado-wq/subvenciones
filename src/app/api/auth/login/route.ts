import { NextRequest, NextResponse } from "next/server";
import { getAppDb } from "@/lib/appDb";
import {
  checkSameOrigin,
  clearAttempts,
  clientIp,
  hashPassword,
  startSession,
  tooManyAttempts,
  verifyPassword,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Hash de relleno para que el tiempo de respuesta no revele si el email existe.
let dummyHash: Promise<string> | null = null;

export async function POST(req: NextRequest) {
  const bad = checkSameOrigin(req);
  if (bad) return bad;

  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const key = `login:${clientIp(req)}:${email}`;
  if (tooManyAttempts(key)) {
    return NextResponse.json({ error: "Demasiados intentos. Prueba en 15 minutos." }, { status: 429 });
  }

  const user = getAppDb()
    .prepare("SELECT id, email, password_hash FROM usuarios WHERE email = ?")
    .get(email) as { id: number; email: string; password_hash: string } | undefined;

  dummyHash ??= hashPassword("relleno-no-usado");
  const ok = await verifyPassword(password, user?.password_hash ?? (await dummyHash));

  if (!user || !ok) {
    return NextResponse.json({ error: "Email o contraseña incorrectos" }, { status: 401 });
  }

  clearAttempts(key);
  const res = NextResponse.json({ id: user.id, email: user.email });
  startSession(res, user.id);
  return res;
}
