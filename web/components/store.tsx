"use client";

// Estado del usuario.
// - Con sesión iniciada (Google): se guarda en la base de datos de su cuenta, vía /api/me.
// - Como invitado (o si el login no está configurado): se guarda en el navegador (localStorage).
// La primera vez que alguien entra con Google, lo que armó como invitado se sube a su cuenta.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Level } from "@/lib/level";
import { SAMPLE_HOLDINGS, type Holding } from "@/lib/portfolio";
import type { Drawing, UserData } from "@/lib/userdata";
import { authClient } from "@/lib/auth-client";

type State = UserData;

export type AccountMode = "loading" | "disabled" | "guest" | "user";
export type SyncState = "idle" | "saving" | "saved" | "error";
export interface AccountUser { id: string; name: string; email: string; image: string | null }

interface Store extends State {
  ready: boolean;
  mode: AccountMode;
  user: AccountUser | null;
  sync: SyncState;
  setLevel: (l: Level) => void;
  completeOnboarding: (l: Level) => void;
  addHolding: (h: Omit<Holding, "id">) => void;
  updateHolding: (h: Holding) => void;
  removeHolding: (id: string) => void;
  toggleWatch: (s: string) => void;
  setFx: (v: number) => void;
  loadDrawings: (symbol: string) => Promise<Drawing[]>;
  saveDrawings: (symbol: string, drawings: Drawing[]) => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const KEY = "atlas:v1";
const DRAWINGS_PREFIX = "atlas:drawings:";
const SAVE_DELAY = 700;
const DEFAULT: State = {
  level: "principiante",
  onboarded: false,
  holdings: SAMPLE_HOLDINGS,
  watchlist: ["MERV", "SPX", "GGAL", "NVDA", "GD30", "KO"],
  fx: 1185,
};

function readLocal(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    /* estado corrupto: se usa el valor por defecto */
  }
  return DEFAULT;
}

function readLocalDrawings(): Record<string, Drawing[]> {
  const out: Record<string, Drawing[]> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k?.startsWith(DRAWINGS_PREFIX)) continue;
    try {
      const list = JSON.parse(localStorage.getItem(k) ?? "[]");
      if (Array.isArray(list) && list.length) out[k.slice(DRAWINGS_PREFIX.length)] = list;
    } catch {
      /* se ignora */
    }
  }
  return out;
}

