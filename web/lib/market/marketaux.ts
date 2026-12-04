// Noticias reales vía Marketaux (https://www.marketaux.com).
// Requiere MARKETAUX_API_KEY y un plan pago con permiso escrito para mostrar
// titulares a usuarios de una app comercial (sus términos web son de uso
// personal: pedir el acuerdo de API por escrito antes de lanzar).
// Solo mostramos título, un resumen corto y el enlace a la fuente original.

import { getAsset } from "../catalog";
import type { NewsImpact, NewsItem, NewsProvider, NewsTone } from "./types";

const BASE = "https://api.marketaux.com/v1/news/all";
const SUMMARY_MAX = 280;

/**
 * Símbolo con el que Marketaux identifica cada activo de ATLAS.
 * CEDEARs y ETFs: la acción de EE.UU. que representan. Acciones argentinas: su ADR.
 * Bonos e índices no tienen entidad propia: llegan por las noticias generales de Argentina.
 */
const TO_MARKETAUX: Record<string, string> = {
  YPFD: "YPF",
  PAMP: "PAM",
  GGAL: "GGAL",
  BMA: "BMA",
};

export function toMarketauxSymbol(symbol: string): string | null {
  const s = symbol.toUpperCase();
  if (TO_MARKETAUX[s]) return TO_MARKETAUX[s];
  const asset = getAsset(s);
  if (!asset) return null;
  if (asset.type === "cedear" || asset.type === "etf") return s;
  return null;
}

const FROM_MARKETAUX: Record<string, string> = Object.fromEntries(
  Object.entries(TO_MARKETAUX).map(([atlas, mx]) => [mx, atlas]),
);

/** Inverso de toMarketauxSymbol: devuelve el símbolo de ATLAS o null si no lo seguimos. */
export function fromMarketauxSymbol(symbol: string): string | null {
  const s = symbol.toUpperCase();
  if (FROM_MARKETAUX[s]) return FROM_MARKETAUX[s];
  const asset = getAsset(s);
  return asset && (asset.type === "cedear" || asset.type === "etf") ? asset.symbol : null;
}

export interface MxEntity {
  symbol: string;
  name?: string;
  country?: string;
  industry?: string | null;
  match_score?: number;
  sentiment_score?: number | null;
}

export interface MxArticle {
  uuid: string;
  title: string;
  description?: string | null;
  snippet?: string | null;
  url: string;
  published_at: string;
  source: string;
  language?: string;
  entities?: MxEntity[];
}

function trim(text: string): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > SUMMARY_MAX ? `${t.slice(0, SUMMARY_MAX - 1).trimEnd()}…` : t;
}

function toneOf(scores: number[]): NewsTone {
  if (!scores.length) return "neutral";
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  if (avg > 0.2) return "positivo";
  if (avg < -0.2) return "negativo";
  return "neutral";
}

/** Impacto: fuerza del sentimiento y relevancia de la entidad en la nota. */
function impactOf(entities: MxEntity[]): NewsImpact {
  const strongest = Math.max(0, ...entities.map((e) => Math.abs(e.sentiment_score ?? 0)));
  const match = Math.max(0, ...entities.map((e) => e.match_score ?? 0));
  if (strongest >= 0.6 && match >= 20) return "alto";
  if (strongest >= 0.3 || match >= 20) return "medio";
  return "bajo";
}

/** Convierte un artículo de Marketaux al formato de ATLAS. */
export function mapArticle(a: MxArticle): NewsItem {
  const entities = a.entities ?? [];
  const tracked = entities
    .map((e) => ({ e, atlas: fromMarketauxSymbol(e.symbol) }))
    .filter((x): x is { e: MxEntity; atlas: string } => x.atlas !== null);
  const symbols = [...new Set(tracked.map((x) => x.atlas))];
  const argentina = entities.some((e) => e.country?.toLowerCase() === "ar");
  if (argentina && !symbols.includes("MERV")) symbols.push("MERV");
  const topics = [
    ...new Set([
      ...entities.map((e) => e.industry).filter((x): x is string => !!x && x !== "N/A"),
      ...(argentina ? ["Argentina"] : []),
    ]),
  ].slice(0, 4);
  const scored = (tracked.length ? tracked.map((x) => x.e) : entities)
    .map((e) => e.sentiment_score)
    .filter((x): x is number => typeof x === "number");
  return {
    id: `mx-${a.uuid}`,
    title: a.title,
    summary: trim(a.description || a.snippet || ""),
    source: a.source,
    publishedAt: a.published_at,
    symbols,
    topics,
    impact: impactOf(tracked.length ? tracked.map((x) => x.e) : entities),
    tone: toneOf(scored),
    url: a.url,
    sample: false,
  };
}

function key(): string {
  const k = process.env.MARKETAUX_API_KEY;
  if (!k) throw new Error("Falta MARKETAUX_API_KEY");
  return k;
}

async function query(params: Record<string, string>): Promise<MxArticle[]> {
  const qs = new URLSearchParams({ ...params, api_token: key() });
  // Cache de 10 minutos: cuida la cuota diaria del plan.
  const res = await fetch(`${BASE}?${qs}`, { next: { revalidate: 600 } });
  if (!res.ok) throw new Error(`Marketaux ${res.status}`);
  const body = (await res.json()) as { data?: MxArticle[]; error?: { message?: string } };
  if (body.error) throw new Error(body.error.message ?? "Error de Marketaux");
  return body.data ?? [];
}

export const marketauxProvider: NewsProvider = {
  id: "marketaux",
  label: "Marketaux",
  live: true,
  attribution: "Noticias: Marketaux y medios citados",
  async news(symbols: string[]): Promise<NewsItem[]> {
    const mx = [...new Set(symbols.map(toMarketauxSymbol).filter((s): s is string => s !== null))];
    const since = new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10);
    const languages = process.env.MARKETAUX_LANGUAGES ?? "es,en";
    const requests: Promise<MxArticle[]>[] = [
      // Mercado argentino: cubre bonos, Merval y acciones locales sin ADR.
      query({ countries: "ar", language: languages, published_after: since, limit: "20" }),
    ];
    if (mx.length) {
      requests.push(
        query({
          symbols: mx.slice(0, 20).join(","),
          filter_entities: "true",
          must_have_entities: "true",
          language: languages,
          published_after: since,
          limit: "20",
        }),
      );
    }
    const settled = await Promise.allSettled(requests);
    const ok = settled.filter((r): r is PromiseFulfilledResult<MxArticle[]> => r.status === "fulfilled");
    if (!ok.length) throw (settled[0] as PromiseRejectedResult).reason;
    const seen = new Set<string>();
    const out: NewsItem[] = [];
    for (const a of ok.flatMap((r) => r.value)) {
      if (seen.has(a.uuid)) continue;
      seen.add(a.uuid);
      out.push(mapArticle(a));
    }
    return out.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  },
};
