// Indicadores técnicos y métricas de riesgo. Funciones puras, testeadas en
// tests/indicators.test.ts. Portadas de atlas/indicators.py (rama de precios reales).

export const TRADING_DAYS = 252;

export function sma(values: number[], window: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= window) sum -= values[i - window];
    if (i >= window - 1) out[i] = sum / window;
  }
  return out;
}

export function ema(values: number[], window: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  const k = 2 / (window + 1);
  let prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    prev = prev === null ? values[i] : values[i] * k + prev * (1 - k);
    if (i >= window - 1) out[i] = prev;
  }
  return out;
}

/** RSI con suavizado de Wilder. */
export function rsi(values: number[], window = 14): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length <= window) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= window; i++) {
    const d = values[i] - values[i - 1];
    if (d > 0) gain += d;
    else loss -= d;
  }
  gain /= window;
  loss /= window;
  const calc = (g: number, l: number) => (l === 0 ? (g === 0 ? 50 : 100) : 100 - 100 / (1 + g / l));
  out[window] = calc(gain, loss);
  for (let i = window + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    gain = (gain * (window - 1) + Math.max(d, 0)) / window;
    loss = (loss * (window - 1) + Math.max(-d, 0)) / window;
    out[i] = calc(gain, loss);
  }
  return out;
}

export function returns(values: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < values.length; i++) out.push(values[i] / values[i - 1] - 1);
  return out;
}

export function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
}

export function stdev(xs: number[]): number {
  if (xs.length < 2) return NaN;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

export function periodReturn(values: number[]): number {
  if (values.length < 2) return NaN;
  return values[values.length - 1] / values[0] - 1;
}

export function annualizedVolatility(values: number[]): number {
  return stdev(returns(values)) * Math.sqrt(TRADING_DAYS);
}

export function maxDrawdown(values: number[]): number {
  let peak = -Infinity;
  let worst = 0;
  for (const v of values) {
    peak = Math.max(peak, v);
    worst = Math.min(worst, v / peak - 1);
  }
  return values.length ? worst : NaN;
}

export function correlation(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 3) return NaN;
  const x = a.slice(-n);
  const y = b.slice(-n);
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN;
}

/** Beta de los rendimientos de `asset` contra `bench`. */
export function beta(asset: number[], bench: number[]): number {
  const n = Math.min(asset.length, bench.length);
  const x = bench.slice(-n);
  const y = asset.slice(-n);
  const mx = mean(x);
  const my = mean(y);
  let cov = 0;
  let varx = 0;
  for (let i = 0; i < n; i++) {
    cov += (x[i] - mx) * (y[i] - my);
    varx += (x[i] - mx) ** 2;
  }
  return varx ? cov / varx : NaN;
}

/** Sharpe anualizado con tasa libre de riesgo anual `rf`. */
export function sharpe(values: number[], rf = 0.04): number {
  const r = returns(values);
  const sd = stdev(r);
  if (!sd) return NaN;
  return ((mean(r) - rf / TRADING_DAYS) / sd) * Math.sqrt(TRADING_DAYS);
}

export type RsiZone = "sobrecompra" | "sobreventa" | "neutral" | "sin datos";

export function rsiZone(value: number | null | undefined, low = 30, high = 70): RsiZone {
  if (value === null || value === undefined || Number.isNaN(value)) return "sin datos";
  if (value >= high) return "sobrecompra";
  if (value <= low) return "sobreventa";
  return "neutral";
}

/** Último valor no nulo de una serie. */
export function last<T>(xs: (T | null)[]): T | null {
  for (let i = xs.length - 1; i >= 0; i--) if (xs[i] !== null) return xs[i];
  return null;
}

/** Normaliza una serie a base 100. */
export function rebase(values: number[]): number[] {
  if (!values.length) return [];
  return values.map((v) => (v / values[0]) * 100);
}
