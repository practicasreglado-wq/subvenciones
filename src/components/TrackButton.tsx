"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookmarkCheck, BookmarkPlus, Loader2 } from "lucide-react";
import { apiFetch, useSession } from "@/hooks/useSession";

interface TrackButtonProps {
  convocatoriaId: number;
  /** Si ya se sabe que está en seguimiento */
  seguida?: boolean;
  onAdded?: () => void;
  variant?: "icon" | "button";
}

/** Añade una convocatoria al seguimiento de la empresa del usuario. */
export default function TrackButton({
  convocatoriaId,
  seguida = false,
  onAdded,
  variant = "icon",
}: TrackButtonProps) {
  const router = useRouter();
  const { session } = useSession();
  const [estado, setEstado] = useState<"idle" | "loading" | "done">(seguida ? "done" : "idle");
  const [error, setError] = useState<string | null>(null);

  async function onClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (estado !== "idle") return;
    if (!session?.user) return router.push("/registro");
    if (!session.empresa) return router.push("/empresa/perfil");

    setEstado("loading");
    setError(null);
    try {
      await apiFetch("/api/seguimientos", {
        method: "POST",
        body: JSON.stringify({ convocatoriaId }),
      });
      setEstado("done");
      onAdded?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
      setEstado("idle");
    }
  }

  const label = estado === "done" ? "En seguimiento" : "Seguir para mi empresa";
  const Icon = estado === "loading" ? Loader2 : estado === "done" ? BookmarkCheck : BookmarkPlus;

  if (variant === "button") {
    return (
      <button
        onClick={onClick}
        disabled={estado !== "idle"}
        title={error ?? label}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
          estado === "done"
            ? "bg-emerald-500/10 text-emerald-300"
            : "bg-emerald-600 text-white hover:bg-emerald-500"
        }`}
      >
        <Icon className={`h-4 w-4 ${estado === "loading" ? "animate-spin" : ""}`} />
        {estado === "done" ? "En seguimiento" : "Seguir"}
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      disabled={estado === "loading"}
      title={error ?? label}
      aria-label={label}
      className={`rounded-lg p-2 ${
        estado === "done" ? "text-emerald-400" : "text-slate-600 hover:text-emerald-400"
      }`}
    >
      <Icon className={`h-5 w-5 ${estado === "loading" ? "animate-spin" : ""}`} />
    </button>
  );
}
