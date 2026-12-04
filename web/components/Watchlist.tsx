"use client";

import Link from "next/link";
import { getAsset, TYPE_LABEL } from "@/lib/catalog";
import { pct, price, tone } from "@/lib/format";
import { useQuotes } from "./data";
import { IconStar } from "./icons";
import { Sparkline } from "./Sparkline";
import { useStore } from "./store";

export function Watchlist() {
  const { watchlist, toggleWatch } = useStore();
  const { quotes, loading } = useQuotes(watchlist);
  const bySym = new Map(quotes.map((q) => [q.symbol, q]));
  return (
    <div className="panel">
      <div className="panel-head">
        <h2 className="h2">Activos que seguís</h2>
        <Link href="/graficos" className="btn btn-sm btn-ghost">Explorar</Link>
      </div>
      {watchlist.length === 0 && <p className="sub">Marcá activos con la estrella en Gráficos para seguirlos acá.</p>}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {watchlist.map((s) => {
          const a = getAsset(s);
          const q = bySym.get(s);
          if (!a) return null;
          return (
            <div key={s} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 84px 92px 28px", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid var(--line-soft)" }}>
              <Link href={`/graficos?s=${s}`} style={{ minWidth: 0 }}>
                <div className="sym-name">{s}</div>
                <div className="sym-sub" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name} · {TYPE_LABEL[a.type]}</div>
              </Link>
              {q ? <Sparkline values={q.spark} width={84} height={28} /> : <div className="skeleton" style={{ height: 20 }} />}
              <div style={{ textAlign: "right" }}>
                <div>{q ? price(q.price) : loading ? "…" : "—"}</div>
                {q && <div className={tone(q.changePct)} style={{ fontSize: 13 }}>{pct(q.changePct)}</div>}
              </div>
              <button className="btn-ghost" style={{ border: 0, background: "none", color: "var(--brass)", padding: 0 }} aria-label={`Dejar de seguir ${s}`} onClick={() => toggleWatch(s)}>
                <IconStar filled width={17} height={17} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
