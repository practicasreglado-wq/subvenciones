"use client";

// Tour guiado: recorre las secciones de la app sobre los datos de ejemplo del
// modo demo (src/lib/demo.ts). Se puede saltar en cualquier momento y retomar
// después desde el mismo paso; funciona igual en móvil (la tarjeta se ancla
// abajo o arriba de la pantalla).
//
// Cada paso sale en un globo con flecha hacia el elemento, que late y lleva
// una baliza. Con la demo activa y el tour cerrado quedan pistas «?» sobre los
// elementos explicados: al pulsarlas se abre el mismo texto en un globo.

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, FlaskConical, Lightbulb, X } from "lucide-react";
import { DEMO_EVENT, enterDemo, exitDemo, isDemo } from "@/lib/demo";
import { TOUR_STEPS } from "./steps";

const PROGRESS_KEY = "reglado_tour";
const PISTAS_KEY = "reglado_tour_pistas";
export const TOUR_TAB_EVENT = "reglado-tour-tab";

interface Progress {
  step: number;
  status: "active" | "paused";
}

interface TourContextValue {
  start: () => void;
  active: boolean;
}

const TourContext = createContext<TourContextValue>({ start: () => {}, active: false });

export function useTour() {
  return useContext(TourContext);
}

function readProgress(): Progress | null {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as Progress) : null;
  } catch {
    return null;
  }
}

function writeProgress(p: Progress | null) {
  if (p) localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  else localStorage.removeItem(PROGRESS_KEY);
}

/** Sale de la demo y recarga la portada para que toda la app vuelva a los datos reales. */
function salirDeLaDemo() {
  exitDemo();
  window.location.assign("/");
}

export default function TourProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);
  /** Paso donde se dejó el tour la última vez (para «Retomar»). */
  const [saved, setSaved] = useState<number | null>(null);
  const [demo, setDemo] = useState(false);
  const [pistas, setPistas] = useState(true);

  // Estado inicial: `?demo=1`, tour en curso tras recargar o tour pausado.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") === "1") enterDemo();
    setDemo(isDemo());
    setPistas(sessionStorage.getItem(PISTAS_KEY) !== "off");
    const p = readProgress();
    if (p?.status === "active" && isDemo()) {
      setStep(p.step);
      setActive(true);
    } else if (p) {
      setSaved(p.step);
    }
    const onDemo = () => setDemo(isDemo());
    window.addEventListener(DEMO_EVENT, onDemo);
    return () => window.removeEventListener(DEMO_EVENT, onDemo);
  }, []);

  const goTo = useCallback((n: number) => {
    setStep(n);
    writeProgress({ step: n, status: "active" });
  }, []);

  const start = useCallback(() => {
    enterDemo();
    setSaved(readProgress()?.step ?? null);
    setActive(true);
    goTo(0);
  }, [goTo]);

  const resume = useCallback(() => {
    const n = saved ?? 0;
    enterDemo();
    setActive(true);
    goTo(n);
  }, [saved, goTo]);

  /** Cierra el tour guardando el paso para poder retomarlo. */
  const skip = useCallback(() => {
    // En la bienvenida se conserva el avance anterior; en el último paso no hay nada que retomar.
    const n = step === 0 ? saved : step < TOUR_STEPS.length - 1 ? step : null;
    setActive(false);
    setSaved(n);
    writeProgress(n === null ? null : { step: n, status: "paused" });
  }, [step, saved]);

  const finish = useCallback((salirDeDemo: boolean) => {
    setActive(false);
    setSaved(null);
    writeProgress(null);
    if (salirDeDemo) salirDeLaDemo();
  }, []);

  const openStep = useCallback(
    (n: number) => {
      enterDemo();
      setActive(true);
      goTo(n);
    },
    [goTo],
  );

  const togglePistas = useCallback(() => {
    setPistas((v) => {
      if (v) sessionStorage.setItem(PISTAS_KEY, "off");
      else sessionStorage.removeItem(PISTAS_KEY);
      return !v;
    });
  }, []);

  const leaveDemo = useCallback(() => {
    writeProgress(null);
    salirDeLaDemo();
  }, []);

  return (
    <TourContext.Provider value={{ start, active }}>
      {children}
      {active && (
        <TourOverlay
          step={step}
          pathname={pathname}
          resumeStep={step === 0 && saved && saved > 0 ? saved : null}
          onNavigate={(path) => router.push(path)}
          onNext={() => (step < TOUR_STEPS.length - 1 ? goTo(step + 1) : finish(false))}
          onPrev={() => step > 0 && goTo(step - 1)}
          onResume={resume}
          onSkip={skip}
          onFinish={finish}
        />
      )}
      {!active && demo && (
        <DemoBanner
          canResume={saved !== null}
          pistas={pistas}
          onResume={resume}
          onTogglePistas={togglePistas}
          onExit={leaveDemo}
        />
      )}
      {!active && demo && pistas && <DemoHints pathname={pathname} onOpenStep={openStep} />}
    </TourContext.Provider>
  );
}

