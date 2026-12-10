"use client";

// Preferencias visuales: tema (oscuro/claro) y colores de suba/baja.
// Se aplican como atributos en <html> para que el CSS cambie los tokens.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Theme = "oscuro" | "claro";
export type Palette = "clasica" | "daltonismo";
interface Prefs { theme: Theme; palette: Palette }

const KEY = "atlas:prefs";
const DEFAULT: Prefs = { theme: "oscuro", palette: "clasica" };

/** Corre antes de pintar para evitar un destello del tema equivocado. */
export const PREFS_SCRIPT = `try{var p=JSON.parse(localStorage.getItem("${KEY}")||"{}");var d=document.documentElement;d.dataset.theme=p.theme==="claro"?"claro":"oscuro";d.dataset.palette=p.palette==="daltonismo"?"daltonismo":"clasica";}catch(e){}`;

const Ctx = createContext<(Prefs & { setTheme: (t: Theme) => void; setPalette: (p: Palette) => void }) | null>(null);

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT);

  useEffect(() => {
    try {
      setPrefs({ ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") });
    } catch {
      /* preferencia corrupta: se usa la de fábrica */
    }
  }, []);

  useEffect(() => {
    const d = document.documentElement;
    d.dataset.theme = prefs.theme;
    d.dataset.palette = prefs.palette;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", prefs.theme === "claro" ? "#ffffff" : "#15181f");
  }, [prefs]);

  const update = useCallback((patch: Partial<Prefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      localStorage.setItem(KEY, JSON.stringify(next));
      // Se aplica ya, antes de que los gráficos lean los tokens.
      document.documentElement.dataset.theme = next.theme;
      document.documentElement.dataset.palette = next.palette;
      return next;
    });
  }, []);

  const value = useMemo(() => ({
    ...prefs,
    setTheme: (theme: Theme) => update({ theme }),
    setPalette: (palette: Palette) => update({ palette }),
  }), [prefs, update]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs() {
  const c = useContext(Ctx);
  if (!c) throw new Error("usePrefs fuera de PrefsProvider");
  return c;
}

/** Colores actuales leídos de los tokens CSS, para los gráficos en canvas. */
export interface ChartTheme {
  up: string; down: string; text: string; muted: string; grid: string; border: string;
  accent: string; accentStrong: string; surface: string; label: string; drawing: string;
  s1: string; s2: string; s3: string; s4: string; s5: string;
}

export function readChartTheme(): ChartTheme {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  return {
    up: v("--up"), down: v("--down"), text: v("--text"), muted: v("--muted"),
    grid: v("--border"), border: v("--border-strong"), accent: v("--accent"), accentStrong: v("--accent-strong"),
    surface: v("--surface"), label: v("--surface-3"), drawing: v("--text-2"),
    s1: v("--series-1"), s2: v("--series-2"), s3: v("--series-3"), s4: v("--series-4"), s5: v("--series-5"),
  };
}

/** Clave que cambia con el tema: sirve como dependencia para redibujar gráficos. */
export function useChartTheme(): [ChartTheme | null, string] {
  const { theme, palette } = usePrefs();
  const key = `${theme}:${palette}`;
  const [t, setT] = useState<ChartTheme | null>(null);
  useEffect(() => {
    setT(readChartTheme());
  }, [key]);
  return [t, key];
}

/** Color con transparencia a partir de un hex (#rrggbb). */
export function alpha(hex: string, a: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
