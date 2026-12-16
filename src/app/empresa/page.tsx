"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TrackButton from "@/components/TrackButton";
import { useFavorites } from "@/hooks/useFavorites";
import { TOUR_TAB_EVENT } from "@/components/tour/Tour";
import { apiFetch, useSession } from "@/hooks/useSession";
import { ESTADOS, Seguimiento, Sugerencia } from "@/lib/empresa";
import { buildBDNSUrl, formatDateES, toTitleCase } from "@/lib/utils";

const inputCls =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500";

function euros(n: number | null): string {
  if (n === null) return "—";
  return n.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
}

function diasHasta(fecha: string | null): number | null {
  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return Math.round((new Date(fecha).getTime() - hoy.getTime()) / 86_400_000);
}

function Plazo({ fecha, texto, etiqueta = "Plazo" }: { fecha: string | null; texto?: string | null; etiqueta?: string }) {
  const dias = diasHasta(fecha);
  if (fecha && dias !== null) {
    const color =
      dias < 0 ? "text-slate-500" : dias <= 7 ? "text-red-400 font-semibold" : dias <= 30 ? "text-amber-400" : "text-emerald-400";
    const resto = dias < 0 ? "cerrado" : dias === 0 ? "hoy" : `${dias} días`;
    return (
      <span className={`inline-flex items-center gap-1 ${color}`}>
        <Calendar className="h-3.5 w-3.5" />
        {etiqueta}: {formatDateES(fecha)} ({resto})
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-slate-500">
      <Calendar className="h-3.5 w-3.5" />
      {etiqueta}: {texto ? texto.slice(0, 60) : "sin fecha"}
    </span>
  );
}

function EstadoBadge({ estado }: { estado: string }) {
  const e = ESTADOS.find((x) => x.value === estado) ?? ESTADOS[0];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${e.color}`}>{e.label}</span>;
}

// ── Expediente ──────────────────────────────────────────────────────────────

function ExpedienteCard({
  s,
  onChange,
  onDelete,
  tourAnchor = false,
}: {
  s: Seguimiento;
  tourAnchor?: boolean;
  onChange: (s: Seguimiento) => void;
  onDelete: (id: number) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [form, setForm] = useState({
    importeSolicitado: s.importeSolicitado?.toString() ?? "",
    importeConcedido: s.importeConcedido?.toString() ?? "",
    fechaPresentacion: s.fechaPresentacion ?? "",
    fechaJustificacion: s.fechaJustificacion ?? "",
    notas: s.notas,
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function patch(cambios: Record<string, unknown>) {
    setGuardando(true);
    setError(null);
    try {
      const { seguimiento } = await apiFetch<{ seguimiento: Seguimiento }>(`/api/seguimientos/${s.id}`, {
        method: "PATCH",
        body: JSON.stringify(cambios),
      });
      onChange(seguimiento);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setGuardando(false);
    }
  }

  async function borrar() {
    if (!confirm("¿Quitar esta convocatoria del seguimiento? Se perderán sus notas.")) return;
    try {
      await apiFetch(`/api/seguimientos/${s.id}`, { method: "DELETE" });
      onDelete(s.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  const c = s.convocatoria;

  return (
    <div data-tour={tourAnchor ? "expediente" : undefined} className="rounded-xl border border-slate-800 bg-slate-900/50">
      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <EstadoBadge estado={s.estado} />
            {c && <span className="text-xs text-slate-500">{toTitleCase(c.nivel2)}</span>}
          </div>
          <h3 className="mb-2 text-sm font-medium leading-snug text-white">
            {c ? c.descripcion : `Convocatoria ${s.convocatoriaId} (no disponible)`}
          </h3>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {c && <Plazo fecha={c.fechaFinSolicitud} texto={c.textFin} etiqueta="Solicitud" />}
            {s.fechaJustificacion && <Plazo fecha={s.fechaJustificacion} etiqueta="Justificación" />}
            {s.importeSolicitado !== null && <span className="text-slate-400">Solicitado: {euros(s.importeSolicitado)}</span>}
            {s.importeConcedido !== null && <span className="text-emerald-400">Concedido: {euros(s.importeConcedido)}</span>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <select
            aria-label="Estado del expediente"
            value={s.estado}
            disabled={guardando}
            onChange={(e) => patch({ estado: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white"
          >
            {ESTADOS.map((e) => (
              <option key={e.value} value={e.value}>{e.label}</option>
            ))}
          </select>
          {c && (
            <a
              href={buildBDNSUrl(c.numeroConvocatoria)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg p-2 text-slate-500 hover:text-white"
              aria-label="Ver en la BDNS"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
          <button
            onClick={() => setAbierto((v) => !v)}
            className="rounded-lg p-2 text-slate-500 hover:text-white"
            aria-label={abierto ? "Ocultar detalles" : "Editar detalles"}
          >
            {abierto ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {abierto && (
        <form
          className="grid gap-4 border-t border-slate-800 p-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            patch(form);
          }}
        >
          <label className="block text-sm">
            <span className="mb-1 block text-slate-300">Importe solicitado (€)</span>
            <input type="number" min={0} className={inputCls} value={form.importeSolicitado} onChange={(e) => setForm({ ...form, importeSolicitado: e.target.value })} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-slate-300">Importe concedido (€)</span>
            <input type="number" min={0} className={inputCls} value={form.importeConcedido} onChange={(e) => setForm({ ...form, importeConcedido: e.target.value })} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-slate-300">Fecha de presentación</span>
            <input type="date" className={inputCls} value={form.fechaPresentacion} onChange={(e) => setForm({ ...form, fechaPresentacion: e.target.value })} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-slate-300">Fecha límite de justificación</span>
            <input type="date" className={inputCls} value={form.fechaJustificacion} onChange={(e) => setForm({ ...form, fechaJustificacion: e.target.value })} />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block text-slate-300">Notas</span>
            <textarea rows={3} className={inputCls} value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} placeholder="Documentación pendiente, contactos, requisitos…" />
          </label>
          {error && <p className="text-sm text-red-400 sm:col-span-2">{error}</p>}
          <div className="flex items-center justify-between sm:col-span-2">
            <button type="button" onClick={borrar} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-red-400">
              <Trash2 className="h-4 w-4" />
              Quitar del seguimiento
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />}
              Guardar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

// ── Página ──────────────────────────────────────────────────────────────────

export default function EmpresaPage() {
  const router = useRouter();
  const { favorites } = useFavorites();
  const { session, loading } = useSession();
  const [tab, setTab] = useState<"expedientes" | "sugeridas">("expedientes");
  const [seguimientos, setSeguimientos] = useState<Seguimiento[] | null>(null);
  const [sugerencias, setSugerencias] = useState<Sugerencia[] | null>(null);
  const [filtroEstado, setFiltroEstado] = useState("");
  const [error, setError] = useState<string | null>(null);

  const cargarSeguimientos = useCallback(() => {
    apiFetch<{ seguimientos: Seguimiento[] }>("/api/seguimientos")
      .then((d) => setSeguimientos(d.seguimientos))
      .catch((e) => setError(e.message));
  }, []);

  const cargarSugerencias = useCallback(() => {
    setSugerencias(null);
    apiFetch<{ sugerencias: Sugerencia[] }>("/api/empresa/sugerencias")
      .then((d) => setSugerencias(d.sugerencias))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!session?.user) return router.replace("/login");
    if (!session.empresa) return router.replace("/empresa/perfil");
    cargarSeguimientos();
    cargarSugerencias();
  }, [loading, session, router, cargarSeguimientos, cargarSugerencias]);

  // El tour guiado cambia de pestaña para enseñar cada una.
  useEffect(() => {
    const onTab = (e: Event) => setTab((e as CustomEvent<"expedientes" | "sugeridas">).detail);
    window.addEventListener(TOUR_TAB_EVENT, onTab);
    return () => window.removeEventListener(TOUR_TAB_EVENT, onTab);
  }, []);

  // Sin expedientes todavía: empezar por las sugerencias
  useEffect(() => {
    if (seguimientos && seguimientos.length === 0) setTab("sugeridas");
  }, [seguimientos]);

  const visibles = (seguimientos ?? []).filter((s) => !filtroEstado || s.estado === filtroEstado);
  const activos = (seguimientos ?? []).filter((s) => !["denegada", "descartada", "justificada"].includes(s.estado));
  const concedido = (seguimientos ?? []).reduce((acc, s) => acc + (s.importeConcedido ?? 0), 0);

  if (loading || !session?.empresa) {
    return (
      <>
        <Navbar favoritesCount={favorites.length} />
        <main className="flex flex-1 justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-slate-600" />
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar favoritesCount={favorites.length} />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-500/20">
                <Building2 className="h-6 w-6 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">{session.empresa.razonSocial}</h1>
                <p className="text-sm text-slate-400">Seguimiento de subvenciones</p>
              </div>
            </div>
            <Link
              href="/empresa/perfil"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <Pencil className="h-4 w-4" />
              Editar perfil
            </Link>
          </div>

          <div data-tour="empresa-kpis" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "En seguimiento", value: seguimientos?.length ?? "…" },
              { label: "Activos", value: activos.length },
              { label: "Concedidas", value: (seguimientos ?? []).filter((s) => s.estado === "concedida" || s.estado === "justificada").length },
              { label: "Importe concedido", value: euros(concedido) },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="text-xs text-slate-500">{k.label}</div>
                <div className="mt-1 text-xl font-semibold text-white">{k.value}</div>
              </div>
            ))}
          </div>

          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
          )}

          <div data-tour="empresa-pestanas" className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-800">
            {[
              { key: "expedientes" as const, label: "Mis expedientes", icon: Briefcase, n: seguimientos?.length },
              { key: "sugeridas" as const, label: "Sugeridas para mi empresa", icon: Sparkles, n: sugerencias?.length },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium ${
                  tab === t.key ? "border-emerald-500 text-white" : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
                {t.n !== undefined && <span className="rounded-full bg-slate-800 px-2 text-xs">{t.n}</span>}
              </button>
            ))}
          </div>

          {tab === "expedientes" ? (
            seguimientos === null ? (
              <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-600" /></div>
            ) : seguimientos.length === 0 ? (
              <div className="py-16 text-center">
                <Briefcase className="mx-auto mb-4 h-12 w-12 text-slate-700" />
                <h3 className="mb-2 text-lg font-medium text-slate-400">Aún no sigues ninguna convocatoria</h3>
                <p className="mb-6 text-sm text-slate-600">Revisa las sugeridas o busca en todas las convocatorias.</p>
                <button onClick={() => setTab("sugeridas")} className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-500">
                  Ver sugeridas
                </button>
              </div>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => setFiltroEstado("")}
                    className={`rounded-full px-3 py-1 text-xs ${!filtroEstado ? "bg-slate-700 text-white" : "bg-slate-900 text-slate-400 hover:text-white"}`}
                  >
                    Todos ({seguimientos.length})
                  </button>
                  {ESTADOS.map((e) => {
                    const n = seguimientos.filter((s) => s.estado === e.value).length;
                    if (!n) return null;
                    return (
                      <button
                        key={e.value}
                        onClick={() => setFiltroEstado(e.value)}
                        className={`rounded-full px-3 py-1 text-xs ${filtroEstado === e.value ? "bg-slate-700 text-white" : "bg-slate-900 text-slate-400 hover:text-white"}`}
                      >
                        {e.label} ({n})
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-3">
                  {visibles.map((s, i) => (
                    <ExpedienteCard
                      key={s.id}
                      tourAnchor={i === 0}
                      s={s}
                      onChange={(nuevo) => setSeguimientos((prev) => prev!.map((x) => (x.id === nuevo.id ? nuevo : x)))}
                      onDelete={(id) => {
                        setSeguimientos((prev) => prev!.filter((x) => x.id !== id));
                        cargarSugerencias();
                      }}
                    />
                  ))}
                </div>
              </>
            )
          ) : sugerencias === null ? (
            <div className="flex flex-col items-center gap-3 py-16 text-sm text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin" />
              Buscando convocatorias abiertas para tu perfil…
            </div>
          ) : sugerencias.length === 0 ? (
            <div className="py-16 text-center">
              <Sparkles className="mx-auto mb-4 h-12 w-12 text-slate-700" />
              <h3 className="mb-2 text-lg font-medium text-slate-400">No hay sugerencias con plazo abierto</h3>
              <p className="mb-6 text-sm text-slate-600">Prueba a añadir intereses o palabras clave en tu perfil.</p>
              <Link href="/empresa/perfil" className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-500">
                Completar perfil
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-500">
                Convocatorias con plazo abierto que coinciden con tu ubicación e intereses. Revisa siempre las bases antes de solicitar.
              </p>
              {sugerencias.map((s, i) => (
                <div key={s.id} data-tour={i === 0 ? "sugeridas" : undefined} className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {s.motivos.map((m) => (
                        <span key={m} className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300">{m}</span>
                      ))}
                    </div>
                    <a
                      href={buildBDNSUrl(s.numeroConvocatoria)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mb-2 block text-sm font-medium leading-snug text-white hover:text-emerald-300"
                    >
                      {s.descripcion}
                    </a>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span>{toTitleCase(s.nivel2)}</span>
                      <Plazo fecha={s.fechaFinSolicitud} etiqueta="Solicitud" />
                      {s.presupuestoTotal ? <span>Presupuesto: {euros(s.presupuestoTotal)}</span> : null}
                    </div>
                  </div>
                  <TrackButton variant="button" convocatoriaId={s.id} onAdded={cargarSeguimientos} />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
