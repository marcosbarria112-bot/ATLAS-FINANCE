import type { NewsItem } from "./market/types";

const IMPACT_W = { alto: 3, medio: 2, bajo: 1 } as const;

/**
 * Ordena noticias por relevancia para el usuario: cuánto pesa en su cartera cada
 * activo mencionado, si lo sigue, el impacto y la antigüedad.
 */
export function rankNews(
  items: NewsItem[],
  weights: Record<string, number>,
  watchlist: string[],
  now = Date.now(),
): (NewsItem & { score: number; personal: boolean })[] {
  return items
    .map((n) => {
      const exposure = n.symbols.reduce((a, s) => a + (weights[s] ?? 0), 0);
      const watched = n.symbols.some((s) => watchlist.includes(s));
      const hours = Math.max((now - new Date(n.publishedAt).getTime()) / 3_600_000, 0);
      const recency = 1 / (1 + hours / 12);
      const score = exposure * 10 + (watched ? 2 : 0) + IMPACT_W[n.impact] * recency * 2;
      return { ...n, score, personal: exposure > 0 || watched };
    })
    .sort((a, b) => b.score - a.score);
}
