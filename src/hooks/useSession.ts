"use client";

import { useEffect, useState } from "react";
import { DEMO_EVENT, DemoApiError, demoApi, isDemo, isDemoApi } from "@/lib/demo";

export interface SessionState {
  user: { id: number; email: string } | null;
  empresa: { id: number; razonSocial: string } | null;
}

let cache: SessionState | null = null;
let inflight: Promise<SessionState> | null = null;
const listeners = new Set<(s: SessionState) => void>();

function fetchSession(): Promise<SessionState> {
  if (inflight) return inflight;
  // En modo demo la sesión es la de la empresa de ejemplo, sin tocar el servidor.
  const peticion: Promise<SessionState> = isDemo()
    ? (demoApi("/api/auth/me") as Promise<SessionState>)
    : fetch("/api/auth/me", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : { user: null, empresa: null }
      );
  const actual: Promise<SessionState> = peticion
    .catch(() => ({ user: null, empresa: null }))
    .then((s: SessionState) => {
      // Si entretanto se pidió otra (p. ej. al entrar en la demo), manda la última.
      if (inflight !== actual) return cache ?? s;
      cache = s;
      inflight = null;
      listeners.forEach((l) => l(s));
      return s;
    });
  inflight = actual;
  return actual;
}

/** Vuelve a consultar la sesión (tras login, logout o guardar el perfil). */
export function refreshSession(): Promise<SessionState> {
  inflight = null;
  return fetchSession();
}

// Entrar o salir de la demo cambia la sesión que ve toda la app.
if (typeof window !== "undefined") {
  window.addEventListener(DEMO_EVENT, () => {
    refreshSession();
  });
}

export function useSession() {
  const [state, setState] = useState<SessionState | null>(cache);

  useEffect(() => {
    listeners.add(setState);
    if (!cache) fetchSession();
    return () => {
      listeners.delete(setState);
    };
  }, []);

  return { session: state, loading: state === null };
}

/** fetch con JSON y mensaje de error legible. */
export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  if (isDemo() && isDemoApi(url)) {
    try {
      return (await demoApi(url, init)) as T;
    } catch (e) {
      const err = new Error(e instanceof Error ? e.message : "Error") as Error & { status: number; data: unknown };
      err.status = e instanceof DemoApiError ? e.status : 500;
      err.data = {};
      throw err;
    }
  }
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error ?? `Error ${res.status}`) as Error & {
      status: number;
      data: unknown;
    };
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data as T;
}
