// Universo de activos que la app conoce. Los precios base y volatilidades
// solo alimentan el proveedor de demostración: no son cotizaciones reales.

export type AssetType = "accion" | "cedear" | "bono" | "indice" | "etf";
export type Currency = "ARS" | "USD";

export interface Asset {
  symbol: string;
  name: string;
  type: AssetType;
  currency: Currency;
  market: "BYMA" | "NYSE" | "NASDAQ" | "Índice";
  sector: string;
  /** Precio de referencia para la simulación (demo). */
  base: number;
  /** Volatilidad anual aproximada para la simulación (demo). */
  vol: number;
  /** Deriva anual para la simulación (demo). */
  drift: number;
}

export const TYPE_LABEL: Record<AssetType, string> = {
  accion: "Acción argentina",
  cedear: "CEDEAR",
  bono: "Bono",
  indice: "Índice",
  etf: "ETF",
};

export const TYPE_EXPLAIN: Record<AssetType, string> = {
  accion: "Una parte de una empresa argentina que cotiza en BYMA.",
  cedear:
    "Certificado que representa una acción extranjera y se compra en pesos en Argentina.",
  bono: "Un préstamo que le hacés a un gobierno o empresa a cambio de intereses.",
  indice: "Una canasta que resume cómo se mueve un mercado entero.",
  etf: "Un fondo que cotiza como una acción y replica un índice o sector.",
};

export const ASSETS: Asset[] = [
  { symbol: "GGAL", name: "Grupo Financiero Galicia", type: "accion", currency: "ARS", market: "BYMA", sector: "Bancos", base: 6150, vol: 0.52, drift: 0.35 },
  { symbol: "YPFD", name: "YPF", type: "accion", currency: "ARS", market: "BYMA", sector: "Energía", base: 41200, vol: 0.48, drift: 0.3 },
  { symbol: "PAMP", name: "Pampa Energía", type: "accion", currency: "ARS", market: "BYMA", sector: "Energía", base: 3720, vol: 0.44, drift: 0.28 },
  { symbol: "BMA", name: "Banco Macro", type: "accion", currency: "ARS", market: "BYMA", sector: "Bancos", base: 10850, vol: 0.5, drift: 0.3 },
  { symbol: "TXAR", name: "Ternium Argentina", type: "accion", currency: "ARS", market: "BYMA", sector: "Materiales", base: 980, vol: 0.4, drift: 0.12 },
  { symbol: "ALUA", name: "Aluar", type: "accion", currency: "ARS", market: "BYMA", sector: "Materiales", base: 905, vol: 0.38, drift: 0.15 },
  { symbol: "AAPL", name: "Apple", type: "cedear", currency: "ARS", market: "BYMA", sector: "Tecnología", base: 17400, vol: 0.27, drift: 0.14 },
  { symbol: "MSFT", name: "Microsoft", type: "cedear", currency: "ARS", market: "BYMA", sector: "Tecnología", base: 19800, vol: 0.25, drift: 0.15 },
  { symbol: "NVDA", name: "NVIDIA", type: "cedear", currency: "ARS", market: "BYMA", sector: "Semiconductores", base: 11300, vol: 0.5, drift: 0.35 },
  { symbol: "MELI", name: "MercadoLibre", type: "cedear", currency: "ARS", market: "BYMA", sector: "Comercio electrónico", base: 24600, vol: 0.4, drift: 0.2 },
  { symbol: "KO", name: "Coca-Cola", type: "cedear", currency: "ARS", market: "BYMA", sector: "Consumo", base: 18100, vol: 0.16, drift: 0.07 },
  { symbol: "AMZN", name: "Amazon", type: "cedear", currency: "ARS", market: "BYMA", sector: "Comercio electrónico", base: 2150, vol: 0.32, drift: 0.16 },
  { symbol: "TSLA", name: "Tesla", type: "cedear", currency: "ARS", market: "BYMA", sector: "Automotriz", base: 33800, vol: 0.6, drift: 0.18 },
  { symbol: "SPY", name: "SPDR S&P 500 (CEDEAR)", type: "etf", currency: "ARS", market: "BYMA", sector: "Índice EE.UU.", base: 40900, vol: 0.17, drift: 0.1 },
  { symbol: "AL30", name: "Bonar 2030", type: "bono", currency: "USD", market: "BYMA", sector: "Soberano ley local", base: 64.8, vol: 0.18, drift: 0.12 },
  { symbol: "GD30", name: "Global 2030", type: "bono", currency: "USD", market: "BYMA", sector: "Soberano ley NY", base: 66.1, vol: 0.17, drift: 0.12 },
  { symbol: "GD35", name: "Global 2035", type: "bono", currency: "USD", market: "BYMA", sector: "Soberano ley NY", base: 58.3, vol: 0.22, drift: 0.14 },
  { symbol: "AE38", name: "Bonar 2038", type: "bono", currency: "USD", market: "BYMA", sector: "Soberano ley local", base: 61.4, vol: 0.23, drift: 0.14 },
  { symbol: "MERV", name: "S&P Merval", type: "indice", currency: "ARS", market: "Índice", sector: "Índice Argentina", base: 2350000, vol: 0.42, drift: 0.3 },
  { symbol: "SPX", name: "S&P 500", type: "indice", currency: "USD", market: "Índice", sector: "Índice EE.UU.", base: 6400, vol: 0.16, drift: 0.09 },
  { symbol: "NDX", name: "Nasdaq 100", type: "indice", currency: "USD", market: "Índice", sector: "Índice EE.UU.", base: 22900, vol: 0.21, drift: 0.12 },
];

const BY_SYMBOL = new Map(ASSETS.map((a) => [a.symbol, a]));

export function getAsset(symbol: string): Asset | undefined {
  return BY_SYMBOL.get(symbol.toUpperCase());
}

export function searchAssets(query: string, limit = 8): Asset[] {
  const q = query.trim().toLowerCase();
  if (!q) return ASSETS.slice(0, limit);
  return ASSETS.filter(
    (a) => a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q),
  )
    .sort((a, b) => Number(b.symbol.toLowerCase().startsWith(q)) - Number(a.symbol.toLowerCase().startsWith(q)))
    .slice(0, limit);
}

/** Índice de referencia para medir beta según la moneda/mercado del activo. */
export function benchmarkFor(asset: Asset): string {
  if (asset.type === "accion" || asset.symbol === "MERV") return "MERV";
  return "SPX";
}
