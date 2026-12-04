// Proveedor de demostración: series sintéticas, deterministas por símbolo y día.
// Sirve para desarrollar y mostrar el producto sin licencias de datos.
// Nunca debe presentarse como cotización real.

import { ASSETS, getAsset } from "../catalog";
import type { Candle, MarketProvider, NewsItem, NewsProvider, Quote, Range } from "./types";
import { RANGE_DAYS } from "./types";

const TOTAL_DAYS = 520;

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function tradingDays(count: number, end = new Date()): string[] {
  const days: string[] = [];
  const d = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  while (days.length < count) {
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) days.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return days.reverse();
}

// Factor de mercado común: hace que los activos de un mismo mercado se muevan juntos.
function marketFactor(key: string, n: number): number[] {
  const rand = mulberry32(hash(`factor:${key}`));
  return Array.from({ length: n }, () => gaussian(rand));
}

const cache = new Map<string, Candle[]>();

export function simulate(symbol: string, end = new Date()): Candle[] {
  const dayKey = end.toISOString().slice(0, 10);
  const key = `${symbol}:${dayKey}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const asset = getAsset(symbol);
  if (!asset) return [];
  const days = tradingDays(TOTAL_DAYS, end);
  const rand = mulberry32(hash(symbol));
  const factorKey = asset.currency === "USD" && asset.type !== "bono" ? "us" : asset.type === "bono" ? "bonos" : asset.type === "cedear" || asset.type === "etf" ? "us" : "ar";
  const factor = marketFactor(factorKey, days.length);
  const beta = asset.type === "indice" || asset.type === "etf" ? 1 : 0.75;
  const dt = 1 / 252;
  const sigma = asset.vol * Math.sqrt(dt);
  const mu = (asset.drift - 0.5 * asset.vol * asset.vol) * dt;

  // Se genera hacia atrás desde el precio base para que el último cierre quede cerca de él.
  const rets: number[] = days.map((_, i) => {
    const idio = gaussian(rand) * Math.sqrt(1 - beta * beta);
    return mu + sigma * (beta * factor[i] + idio);
  });
  const closes: number[] = new Array(days.length);
  closes[days.length - 1] = asset.base * (1 + (rand() - 0.5) * 0.04);
  for (let i = days.length - 1; i > 0; i--) closes[i - 1] = closes[i] / Math.exp(rets[i]);

  const decimals = asset.base < 200 ? 2 : asset.base < 5000 ? 1 : 0;
  const round = (x: number) => Number(x.toFixed(decimals));
  const avgVol = asset.type === "indice" ? 0 : Math.round((2_000_000 / Math.sqrt(asset.base)) * (0.6 + rand()));

  const candles: Candle[] = days.map((time, i) => {
    const close = closes[i];
    const open = i === 0 ? close : closes[i - 1] * (1 + gaussian(rand) * sigma * 0.25);
    const span = Math.abs(gaussian(rand)) * sigma * 0.6 * close;
    const high = Math.max(open, close) + span * rand();
    const low = Math.min(open, close) - span * rand();
    const volume = Math.round(avgVol * (0.5 + rand() + Math.abs(rets[i]) / (sigma || 1) * 0.4));
    return { time, open: round(open), high: round(high), low: round(low), close: round(close), volume };
  });

  cache.set(key, candles);
  return candles;
}

function toQuote(symbol: string): Quote | null {
  const c = simulate(symbol);
  if (c.length < 2) return null;
  const last = c[c.length - 1];
  const prev = c[c.length - 2];
  return {
    symbol,
    price: last.close,
    change: last.close - prev.close,
    changePct: (last.close / prev.close - 1) * 100,
    spark: c.slice(-30).map((x) => x.close),
    asOf: last.time,
  };
}

// Plantillas de noticias de ejemplo. Son ilustrativas: muestran cómo se ve
// el feed personalizado hasta conectar un proveedor de noticias con licencia.
const TEMPLATES: Array<Omit<NewsItem, "id" | "publishedAt" | "sample" | "source"> & { hoursAgo: number }> = [
  { title: "Ejemplo: los bancos argentinos lideran las subas del Merval en la apertura", summary: "Las acciones financieras suben ante una mayor demanda de crédito. Así se verá una noticia que mueve a tus bancos.", symbols: ["GGAL", "BMA", "MERV"], topics: ["Bancos", "Argentina"], impact: "alto", tone: "positivo", hoursAgo: 1 },
  { title: "Ejemplo: el petróleo cae y presiona a las energéticas locales", summary: "Una baja del crudo internacional suele pesar sobre YPF y Pampa. Ejemplo de alerta por sector.", symbols: ["YPFD", "PAMP"], topics: ["Energía", "Commodities"], impact: "medio", tone: "negativo", hoursAgo: 2 },
  { title: "Ejemplo: la Reserva Federal mantiene la tasa y los mercados de EE.UU. reaccionan", summary: "Las decisiones de tasas en EE.UU. afectan a CEDEARs, índices y bonos en dólares.", symbols: ["SPX", "NDX", "SPY", "AAPL", "MSFT"], topics: ["Tasas", "EE.UU."], impact: "alto", tone: "neutral", hoursAgo: 3 },
  { title: "Ejemplo: resultados trimestrales de una tecnológica superan lo esperado", summary: "Cuando una empresa presenta balances, el precio de su CEDEAR suele moverse con fuerza.", symbols: ["NVDA", "NDX"], topics: ["Balances", "Tecnología"], impact: "alto", tone: "positivo", hoursAgo: 5 },
  { title: "Ejemplo: el riesgo país baja y los Globales suben", summary: "Una caída del riesgo país suele valorizar los bonos soberanos en dólares.", symbols: ["GD30", "GD35", "AL30", "AE38"], topics: ["Bonos", "Riesgo país"], impact: "alto", tone: "positivo", hoursAgo: 6 },
  { title: "Ejemplo: el comercio electrónico regional crece y MercadoLibre gana terreno", summary: "Datos de un sector pueden anticipar el desempeño de las empresas que lo dominan.", symbols: ["MELI", "AMZN"], topics: ["Consumo", "Tecnología"], impact: "medio", tone: "positivo", hoursAgo: 9 },
  { title: "Ejemplo: el dólar MEP se mueve y cambia el precio de los CEDEARs", summary: "Los CEDEARs cotizan en pesos: si sube el dólar, suben aunque la acción no se mueva.", symbols: ["AAPL", "KO", "SPY", "MSFT", "NVDA"], topics: ["Dólar", "CEDEARs"], impact: "medio", tone: "neutral", hoursAgo: 12 },
  { title: "Ejemplo: el aluminio y el acero enfrentan nuevos aranceles", summary: "Las políticas comerciales pueden afectar a exportadoras como Aluar y Ternium.", symbols: ["ALUA", "TXAR"], topics: ["Materiales", "Comercio"], impact: "medio", tone: "negativo", hoursAgo: 20 },
  { title: "Ejemplo: Tesla ajusta precios y el mercado evalúa sus márgenes", summary: "Cambios de estrategia comercial pueden mover acciones muy volátiles.", symbols: ["TSLA"], topics: ["Automotriz"], impact: "medio", tone: "negativo", hoursAgo: 26 },
  { title: "Ejemplo: una bebida clásica, refugio en días de volatilidad", summary: "Las empresas de consumo masivo suelen caer menos cuando el mercado baja.", symbols: ["KO"], topics: ["Consumo", "Defensivas"], impact: "bajo", tone: "neutral", hoursAgo: 30 },
  { title: "Ejemplo: se publica el dato de inflación mensual", summary: "La inflación afecta las tasas en pesos, los bonos y el valor real de tu cartera.", symbols: ["MERV", "AL30", "GGAL"], topics: ["Inflación", "Argentina"], impact: "alto", tone: "neutral", hoursAgo: 34 },
  { title: "Ejemplo: Microsoft y Apple anuncian nuevas funciones de IA", summary: "Las novedades de producto pueden cambiar las expectativas de crecimiento.", symbols: ["MSFT", "AAPL"], topics: ["Tecnología", "IA"], impact: "bajo", tone: "positivo", hoursAgo: 44 },
];

export const demoProvider: MarketProvider & NewsProvider = {
  id: "demo",
  label: "Datos de demostración",
  live: false,
  delayMinutes: null,
  async history(symbol: string, range: Range) {
    return simulate(symbol.toUpperCase()).slice(-RANGE_DAYS[range]);
  },
  async quotes(symbols: string[]) {
    const list = symbols.length ? symbols : ASSETS.map((a) => a.symbol);
    return list.map((s) => toQuote(s.toUpperCase())).filter((q): q is Quote => q !== null);
  },
  async news() {
    const now = Date.now();
    return TEMPLATES.map((t, i) => ({
      id: `demo-${i}`,
      title: t.title,
      summary: t.summary,
      source: "ATLAS (ejemplo)",
      publishedAt: new Date(now - t.hoursAgo * 3600_000).toISOString(),
      symbols: t.symbols,
      topics: t.topics,
      impact: t.impact,
      tone: t.tone,
      sample: true,
    }));
  },
};
