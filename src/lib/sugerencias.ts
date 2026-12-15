import { getDb, DbConvocatoria } from "./db";
import { COMUNIDADES, EmpresaPerfil, INTERESES, SECTORES, Sugerencia, normalizar } from "./empresa";

// Señales de que la convocatoria va dirigida a empresas.
const TERMINOS_EMPRESA = [
  "empresa", "pyme", "autonom", "emprend", "negocio", "comercio", "industri",
  "sociedad", "trabajadores autonomos", "actividad economica", "comerciante",
];

// Convocatorias dirigidas claramente a otro tipo de beneficiario.
const TERMINOS_NO_EMPRESA = [
  "beca", "ayuntamientos", "entidades locales", "municipios", "alumnado", "estudiantes",
  "centros educativos", "centros docentes", "ampa", "clubes deportivos", "deportistas",
  "familias", "personas mayores", "premio", "comunidades de regantes", "juventud",
];
// Subvenciones nominativas o de concesión directa a una entidad concreta: nadie más puede pedirlas.
const RE_NOMINATIVA = /(a favor d|nominativ|concesion directa|convenio con|aportacion a)/;

const TERMINOS_SIN_ANIMO =["sin animo de lucro", "asociaciones", "fundaciones", "entidades sociales", "ong"];

function contiene(texto: string, termino: string): boolean {
  const t = normalizar(termino).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${t}`).test(texto);
}

function palabrasClave(perfil: EmpresaPerfil): string[] {
  return perfil.palabrasClave
    .split(/[,;\n]/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 3);
}

/**
 * Cruza el perfil con las convocatorias con plazo abierto y devuelve las más afines.
 * Se trabaja en memoria: las abiertas son del orden de miles como mucho.
 */
export function sugerirConvocatorias(
  perfil: EmpresaPerfil,
  excluirIds: Set<number>,
  limite = 40
): Sugerencia[] {
  const db = getDb();
  const abiertas = db
    .prepare(
      `SELECT * FROM convocatorias
       WHERE fechaFinSolicitud IS NOT NULL AND fechaFinSolicitud >= date('now')`
    )
    .all() as DbConvocatoria[];

  const ca = COMUNIDADES.find((c) => c.value === perfil.comunidadAutonoma);
  const caBdns = ca ? normalizar(ca.bdns) : "";
  const provincias = perfil.provincia ? [perfil.provincia] : ca?.provincias ?? [];
  // La BDNS escribe "GUIPUZKOA" en la diputación foral
  const provinciasNorm = provincias
    .map(normalizar)
    .flatMap((p) => (p === "gipuzkoa" ? [p, "guipuzkoa"] : [p]));
  const municipio = perfil.municipio ? normalizar(perfil.municipio) : "";

  const sector = SECTORES.find((s) => s.value === perfil.sector);
  const intereses = INTERESES.filter((i) => perfil.intereses.includes(i.value));
  const claves = palabrasClave(perfil);
  const esSinAnimo = perfil.formaJuridica === "Asociación o fundación";

  const resultado: Sugerencia[] = [];

  for (const c of abiertas) {
    if (excluirIds.has(c.id)) continue;

    // 1. Ámbito territorial
    const organo = normalizar(c.nivel2);
    let geo: string | null = null;
    if (c.nivel1 === "ESTADO") geo = "Ámbito estatal";
    else if (c.nivel1 === "AUTONOMICA" && organo === caBdns) geo = perfil.comunidadAutonoma;
    else if (c.nivel1 === "LOCAL") {
      if (municipio && organo === municipio) geo = perfil.municipio;
      else if (
        organo.startsWith("diputacion") &&
        provinciasNorm.some((p) => organo.endsWith(` ${p}`) || organo.endsWith(` de ${p}`))
      )
        geo = c.nivel2;
    }
    if (!geo) continue;

    // 2. Afinidad temática con el título de la convocatoria
    const texto = normalizar(`${c.descripcion} ${c.descripcionLeng ?? ""}`);
    if (RE_NOMINATIVA.test(texto)) continue;
    const motivos: string[] = [];
    let puntos = 0;

    for (const interes of intereses) {
      if (interes.terminos.some((t) => contiene(texto, t))) {
        puntos += 3;
        motivos.push(interes.label);
      }
    }
    for (const clave of claves) {
      if (contiene(texto, clave)) {
        puntos += 4;
        motivos.push(`"${clave}"`);
      }
    }
    if (sector && sector.terminos.some((t) => contiene(texto, t))) {
      puntos += 2;
      motivos.push(sector.value);
    }
    const paraEmpresas = TERMINOS_EMPRESA.some((t) => contiene(texto, t));
    if (paraEmpresas) puntos += 2;

    // 3. Penalizar convocatorias para otro tipo de beneficiario
    if (TERMINOS_NO_EMPRESA.some((t) => contiene(texto, t)) && !paraEmpresas) puntos -= 6;
    if (!esSinAnimo && TERMINOS_SIN_ANIMO.some((t) => contiene(texto, t)) && !paraEmpresas) puntos -= 4;

    if (puntos < 2) continue;

    // Lo local y autonómico suele ser más alcanzable que lo estatal
    if (c.nivel1 === "LOCAL") puntos += 1;
    if (c.nivel1 === "AUTONOMICA") puntos += 0.5;

    resultado.push({
      id: c.id,
      numeroConvocatoria: c.numeroConvocatoria,
      descripcion: c.descripcion,
      nivel1: c.nivel1,
      nivel2: c.nivel2,
      fechaFinSolicitud: c.fechaFinSolicitud,
      presupuestoTotal: c.presupuestoTotal,
      tipoConvocatoria: c.tipoConvocatoria,
      puntuacion: puntos,
      motivos: [geo, ...motivos],
    });
  }

  resultado.sort(
    (a, b) =>
      b.puntuacion - a.puntuacion ||
      (a.fechaFinSolicitud ?? "").localeCompare(b.fechaFinSolicitud ?? "")
  );
  return resultado.slice(0, limite);
}
