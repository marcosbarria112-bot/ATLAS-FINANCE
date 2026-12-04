import { afterEach, describe, expect, it, vi } from "vitest";
import { getNewsProvider, getProvider, providerFor, venueOf } from "@/lib/market";
import { fromMarketauxSymbol, mapArticle, marketauxProvider, toMarketauxSymbol } from "@/lib/market/marketaux";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("ruteo de proveedores por mercado", () => {
  it("clasifica BYMA y EE.UU.", () => {
    expect(venueOf("GGAL")).toBe("byma");
    expect(venueOf("AAPL")).toBe("byma"); // CEDEAR
    expect(venueOf("AL30")).toBe("byma");
    expect(venueOf("MERV")).toBe("byma");
    expect(venueOf("SPX")).toBe("us");
  });

  it("usa demo si no hay configuración", () => {
    expect(getProvider().id).toBe("demo");
    expect(getNewsProvider().id).toBe("demo");
  });

  it("permite un proveedor distinto por mercado", () => {
    vi.stubEnv("MARKET_PROVIDER_US", "twelvedata");
    expect(providerFor("SPX").id).toBe("twelvedata");
    expect(providerFor("GGAL").id).toBe("demo");
    const p = getProvider();
    expect(p.id).toBe("demo+twelvedata");
    expect(p.live).toBe(false); // una parte sigue simulada
  });

  it("rechaza nombres de proveedor desconocidos", () => {
    vi.stubEnv("MARKET_PROVIDER", "yahoo");
    expect(() => getProvider()).toThrow(/desconocido/);
  });

  it("agrupa cotizaciones de varios proveedores", async () => {
    vi.stubEnv("MARKET_PROVIDER_US", "demo");
    vi.stubEnv("MARKET_PROVIDER_BYMA", "demo");
    const q = await getProvider().quotes(["GGAL", "SPX"]);
    expect(q.map((x) => x.symbol).sort()).toEqual(["GGAL", "SPX"]);
  });
});

describe("Marketaux", () => {
  it("traduce símbolos de ATLAS a tickers de EE.UU. y vuelta", () => {
    expect(toMarketauxSymbol("YPFD")).toBe("YPF");
    expect(toMarketauxSymbol("AAPL")).toBe("AAPL");
    expect(toMarketauxSymbol("AL30")).toBeNull();
    expect(fromMarketauxSymbol("PAM")).toBe("PAMP");
    expect(fromMarketauxSymbol("NVDA")).toBe("NVDA");
    expect(fromMarketauxSymbol("XOM")).toBeNull();
  });

  it("convierte un artículo: símbolos, tono, impacto y resumen corto", () => {
    const item = mapArticle({
      uuid: "u1",
      title: "YPF sube tras su balance",
      description: "x".repeat(400),
      url: "https://ejemplo.com/nota",
      published_at: "2026-12-03T12:00:00Z",
      source: "ejemplo.com",
      entities: [
        { symbol: "YPF", country: "ar", industry: "Energy", match_score: 40, sentiment_score: 0.7 },
        { symbol: "XOM", country: "us", industry: "Energy", match_score: 5, sentiment_score: -0.1 },
      ],
    });
    expect(item.symbols).toEqual(["YPFD", "MERV"]);
    expect(item.tone).toBe("positivo");
    expect(item.impact).toBe("alto");
    expect(item.topics).toContain("Argentina");
    expect(item.summary.length).toBeLessThanOrEqual(280);
    expect(item.sample).toBe(false);
    expect(item.url).toBe("https://ejemplo.com/nota");
  });

  it("pide noticias de Argentina y de la cartera, sin duplicados", async () => {
    vi.stubEnv("MARKETAUX_API_KEY", "test");
    const article = (uuid: string, at: string) => ({
      uuid, title: uuid, url: "https://x", published_at: at, source: "x", entities: [{ symbol: "AAPL", sentiment_score: -0.5 }],
    });
    const fetchMock = vi.fn(async (url: string) => {
      const u = new URL(url);
      const data = u.searchParams.get("countries")
        ? [article("a", "2026-12-03T10:00:00Z"), article("b", "2026-12-03T11:00:00Z")]
        : [article("b", "2026-12-03T11:00:00Z"), article("c", "2026-12-03T12:00:00Z")];
      return new Response(JSON.stringify({ data }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const items = await marketauxProvider.news(["AAPL", "AL30"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const symbolsParam = new URL(fetchMock.mock.calls[1][0]).searchParams.get("symbols");
    expect(symbolsParam).toBe("AAPL");
    expect(items.map((i) => i.title)).toEqual(["c", "b", "a"]);
    expect(items[0].tone).toBe("negativo");
  });

  it("falla con un mensaje claro si falta la clave", async () => {
    await expect(marketauxProvider.news(["AAPL"])).rejects.toThrow(/MARKETAUX_API_KEY/);
  });
});