// ── Barra del modo demo ─────────────────────────────────────────────────────

function DemoBanner({
  canResume,
  pistas,
  onResume,
  onTogglePistas,
  onExit,
}: {
  canResume: boolean;
  pistas: boolean;
  onResume: () => void;
  onTogglePistas: () => void;
  onExit: () => void;
}) {
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-3 z-[90] flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-amber-500/40 bg-slate-900/95 px-4 py-3 text-sm shadow-2xl backdrop-blur sm:inset-x-auto sm:left-4"
    >
      <span className="flex items-center gap-2 text-amber-300">
        <FlaskConical className="h-4 w-4 shrink-0" />
        Modo demo: datos de ejemplo, no se guarda nada
      </span>
      <span className="flex gap-2">
        {canResume && (
          <button onClick={onResume} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500">
            Retomar tour
          </button>
        )}
        <button
          onClick={onTogglePistas}
          aria-pressed={pistas}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
        >
          {pistas ? "Ocultar pistas ?" : "Mostrar pistas ?"}
        </button>
        <button onClick={onExit} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:text-white">
          Salir de la demo
        </button>
      </span>
    </div>
  );
}

// ── Superposición del paso actual ───────────────────────────────────────────

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 6;

function TourOverlay({
  step,
  pathname,
  resumeStep,
  onNavigate,
  onNext,
  onPrev,
  onResume,
  onSkip,
  onFinish,
}: {
  step: number;
  pathname: string;
  resumeStep: number | null;
  onNavigate: (path: string) => void;
  onNext: () => void;
  onPrev: () => void;
  onResume: () => void;
  onSkip: () => void;
  onFinish: (salirDeDemo: boolean) => void;
}) {
  const current = TOUR_STEPS[step];
  const total = TOUR_STEPS.length;
  const isLast = step === total - 1;
  const [target, setTarget] = useState<Element | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [ready, setReady] = useState(false);
  const [viewport, setViewport] = useState({ w: 1024, h: 768 });
  const cardRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);

  // 1) Ir a la página del paso; 2) abrir la pestaña; 3) esperar al elemento.
  useEffect(() => {
    setReady(false);
    setTarget(null);
    setRect(null);
    if (pathname !== current.path) {
      onNavigate(current.path);
      return;
    }
    if (!current.target) {
      setReady(true);
      return;
    }
    let cancelled = false;
    const t0 = Date.now();
    const buscar = () => {
      if (cancelled) return;
      if (current.tab) window.dispatchEvent(new CustomEvent(TOUR_TAB_EVENT, { detail: current.tab }));
      const el = document.querySelector(`[data-tour="${current.target}"]`);
      const visible = el && (el as HTMLElement).getClientRects().length > 0;
      if (visible) {
        if (window.innerWidth < 640) {
          // En móvil el elemento sube arriba (bajo la barra fija) y la tarjeta va abajo.
          const y = el.getBoundingClientRect().top + window.scrollY - 76;
          window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
        } else {
          // Si el elemento y la tarjeta caben juntos, se deja sitio debajo para la tarjeta.
          const r = el.getBoundingClientRect();
          const H = cardRef.current?.offsetHeight ?? 260;
          if (r.height + H + 50 < window.innerHeight) {
            const hueco = Math.max(12, (window.innerHeight - r.height - H - 50) / 2);
            window.scrollTo({ top: Math.max(0, r.top + window.scrollY - hueco), behavior: "smooth" });
          } else {
            el.scrollIntoView({ block: "center", behavior: "smooth" });
          }
        }
        setTarget(el);
        // Dejar que termine el scroll antes de mostrar la tarjeta junto al elemento.
        setTimeout(() => !cancelled && setReady(true), 350);
      } else if (Date.now() - t0 > 6000) {
        setReady(true); // No ha aparecido (p. ej. sin datos): tarjeta centrada.
      } else {
        setTimeout(buscar, 150);
      }
    };
    buscar();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, pathname]);

  // Seguir la posición del elemento (scroll, cambios de tamaño, carga de datos).
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      setViewport((v) => (v.w === window.innerWidth && v.h === window.innerHeight ? v : { w: window.innerWidth, h: window.innerHeight }));
      if (target) {
        const r = target.getBoundingClientRect();
        setRect((prev) =>
          prev && prev.top === r.top && prev.left === r.left && prev.width === r.width && prev.height === r.height
            ? prev
            : { top: r.top, left: r.left, width: r.width, height: r.height },
        );
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [target]);

  // Teclado: Esc salta, flechas avanzan/retroceden.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSkip();
      else if (e.key === "ArrowRight") onNext();
      else if (e.key === "ArrowLeft") onPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNext, onPrev, onSkip]);

  useEffect(() => {
    if (ready) primaryRef.current?.focus({ preventScroll: true });
  }, [ready, step]);

  const mobile = viewport.w < 640;
  const { style: cardStyle, arrow } = cardPosition(rect, viewport, mobile, cardRef.current?.offsetHeight ?? 240);

  return (
    <div className="fixed inset-0 z-[100]" aria-live="polite">
      {/* Capa que bloquea clics mientras dura el tour */}
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />

      {rect && ready ? (
        <Spotlight rect={rect} vp={viewport} />
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-slate-950/70" />
      )}

      <div
        key={ready ? `paso-${step}` : "cargando"}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        className={`fixed w-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:w-[380px] ${
          ready ? "tour-pop opacity-100" : "opacity-0"
        }`}
        style={cardStyle}
      >
        {ready && arrow && <Flecha arrow={arrow} />}
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-emerald-400">
            Paso {step + 1} de {total}
          </span>
          <button onClick={onSkip} className="rounded-md p-1 text-slate-500 hover:text-white" aria-label="Saltar el tour">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mb-3 h-1 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${((step + 1) / total) * 100}%` }} />
        </div>
        <h2 id="tour-title" className="mb-2 text-base font-semibold text-white">
          {current.title}
        </h2>
        <p className="mb-4 text-sm leading-relaxed text-slate-300">{current.body}</p>
        {current.consejo && <Consejo texto={current.consejo} />}

        {isLast ? (
          <div className="flex flex-wrap justify-end gap-2">
            <button onClick={() => onFinish(false)} className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:text-white">
              Seguir en la demo
            </button>
            <button
              ref={primaryRef}
              onClick={() => onFinish(true)}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
            >
              Salir de la demo
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button onClick={onSkip} className="text-sm text-slate-500 hover:text-white">
              Saltar tour
            </button>
            <div className="flex gap-2">
              {resumeStep !== null && (
                <button onClick={onResume} className="rounded-lg border border-emerald-600/60 px-3 py-2 text-sm text-emerald-300 hover:bg-emerald-500/10">
                  Retomar en el paso {resumeStep + 1}
                </button>
              )}
              {step > 0 && (
                <button
                  onClick={onPrev}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Anterior
                </button>
              )}
              <button
                ref={primaryRef}
                onClick={onNext}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
              >
                {step === 0 ? "Empezar" : "Siguiente"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Oscurece todo menos el elemento resaltado (cuatro paneles + un marco). */
function Spotlight({ rect, vp }: { rect: Rect; vp: { w: number; h: number } }) {
  const top = Math.max(0, rect.top - PAD);
  const left = Math.max(0, rect.left - PAD);
  const right = Math.min(vp.w, rect.left + rect.width + PAD);
  const bottom = Math.min(vp.h, rect.top + rect.height + PAD);
  const dim = "pointer-events-none fixed bg-slate-950/75";
  return (
    <>
      <div className={dim} style={{ top: 0, left: 0, right: 0, height: top }} />
      <div className={dim} style={{ top: bottom, left: 0, right: 0, bottom: 0 }} />
      <div className={dim} style={{ top, left: 0, width: left, height: bottom - top }} />
      <div className={dim} style={{ top, left: right, right: 0, height: bottom - top }} />
      <div
        className="tour-latido pointer-events-none fixed rounded-lg border-2 border-emerald-400"
        style={{ top, left, width: right - left, height: bottom - top }}
      />
      {/* Baliza que late en la esquina del elemento */}
      <span
        className="tour-onda pointer-events-none fixed -ml-[9px] -mt-[9px] h-[18px] w-[18px] rounded-full border-[3px] border-white bg-emerald-400 shadow"
        style={{ left: right - 2, top: top + 2 }}
      />
    </>
  );
}

type Arrow = { side: "arriba" | "abajo"; x: number };

/** Coloca la tarjeta junto al elemento resaltado sin salirse de la pantalla, con su flecha. */
function cardPosition(
  rect: Rect | null,
  vp: { w: number; h: number },
  mobile: boolean,
  cardH: number,
): { style: React.CSSProperties; arrow: Arrow | null } {
  const M = 12;
  const cx = rect ? rect.left + rect.width / 2 : 0;
  const bottomOf = rect ? rect.top + rect.height : 0;
  const clampX = (x: number, w: number) => Math.min(Math.max(20, x), w - 20);
  if (mobile) {
    // En móvil la tarjeta ocupa el ancho; va abajo si el elemento empieza en la mitad de arriba.
    const W = vp.w - 2 * M;
    const abajo = !rect || rect.top < vp.h / 2;
    if (abajo) {
      const libre = rect && bottomOf + PAD < vp.h - M - cardH - 10;
      return { style: { left: M, right: M, bottom: M }, arrow: libre ? { side: "arriba", x: clampX(cx - M, W) } : null };
    }
    const libre = rect && rect.top - PAD > M + cardH + 10;
    return { style: { left: M, right: M, top: M }, arrow: libre ? { side: "abajo", x: clampX(cx - M, W) } : null };
  }
  if (!rect) return { style: { left: "50%", top: "50%", transform: "translate(-50%, -50%)" }, arrow: null };
  const W = 380;
  const left = Math.min(Math.max(M, cx - W / 2), vp.w - W - M);
  const arrowX = clampX(cx - left, W);
  const debajo = bottomOf + PAD + M + 4;
  if (debajo + cardH < vp.h - M) return { style: { left, top: debajo }, arrow: { side: "arriba", x: arrowX } };
  const encima = rect.top - PAD - M - 4 - cardH;
  if (encima > M) return { style: { left, top: encima }, arrow: { side: "abajo", x: arrowX } };
  // No cabe ni encima ni debajo: al borde con más sitio, tapando lo mínimo.
  return vp.h - bottomOf >= rect.top
    ? { style: { left, top: vp.h - M - cardH }, arrow: { side: "arriba", x: arrowX } }
    : { style: { left, top: M }, arrow: { side: "abajo", x: arrowX } };
}

function Flecha({ arrow }: { arrow: Arrow }) {
  return <span aria-hidden className={`tour-flecha tour-flecha-${arrow.side}`} style={{ left: arrow.x }} />;
}

function Consejo({ texto }: { texto: string }) {
  return (
    <div className="mb-4 flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden />
      <span>
        <b className="text-amber-300">Pruébalo: </b>
        {texto}
      </span>
    </div>
  );
}

// ── Pistas «?» de la demo ───────────────────────────────────────────────────

interface Marca {
  i: number;
  x: number;
  y: number;
}

/** Rectángulo visible del elemento, o null si está oculto, fuera de pantalla o tapado. */
function visibleRect(el: Element) {
  if (!el.getClientRects().length) return null;
  const r = el.getBoundingClientRect();
  const x0 = Math.max(0, r.left);
  const x1 = Math.min(window.innerWidth, r.right);
  const y0 = Math.max(0, r.top);
  const y1 = Math.min(window.innerHeight, r.bottom);
  if (x1 - x0 < 8 || y1 - y0 < 8) return null;
  const enc = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2);
  if (!enc || !(el === enc || el.contains(enc) || enc.contains(el))) return null;
  return { left: x0, right: x1, top: y0, bottom: y1 };
}

function calcularMarcas(pathname: string): Marca[] {
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const usados: Element[] = [];
  const puestos: Marca[] = [];
  TOUR_STEPS.forEach((s, i) => {
    if (!s.target || s.path !== pathname) return;
    const el = document.querySelector(`[data-tour="${s.target}"]`);
    if (!el || usados.includes(el)) return;
    const r = visibleRect(el);
    if (!r) return;
    usados.push(el);
    // En elementos pequeños va como insignia sobre la esquina, sin taparlos;
    // en los grandes, dentro de su esquina superior derecha.
    const peq = r.right - r.left < 90 || r.bottom - r.top < 44;
    let x = peq ? r.right : r.right - 4;
    let y = peq ? r.top : r.top + 4;
    if (x > vw - 16) x = vw - 16;
    x = Math.max(16, x);
    y = Math.max(16, y);
    for (let k = 0; k < puestos.length; k++) {
      if (Math.abs(puestos[k].x - x) < 28 && Math.abs(puestos[k].y - y) < 28) {
        x -= 30;
        k = -1;
      }
    }
    puestos.push({ i, x: Math.round(x), y: Math.round(y) });
  });
  return puestos;
}

function DemoHints({ pathname, onOpenStep }: { pathname: string; onOpenStep: (n: number) => void }) {
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [abierta, setAbierta] = useState<number | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; arrow: Arrow } | null>(null);
  const globoRef = useRef<HTMLDivElement>(null);

  // Recolocar las pistas al hacer scroll, al cambiar el tamaño o al cargar datos.
  useEffect(() => {
    setAbierta(null);
    let raf = 0;
    const actualizar = () => {
      const nuevas = calcularMarcas(pathname);
      setMarcas((prev) => (JSON.stringify(prev) === JSON.stringify(nuevas) ? prev : nuevas));
    };
    const programar = () => {
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; actualizar(); });
    };
    actualizar();
    const t = setInterval(actualizar, 400);
    window.addEventListener("scroll", programar, true);
    window.addEventListener("resize", programar);
    return () => {
      clearInterval(t);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", programar, true);
      window.removeEventListener("resize", programar);
    };
  }, [pathname]);

  const marca = marcas.find((m) => m.i === abierta) ?? null;

  // Cerrar el globo al pulsar fuera o con Esc.
  useEffect(() => {
    if (abierta === null) return;
    const fuera = (e: PointerEvent) => {
      const t = e.target as Element;
      if (globoRef.current?.contains(t) || t.closest?.("[data-tour-pista]")) return;
      setAbierta(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierta(null);
    document.addEventListener("pointerdown", fuera, true);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fuera, true);
      window.removeEventListener("keydown", esc);
    };
  }, [abierta]);

  // Colocar el globo bajo la pista (o encima si no cabe), con la flecha hacia ella.
  useLayoutEffect(() => {
    const g = globoRef.current;
    if (!marca || !g) {
      setPos(null);
      return;
    }
    const M = 12;
    const W = g.offsetWidth;
    const H = g.offsetHeight;
    const left = Math.min(Math.max(M, marca.x - W / 2), window.innerWidth - W - M);
    const abajo = marca.y + 22 + H < window.innerHeight - M || marca.y - 22 - H < M;
    const x = Math.min(Math.max(20, marca.x - left), W - 20);
    const top = Math.min(Math.max(M, abajo ? marca.y + 22 : marca.y - 22 - H), window.innerHeight - H - M);
    setPos({ left, top, arrow: { side: abajo ? "arriba" : "abajo", x } });
  }, [marca?.x, marca?.y, abierta]); // eslint-disable-line react-hooks/exhaustive-deps

  const paso = marca ? TOUR_STEPS[marca.i] : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[85]">
      {marcas.map((m) => (
        <button
          key={m.i}
          data-tour-pista
          onClick={() => setAbierta((a) => (a === m.i ? null : m.i))}
          aria-label={`Qué es: ${TOUR_STEPS[m.i].title}`}
          aria-expanded={abierta === m.i}
          title={TOUR_STEPS[m.i].title}
          className={`pointer-events-auto fixed -ml-3 -mt-3 h-6 w-6 rounded-full border-2 border-white text-[13px] font-bold leading-5 text-white shadow-lg [--tour-onda:1.8] tour-onda ${
            abierta === m.i ? "bg-slate-900" : "bg-emerald-600 hover:bg-slate-900"
          }`}
          style={{ left: m.x, top: m.y }}
        >
          ?
        </button>
      ))}
      {paso && marca && (
        <div
          key={marca.i}
          ref={globoRef}
          role="dialog"
          aria-labelledby="tour-pista-titulo"
          className="tour-pop pointer-events-auto fixed w-[300px] max-w-[calc(100vw-24px)] rounded-xl border border-slate-700 bg-slate-900 p-4 text-left shadow-2xl"
          style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: "hidden" }}
        >
          {pos && <Flecha arrow={pos.arrow} />}
          <h2 id="tour-pista-titulo" className="mb-1 text-sm font-semibold text-white">
            {paso.title}
          </h2>
          <p className="mb-3 text-sm leading-relaxed text-slate-300">{paso.body}</p>
          {paso.consejo && <Consejo texto={paso.consejo} />}
          <div className="flex items-center justify-between gap-2">
            <button onClick={() => setAbierta(null)} className="text-sm text-slate-500 hover:text-white">
              Cerrar
            </button>
            <button
              onClick={() => onOpenStep(marca.i)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500"
            >
              Verlo en el tour
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
