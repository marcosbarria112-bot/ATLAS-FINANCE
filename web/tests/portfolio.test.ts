import { describe, expect, it } from "vitest";
import { diversificationLabel, equityCurve, summarize, type Holding } from "@/lib/portfolio";
import type { Quote } from "@/lib/market/types";

const q = (symbol: string, price: number, changePct = 0): Quote => ({ symbol, price, change: 0, changePct, spark: [], asOf: "2026-12-03" });

describe("cartera", () => {
  const holdings: Holding[] = [
    { id: "1", symbol: "GGAL", quantity: 10, avgPrice: 100, date: "2026-01-01" },
    { id: "2", symbol: "GD30", quantity: 1000, avgPrice: 50, date: "2026-01-01" },
  ];
  it("valúa bonos cada 100 VN y convierte USD con el dólar de referencia", () => {
    const s = summarize(holdings, [q("GGAL", 200), q("GD30", 60)], 1000);
    const gd = s.positions.find((p) => p.symbol === "GD30")!;
    expect(gd.valueArs).toBe(1000 * 0.6 * 1000);
    expect(gd.costArs).toBe(1000 * 0.5 * 1000);
    const gg = s.positions.find((p) => p.symbol === "GGAL")!;
    expect(gg.pnlPct).toBeCloseTo(1);
    expect(s.valueArs).toBe(600_000 + 2000);
    expect(s.positions[0].symbol).toBe("GD30");
    expect(s.usdExposure).toBeCloseTo(600_000 / 602_000);
  });
  it("usa el precio de compra si falta la cotización", () => {
    const s = summarize(holdings.slice(0, 1), [], 1000);
    expect(s.pnlArs).toBe(0);
  });
  it("calcula la variación del día", () => {
    const s = summarize(holdings.slice(0, 1), [q("GGAL", 110, 10)], 1000);
    expect(s.dayChangeArs).toBeCloseTo(100);
  });
  it("detecta concentración", () => {
    const s = summarize(holdings, [q("GGAL", 200), q("GD30", 60)], 1000);
    expect(diversificationLabel(s).label).toBe("Concentrada");
  });
  it("arma la curva de valor con las cantidades actuales", () => {
    const curve = equityCurve(holdings.slice(0, 1), { GGAL: [{ time: "a", close: 1 }, { time: "b", close: 2 }] }, 1000);
    expect(curve).toEqual([{ time: "a", value: 10 }, { time: "b", value: 20 }]);
  });
});
