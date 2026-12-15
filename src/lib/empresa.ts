// Tipos y catálogos del perfil de empresa y del seguimiento.
// Se usa tanto en cliente como en servidor: no importar nada de Node aquí.

export interface EmpresaPerfil {
  razonSocial: string;
  cif: string;
  formaJuridica: string;
  tamano: string;
  empleados: number | null;
  facturacion: number | null;
  anioConstitucion: number | null;
  sector: string;
  cnae: string;
  comunidadAutonoma: string;
  provincia: string;
  municipio: string;
  actividad: string;
  intereses: string[];
  palabrasClave: string;
  personaContacto: string;
  telefono: string;
}

export const EMPTY_PERFIL: EmpresaPerfil = {
  razonSocial: "",
  cif: "",
  formaJuridica: "",
  tamano: "",
  empleados: null,
  facturacion: null,
  anioConstitucion: null,
  sector: "",
  cnae: "",
  comunidadAutonoma: "",
  provincia: "",
  municipio: "",
  actividad: "",
  intereses: [],
  palabrasClave: "",
  personaContacto: "",
  telefono: "",
};

export const FORMAS_JURIDICAS = [
  "Autónomo",
  "Sociedad Limitada (SL)",
  "Sociedad Anónima (SA)",
  "Sociedad Laboral",
  "Cooperativa",
  "Comunidad de bienes",
  "Asociación o fundación",
  "Otra",
];

export const TAMANOS = [
  { value: "micro", label: "Microempresa (menos de 10 empleados)" },
  { value: "pequena", label: "Pequeña (10 a 49 empleados)" },
  { value: "mediana", label: "Mediana (50 a 249 empleados)" },
  { value: "grande", label: "Grande (250 o más empleados)" },
];

/** Sector → términos que suelen aparecer en las convocatorias de ese sector. */
export const SECTORES: { value: string; terminos: string[] }[] = [
  { value: "Agricultura, ganadería y pesca", terminos: ["agric", "agrari", "ganad", "pesca", "pesquer", "acuicult", "forestal", "rural", "feader"] },
  { value: "Industria y manufactura", terminos: ["industri", "manufactur", "fabrica", "maquinaria", "producti"] },
  { value: "Agroalimentario", terminos: ["agroaliment", "alimentari", "aliment", "transformacion"] },
  { value: "Energía y medio ambiente", terminos: ["energ", "renovable", "autoconsumo", "fotovolta", "medio ambiente", "residuo", "biometano", "hidrogeno"] },
  { value: "Construcción e inmobiliario", terminos: ["construcc", "edifica", "rehabilita", "vivienda"] },
  { value: "Comercio", terminos: ["comercio", "comercial", "minorista", "establecimiento"] },
  { value: "Hostelería y turismo", terminos: ["turis", "hosteler", "alojamiento", "restaura"] },
  { value: "Transporte y logística", terminos: ["transporte", "logistic", "movilidad", "vehiculo"] },
  { value: "Tecnología y telecomunicaciones", terminos: ["tecnolog", "digital", "software", "telecomunica", "tic"] },
  { value: "Servicios profesionales", terminos: ["servicios", "consultor", "profesional"] },
  { value: "Salud y servicios sociales", terminos: ["salud", "sanitari", "social", "dependencia", "sociosanitari"] },
  { value: "Educación y formación", terminos: ["formacion", "educa", "capacita"] },
  { value: "Cultura, ocio y deporte", terminos: ["cultur", "audiovisual", "artes", "deport", "editorial"] },
  { value: "Otro", terminos: [] },
];

/** Áreas de interés → términos de búsqueda en el título de la convocatoria. */
export const INTERESES: { value: string; label: string; terminos: string[] }[] = [
  { value: "digitalizacion", label: "Digitalización", terminos: ["digital", "kit digital", "comercio electronico", "ciberseguridad", "tic"] },
  { value: "idi", label: "I+D+i e innovación", terminos: ["investigacion", "innovacion", "i+d", "desarrollo tecnologico", "idi"] },
  { value: "energia", label: "Eficiencia energética y renovables", terminos: ["eficiencia energetica", "renovable", "autoconsumo", "fotovolta", "energ"] },
  { value: "sostenibilidad", label: "Sostenibilidad y economía circular", terminos: ["sostenib", "economia circular", "residuo", "descarboniza", "medioambient"] },
  { value: "empleo", label: "Contratación y empleo", terminos: ["contratacion", "empleo", "contrato", "inserción", "insercion", "trabajador"] },
  { value: "formacion", label: "Formación", terminos: ["formacion", "capacitacion", "cualificacion"] },
  { value: "inversion", label: "Inversión productiva y maquinaria", terminos: ["inversion", "maquinaria", "equipamiento", "modernizacion", "activos"] },
  { value: "internacionalizacion", label: "Internacionalización y exportación", terminos: ["internacionaliza", "exporta", "ferias", "mercados exteriores"] },
  { value: "emprendimiento", label: "Emprendimiento y creación de empresas", terminos: ["emprend", "creacion de empresas", "autoempleo", "start", "nuevas empresas"] },
  { value: "comercio_local", label: "Comercio local y hostelería", terminos: ["comercio", "hosteler", "establecimientos", "bonos consumo"] },
  { value: "turismo", label: "Turismo", terminos: ["turis"] },
  { value: "movilidad", label: "Movilidad y vehículo eléctrico", terminos: ["movilidad", "vehiculo electrico", "moves", "recarga"] },
  { value: "igualdad", label: "Igualdad y conciliación", terminos: ["igualdad", "conciliacion", "mujer"] },
  { value: "financiacion", label: "Financiación y liquidez", terminos: ["prestamo", "financiacion", "liquidez", "aval"] },
];

