import { NextRequest, NextResponse } from "next/server";
import { checkSameOrigin, getSessionUser, unauthorized } from "@/lib/auth";
import { getEmpresaByUsuario, guardarEmpresa, validarPerfil } from "@/lib/empresaRepo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = getSessionUser();
  if (!user) return unauthorized();
  return NextResponse.json({ empresa: getEmpresaByUsuario(user.id) });
}

export async function PUT(req: NextRequest) {
  const bad = checkSameOrigin(req);
  if (bad) return bad;
  const user = getSessionUser();
  if (!user) return unauthorized();

  const body = await req.json().catch(() => null);
  const result = validarPerfil(body);
  if (!result.ok) {
    return NextResponse.json({ error: "Revisa los campos marcados", errores: result.errores }, { status: 400 });
  }
  return NextResponse.json({ empresa: guardarEmpresa(user.id, result.perfil) });
}
