"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound, Loader2, MailCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useFavorites } from "@/hooks/useFavorites";
import { apiFetch } from "@/hooks/useSession";

export default function RecuperarPage() {
  const { favorites } = useFavorites();
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const r = await apiFetch<{ mensaje: string }>("/api/auth/recuperar", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setEnviado(r.mensaje);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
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
              <KeyRound className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Recuperar contraseña</h1>
              <p className="text-sm text-slate-400">Te enviaremos un enlace para elegir una nueva</p>
            </div>
          </div>

          {enviado ? (
            <div className="space-y-4">
              <div className="flex gap-3 rounded-lg bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                <MailCheck className="mt-0.5 h-5 w-5 shrink-0" />
                <p>{enviado} Revisa también la carpeta de spam. El enlace caduca en 1 hora.</p>
              </div>
              <Link href="/login" className="block text-center text-sm font-medium text-emerald-400 hover:text-emerald-300">
                Volver a iniciar sesión
              </Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-300">Email de tu cuenta</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-emerald-500"
                />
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
                Enviar enlace
              </button>
              <p className="text-center text-sm text-slate-400">
                <Link href="/login" className="font-medium text-emerald-400 hover:text-emerald-300">
                  Volver a iniciar sesión
                </Link>
              </p>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
