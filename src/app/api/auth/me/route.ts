import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getEmpresaByUsuario } from "@/lib/empresaRepo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Estado de la sesión: usuario y, si existe, nombre de su empresa. */
export async function GET() {
  const user = getSessionUser();
  if (!user) return NextResponse.json({ user: null, empresa: null });
  const empresa = getEmpresaByUsuario(user.id);
  return NextResponse.json({
    user,
    empresa: empresa ? { id: empresa.id, razonSocial: empresa.razonSocial } : null,
  });
}
