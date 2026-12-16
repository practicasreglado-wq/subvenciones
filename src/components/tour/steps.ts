// Pasos del tour guiado. Cada paso se muestra en `path` y resalta el primer
// elemento con `data-tour="<target>"`; sin target, la tarjeta sale centrada.
// En la demo, con el tour cerrado, los pasos con target dejan una pista «?»
// sobre su elemento (solo en su `path`) que abre el mismo texto en un globo.

export interface TourStep {
  path: string;
  target?: string;
  /** Pestaña del panel de empresa que hay que abrir antes de resaltar. */
  tab?: "expedientes" | "sugeridas";
  title: string;
  body: string;
  /** Algo concreto que probar en ese punto; sale en el globo como «Pruébalo». */
  consejo?: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    path: "/",
    title: "Bienvenido a Reglado Subvenciones",
    body:
      "Te enseñamos la aplicación en 15 pasos. Durante el tour trabajas con una empresa de ejemplo, «Talleres Ejemplo del Tajo», y sus expedientes: son datos ficticios que solo existen en este navegador y no se guardan en ningún sitio.",
  },
  {
    path: "/",
    target: "nav-ultimas",
    title: "Últimas convocatorias",
    body:
      "Esta es la portada: las convocatorias más recientes publicadas en la BDNS (Base de Datos Nacional de Subvenciones). Úsala para revisar cada día qué ha salido nuevo.",
  },
  {
    path: "/",
    target: "buscador",
    title: "Buscador",
    body:
      "Escribe palabras del título, del organismo o el número de la convocatoria (por ejemplo «digitalización» o «autoconsumo»). Los resultados se actualizan mientras escribes.",
    consejo: "escribe «digitalización» y mira cómo cambia la lista.",
  },
  {
    path: "/",
    target: "filtros",
    title: "Filtros",
    body:
      "Abre «Filtros» para acotar por nivel (Estado, autonómica, local), comunidad, fechas, presupuesto, tipo de concesión, solo abiertas o solo fondos europeos y PERTE.",
    consejo: "abre «Filtros» y pulsa «Solo abiertas» para quedarte con lo que aún se puede pedir.",
  },
  {
    path: "/",
    target: "tarjeta",
    title: "Cómo leer una convocatoria",
    body:
      "Cada tarjeta indica el nivel administrativo, si está abierta o cerrada, etiquetas como PERTE, EU o MRR, el organismo, la fecha de publicación, el plazo y el presupuesto. El plazo cambia de color: verde con margen, ámbar a menos de 30 días y rojo en la última semana. Al pulsar la tarjeta se abre la ficha oficial en la BDNS.",
  },
  {
    path: "/",
    target: "acciones-tarjeta",
    title: "Guardar y seguir",
    body:
      "La estrella guarda la convocatoria en Favoritos, en este navegador. El marcador de debajo la añade a «Mis expedientes» de tu empresa para seguir su tramitación (pide tener cuenta de empresa).",
    consejo: "pulsa la estrella de una convocatoria y luego entra en «Favoritos».",
  },
  {
    path: "/todas",
    target: "nav-todas",
    title: "Todas las convocatorias",
    body:
      "Aquí está el catálogo completo, no solo lo último. Tiene el mismo buscador y los mismos filtros, así que es el sitio para búsquedas a fondo, por ejemplo todas las ayudas abiertas de tu comunidad.",
  },
  {
    path: "/favoritos",
    target: "favoritos-lista",
    title: "Favoritos",
    body:
      "Las convocatorias que marcas con la estrella quedan aquí para consultarlas luego. En la demo hay dos convocatorias de ejemplo guardadas.",
  },
  {
    path: "/empresa",
    target: "nav-empresa",
    title: "Mi empresa",
    body:
      "Con una cuenta de empresa (botón «Acceso empresas») tienes un panel propio. En la demo ya has entrado como la empresa de ejemplo, sin crear ninguna cuenta.",
  },
  {
    path: "/empresa",
    target: "empresa-kpis",
    title: "Resumen",
    body:
      "De un vistazo: cuántas convocatorias sigues, cuántas siguen activas, cuántas te han concedido y el importe total concedido.",
  },
  {
    path: "/empresa",
    target: "empresa-pestanas",
    tab: "expedientes",
    title: "Expedientes y sugerencias",
    body:
      "El panel tiene dos pestañas: «Mis expedientes», con lo que estás tramitando, y «Sugeridas», con convocatorias abiertas que encajan con tu perfil.",
  },
  {
    path: "/empresa",
    target: "expediente",
    tab: "expedientes",
    title: "Un expediente",
    body:
      "Cada expediente tiene un estado (Interesa, Preparando solicitud, Presentada, Concedida, Denegada, Justificada o Descartada) que cambias en el desplegable. Con la flecha despliegas importes solicitado y concedido, fechas de presentación y de justificación, y notas. Los botones de encima filtran por estado.",
    consejo: "cambia el estado en el desplegable y pulsa la flecha para ver importes y fechas.",
  },
  {
    path: "/empresa",
    target: "sugeridas",
    tab: "sugeridas",
    title: "Sugeridas para tu empresa",
    body:
      "Convocatorias con plazo abierto que coinciden con tu ubicación, sector e intereses. Las etiquetas verdes explican por qué se sugiere cada una. Con «Seguir» pasa a tus expedientes.",
    consejo: "pulsa «Seguir» en una sugerida y vuelve a «Mis expedientes»: ya estará ahí.",
  },
  {
    path: "/empresa/perfil",
    target: "perfil-intereses",
    title: "Perfil de la empresa",
    body:
      "Las sugerencias salen de este perfil: datos, tamaño, sector, ubicación y, sobre todo, los tipos de ayuda que te interesan y tus palabras clave. Cuanto más completo, mejores sugerencias.",
    consejo: "marca o quita un tipo de ayuda; en la demo el cambio solo vive en este navegador.",
  },
  {
    path: "/empresa",
    title: "¡Listo!",
    body:
      "Ya conoces la aplicación. Puedes seguir probando la demo (los cambios no se guardan) o salir y volver a tus datos. El tour sigue disponible en el botón «Ver tour».",
  },
];
