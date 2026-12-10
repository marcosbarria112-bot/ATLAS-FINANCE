"use client";

import Link from "next/link";
import { getAsset, TYPE_LABEL } from "@/lib/catalog";
import { pct, price, tone } from "@/lib/format";
import { useQuotes } from "./data";
import { IconStar } from "./icons";
import { Sparkline } from "./Sparkline";
import { SymBadge } from "./SymBadge";
import { useStore } from "./store";

export function Watchlist() {
  const { watchlist, toggleWatch } = useStore();
  const { quotes, loading } = useQuotes(watchlist);
  const bySym = new Map(quotes.map((q) => [q.symbol, q]));
  return (
    <div className="panel panel-flush">
      <div className="panel-head">
        <h2 className="h2">Activos que seguís</h2>
        <Link href="/graficos" className="btn btn-sm btn-ghost">Explorar</Link>
      </div>
      {watchlist.length === 0 && <p className="sub" style={{ padding: "12px 16px", margin: 0 }}>Marcá activos con la estrella en Gráficos para seguirlos acá.</p>}
      <div>
        {watchlist.map((s) => {
          const a = getAsset(s);
          const q = bySym.get(s);
          if (!a) return null;
          return (
            <div key={s} className="wl-row">
              <Link href={`/graficos?s=${s}`} className="sym" style={{ minWidth: 0 }}>
                <SymBadge symbol={s} type={a.type} />
                <span style={{ minWidth: 0 }}>
                  <span className="sym-name" style={{ display: "block" }}>{s}</span>
                  <span className="sym-sub wl-name" style={{ display: "block" }}>{a.name} · {TYPE_LABEL[a.type]}</span>
                </span>
              </Link>
              {q ? <Sparkline values={q.spark} width={76} height={26} /> : <div className="skeleton" style={{ height: 20 }} />}
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 700 }}>{q ? price(q.price) : loading ? "…" : "—"}</div>
                {q && <div className={tone(q.changePct)} style={{ fontSize: 12.5, fontWeight: 600 }}>{pct(q.changePct)}</div>}
              </div>
              <button className="wl-star" aria-label={`Dejar de seguir ${s}`} title="Dejar de seguir" onClick={() => toggleWatch(s)}>
                <IconStar filled width={16} height={16} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
