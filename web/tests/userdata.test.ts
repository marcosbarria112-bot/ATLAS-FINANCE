import { describe, expect, it } from "vitest";
import { alertsFrom, parseDrawings, parseImport, parseUserData, ValidationError } from "@/lib/userdata";

const valid = {
  level: "intermedio",
  onboarded: true,
  holdings: [{ id: "a1", symbol: "GGAL", quantity: 10, avgPrice: 100, date: "2026-01-02" }],
  watchlist: ["GGAL", "SPY", "GGAL"],
  fx: 1200,
};

describe("validación de datos de usuario", () => {
  it("acepta datos válidos y quita repetidos de la lista de seguimiento", () => {
    const d = parseUserData(valid);
    expect(d.watchlist).toEqual(["GGAL", "SPY"]);
    expect(d.holdings[0].avgPrice).toBe(100);
  });

  it("descarta campos que no son parte del esquema", () => {
    const d = parseUserData({ ...valid, isAdmin: true, holdings: [{ ...valid.holdings[0], userId: "otro" }] });
    expect(d).not.toHaveProperty("isAdmin");
    expect(d.holdings[0]).not.toHaveProperty("userId");
  });

  it.each([
    ["nivel desconocido", { ...valid, level: "dios" }],
    ["cantidad negativa", { ...valid, holdings: [{ ...valid.holdings[0], quantity: -1 }] }],
    ["símbolo con SQL", { ...valid, watchlist: ["GGAL'; drop table holding;--"] }],
    ["dólar en cero", { ...valid, fx: 0 }],
    ["ids repetidos", { ...valid, holdings: [valid.holdings[0], valid.holdings[0]] }],
    ["cartera gigante", { ...valid, holdings: Array.from({ length: 501 }, (_, i) => ({ ...valid.holdings[0], id: `h${i}` })) }],
  ])("rechaza %s", (_, data) => {
    expect(() => parseUserData(data)).toThrow(ValidationError);
  });

  it("valida dibujos y deriva alertas solo de líneas horizontales marcadas", () => {
    const ds = parseDrawings([
      { id: "d1", kind: "hline", a: { t: "2026-11-10", p: 5000 }, alert: true },
      { id: "d2", kind: "hline", a: { t: "2026-11-10", p: 4000 } },
      { id: "d3", kind: "trend", a: { t: "2026-10-01", p: 1 }, b: { t: "2026-11-01", p: 2 }, alert: true },
    ]);
    expect(ds[2]).not.toHaveProperty("alert");
    expect(alertsFrom(ds)).toEqual([{ drawingId: "d1", price: 5000 }]);
    expect(() => parseDrawings([{ id: "x", kind: "trend", a: { t: "2026-10-01", p: 1 } }])).toThrow(ValidationError);
  });

  it("importa datos de invitado e ignora activos sin dibujos", () => {
    const p = parseImport({ data: valid, drawings: { GGAL: [{ id: "d1", kind: "hline", a: { t: "2026-11-10", p: 5 } }], SPY: [] } });
    expect(Object.keys(p.drawings)).toEqual(["GGAL"]);
    expect(() => parseImport({ data: valid, drawings: { "../etc": [] } })).not.toThrow();
    expect(() => parseImport({ data: valid, drawings: { "../etc": [{ id: "d1", kind: "hline", a: { t: "2026-11-10", p: 5 } }] } })).toThrow(ValidationError);
  });
});
