// Métricas de alto nivel (perfil de activo, comparación, cartera) y textos
// adaptados al nivel del usuario. Sin efectos: lo usan la UI y el analista IA.

import { getAsset, TYPE_LABEL, type Asset } from "./catalog";
import {
  annualizedVolatility,
  beta,
  correlation,
  last,
  maxDrawdown,
  periodReturn,
  returns,
  rsi,
  rsiZone,
  sharpe,
  sma,
  type RsiZone,
} from "./indicators";
import type { Level } from "./level";
import type { Candle } from "./market/types";

export interface Profile {
  symbol: string;
  name: string;
  price: number;
  ret1m: number;
  ret3m: number;
  ret1y: number;
  vol: number;
  maxDD: number;
  sharpe: number;
  beta: number;
  rsi: number | null;
  rsiZone: RsiZone;
  sma50: number | null;
  sma200: number | null;
  trend: "alcista" | "bajista" | "lateral";
}

function retOver(closes: number[], days: number): number {
  return periodReturn(closes.slice(-days - 1));
}

export function profile(symbol: string, candles: Candle[], bench?: Candle[]): Profile {
  const closes = candles.map((c) => c.close);
  const asset = getAsset(symbol);
  const s50 = last(sma(closes, 50));
  const s200 = last(sma(closes, 200));
  const price = closes[closes.length - 1];
  const r = last(rsi(closes));
  let trend: Profile["trend"] = "lateral";
  if (s50 !== null) {
    if (price > s50 * 1.01 && (s200 === null || s50 >= s200)) trend = "alcista";
    else if (price < s50 * 0.99 && (s200 === null || s50 <= s200)) trend = "bajista";
  }
  const year = closes.slice(-253);
  const benchCloses = bench?.map((c) => c.close).slice(-253);
  return {
    symbol,
    name: asset?.name ?? symbol,
    price,
    ret1m: retOver(closes, 21),
    ret3m: retOver(closes, 63),
    ret1y: retOver(closes, 252),
    vol: annualizedVolatility(year),
    maxDD: maxDrawdown(year),
    sharpe: sharpe(year),
    beta: benchCloses ? beta(returns(year), returns(benchCloses)) : NaN,
    rsi: r,
    rsiZone: rsiZone(r),
    sma50: s50,
    sma200: s200,
    trend,
  };
}

export function riskLabel(vol: number): "bajo" | "moderado" | "alto" | "muy alto" {
  if (vol < 0.15) return "bajo";
  if (vol < 0.3) return "moderado";
  if (vol < 0.5) return "alto";
  return "muy alto";
}

const pct = (x: number, d = 1) =>
  Number.isFinite(x) ? `${x >= 0 ? "+" : ""}${(x * 100).toFixed(d).replace(".", ",")}%` : "s/d";
const num = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d).replace(".", ",") : "s/d");

export function describeProfile(p: Profile, level: Level, asset?: Asset): string {
  const kind = asset ? TYPE_LABEL[asset.type] : "Activo";
  if (level === "principiante") {
    const mood =
      p.trend === "alcista" ? "viene subiendo de forma sostenida" : p.trend === "bajista" ? "viene en baja" : "se mueve de lado, sin una dirección clara";
    return [
      `**${p.name} (${p.symbol})** es un ${kind.toLowerCase()} que ${mood}.`,
      `En el último año ${p.ret1y >= 0 ? "ganó" : "perdió"} ${pct(Math.abs(p.ret1y)).replace("+", "")}. Su nivel de riesgo es **${riskLabel(p.vol)}**: ${
        riskLabel(p.vol) === "bajo" || riskLabel(p.vol) === "moderado"
          ? "sus subas y bajas suelen ser tranquilas."
          : "puede tener días de subas y bajas fuertes, así que pensá cuánto de tus ahorros podrías exponer a esos movimientos."
      }`,
      `En su peor momento del año llegó a caer ${pct(Math.abs(p.maxDD)).replace("+", "")} desde su máximo. Preguntate si podrías aguantar una caída así sin vender.`,
    ].join("\n\n");
  }
  if (level === "intermedio") {
    return [
      `**${p.symbol}** · tendencia ${p.trend}. Precio ${p.sma50 !== null && p.price > p.sma50 ? "por encima" : "por debajo"} de la media de 50 ruedas.`,
      `Rendimientos: 1 mes ${pct(p.ret1m)}, 3 meses ${pct(p.ret3m)}, 1 año ${pct(p.ret1y)}.`,
      `Riesgo: volatilidad anual ${pct(p.vol).replace("+", "")} (${riskLabel(p.vol)}), caída máxima ${pct(p.maxDD)}.`,
      `RSI(14) en ${num(p.rsi ?? NaN, 0)}: zona ${p.rsiZone}.${p.rsiZone === "sobrecompra" ? " Tras subas fuertes suele haber pausas o correcciones." : p.rsiZone === "sobreventa" ? " Tras caídas fuertes suele haber rebotes, aunque no siempre." : ""}`,
    ].join("\n\n");
  }
  return [
    `**${p.symbol}** | Px ${num(p.price)} | SMA50 ${num(p.sma50 ?? NaN)} | SMA200 ${num(p.sma200 ?? NaN)} | tendencia ${p.trend}`,
    `Ret 1M ${pct(p.ret1m)} · 3M ${pct(p.ret3m)} · 12M ${pct(p.ret1y)}`,
    `σ anual ${pct(p.vol).replace("+", "")} · MDD ${pct(p.maxDD)} · Sharpe ${num(p.sharpe)} · β ${num(p.beta)} · RSI14 ${num(p.rsi ?? NaN, 1)} (${p.rsiZone})`,
    p.sma50 !== null && p.sma200 !== null
      ? p.sma50 > p.sma200
        ? "Estructura de medias alcista (SMA50 > SMA200). Vigilar pérdida de SMA50 como primera señal de debilidad."
        : "Estructura de medias bajista (SMA50 < SMA200). Un cruce al alza confirmaría cambio de tendencia."
      : "Historia insuficiente para SMA200.",
  ].join("\n\n");
}

