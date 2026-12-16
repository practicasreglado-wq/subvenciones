// Modo demo: empresa, expedientes y convocatorias de ejemplo, todo ficticio.
//
// Mientras está activo (flag en sessionStorage, se activa con `?demo=1` o al
// lanzar el tour), las llamadas a /api/auth/*, /api/empresa* y /api/seguimientos*
// se resuelven aquí, en el navegador, y nunca llegan al servidor: no se crea
// ninguna cuenta ni se escribe nada en data/app.db. Los cambios que haga el
// usuario durante la demo viven en sessionStorage y se borran al salir.

import { EmpresaPerfil, Seguimiento, Sugerencia } from "./empresa";
import { Subvencion } from "./types";

const FLAG_KEY = "reglado_demo";
const STATE_KEY = "reglado_demo_state";
export const DEMO_EVENT = "reglado-demo-change";

// ── Flag ────────────────────────────────────────────────────────────────────

export function isDemo(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

export function enterDemo(): void {
  if (isDemo()) return;
  sessionStorage.setItem(FLAG_KEY, "1");
  saveState(initialState());
  window.dispatchEvent(new Event(DEMO_EVENT));
}

export function exitDemo(): void {
  sessionStorage.removeItem(FLAG_KEY);
  sessionStorage.removeItem(STATE_KEY);
  sessionStorage.removeItem("reglado_favorites_demo");
  window.dispatchEvent(new Event(DEMO_EVENT));
}

// ── Datos de ejemplo ────────────────────────────────────────────────────────

/** Fecha ISO a `dias` de hoy, para que los plazos de la demo nunca caduquen. */
function enDias(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

export const DEMO_EMPRESA: EmpresaPerfil & { id: number } = {
  id: 1,
  razonSocial: "Talleres Ejemplo del Tajo, S.L. (demo)",
  cif: "B00000000",
  formaJuridica: "Sociedad Limitada (SL)",
  tamano: "pequena",
  empleados: 18,
  facturacion: 2_400_000,
  anioConstitucion: 2009,
  sector: "Industria y manufactura",
  cnae: "2562",
  comunidadAutonoma: "Castilla-La Mancha",
  provincia: "Toledo",
  municipio: "Villaejemplo",
  actividad: "Mecanizado de piezas metálicas por encargo para la industria agrícola y de automoción.",
  intereses: ["digitalizacion", "energia", "inversion", "formacion"],
  palabrasClave: "placas solares, maquinaria CNC, ERP",
  personaContacto: "Persona de contacto ficticia",
  telefono: "600 000 000",
};

const ORGANO_CLM = "CASTILLA-LA MANCHA";

function conv(
  id: number,
  descripcion: string,
  nivel1: Subvencion["nivel1"],
  nivel2: string,
  nivel3: string | null,
  publicada: number,
  cierre: number,
  presupuestoTotal: number,
  tipoConvocatoria: string,
  mrr = false,
): Subvencion {
  return {
    id,
    mrr,
    numeroConvocatoria: `DEMO-${String(id).slice(-4)}`,
    descripcion: `Ejemplo · ${descripcion}`,
    descripcionLeng: null,
    fechaRecepcion: enDias(publicada),
    nivel1,
    nivel2,
    nivel3,
    codigoInvente: null,
    plazoInicio: enDias(publicada),
    plazoFin: enDias(cierre),
    fechaFinSolicitud: enDias(cierre),
    textFin: null,
    abierto: cierre >= 0,
    presupuestoTotal,
    tipoConvocatoria,
  };
}

/** Convocatorias inventadas (ids altos para no chocar con la BDNS real). */
export const DEMO_CONVOCATORIAS: Subvencion[] = [
  conv(990001, "Ayudas para la digitalización de pequeñas empresas industriales", "AUTONOMICA", ORGANO_CLM, "Consejería de Economía (ficticia)", -20, 25, 3_000_000, "Concurrencia competitiva", true),
  conv(990002, "Subvenciones para instalaciones de autoconsumo fotovoltaico en empresas", "ESTADO", "MINISTERIO DE EJEMPLO", "Instituto de energía (ficticio)", -45, 6, 50_000_000, "Concurrencia competitiva"),
  conv(990003, "Ayudas a la inversión en maquinaria y modernización de pymes", "AUTONOMICA", ORGANO_CLM, "Dirección General de Empresas (ficticia)", -120, -60, 8_000_000, "Concurrencia competitiva"),
  conv(990004, "Programa de formación para trabajadores en competencias digitales", "LOCAL", "AYUNTAMIENTO DE VILLAEJEMPLO", null, -10, 48, 120_000, "Concesión directa"),
  conv(990005, "Ayudas a la eficiencia energética en procesos industriales", "AUTONOMICA", ORGANO_CLM, "Agencia de la Energía (ficticia)", -5, 60, 4_500_000, "Concurrencia competitiva"),
];

export function demoSubvencion(id: number): Subvencion | null {
  return DEMO_CONVOCATORIAS.find((c) => c.id === id) ?? null;
}

/** Convocatorias de ejemplo que la demo tiene marcadas como favoritas. */
export const DEMO_FAVORITOS = [990001, 990005];

interface DemoState {
  empresa: EmpresaPerfil & { id: number };
  seguimientos: Omit<Seguimiento, "convocatoria">[];
  nextId: number;
}

function initialState(): DemoState {
  const ahora = new Date().toISOString();
  const base = { createdAt: ahora, updatedAt: ahora };
  return {
    empresa: DEMO_EMPRESA,
    nextId: 4,
    seguimientos: [
      {
        id: 1,
        convocatoriaId: 990002,
        estado: "preparando",
        importeSolicitado: 45_000,
        importeConcedido: null,
        fechaPresentacion: null,
        fechaJustificacion: null,
        notas: "Falta el presupuesto del instalador y el certificado de estar al corriente con Hacienda.",
        ...base,
      },
      {
        id: 2,
        convocatoriaId: 990003,
        estado: "concedida",
        importeSolicitado: 80_000,
        importeConcedido: 62_500,
        fechaPresentacion: enDias(-90),
        fechaJustificacion: enDias(40),
        notas: "Resolución favorable. Guardar facturas y justificantes de pago de la fresadora.",
        ...base,
      },
      {
        id: 3,
        convocatoriaId: 990001,
        estado: "interesa",
        importeSolicitado: null,
        importeConcedido: null,
        fechaPresentacion: null,
        fechaJustificacion: null,
        notas: "",
        ...base,
      },
    ],
  };
}

function loadState(): DemoState {
  try {
    const raw = sessionStorage.getItem(STATE_KEY);
    if (raw) return JSON.parse(raw) as DemoState;
  } catch {}
  const s = initialState();
  saveState(s);
  return s;
}

function saveState(s: DemoState): void {
  sessionStorage.setItem(STATE_KEY, JSON.stringify(s));
}

function conConvocatoria(s: Omit<Seguimiento, "convocatoria">): Seguimiento {
  const c = demoSubvencion(s.convocatoriaId);
  return {
    ...s,
    convocatoria: c && {
      numeroConvocatoria: c.numeroConvocatoria,
      descripcion: c.descripcion,
      nivel1: c.nivel1,
      nivel2: c.nivel2,
      fechaFinSolicitud: c.fechaFinSolicitud,
      textFin: c.textFin,
      presupuestoTotal: c.presupuestoTotal,
    },
  };
}

const MOTIVOS: Record<number, string[]> = {
  990001: ["Castilla-La Mancha", "Digitalización"],
  990002: ["Ámbito estatal", "Eficiencia energética y renovables"],
  990004: ["Tu municipio", "Formación"],
  990005: ["Castilla-La Mancha", "Eficiencia energética y renovables", "Industria y manufactura"],
};

function sugerencias(state: DemoState): Sugerencia[] {
  const seguidas = new Set(state.seguimientos.map((s) => s.convocatoriaId));
  return DEMO_CONVOCATORIAS.filter((c) => c.abierto && !seguidas.has(c.id) && MOTIVOS[c.id])
    .map((c) => ({
      id: c.id,
      numeroConvocatoria: c.numeroConvocatoria,
      descripcion: c.descripcion,
      nivel1: c.nivel1,
      nivel2: c.nivel2,
      fechaFinSolicitud: c.fechaFinSolicitud,
      presupuestoTotal: c.presupuestoTotal,
      tipoConvocatoria: c.tipoConvocatoria,
      puntuacion: MOTIVOS[c.id].length,
      motivos: MOTIVOS[c.id],
    }))
    .sort((a, b) => b.puntuacion - a.puntuacion);
}

// ── API simulada ────────────────────────────────────────────────────────────

const DEMO_PREFIXES = ["/api/auth/", "/api/empresa", "/api/seguimientos"];

export function isDemoApi(url: string): boolean {
  return DEMO_PREFIXES.some((p) => url.startsWith(p));
}

export class DemoApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Responde en el navegador a las rutas de cuenta, empresa y seguimiento. */
export async function demoApi(url: string, init?: RequestInit): Promise<unknown> {
  const method = (init?.method ?? "GET").toUpperCase();
  const body = init?.body ? JSON.parse(String(init.body)) : {};
  const state = loadState();
  const path = url.split("?")[0];

  if (path === "/api/auth/me") {
    return {
      user: { id: 1, email: "demo@ejemplo.test" },
      empresa: { id: state.empresa.id, razonSocial: state.empresa.razonSocial },
    };
  }
  if (path.startsWith("/api/auth/")) return { ok: true }; // login/registro/logout: no aplican

  if (path === "/api/empresa") {
    if (method === "PUT") {
      state.empresa = { ...state.empresa, ...body, id: state.empresa.id };
      saveState(state);
    }
    return { empresa: state.empresa };
  }
  if (path === "/api/empresa/sugerencias") return { sugerencias: sugerencias(state) };

  if (path === "/api/seguimientos") {
    if (method !== "POST") return { seguimientos: state.seguimientos.map(conConvocatoria) };
    const convocatoriaId = Number(body.convocatoriaId);
    let s = state.seguimientos.find((x) => x.convocatoriaId === convocatoriaId);
    if (!s) {
      const ahora = new Date().toISOString();
      s = {
        id: state.nextId++,
        convocatoriaId,
        estado: "interesa",
        importeSolicitado: null,
        importeConcedido: null,
        fechaPresentacion: null,
        fechaJustificacion: null,
        notas: "",
        createdAt: ahora,
        updatedAt: ahora,
      };
      state.seguimientos.unshift(s);
      saveState(state);
    }
    return { seguimiento: conConvocatoria(s) };
  }

  const m = path.match(/^\/api\/seguimientos\/(\d+)$/);
  if (m) {
    const i = state.seguimientos.findIndex((x) => x.id === Number(m[1]));
    if (i < 0) throw new DemoApiError("Seguimiento no encontrado", 404);
    if (method === "DELETE") {
      state.seguimientos.splice(i, 1);
      saveState(state);
      return { ok: true };
    }
    if (method === "PATCH") {
      const num = (v: unknown) => (v === "" || v === null || v === undefined ? null : Number(v));
      const fecha = (v: unknown) => (typeof v === "string" && v ? v : null);
      const next = { ...state.seguimientos[i], updatedAt: new Date().toISOString() };
      if ("estado" in body) next.estado = body.estado;
      if ("importeSolicitado" in body) next.importeSolicitado = num(body.importeSolicitado);
      if ("importeConcedido" in body) next.importeConcedido = num(body.importeConcedido);
      if ("fechaPresentacion" in body) next.fechaPresentacion = fecha(body.fechaPresentacion);
      if ("fechaJustificacion" in body) next.fechaJustificacion = fecha(body.fechaJustificacion);
      if ("notas" in body) next.notas = String(body.notas ?? "");
      state.seguimientos[i] = next;
      saveState(state);
      return { seguimiento: conConvocatoria(next) };
    }
    return { seguimiento: conConvocatoria(state.seguimientos[i]) };
  }
  throw new DemoApiError("Esta acción no está disponible en la demo", 404);
}

// `?demo=1` activa la demo al cargar, antes de que ningún componente pida la
// sesión (va al final del módulo para que los datos de arriba ya existan).
if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("demo") === "1") {
  try {
    if (!isDemo()) {
      sessionStorage.setItem(FLAG_KEY, "1");
      saveState(initialState());
    }
  } catch {}
}
