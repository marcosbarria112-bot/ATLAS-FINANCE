// Adaptador para Twelve Data (https://twelvedata.com), un proveedor con planes
// de uso comercial. SIN PROBAR desde este entorno: requiere TWELVEDATA_API_KEY.
// Antes de lanzar, confirmar con el proveedor: licencia de redistribución
// (mostrar precios a usuarios finales), cobertura de BYMA y demora de los datos.

import { getAsset } from "../catalog";
import { demoProvider } from "./demo";
import type { Candle, MarketProvider, Quote, Range } from "./types";
import { RANGE_DAYS } from "./types";

const BASE = "https://api.twelvedata.com";

function key(): string {
  const k = process.env.TWELVEDATA_API_KEY;
  if (!k) throw new Error("Falta TWELVEDATA_API_KEY");
  return k;
}

/** Traduce el símbolo de ATLAS al del proveedor (supuesto: BYMA = exchange BCBA). */
function providerParams(symbol: string): Record<string, string> {
  const asset = getAsset(symbol);
  if (symbol === "SPX") return { symbol: "SPX" };
  if (symbol === "NDX") return { symbol: "NDX" };
  if (asset?.market === "BYMA") return { symbol, exchange: "BCBA" };
  return { symbol };
}

async function get<T>(path: string, params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams({ ...params, apikey: key() });
  const res = await fetch(`${BASE}${path}?${qs}`, { next: { revalidate: 60 } });
  if (!res.ok) throw new Error(`Twelve Data ${res.status}`);
  const body = (await res.json()) as T & { status?: string; message?: string };
  if (body.status === "error") throw new Error(body.message ?? "Error de Twelve Data");
  return body;
}

interface TdSeries {
  values: Array<{ datetime: string; open: string; high: string; low: string; close: string; volume?: string }>;
}

export const twelveDataProvider: MarketProvider = {
  id: "twelvedata",
  label: "Twelve Data",
  live: true,
  async history(symbol: string, range: Range): Promise<Candle[]> {
    const data = await get<TdSeries>("/time_series", {
      ...providerParams(symbol),
      interval: "1day",
      outputsize: String(RANGE_DAYS[range]),
    });
    return data.values
      .map((v) => ({
        time: v.datetime.slice(0, 10),
        open: Number(v.open),
        high: Number(v.high),
        low: Number(v.low),
        close: Number(v.close),
        volume: Number(v.volume ?? 0),
      }))
      .reverse();
  },
  async quotes(symbols: string[]): Promise<Quote[]> {
    const out = await Promise.all(
      symbols.map(async (s) => {
        try {
          const c = await this.history(s, "1M");
          if (c.length < 2) return null;
          const last = c[c.length - 1];
          const prev = c[c.length - 2];
          return {
            symbol: s,
            price: last.close,
            change: last.close - prev.close,
            changePct: (last.close / prev.close - 1) * 100,
            spark: c.map((x) => x.close),
            asOf: last.time,
          } satisfies Quote;
        } catch {
          return null;
        }
      }),
    );
    return out.filter((q): q is Quote => q !== null);
  },
  // Twelve Data no ofrece noticias: se mantiene el feed de ejemplo hasta sumar un proveedor de noticias.
  news: demoProvider.news,
};
