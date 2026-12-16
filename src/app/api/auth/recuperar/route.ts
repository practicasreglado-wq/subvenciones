import { NextRequest, NextResponse } from "next/server";
import { getAppDb } from "@/lib/appDb";
import { EMAIL_RE, checkSameOrigin, clientIp, tooManyAttempts } from "@/lib/auth";
import { enviarEmail } from "@/lib/mailer";
import { VALIDEZ_RECUPERACION_MIN, crearTokenRecuperacion } from "@/lib/recuperacion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Misma respuesta exista o no la cuenta, para no revelar qué emails están registrados.
const RESPUESTA = {
  ok: true,
  mensaje: "Si existe una cuenta con ese email, te hemos enviado un enlace para restablecer la contraseña.",
};

/** URL pública de la app. En producción debe venir de APP_URL (no de la cabecera Host). */
function baseUrl(req: NextRequest): string | null {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production") return null;
  return req.nextUrl.origin;
}

export async function POST(req: NextRequest) {
  const bad = checkSameOrigin(req);
  if (bad) return bad;

  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return NextResponse.json({ error: "Email no válido" }, { status: 400 });
  }

  if (tooManyAttempts(`recuperar:${clientIp(req)}`) || tooManyAttempts(`recuperar:${email}`)) {
    return NextResponse.json({ error: "Demasiados intentos. Prueba en 15 minutos." }, { status: 429 });
  }

  const base = baseUrl(req);
  if (!base) {
    console.error("[/api/auth/recuperar] Falta la variable APP_URL");
    return NextResponse.json({ error: "El servicio de recuperación no está disponible" }, { status: 503 });
  }

  const user = getAppDb()
    .prepare("SELECT id, email FROM usuarios WHERE email = ?")
    .get(email) as { id: number; email: string } | undefined;

  if (user) {
    const enlace = `${base}/restablecer?token=${encodeURIComponent(crearTokenRecuperacion(user.id))}`;
    // Sin await: el tiempo de respuesta no debe delatar si la cuenta existe
    enviarEmail({
      to: user.email,
      subject: "Restablece tu contraseña · Reglado Subvenciones",
      text:
        `Hola:\n\nHemos recibido una solicitud para restablecer la contraseña de tu cuenta en Reglado Subvenciones.\n\n` +
        `Abre este enlace para elegir una nueva (caduca en ${VALIDEZ_RECUPERACION_MIN} minutos y solo sirve una vez):\n${enlace}\n\n` +
        `Si no lo has pedido tú, ignora este mensaje: tu contraseña no cambiará.\n\nReglado Consultores`,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1e293b;max-width:560px">
  <p>Hola:</p>
  <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta en <strong>Reglado Subvenciones</strong>.</p>
  <p style="margin:28px 0"><a href="${enlace}" style="background:#059669;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">Elegir nueva contraseña</a></p>
  <p style="font-size:13px;color:#64748b">El enlace caduca en ${VALIDEZ_RECUPERACION_MIN} minutos y solo sirve una vez. Si el botón no funciona, copia esta dirección en el navegador:<br>${enlace}</p>
  <p style="font-size:13px;color:#64748b">Si no lo has pedido tú, ignora este mensaje: tu contraseña no cambiará.</p>
  <p>Reglado Consultores</p>
</div>`,
    }).catch((err) => console.error("[/api/auth/recuperar] Error enviando email", err));
  }

  return NextResponse.json(RESPUESTA);
}