function clearLocal() {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k === KEY || k?.startsWith(DRAWINGS_PREFIX)) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body?.error ?? `Error ${r.status}`);
  return body as T;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(DEFAULT);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<AccountMode>("loading");
  const [user, setUser] = useState<AccountUser | null>(null);
  const [sync, setSync] = useState<SyncState>("idle");

  // Lo que vino del servidor no se vuelve a subir.
  const skipSave = useRef(true);
  const pendingBody = useRef<string | null>(null);
  const drawingTimers = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; body: string }>());

  // 1) Arranca con lo del navegador; 2) pregunta al servidor si hay sesión.
  useEffect(() => {
    let alive = true;
    const local = readLocal();
    setState(local);
    (async () => {
      try {
        const me = await api<{ configured: boolean; user: AccountUser | null; data: State | null }>("/api/me");
        if (!alive) return;
        if (!me.configured) return setMode("disabled");
        if (!me.user) return setMode("guest");
        let data = me.data;
        if (!data) {
          // Cuenta nueva: se sube lo que armó como invitado.
          const res = await api<{ imported: boolean; data: State }>("/api/me/import", {
            method: "POST",
            body: JSON.stringify({ data: local, drawings: readLocalDrawings() }),
          });
          if (res.imported) clearLocal();
          data = res.data;
        }
        if (!alive) return;
        skipSave.current = true;
        setState(data);
        setUser(me.user);
        setMode("user");
        setSync("saved");
      } catch {
        // Sin conexión con la cuenta: se sigue en modo invitado para no perder nada.
        if (alive) setMode("guest");
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Guardado: en la cuenta (con demora, para agrupar cambios) o en el navegador.
  useEffect(() => {
    if (!ready || mode === "loading") return;
    if (mode !== "user") {
      localStorage.setItem(KEY, JSON.stringify(state));
      return;
    }
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    const body = JSON.stringify(state);
    pendingBody.current = body;
    setSync("saving");
    const t = setTimeout(() => {
      api("/api/me", { method: "PUT", body })
        .then(() => {
          if (pendingBody.current === body) {
            pendingBody.current = null;
            setSync("saved");
          }
        })
        .catch(() => setSync("error"));
    }, SAVE_DELAY);
    return () => clearTimeout(t);
  }, [state, ready, mode]);

  // Si se cierra la pestaña con cambios sin subir, se envían igual.
  useEffect(() => {
    if (mode !== "user") return;
    const flush = () => {
      const send = (url: string, body: string) =>
        fetch(url, { method: "PUT", body, keepalive: true, headers: { "content-type": "application/json" } });
      if (pendingBody.current) send("/api/me", pendingBody.current);
      for (const [symbol, { timer, body }] of drawingTimers.current) {
        clearTimeout(timer);
        send(`/api/me/drawings/${encodeURIComponent(symbol)}`, body);
      }
      drawingTimers.current.clear();
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [mode]);

  useEffect(() => {
    document.documentElement.dataset.level = state.level;
  }, [state.level]);

  const patch = useCallback((p: Partial<State> | ((s: State) => Partial<State>)) => {
    setState((s) => ({ ...s, ...(typeof p === "function" ? p(s) : p) }));
  }, []);

  const loadDrawings = useCallback(
    async (symbol: string): Promise<Drawing[]> => {
      if (mode === "user") {
        const pending = drawingTimers.current.get(symbol);
        if (pending) return JSON.parse(pending.body);
        try {
          return (await api<{ drawings: Drawing[] }>(`/api/me/drawings/${encodeURIComponent(symbol)}`)).drawings;
        } catch {
          return [];
        }
      }
      try {
        return JSON.parse(localStorage.getItem(DRAWINGS_PREFIX + symbol) ?? "[]");
      } catch {
        return [];
      }
    },
    [mode],
  );

  const saveDrawings = useCallback(
    (symbol: string, drawings: Drawing[]) => {
      if (mode !== "user") {
        localStorage.setItem(DRAWINGS_PREFIX + symbol, JSON.stringify(drawings));
        return;
      }
      const body = JSON.stringify(drawings);
      const prev = drawingTimers.current.get(symbol);
      if (prev) clearTimeout(prev.timer);
      setSync("saving");
      const timer = setTimeout(() => {
        drawingTimers.current.delete(symbol);
        api(`/api/me/drawings/${encodeURIComponent(symbol)}`, { method: "PUT", body })
          .then(() => setSync((s) => (s === "saving" && !pendingBody.current && !drawingTimers.current.size ? "saved" : s)))
          .catch(() => setSync("error"));
      }, SAVE_DELAY);
      drawingTimers.current.set(symbol, { timer, body });
    },
    [mode],
  );

  const signIn = useCallback(async () => {
    await authClient.signIn.social({
      provider: "google",
      callbackURL: window.location.pathname + window.location.search,
    });
  }, []);

  const signOut = useCallback(async () => {
    await authClient.signOut();
    window.location.reload();
  }, []);

  const deleteAccount = useCallback(async () => {
    await api("/api/me", { method: "DELETE" });
    await authClient.signOut().catch(() => {});
    clearLocal();
    window.location.assign("/");
  }, []);

  const store = useMemo<Store>(
    () => ({
      ...state,
      ready,
      mode,
      user,
      sync,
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
      loadDrawings,
      saveDrawings,
      signIn,
      signOut,
      deleteAccount,
    }),
    [state, ready, mode, user, sync, patch, loadDrawings, saveDrawings, signIn, signOut, deleteAccount],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore fuera de StoreProvider");
  return s;
}
