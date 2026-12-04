import { describe, expect, it } from "vitest";
import { detectSymbols, localAnswer } from "@/lib/analyst";
import { demoProvider } from "@/lib/market/demo";
import { rankNews } from "@/lib/news";

describe("analista local", () => {
  it("detecta símbolos y nombres", () => {
    expect(detectSymbols("Compará AAPL y MSFT")).toEqual(["AAPL", "MSFT"]);
    expect(detectSymbols("¿cómo viene galicia?")).toContain("GGAL");
    expect(detectSymbols("el merval hoy")).toContain("MERV");
  });
  it("explica términos", async () => {
    const r = await localAnswer({ question: "¿Qué es un CEDEAR?", level: "principiante", holdings: [], fx: 1000 }, demoProvider);
    expect(r).toContain("CEDEAR");
    expect(r).toContain("no es asesoramiento financiero");
  });
  it("compara dos activos según el nivel", async () => {
    const r = await localAnswer({ question: "AAPL vs MSFT", level: "experto", holdings: [], fx: 1000 }, demoProvider);
    expect(r).toMatch(/Sharpe/);
  });
  it("revisa la cartera", async () => {
    const r = await localAnswer({ question: "¿mi cartera está bien?", level: "principiante", holdings: [{ id: "1", symbol: "KO", quantity: 1, avgPrice: 100, date: "x" }], fx: 1000 }, demoProvider);
    expect(r).toMatch(/Tu cartera vale/);
  });
});

describe("demo y noticias", () => {
  it("el proveedor demo es determinista y marca sus noticias como ejemplo", async () => {
    const a = await demoProvider.history("GGAL", "1M");
    const b = await demoProvider.history("GGAL", "1M");
    expect(a).toEqual(b);
    expect(a.length).toBe(22);
    expect(a.every((c) => c.high >= Math.max(c.open, c.close) && c.low <= Math.min(c.open, c.close))).toBe(true);
    const news = await demoProvider.news([]);
    expect(news.every((n) => n.sample)).toBe(true);
  });
  it("prioriza noticias de la cartera", async () => {
    const news = await demoProvider.news([]);
    const ranked = rankNews(news, { KO: 0.9 }, []);
    expect(ranked[0].symbols).toContain("KO");
    expect(ranked[0].personal).toBe(true);
  });
});
