"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, Loader2, Save } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useFavorites } from "@/hooks/useFavorites";
import { apiFetch, refreshSession, useSession } from "@/hooks/useSession";
import {
  COMUNIDADES,
  EMPTY_PERFIL,
  EmpresaPerfil,
  FORMAS_JURIDICAS,
  INTERESES,
  SECTORES,
  TAMANOS,
} from "@/lib/empresa";

const inputCls =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500";

function Campo({
  label,
  error,
  hint,
  children,
  className = "",
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-slate-300">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-400">{error}</span>}
    </label>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h2 className="mb-4 text-base font-semibold text-white">{titulo}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default function PerfilEmpresaPage() {
  const router = useRouter();
  const { favorites } = useFavorites();
  const { session, loading } = useSession();
  const [perfil, setPerfil] = useState<EmpresaPerfil>(EMPTY_PERFIL);
  const [esNueva, setEsNueva] = useState(true);
  const [cargado, setCargado] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!session?.user) {
      router.replace("/login");
      return;
    }
    apiFetch<{ empresa: (EmpresaPerfil & { id: number }) | null }>("/api/empresa")
      .then(({ empresa }) => {
        if (empresa) {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { id, ...datos } = empresa;
          setPerfil(datos);
          setEsNueva(false);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setCargado(true));
  }, [loading, session, router]);

  function set<K extends keyof EmpresaPerfil>(campo: K, valor: EmpresaPerfil[K]) {
    setPerfil((p) => ({ ...p, [campo]: valor }));
    if (errores[campo]) {
      setErrores((prev) => {
        const resto = { ...prev };
        delete resto[campo];
        return resto;
      });
    }
  }

  function toggleInteres(valor: string) {
    setPerfil((p) => ({
      ...p,
      intereses: p.intereses.includes(valor)
        ? p.intereses.filter((i) => i !== valor)
        : [...p.intereses, valor],
    }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    setErrores({});
    try {
      await apiFetch("/api/empresa", { method: "PUT", body: JSON.stringify(perfil) });
      await refreshSession();
      router.push("/empresa");
    } catch (err) {
      const e = err as Error & { data?: { errores?: Record<string, string> } };
      setError(e.message);
      setErrores(e.data?.errores ?? {});
      setGuardando(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const provincias = COMUNIDADES.find((c) => c.value === perfil.comunidadAutonoma)?.provincias ?? [];
  const numInput = (v: number | null) => (v === null ? "" : String(v));
  const parseNum = (v: string) => (v === "" ? null : Number(v));

  return (
    <>
      <Navbar favoritesCount={favorites.length} />
      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          {!esNueva && (
            <Link
              href="/empresa"
              className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver a mis subvenciones
            </Link>
          )}
          <div className="mb-6 flex items-center gap-3">
            <Building2 className="h-6 w-6 text-emerald-400" />
            <div>
              <h1 className="text-2xl font-bold text-white">
                {esNueva ? "Perfil de tu empresa" : "Editar perfil de empresa"}
              </h1>
              <p className="text-sm text-slate-400">
                Con estos datos buscamos las convocatorias que encajan con tu empresa.
              </p>
            </div>
          </div>

          {!cargado ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-slate-600" />
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-6" noValidate>
              {error && (
                <p role="alert" className="rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {error}
                </p>
              )}

              <Seccion titulo="Datos de la empresa">
                <Campo label="Razón social *" error={errores.razonSocial} className="sm:col-span-2">
                  <input className={inputCls} value={perfil.razonSocial} onChange={(e) => set("razonSocial", e.target.value)} />
                </Campo>
                <Campo label="CIF / NIF *" error={errores.cif}>
                  <input className={inputCls} value={perfil.cif} onChange={(e) => set("cif", e.target.value)} placeholder="B12345678" />
                </Campo>
                <Campo label="Forma jurídica *" error={errores.formaJuridica}>
                  <select className={inputCls} value={perfil.formaJuridica} onChange={(e) => set("formaJuridica", e.target.value)}>
                    <option value="">Selecciona…</option>
                    {FORMAS_JURIDICAS.map((f) => <option key={f}>{f}</option>)}
                  </select>
                </Campo>
                <Campo label="Año de constitución" error={errores.anioConstitucion}>
                  <input type="number" className={inputCls} value={numInput(perfil.anioConstitucion)} onChange={(e) => set("anioConstitucion", parseNum(e.target.value))} />
                </Campo>
                <Campo label="Persona de contacto">
                  <input className={inputCls} value={perfil.personaContacto} onChange={(e) => set("personaContacto", e.target.value)} />
                </Campo>
                <Campo label="Teléfono">
                  <input type="tel" className={inputCls} value={perfil.telefono} onChange={(e) => set("telefono", e.target.value)} />
                </Campo>
              </Seccion>

              <Seccion titulo="Tamaño y actividad">
                <Campo label="Tamaño *" error={errores.tamano}>
                  <select className={inputCls} value={perfil.tamano} onChange={(e) => set("tamano", e.target.value)}>
                    <option value="">Selecciona…</option>
                    {TAMANOS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </Campo>
                <Campo label="Nº de empleados" error={errores.empleados}>
                  <input type="number" min={0} className={inputCls} value={numInput(perfil.empleados)} onChange={(e) => set("empleados", parseNum(e.target.value))} />
                </Campo>
                <Campo label="Facturación anual (€)" error={errores.facturacion}>
                  <input type="number" min={0} className={inputCls} value={numInput(perfil.facturacion)} onChange={(e) => set("facturacion", parseNum(e.target.value))} />
                </Campo>
                <Campo label="Sector *" error={errores.sector}>
                  <select className={inputCls} value={perfil.sector} onChange={(e) => set("sector", e.target.value)}>
                    <option value="">Selecciona…</option>
                    {SECTORES.map((s) => <option key={s.value}>{s.value}</option>)}
                  </select>
                </Campo>
                <Campo label="CNAE" hint="Código de actividad, p. ej. 6201">
                  <input className={inputCls} value={perfil.cnae} onChange={(e) => set("cnae", e.target.value)} />
                </Campo>
                <Campo label="Descripción de la actividad" className="sm:col-span-2">
                  <textarea rows={3} className={inputCls} value={perfil.actividad} onChange={(e) => set("actividad", e.target.value)} />
                </Campo>
              </Seccion>

              <Seccion titulo="Ubicación">
                <Campo label="Comunidad autónoma *" error={errores.comunidadAutonoma}>
                  <select
                    className={inputCls}
                    value={perfil.comunidadAutonoma}
                    onChange={(e) => setPerfil((p) => ({ ...p, comunidadAutonoma: e.target.value, provincia: "" }))}
                  >
                    <option value="">Selecciona…</option>
                    {COMUNIDADES.map((c) => <option key={c.value}>{c.value}</option>)}
                  </select>
                </Campo>
                <Campo label="Provincia" error={errores.provincia}>
                  <select className={inputCls} value={perfil.provincia} onChange={(e) => set("provincia", e.target.value)} disabled={!provincias.length}>
                    <option value="">Todas / sin indicar</option>
                    {provincias.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </Campo>
                <Campo label="Municipio" hint="Para incluir ayudas de tu ayuntamiento" className="sm:col-span-2">
                  <input className={inputCls} value={perfil.municipio} onChange={(e) => set("municipio", e.target.value)} />
                </Campo>
              </Seccion>

              <section data-tour="perfil-intereses" className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                <h2 className="mb-1 text-base font-semibold text-white">¿Qué tipo de ayudas te interesan?</h2>
                <p className="mb-4 text-sm text-slate-400">Marca todas las que apliquen.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {INTERESES.map((i) => (
                    <label
                      key={i.value}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm ${
                        perfil.intereses.includes(i.value)
                          ? "border-emerald-500/60 bg-emerald-500/10 text-white"
                          : "border-slate-800 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="accent-emerald-500"
                        checked={perfil.intereses.includes(i.value)}
                        onChange={() => toggleInteres(i.value)}
                      />
                      {i.label}
                    </label>
                  ))}
                </div>
                <div className="mt-4">
                  <Campo label="Palabras clave" hint="Separadas por comas, p. ej. placas solares, robótica, vino">
                    <input className={inputCls} value={perfil.palabrasClave} onChange={(e) => set("palabrasClave", e.target.value)} />
                  </Campo>
                </div>
              </section>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={guardando}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {esNueva ? "Guardar y ver subvenciones" : "Guardar cambios"}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
