import { NextRequest, NextResponse } from "next/server";
import { checkSameOrigin, clientIp, startSession, tooManyAttempts } from "@/lib/auth";
import { restablecerPassword, tokenValido } from "@/lib/recuperacion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ENLACE_NO_VALIDO = "El enlace no es válido o ha caducado. Solicita uno nuevo.";

/** Comprueba el token antes de mostrar el formulario. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  return NextResponse.json({ valido: tokenValido(token) });
}

export async function POST(req: NextRequest) {
  const bad = checkSameOrigin(req);
  if (bad) return bad;

  if (tooManyAttempts(`restablecer:${clientIp(req)}`)) {
    return NextResponse.json({ error: "Demasiados intentos. Prueba en 15 minutos." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const token = typeof body.token === "string" ? body.token : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (password.length < 8 || password.length > 200) {
    return NextResponse.json({ error: "La contraseña debe tener al menos 8 caracteres" }, { status: 400 });
  }

  const usuarioId = token ? await restablecerPassword(token, password) : null;
  if (!usuarioId) {
    return NextResponse.json({ error: ENLACE_NO_VALIDO }, { status: 400 });
  }

  // Contraseña cambiada: se cierran las demás sesiones y se abre una nueva aquí
  const res = NextResponse.json({ ok: true });
  startSession(res, usuarioId);
  return res;
}
