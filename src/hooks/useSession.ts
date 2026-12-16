"use client";

import { useEffect, useState } from "react";

export interface SessionState {
  user: { id: number; email: string } | null;
  empresa: { id: number; razonSocial: string } | null;
}

let cache: SessionState | null = null;
let inflight: Promise<SessionState> | null = null;
const listeners = new Set<(s: SessionState) => void>();

function fetchSession(): Promise<SessionState> {
  inflight ??= fetch("/api/auth/me", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : { user: null, empresa: null }))
    .catch(() => ({ user: null, empresa: null }))
    .then((s: SessionState) => {
      cache = s;
      inflight = null;
      listeners.forEach((l) => l(s));
      return s;
    });
  return inflight;
}

/** Vuelve a consultar la sesión (tras login, logout o guardar el perfil). */
export function refreshSession(): Promise<SessionState> {
  inflight = null;
  return fetchSession();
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
