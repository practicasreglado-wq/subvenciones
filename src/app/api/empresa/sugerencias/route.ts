import { NextResponse } from "next/server";
import { getAppDb } from "@/lib/appDb";
import { getSessionUser, unauthorized } from "@/lib/auth";
import { getEmpresaByUsuario } from "@/lib/empresaRepo";
import { sugerirConvocatorias } from "@/lib/sugerencias";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = getSessionUser();
  if (!user) return unauthorized();
  const empresa = getEmpresaByUsuario(user.id);
  if (!empresa) {
    return NextResponse.json({ error: "Primero registra el perfil de la empresa" }, { status: 409 });
  }

  const seguidas = getAppDb()
    .prepare("SELECT convocatoria_id FROM seguimientos WHERE empresa_id = ?")
    .all(empresa.id) as { convocatoria_id: number }[];

  try {
    const sugerencias = sugerirConvocatorias(
      empresa,
      new Set(seguidas.map((s) => s.convocatoria_id))
    );
    return NextResponse.json({ sugerencias });
  } catch (err) {
    console.error("[/api/empresa/sugerencias]", err);
    return NextResponse.json({ error: "No se pudieron calcular las sugerencias" }, { status: 500 });
  }
}
