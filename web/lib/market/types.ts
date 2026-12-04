// Contrato que cualquier proveedor de datos de mercado debe cumplir.
// La app solo habla con esta interfaz: cambiar de proveedor no toca la UI.

export interface Candle {
  /** Fecha en formato YYYY-MM-DD (velas diarias). */
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Quote {
  symbol: string;
  price: number;
  change: number;
  changePct: number;
  /** Últimos ~30 cierres, para mini gráficos. */
  spark: number[];
  asOf: string;
}

export type NewsImpact = "alto" | "medio" | "bajo";
export type NewsTone = "positivo" | "negativo" | "neutral";

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  publishedAt: string;
  symbols: string[];
  topics: string[];
  impact: NewsImpact;
  tone: NewsTone;
  url?: string;
  /** true cuando el ítem es de ejemplo y no una noticia real. */
  sample: boolean;
}

export type Range = "1M" | "3M" | "6M" | "1A" | "2A";

export const RANGE_DAYS: Record<Range, number> = {
  "1M": 22,
  "3M": 66,
  "6M": 130,
  "1A": 252,
  "2A": 504,
};

export interface MarketProvider {
  id: string;
  label: string;
  /** Si los datos son reales y aptos para mostrar como cotizaciones. */
  live: boolean;
  /** Demora de los precios en minutos (0 = tiempo real, null = fin del día). */
  delayMinutes?: number | null;
  /** Texto de atribución que exige la licencia del proveedor. */
  attribution?: string;
  history(symbol: string, range: Range): Promise<Candle[]>;
  quotes(symbols: string[]): Promise<Quote[]>;
}

export interface NewsProvider {
  id: string;
  label: string;
  /** Si las noticias son reales (false = feed de ejemplo). */
  live: boolean;
  attribution?: string;
  news(symbols: string[]): Promise<NewsItem[]>;
}
