"use client";

import { useState, useEffect, useCallback } from "react";
import { DEMO_EVENT, DEMO_FAVORITOS, isDemo } from "@/lib/demo";

const STORAGE_KEY = "reglado_favorites";
const DEMO_STORAGE_KEY = "reglado_favorites_demo";

/** En la demo los favoritos van aparte (sessionStorage) para no tocar los reales. */
function storage(): { store: Storage; key: string } {
  return isDemo()
    ? { store: sessionStorage, key: DEMO_STORAGE_KEY }
    : { store: localStorage, key: STORAGE_KEY };
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<number[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    const cargar = () => {
      setDemo(isDemo());
      try {
        const { store, key } = storage();
        const stored = store.getItem(key);
        setFavorites(stored ? JSON.parse(stored) : isDemo() ? DEMO_FAVORITOS : []);
      } catch {}
      setLoaded(true);
    };
    cargar();
    window.addEventListener(DEMO_EVENT, cargar);
    return () => window.removeEventListener(DEMO_EVENT, cargar);
  }, []);

  useEffect(() => {
    if (loaded && demo === isDemo()) {
      const { store, key } = storage();
      store.setItem(key, JSON.stringify(favorites));
    }
  }, [favorites, loaded, demo]);

  const isFavorite = useCallback(
    (id: number) => favorites.includes(id),
    [favorites]
  );

  const toggleFavorite = useCallback((id: number) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((fid) => fid !== id) : [...prev, id]
    );
  }, []);

  return { favorites, isFavorite, toggleFavorite, loaded };
}
