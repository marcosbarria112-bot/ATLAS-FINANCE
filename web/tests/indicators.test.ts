import { describe, expect, it } from "vitest";
import { beta, correlation, ema, maxDrawdown, periodReturn, rebase, returns, rsi, rsiZone, sma } from "@/lib/indicators";

describe("indicadores", () => {
  it("sma calcula el promedio móvil y deja null al principio", () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });
  it("ema converge al valor constante", () => {
    const e = ema(Array(50).fill(10), 10);
    expect(e[49]).toBeCloseTo(10);
    expect(e[8]).toBeNull();
  });
  it("rsi es 100 si solo sube y 0 si solo baja", () => {
    const up = Array.from({ length: 30 }, (_, i) => 100 + i);
    const down = Array.from({ length: 30 }, (_, i) => 100 - i);
    expect(rsi(up).at(-1)).toBe(100);
    expect(rsi(down).at(-1)).toBe(0);
    expect(rsi(Array(30).fill(5)).at(-1)).toBe(50);
  });
  it("rsiZone clasifica", () => {
    expect(rsiZone(75)).toBe("sobrecompra");
    expect(rsiZone(25)).toBe("sobreventa");
    expect(rsiZone(50)).toBe("neutral");
    expect(rsiZone(null)).toBe("sin datos");
  });
  it("rendimiento y caída máxima", () => {
    expect(periodReturn([100, 110])).toBeCloseTo(0.1);
    expect(maxDrawdown([100, 120, 90, 130])).toBeCloseTo(-0.25);
  });
  it("correlación y beta", () => {
    const a = [0.01, -0.02, 0.03, 0.01, -0.01];
    expect(correlation(a, a)).toBeCloseTo(1);
    expect(correlation(a, a.map((x) => -x))).toBeCloseTo(-1);
    expect(beta(a.map((x) => 2 * x), a)).toBeCloseTo(2);
  });
  it("returns y rebase", () => {
    expect(returns([100, 110, 99])[1]).toBeCloseTo(-0.1);
    expect(rebase([50, 75])).toEqual([100, 150]);
  });
});
