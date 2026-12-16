import { NextRequest, NextResponse } from "next/server";
import { checkSameOrigin, getSessionUser, unauthorized } from "@/lib/auth";
import { getEmpresaByUsuario } from "@/lib/empresaRepo";
import { crearSeguimiento, existeConvocatoria, listarSeguimientos } from "@/lib/seguimientoRepo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sinEmpresa() {
  return NextResponse.json({ error: "Primero registra el perfil de la empresa" }, { status: 409 });
}

export async function GET() {
  const user = getSessionUser();
  if (!user) return unauthorized();
  const empresa = getEmpresaByUsuario(user.id);
  if (!empresa) return sinEmpresa();
  return NextResponse.json({ seguimientos: listarSeguimientos(empresa.id) });
}

/** Body: { convocatoriaId: number } */
export async function POST(req: NextRequest) {
  const bad = checkSameOrigin(req);
  if (bad) return bad;
  const user = getSessionUser();
  if (!user) return unauthorized();
  const empresa = getEmpresaByUsuario(user.id);
  if (!empresa) return sinEmpresa();

  const body = await req.json().catch(() => ({}));
  const convocatoriaId = Number(body.convocatoriaId);
  if (!Number.isInteger(convocatoriaId) || convocatoriaId <= 0 || !existeConvocatoria(convocatoriaId)) {
    return NextResponse.json({ error: "Convocatoria no encontrada" }, { status: 404 });
  }
  return NextResponse.json(
    { seguimiento: crearSeguimiento(empresa.id, convocatoriaId) },
    { status: 201 }
  );
}
