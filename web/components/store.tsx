"use client";

// Estado del usuario guardado en el navegador (localStorage).
// Pensado para reemplazarse por la base de datos de cada usuario cuando haya login.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Level } from "@/lib/level";
import { SAMPLE_HOLDINGS, type Holding } from "@/lib/portfolio";

interface State {
  level: Level;
  onboarded: boolean;
  holdings: Holding[];
  watchlist: string[];
  /** Dólar de referencia (MEP) para valuar activos en USD. */
  fx: number;
}

interface Store extends State {
  ready: boolean;
  setLevel: (l: Level) => void;
  completeOnboarding: (l: Level) => void;
  addHolding: (h: Omit<Holding, "id">) => void;
  updateHolding: (h: Holding) => void;
  removeHolding: (id: string) => void;
  toggleWatch: (s: string) => void;
  setFx: (v: number) => void;
}

const KEY = "atlas:v1";
const DEFAULT: State = {
  level: "principiante",
  onboarded: false,
  holdings: SAMPLE_HOLDINGS,
  watchlist: ["MERV", "SPX", "GGAL", "NVDA", "GD30", "KO"],
  fx: 1185,
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(DEFAULT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...DEFAULT, ...JSON.parse(raw) });
    } catch {
      /* estado corrupto: se usa el valor por defecto */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  useEffect(() => {
    document.documentElement.dataset.level = state.level;
  }, [state.level]);

  const patch = useCallback((p: Partial<State> | ((s: State) => Partial<State>)) => {
    setState((s) => ({ ...s, ...(typeof p === "function" ? p(s) : p) }));
  }, []);

  const store = useMemo<Store>(
    () => ({
      ...state,
      ready,
      setLevel: (level) => patch({ level }),
      completeOnboarding: (level) => patch({ level, onboarded: true }),
      addHolding: (h) =>
        patch((s) => ({ holdings: [...s.holdings, { ...h, id: crypto.randomUUID() }] })),
      updateHolding: (h) => patch((s) => ({ holdings: s.holdings.map((x) => (x.id === h.id ? h : x)) })),
      removeHolding: (id) => patch((s) => ({ holdings: s.holdings.filter((x) => x.id !== id) })),
      toggleWatch: (sym) =>
        patch((s) => ({
          watchlist: s.watchlist.includes(sym) ? s.watchlist.filter((x) => x !== sym) : [...s.watchlist, sym],
        })),
      setFx: (fx) => patch({ fx }),
    }),
    [state, ready, patch],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore fuera de StoreProvider");
  return s;
}
