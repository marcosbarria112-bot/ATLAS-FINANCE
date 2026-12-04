// Cálculos de cartera. Puros y testeados; el guardado vive en components/store.tsx.

import { getAsset, type AssetType } from "./catalog";
import type { Quote } from "./market/types";

export interface Holding {
  id: string;
  symbol: string;
  /** Cantidad de unidades. En bonos, valor nominal (VN). */
  quantity: number;
  /** Precio promedio de compra, en la moneda de cotización del activo. */
  avgPrice: number;
  date: string;
}

export interface Position extends Holding {
  name: string;
  type: AssetType;
  currency: "ARS" | "USD";
  price: number;
  dayChangePct: number;
  /** Valor y costo convertidos a pesos. */
  valueArs: number;
  costArs: number;
  pnlArs: number;
  pnlPct: number;
  weight: number;
}

export interface PortfolioSummary {
  positions: Position[];
  valueArs: number;
  costArs: number;
  pnlArs: number;
  pnlPct: number;
  dayChangeArs: number;
  byType: { type: AssetType; valueArs: number; weight: number }[];
  usdExposure: number;
  topWeight: number;
  /** Índice de Herfindahl normalizado: 0 = muy diversificada, 1 = todo en un activo. */
  concentration: number;
}

/** En bonos el precio se expresa cada 100 de valor nominal. */
export function unitValue(type: AssetType, price: number): number {
  return type === "bono" ? price / 100 : price;
}

export function summarize(holdings: Holding[], quotes: Quote[], fx: number): PortfolioSummary {
  const qmap = new Map(quotes.map((q) => [q.symbol, q]));
  const raw = holdings.flatMap((h) => {
    const asset = getAsset(h.symbol);
    const q = qmap.get(h.symbol);
    if (!asset) return [];
    const price = q?.price ?? h.avgPrice;
    const toArs = asset.currency === "USD" ? fx : 1;
    const valueArs = h.quantity * unitValue(asset.type, price) * toArs;
    const costArs = h.quantity * unitValue(asset.type, h.avgPrice) * toArs;
    return [
      {
        ...h,
        name: asset.name,
        type: asset.type,
        currency: asset.currency,
        price,
        dayChangePct: q?.changePct ?? 0,
        valueArs,
        costArs,
        pnlArs: valueArs - costArs,
        pnlPct: costArs ? valueArs / costArs - 1 : 0,
        weight: 0,
      } satisfies Position,
    ];
  });
  const valueArs = raw.reduce((a, p) => a + p.valueArs, 0);
  const costArs = raw.reduce((a, p) => a + p.costArs, 0);
  const positions = raw
    .map((p) => ({ ...p, weight: valueArs ? p.valueArs / valueArs : 0 }))
    .sort((a, b) => b.valueArs - a.valueArs);

  const typeMap = new Map<AssetType, number>();
  for (const p of positions) typeMap.set(p.type, (typeMap.get(p.type) ?? 0) + p.valueArs);
  const byType = [...typeMap.entries()]
    .map(([type, v]) => ({ type, valueArs: v, weight: valueArs ? v / valueArs : 0 }))
    .sort((a, b) => b.valueArs - a.valueArs);

  // CEDEARs, ETFs en BYMA y activos en USD siguen al dólar.
  const usdLinked = positions
    .filter((p) => p.currency === "USD" || p.type === "cedear" || p.type === "etf")
    .reduce((a, p) => a + p.valueArs, 0);

  const n = positions.length;
  const hhi = positions.reduce((a, p) => a + p.weight ** 2, 0);
  const concentration = n > 1 ? (hhi - 1 / n) / (1 - 1 / n) : n === 1 ? 1 : 0;

  const dayChangeArs = positions.reduce(
    (a, p) => a + p.valueArs - p.valueArs / (1 + p.dayChangePct / 100),
    0,
  );

  return {
    positions,
    valueArs,
    costArs,
    pnlArs: valueArs - costArs,
    pnlPct: costArs ? valueArs / costArs - 1 : 0,
    dayChangeArs,
    byType,
    usdExposure: valueArs ? usdLinked / valueArs : 0,
    topWeight: positions[0]?.weight ?? 0,
    concentration,
  };
}

export function diversificationLabel(s: PortfolioSummary): { label: string; tone: "up" | "warn" | "down" } {
  if (s.positions.length === 0) return { label: "Sin posiciones", tone: "warn" };
  if (s.topWeight > 0.5 || s.concentration > 0.4) return { label: "Concentrada", tone: "down" };
  if (s.topWeight > 0.3 || s.byType.length < 2) return { label: "Mejorable", tone: "warn" };
  return { label: "Bien repartida", tone: "up" };
}

/** Serie histórica del valor de la cartera (cantidades actuales sobre precios pasados). */
export function equityCurve(
  holdings: Holding[],
  histories: Record<string, { time: string; close: number }[]>,
  fx: number,
): { time: string; value: number }[] {
  const series = holdings
    .map((h) => ({ h, asset: getAsset(h.symbol), hist: histories[h.symbol] }))
    .filter((x) => x.asset && x.hist?.length);
  if (!series.length) return [];
  const len = Math.min(...series.map((x) => x.hist.length));
  const out: { time: string; value: number }[] = [];
  for (let i = 0; i < len; i++) {
    let v = 0;
    let time = "";
    for (const { h, asset, hist } of series) {
      const bar = hist[hist.length - len + i];
      time = bar.time;
      v += h.quantity * unitValue(asset!.type, bar.close) * (asset!.currency === "USD" ? fx : 1);
    }
    out.push({ time, value: v });
  }
  return out;
}

export const SAMPLE_HOLDINGS: Holding[] = [
  { id: "s1", symbol: "GGAL", quantity: 120, avgPrice: 4980, date: "2025-03-10" },
  { id: "s2", symbol: "AAPL", quantity: 25, avgPrice: 15200, date: "2025-05-02" },
  { id: "s3", symbol: "MELI", quantity: 12, avgPrice: 21900, date: "2025-06-18" },
  { id: "s4", symbol: "GD30", quantity: 1200, avgPrice: 58.4, date: "2025-02-21" },
  { id: "s5", symbol: "SPY", quantity: 8, avgPrice: 36100, date: "2025-08-05" },
  { id: "s6", symbol: "YPFD", quantity: 10, avgPrice: 38900, date: "2025-09-12" },
];
