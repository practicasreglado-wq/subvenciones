import { NextRequest, NextResponse } from "next/server";
import { checkSameOrigin, getSessionUser, unauthorized } from "@/lib/auth";
import { getEmpresaByUsuario } from "@/lib/empresaRepo";
import { actualizarSeguimiento, borrarSeguimiento, validarCambios } from "@/lib/seguimientoRepo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function contexto(req: NextRequest, idParam: string) {
  const bad = checkSameOrigin(req);
  if (bad) return { error: bad };
  const user = getSessionUser();
  if (!user) return { error: unauthorized() };
  const empresa = getEmpresaByUsuario(user.id);
  const id = Number(idParam);
  if (!empresa || !Number.isInteger(id)) {
    return { error: NextResponse.json({ error: "No encontrado" }, { status: 404 }) };
  }
  return { empresaId: empresa.id, id };
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = contexto(req, params.id);
  if ("error" in ctx) return ctx.error;

  const body = await req.json().catch(() => null);
  const v = validarCambios(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const seguimiento = actualizarSeguimiento(ctx.empresaId, ctx.id, v.cambios);
  if (!seguimiento) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json({ seguimiento });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = contexto(req, params.id);
  if ("error" in ctx) return ctx.error;
  if (!borrarSeguimiento(ctx.empresaId, ctx.id)) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
