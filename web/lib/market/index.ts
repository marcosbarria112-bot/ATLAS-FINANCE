import { getAsset } from "../catalog";
import { demoProvider } from "./demo";
import { marketauxProvider } from "./marketaux";
import { twelveDataProvider } from "./twelvedata";
import type { MarketProvider, NewsProvider } from "./types";

// Cada mercado puede usar un proveedor distinto (solo en el servidor):
//   MARKET_PROVIDER       proveedor por defecto para todo ("demo" si falta)
//   MARKET_PROVIDER_BYMA  acciones argentinas, CEDEARs, bonos y Merval
//   MARKET_PROVIDER_US    acciones e índices de EE.UU.
//   NEWS_PROVIDER         noticias ("demo" o "marketaux")

const PRICE_PROVIDERS: Record<string, MarketProvider> = {
  demo: demoProvider,
  twelvedata: twelveDataProvider,
};

const NEWS_PROVIDERS: Record<string, NewsProvider> = {
  demo: demoProvider,
  marketaux: marketauxProvider,
};

export type Venue = "byma" | "us";

/** Mercado del que sale el precio de un símbolo. */
export function venueOf(symbol: string): Venue {
  const asset = getAsset(symbol);
  if (!asset) return "us";
  return asset.market === "BYMA" || asset.symbol === "MERV" ? "byma" : "us";
}

function pick<T>(table: Record<string, T>, name: string | undefined, fallback: T): T {
  if (!name) return fallback;
  const p = table[name];
  if (!p) throw new Error(`Proveedor desconocido: ${name}`);
  return p;
}

function defaultProvider(): MarketProvider {
  return pick(PRICE_PROVIDERS, process.env.MARKET_PROVIDER, demoProvider);
}

/** Proveedor de precios para un símbolo, según su mercado. */
export function providerFor(symbol: string): MarketProvider {
  const venue = venueOf(symbol);
  const override = venue === "byma" ? process.env.MARKET_PROVIDER_BYMA : process.env.MARKET_PROVIDER_US;
  return override ? pick(PRICE_PROVIDERS, override, demoProvider) : defaultProvider();
}

/** Agrupa símbolos por proveedor para pedir cotizaciones en lote. */
export function groupByProvider(symbols: string[]): Map<MarketProvider, string[]> {
  const groups = new Map<MarketProvider, string[]>();
  for (const s of symbols) {
    const p = providerFor(s);
    groups.set(p, [...(groups.get(p) ?? []), s]);
  }
  return groups;
}

/** Proveedores de precios en uso para BYMA y EE.UU. (sin repetir). */
export function activeProviders(): MarketProvider[] {
  return [...new Set([providerFor("GGAL"), providerFor("SPX")])];
}

/**
 * Proveedor que usa toda la app: deriva cada símbolo al proveedor de su mercado.
 * `live` es true solo si todos los proveedores activos dan datos reales.
 */
export function getProvider(): MarketProvider {
  const active = activeProviders();
  if (active.length === 1) return active[0];
  return {
    id: active.map((p) => p.id).join("+"),
    label: active.map((p) => p.label).join(" + "),
    live: active.every((p) => p.live),
    attribution: active.map((p) => p.attribution).filter(Boolean).join(" · ") || undefined,
    history: (symbol, range) => providerFor(symbol).history(symbol, range),
    async quotes(symbols) {
      const groups = [...groupByProvider(symbols)];
      const results = await Promise.all(groups.map(([p, list]) => p.quotes(list)));
      return results.flat();
    },
  };
}

export function getNewsProvider(): NewsProvider {
  return pick(NEWS_PROVIDERS, process.env.NEWS_PROVIDER, demoProvider);
}

export * from "./types";
