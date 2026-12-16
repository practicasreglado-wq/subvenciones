"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useFavorites } from "@/hooks/useFavorites";
import { apiFetch, refreshSession } from "@/hooks/useSession";

const inputCls =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-emerald-500";

function FormularioRestablecer() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [valido, setValido] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [repetir, setRepetir] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!token) return setValido(false);
    apiFetch<{ valido: boolean }>(`/api/auth/restablecer?token=${encodeURIComponent(token)}`)
      .then((r) => setValido(r.valido))
      .catch(() => setValido(false));
  }, [token]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== repetir) return setError("Las contraseñas no coinciden");
    setEnviando(true);
    try {
      await apiFetch("/api/auth/restablecer", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      const s = await refreshSession();
      router.push(s.empresa ? "/empresa" : "/empresa/perfil");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
      setEnviando(false);
    }
  }

  if (valido === null) {
    return <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-600" />;
  }

  if (!valido) {
    return (
      <div className="space-y-4">
        <p role="alert" className="rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-300">
          El enlace no es válido o ha caducado. Los enlaces duran 1 hora y solo sirven una vez.
        </p>
        <Link
          href="/recuperar"
          className="block rounded-lg bg-emerald-600 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-emerald-500"
        >
          Solicitar un enlace nuevo
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-300">Nueva contraseña</span>
        <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
        <span className="mt-1 block text-xs text-slate-500">Mínimo 8 caracteres</span>
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-300">Repite la contraseña</span>
        <input type="password" required minLength={8} autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} className={inputCls} />
      </label>
      {error && (
        <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>
      )}
      <button
        type="submit"
        disabled={enviando}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
      >
        {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
        Guardar contraseña
      </button>
      <p className="text-xs text-slate-500">Se cerrará la sesión en el resto de dispositivos.</p>
    </form>
  );
}

export default function RestablecerPage() {
  const { favorites } = useFavorites();
  return (
    <>
      <Navbar favoritesCount={favorites.length} />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/20">
              <KeyRound className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Nueva contraseña</h1>
              <p className="text-sm text-slate-400">Elige la contraseña de tu cuenta</p>
            </div>
          </div>
          <Suspense fallback={<Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-600" />}>
            <FormularioRestablecer />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
