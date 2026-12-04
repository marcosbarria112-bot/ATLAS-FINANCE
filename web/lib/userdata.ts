// Datos de cada usuario: tipos y validación compartidos por el navegador y el servidor.
// Todo lo que llega a la API pasa por estas funciones antes de tocar la base.

import { LEVELS, type Level } from "./level";
import type { Holding } from "./portfolio";

export type DrawingKind = "trend" | "hline" | "rect" | "fib" | "measure";
export interface DrawingPoint { t: string; p: number }
export interface Drawing { id: string; kind: DrawingKind; a: DrawingPoint; b?: DrawingPoint; alert?: boolean }

export interface UserData {
  level: Level;
  onboarded: boolean;
  holdings: Holding[];
  watchlist: string[];
  /** Dólar de referencia (MEP) para valuar activos en USD. */
  fx: number;
}

export const LIMITS = { holdings: 500, watchlist: 100, drawings: 200, symbolsWithDrawings: 300 } as const;

const SYMBOL_RE = /^[A-Z0-9.^-]{1,16}$/;
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const KINDS: DrawingKind[] = ["trend", "hline", "rect", "fib", "measure"];

export class ValidationError extends Error {}

function fail(msg: string): never {
  throw new ValidationError(msg);
}

function obj(x: unknown, what: string): Record<string, unknown> {
  if (!x || typeof x !== "object" || Array.isArray(x)) fail(`${what}: se esperaba un objeto`);
  return x as Record<string, unknown>;
}

function num(x: unknown, what: string, { min = -Infinity, max = Infinity } = {}): number {
  if (typeof x !== "number" || !Number.isFinite(x) || x < min || x > max) fail(`${what}: número inválido`);
  return x;
}

export function isSymbol(s: unknown): s is string {
  return typeof s === "string" && SYMBOL_RE.test(s);
}

export function parseSymbol(s: unknown): string {
  if (!isSymbol(s)) fail("Símbolo inválido");
  return s;
}

function parseHolding(x: unknown, i: number): Holding {
  const o = obj(x, `holdings[${i}]`);
  if (typeof o.id !== "string" || !ID_RE.test(o.id)) fail(`holdings[${i}].id inválido`);
  const date = typeof o.date === "string" && DATE_RE.test(o.date) ? o.date : "";
  return {
    id: o.id,
    symbol: parseSymbol(o.symbol),
    quantity: num(o.quantity, `holdings[${i}].quantity`, { min: Number.MIN_VALUE, max: 1e12 }),
    avgPrice: num(o.avgPrice, `holdings[${i}].avgPrice`, { min: 0, max: 1e12 }),
    date,
  };
}

export function parseUserData(x: unknown): UserData {
  const o = obj(x, "datos");
  if (!LEVELS.some((l) => l.id === o.level)) fail("Nivel inválido");
  if (typeof o.onboarded !== "boolean") fail("onboarded inválido");
  if (!Array.isArray(o.holdings) || o.holdings.length > LIMITS.holdings) fail("Cartera inválida");
  if (!Array.isArray(o.watchlist) || o.watchlist.length > LIMITS.watchlist) fail("Lista de seguimiento inválida");
  const holdings = o.holdings.map(parseHolding);
  if (new Set(holdings.map((h) => h.id)).size !== holdings.length) fail("Hay posiciones repetidas");
  return {
    level: o.level as Level,
    onboarded: o.onboarded,
    holdings,
    watchlist: [...new Set(o.watchlist.map(parseSymbol))],
    fx: num(o.fx, "fx", { min: Number.MIN_VALUE, max: 1e7 }),
  };
}

function parsePoint(x: unknown, what: string): DrawingPoint {
  const o = obj(x, what);
  if (typeof o.t !== "string" || !DATE_RE.test(o.t)) fail(`${what}.t inválido`);
  return { t: o.t, p: num(o.p, `${what}.p`, { min: -1e12, max: 1e12 }) };
}

export function parseDrawings(x: unknown): Drawing[] {
  if (!Array.isArray(x) || x.length > LIMITS.drawings) fail("Dibujos inválidos");
  const out = x.map((d, i): Drawing => {
    const o = obj(d, `dibujo[${i}]`);
    if (typeof o.id !== "string" || !ID_RE.test(o.id)) fail(`dibujo[${i}].id inválido`);
    if (!KINDS.includes(o.kind as DrawingKind)) fail(`dibujo[${i}].kind inválido`);
    const kind = o.kind as DrawingKind;
    const drawing: Drawing = { id: o.id, kind, a: parsePoint(o.a, `dibujo[${i}].a`) };
    if (kind !== "hline") drawing.b = parsePoint(o.b, `dibujo[${i}].b`);
    if (kind === "hline" && o.alert === true) drawing.alert = true;
    return drawing;
  });
  if (new Set(out.map((d) => d.id)).size !== out.length) fail("Hay dibujos repetidos");
  return out;
}

/** Alertas de precio que surgen de los dibujos: líneas horizontales marcadas para seguir. */
export function alertsFrom(drawings: Drawing[]): { drawingId: string; price: number }[] {
  return drawings.filter((d) => d.kind === "hline" && d.alert).map((d) => ({ drawingId: d.id, price: d.a.p }));
}

/** Datos del navegador que se suben a la cuenta la primera vez que el usuario entra. */
export interface ImportPayload {
  data: UserData;
  drawings: Record<string, Drawing[]>;
}

export function parseImport(x: unknown): ImportPayload {
  const o = obj(x, "importación");
  const data = parseUserData(o.data);
  const raw = o.drawings === undefined ? {} : obj(o.drawings, "drawings");
  const entries = Object.entries(raw);
  if (entries.length > LIMITS.symbolsWithDrawings) fail("Demasiados activos con dibujos");
  const drawings: Record<string, Drawing[]> = {};
  for (const [sym, list] of entries) {
    const parsed = parseDrawings(list);
    if (parsed.length) drawings[parseSymbol(sym)] = parsed;
  }
  return { data, drawings };
}
