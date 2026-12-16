"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search, Star, Sparkles, Clock, Building2, LogOut, Compass } from "lucide-react";
import { useTour } from "@/components/tour/Tour";
import { apiFetch, refreshSession, useSession } from "@/hooks/useSession";

interface NavbarProps {
  favoritesCount: number;
}

export default function Navbar({ favoritesCount }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { session } = useSession();
  const { start: startTour } = useTour();

  async function logout() {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    await refreshSession();
    router.push("/");
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 group-hover:bg-emerald-500/30">
            <Sparkles className="h-5 w-5 text-emerald-400" />
          </div>
          <span className="hidden text-xl font-bold text-white min-[420px]:inline">Reglado</span>
        </Link>

        <div className="flex items-center gap-0.5 sm:gap-1">
          <Link
            href="/"
            data-tour="nav-ultimas"
            className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium sm:px-4 ${
              pathname === "/"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <Clock className="h-4 w-4" />
            <span className="hidden sm:inline">Últimas</span>
          </Link>

          <Link
            href="/todas"
            data-tour="nav-todas"
            className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium sm:px-4 ${
              pathname === "/todas"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Todas</span>
          </Link>

          <Link
            href="/favoritos"
            data-tour="nav-favoritos"
            className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium sm:px-4 ${
              pathname === "/favoritos"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <Star className="h-4 w-4" />
            <span className="hidden sm:inline">Favoritos</span>
            {favoritesCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-xs font-bold text-white">
                {favoritesCount}
              </span>
            )}
          </Link>

          <Link
            href={session?.user ? "/empresa" : "/login"}
            data-tour="nav-empresa"
            className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium sm:px-4 ${
              pathname.startsWith("/empresa") || pathname === "/login" || pathname === "/registro"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span className="hidden sm:inline">
              {session?.user ? "Mi empresa" : "Acceso empresas"}
            </span>
          </Link>

          <button
            onClick={startTour}
            aria-label="Ver tour"
            className="ml-1 flex items-center gap-1.5 rounded-lg border border-emerald-500/40 px-2.5 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-500/10 sm:px-3"
            title="Recorrido guiado por la aplicación con datos de ejemplo"
          >
            <Compass className="h-4 w-4" />
            <span className="sm:hidden">Tour</span>
            <span className="hidden sm:inline">Ver tour</span>
          </button>

          {session?.user && (
            <button
              onClick={logout}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-800/50 hover:text-white"
              aria-label="Cerrar sesión"
              title={`Cerrar sesión (${session.user.email})`}
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
