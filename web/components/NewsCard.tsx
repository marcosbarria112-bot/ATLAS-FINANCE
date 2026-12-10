import Link from "next/link";
import type { NewsItem } from "@/lib/market/types";
import { timeAgo } from "@/lib/format";

const TONE: Record<string, string> = { positivo: "▲ Positiva", negativo: "▼ Negativa", neutral: "Neutral" };
const IMPACT = { alto: "Impacto alto", medio: "Impacto medio", bajo: "Impacto bajo" } as const;

export function NewsCard({ item, mine, compact, lead }: { item: NewsItem; mine: string[]; compact?: boolean; lead?: boolean }) {
  const hits = item.symbols.filter((s) => mine.includes(s));
  return (
    <article className={`news ${lead ? "news-lead" : ""}`}>
      <div className="news-meta">
        <span className={`news-tone ${item.tone}`}>{TONE[item.tone] ?? "Neutral"}</span>
        <span>{item.source}</span>
        <span>{timeAgo(item.publishedAt)}</span>
        {item.impact === "alto" && <span className="tag tag-warn">{IMPACT[item.impact]}</span>}
      </div>
      <h3 className="news-title">
        {item.url ? (
          <a href={item.url} target="_blank" rel="noopener noreferrer nofollow">{item.title}</a>
        ) : (
          item.title
        )}
      </h3>
      {!compact && <p className="news-sum">{item.summary}</p>}
      {!compact && item.url && (
        <a className="news-src" href={item.url} target="_blank" rel="noopener noreferrer nofollow">
          Leer la nota completa en {item.source} ↗
        </a>
      )}
      <div className="news-tags">
        {hits.length > 0 && <span className="tag tag-brass">Afecta a tu cartera</span>}
        {item.symbols.slice(0, compact ? 3 : 6).map((s) => (
          <Link key={s} href={`/graficos?s=${s}`} className={`tag ${hits.includes(s) ? "tag-brass" : ""}`}>{s}</Link>
        ))}
      </div>
    </article>
  );
}
