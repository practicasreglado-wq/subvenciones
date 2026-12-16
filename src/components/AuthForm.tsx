"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Loader2 } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { useFavorites } from "@/hooks/useFavorites";
import { apiFetch, refreshSession } from "@/hooks/useSession";

interface AuthFormProps {
  modo: "login" | "registro";
}

export default function AuthForm({ modo }: AuthFormProps) {
  const router = useRouter();
  const { favorites } = useFavorites();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const esRegistro = modo === "registro";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await apiFetch(esRegistro ? "/api/auth/registro" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const s = await refreshSession();
      router.push(s.empresa ? "/empresa" : "/empresa/perfil");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
      setEnviando(false);
    }
  }

  return (
    <>
      <Navbar favoritesCount={favorites.length} />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/20">
              <Building2 className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">
                {esRegistro ? "Registra tu empresa" : "Accede a tu empresa"}
              </h1>
              <p className="text-sm text-slate-400">
                {esRegistro
                  ? "Crea una cuenta para seguir las subvenciones de tu empresa"
                  : "Consulta tus expedientes y convocatorias sugeridas"}
              </p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-300">Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-emerald-500"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-300">Contraseña</span>
              <input
                type="password"
                required
                minLength={esRegistro ? 8 : undefined}
                autoComplete={esRegistro ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-emerald-500"
              />
              {esRegistro ? (
                <span className="mt-1 block text-xs text-slate-500">Mínimo 8 caracteres</span>
              ) : (
                <Link
                  href="/recuperar"
                  className="mt-1 inline-block text-xs text-slate-400 hover:text-emerald-300"
                >
                  ¿Has olvidado tu contraseña?
                </Link>
              )}
            </label>

            {error && (
              <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
              {esRegistro ? "Crear cuenta" : "Entrar"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            {esRegistro ? "¿Ya tienes cuenta? " : "¿Aún no tienes cuenta? "}
            <Link
              href={esRegistro ? "/login" : "/registro"}
              className="font-medium text-emerald-400 hover:text-emerald-300"
            >
              {esRegistro ? "Inicia sesión" : "Regístrate"}
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