export interface Comparison {
  a: Profile;
  b: Profile;
  corr: number;
  winnerReturn: string;
  lowerRisk: string;
  betterSharpe: string;
}

export function compare(a: Profile, b: Profile, ca: Candle[], cb: Candle[]): Comparison {
  const n = Math.min(ca.length, cb.length, 253);
  const ra = returns(ca.slice(-n).map((c) => c.close));
  const rb = returns(cb.slice(-n).map((c) => c.close));
  return {
    a,
    b,
    corr: correlation(ra, rb),
    winnerReturn: a.ret1y >= b.ret1y ? a.symbol : b.symbol,
    lowerRisk: a.vol <= b.vol ? a.symbol : b.symbol,
    betterSharpe: (a.sharpe || -Infinity) >= (b.sharpe || -Infinity) ? a.symbol : b.symbol,
  };
}

export function describeComparison(c: Comparison, level: Level): string {
  const { a, b } = c;
  if (level === "principiante") {
    return [
      `En el último año **${c.winnerReturn}** rindió más (${a.symbol} ${pct(a.ret1y)} contra ${b.symbol} ${pct(b.ret1y)}).`,
      `**${c.lowerRisk}** fue el más tranquilo: sus subas y bajas fueron menos bruscas.`,
      c.corr > 0.6
        ? "Se mueven bastante parecido, así que tener los dos no reparte mucho el riesgo."
        : c.corr < 0.3
          ? "Se mueven de forma bastante distinta: combinarlos ayuda a repartir el riesgo."
          : "Se parecen solo en parte: combinarlos reparte algo el riesgo.",
      "Recordá: que haya rendido más en el pasado no garantiza que lo haga en el futuro.",
    ].join("\n\n");
  }
  if (level === "intermedio") {
    return [
      `Rendimiento 12M: ${a.symbol} ${pct(a.ret1y)} vs ${b.symbol} ${pct(b.ret1y)}.`,
      `Volatilidad: ${pct(a.vol).replace("+", "")} vs ${pct(b.vol).replace("+", "")}. Caída máxima: ${pct(a.maxDD)} vs ${pct(b.maxDD)}.`,
      `Mejor relación rendimiento/riesgo (Sharpe): **${c.betterSharpe}**. Correlación ${num(c.corr)}.`,
    ].join("\n\n");
  }
  return [
    `${a.symbol} vs ${b.symbol} (252 ruedas)`,
    `Ret ${pct(a.ret1y)} / ${pct(b.ret1y)} · σ ${pct(a.vol).replace("+", "")} / ${pct(b.vol).replace("+", "")} · MDD ${pct(a.maxDD)} / ${pct(b.maxDD)}`,
    `Sharpe ${num(a.sharpe)} / ${num(b.sharpe)} · β ${num(a.beta)} / ${num(b.beta)} · ρ ${num(c.corr)}`,
    c.corr < 0.5
      ? "ρ baja: el par aporta diversificación; un mix por paridad de riesgo ponderaría por 1/σ."
      : "ρ alta: exposición redundante; el par se comporta como un único factor.",
  ].join("\n\n");
}