/** Comunidad autónoma → nombre del órgano en la BDNS y provincias. */
export const COMUNIDADES: { value: string; bdns: string; provincias: string[] }[] = [
  { value: "Andalucía", bdns: "ANDALUCÍA", provincias: ["Almería", "Cádiz", "Córdoba", "Granada", "Huelva", "Jaén", "Málaga", "Sevilla"] },
  { value: "Aragón", bdns: "ARAGÓN", provincias: ["Huesca", "Teruel", "Zaragoza"] },
  { value: "Asturias", bdns: "PRINCIPADO DE ASTURIAS", provincias: ["Asturias"] },
  { value: "Canarias", bdns: "CANARIAS", provincias: ["Las Palmas", "Santa Cruz de Tenerife"] },
  { value: "Cantabria", bdns: "CANTABRIA", provincias: ["Cantabria"] },
  { value: "Castilla y León", bdns: "CASTILLA Y LEÓN", provincias: ["Ávila", "Burgos", "León", "Palencia", "Salamanca", "Segovia", "Soria", "Valladolid", "Zamora"] },
  { value: "Castilla-La Mancha", bdns: "CASTILLA-LA MANCHA", provincias: ["Albacete", "Ciudad Real", "Cuenca", "Guadalajara", "Toledo"] },
  { value: "Cataluña", bdns: "CATALUÑA", provincias: ["Barcelona", "Girona", "Lleida", "Tarragona"] },
  { value: "Ceuta", bdns: "CIUDAD AUTÓNOMA DE CEUTA", provincias: ["Ceuta"] },
  { value: "Comunitat Valenciana", bdns: "COMUNITAT VALENCIANA", provincias: ["Alicante", "Castellón", "Valencia"] },
  { value: "Extremadura", bdns: "EXTREMADURA", provincias: ["Badajoz", "Cáceres"] },
  { value: "Galicia", bdns: "GALICIA", provincias: ["A Coruña", "Lugo", "Ourense", "Pontevedra"] },
  { value: "Illes Balears", bdns: "ILLES BALEARS", provincias: ["Illes Balears"] },
  { value: "La Rioja", bdns: "LA RIOJA", provincias: ["La Rioja"] },
  { value: "Madrid", bdns: "COMUNIDAD DE MADRID", provincias: ["Madrid"] },
  { value: "Melilla", bdns: "CIUDAD AUTÓNOMA DE MELILLA", provincias: ["Melilla"] },
  { value: "Murcia", bdns: "REGIÓN DE MURCIA", provincias: ["Murcia"] },
  { value: "Navarra", bdns: "COMUNIDAD FORAL DE NAVARRA", provincias: ["Navarra"] },
  { value: "País Vasco", bdns: "PAÍS VASCO", provincias: ["Álava", "Bizkaia", "Gipuzkoa"] },
];

// ── Seguimiento ─────────────────────────────────────────────────────────────

export const ESTADOS = [
  { value: "interesa", label: "Interesa", color: "bg-slate-700 text-slate-200" },
  { value: "preparando", label: "Preparando solicitud", color: "bg-blue-500/20 text-blue-300" },
  { value: "presentada", label: "Presentada", color: "bg-violet-500/20 text-violet-300" },
  { value: "concedida", label: "Concedida", color: "bg-emerald-500/20 text-emerald-300" },
  { value: "denegada", label: "Denegada", color: "bg-red-500/20 text-red-300" },
  { value: "justificada", label: "Justificada", color: "bg-teal-500/20 text-teal-300" },
  { value: "descartada", label: "Descartada", color: "bg-slate-800 text-slate-500" },
] as const;

export type EstadoSeguimiento = (typeof ESTADOS)[number]["value"];

export interface Seguimiento {
  id: number;
  convocatoriaId: number;
  estado: EstadoSeguimiento;
  importeSolicitado: number | null;
  importeConcedido: number | null;
  fechaPresentacion: string | null;
  fechaJustificacion: string | null;
  notas: string;
  createdAt: string;
  updatedAt: string;
  // Datos de la convocatoria (de bdns.db)
  convocatoria: {
    numeroConvocatoria: string;
    descripcion: string;
    nivel1: string;
    nivel2: string;
    fechaFinSolicitud: string | null;
    textFin: string | null;
    presupuestoTotal: number | null;
  } | null;
}

export interface Sugerencia {
  id: number;
  numeroConvocatoria: string;
  descripcion: string;
  nivel1: string;
  nivel2: string;
  fechaFinSolicitud: string | null;
  presupuestoTotal: number | null;
  tipoConvocatoria: string | null;
  puntuacion: number;
  motivos: string[];
}

/** Quita tildes y pasa a minúsculas para comparar textos. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
