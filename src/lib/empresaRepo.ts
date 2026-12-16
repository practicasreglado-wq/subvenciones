import { getAppDb } from "./appDb";
import {
  COMUNIDADES,
  EmpresaPerfil,
  FORMAS_JURIDICAS,
  INTERESES,
  SECTORES,
  TAMANOS,
} from "./empresa";

interface EmpresaRow {
  id: number;
  razon_social: string;
  cif: string;
  forma_juridica: string;
  tamano: string;
  empleados: number | null;
  facturacion: number | null;
  anio_constitucion: number | null;
  sector: string;
  cnae: string | null;
  comunidad_autonoma: string;
  provincia: string | null;
  municipio: string | null;
  actividad: string | null;
  intereses: string;
  palabras_clave: string | null;
  persona_contacto: string | null;
  telefono: string | null;
}

export interface EmpresaGuardada extends EmpresaPerfil {
  id: number;
}

function rowToPerfil(r: EmpresaRow): EmpresaGuardada {
  let intereses: string[] = [];
  try {
    intereses = JSON.parse(r.intereses);
  } catch {}
  return {
    id: r.id,
    razonSocial: r.razon_social,
    cif: r.cif,
    formaJuridica: r.forma_juridica,
    tamano: r.tamano,
    empleados: r.empleados,
    facturacion: r.facturacion,
    anioConstitucion: r.anio_constitucion,
    sector: r.sector,
    cnae: r.cnae ?? "",
    comunidadAutonoma: r.comunidad_autonoma,
    provincia: r.provincia ?? "",
    municipio: r.municipio ?? "",
    actividad: r.actividad ?? "",
    intereses,
    palabrasClave: r.palabras_clave ?? "",
    personaContacto: r.persona_contacto ?? "",
    telefono: r.telefono ?? "",
  };
}

export function getEmpresaByUsuario(usuarioId: number): EmpresaGuardada | null {
  const row = getAppDb()
    .prepare("SELECT * FROM empresas WHERE usuario_id = ?")
    .get(usuarioId) as EmpresaRow | undefined;
  return row ? rowToPerfil(row) : null;
}

// ── Validación ──────────────────────────────────────────────────────────────

const CIF_RE = /^[A-Z0-9]\d{7}[A-Z0-9]$/;

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function num(v: unknown, min: number, max: number): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) return NaN;
  return n;
}

/** Valida y normaliza el perfil recibido. Devuelve el perfil o una lista de errores. */
export function validarPerfil(
  input: unknown
): { ok: true; perfil: EmpresaPerfil } | { ok: false; errores: Record<string, string> } {
  const d = (input ?? {}) as Record<string, unknown>;
  const errores: Record<string, string> = {};

  const perfil: EmpresaPerfil = {
    razonSocial: str(d.razonSocial, 200),
    cif: str(d.cif, 20).toUpperCase().replace(/[\s.-]/g, ""),
    formaJuridica: str(d.formaJuridica, 60),
    tamano: str(d.tamano, 20),
    empleados: num(d.empleados, 0, 1_000_000),
    facturacion: num(d.facturacion, 0, 1e13),
    anioConstitucion: num(d.anioConstitucion, 1800, new Date().getFullYear()),
    sector: str(d.sector, 80),
    cnae: str(d.cnae, 10),
    comunidadAutonoma: str(d.comunidadAutonoma, 60),
    provincia: str(d.provincia, 60),
    municipio: str(d.municipio, 100),
    actividad: str(d.actividad, 2000),
    intereses: Array.isArray(d.intereses)
      ? d.intereses.filter((i): i is string => INTERESES.some((x) => x.value === i))
      : [],
    palabrasClave: str(d.palabrasClave, 500),
    personaContacto: str(d.personaContacto, 120),
    telefono: str(d.telefono, 30),
  };

  if (!perfil.razonSocial) errores.razonSocial = "Indica la razón social";
  if (!CIF_RE.test(perfil.cif)) errores.cif = "CIF/NIF no válido (9 caracteres, p. ej. B12345678)";
  if (!FORMAS_JURIDICAS.includes(perfil.formaJuridica)) errores.formaJuridica = "Elige la forma jurídica";
  if (!TAMANOS.some((t) => t.value === perfil.tamano)) errores.tamano = "Elige el tamaño de la empresa";
  if (!SECTORES.some((s) => s.value === perfil.sector)) errores.sector = "Elige el sector";
  const ca = COMUNIDADES.find((c) => c.value === perfil.comunidadAutonoma);
  if (!ca) errores.comunidadAutonoma = "Elige la comunidad autónoma";
  else if (perfil.provincia && !ca.provincias.includes(perfil.provincia))
    errores.provincia = "La provincia no corresponde a la comunidad";
  if (Number.isNaN(perfil.empleados)) errores.empleados = "Número de empleados no válido";
  if (Number.isNaN(perfil.facturacion)) errores.facturacion = "Facturación no válida";
  if (Number.isNaN(perfil.anioConstitucion)) errores.anioConstitucion = "Año no válido";
  if (perfil.empleados !== null && !Number.isNaN(perfil.empleados))
    perfil.empleados = Math.round(perfil.empleados);

  return Object.keys(errores).length ? { ok: false, errores } : { ok: true, perfil };
}

export function guardarEmpresa(usuarioId: number, p: EmpresaPerfil): EmpresaGuardada {
  const db = getAppDb();
  const values = {
    usuario_id: usuarioId,
    razon_social: p.razonSocial,
    cif: p.cif,
    forma_juridica: p.formaJuridica,
    tamano: p.tamano,
    empleados: p.empleados,
    facturacion: p.facturacion,
    anio_constitucion: p.anioConstitucion,
    sector: p.sector,
    cnae: p.cnae || null,
    comunidad_autonoma: p.comunidadAutonoma,
    provincia: p.provincia || null,
    municipio: p.municipio || null,
    actividad: p.actividad || null,
    intereses: JSON.stringify(p.intereses),
    palabras_clave: p.palabrasClave || null,
    persona_contacto: p.personaContacto || null,
    telefono: p.telefono || null,
  };

  db.prepare(
    `INSERT INTO empresas (usuario_id, razon_social, cif, forma_juridica, tamano, empleados,
       facturacion, anio_constitucion, sector, cnae, comunidad_autonoma, provincia, municipio,
       actividad, intereses, palabras_clave, persona_contacto, telefono)
     VALUES (@usuario_id, @razon_social, @cif, @forma_juridica, @tamano, @empleados,
       @facturacion, @anio_constitucion, @sector, @cnae, @comunidad_autonoma, @provincia, @municipio,
       @actividad, @intereses, @palabras_clave, @persona_contacto, @telefono)
     ON CONFLICT(usuario_id) DO UPDATE SET
       razon_social = excluded.razon_social, cif = excluded.cif,
       forma_juridica = excluded.forma_juridica, tamano = excluded.tamano,
       empleados = excluded.empleados, facturacion = excluded.facturacion,
       anio_constitucion = excluded.anio_constitucion, sector = excluded.sector,
       cnae = excluded.cnae, comunidad_autonoma = excluded.comunidad_autonoma,
       provincia = excluded.provincia, municipio = excluded.municipio,
       actividad = excluded.actividad, intereses = excluded.intereses,
       palabras_clave = excluded.palabras_clave, persona_contacto = excluded.persona_contacto,
       telefono = excluded.telefono, updated_at = datetime('now')`
  ).run(values);

  return getEmpresaByUsuario(usuarioId)!;
}
