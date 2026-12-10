"use client";

import { useMemo, useState } from "react";
import { rankNews } from "@/lib/news";
import { summarize } from "@/lib/portfolio";
import { useNews, useQuotes } from "@/components/data";
import { IconInfo } from "@/components/icons";
import { Legal } from "@/components/Legal";
import { NewsCard } from "@/components/NewsCard";
import { useStore } from "@/components/store";

type Filter = "para-vos" | "todas" | "alto";

export default function NewsPage() {
  const { holdings, watchlist, fx, level } = useStore();
  const symbols = holdings.map((h) => h.symbol);
  const { quotes } = useQuotes(symbols);
  const { items, loading, error, attribution } = useNews(symbols);
  const [filter, setFilter] = useState<Filter>("para-vos");
  const [topic, setTopic] = useState<string | null>(null);

  const s = useMemo(() => summarize(holdings, quotes, fx), [holdings, quotes, fx]);
  const weights = Object.fromEntries(s.positions.map((p) => [p.symbol, p.weight]));
  const ranked = rankNews(items, weights, watchlist);
  const topics = [...new Set(items.flatMap((n) => n.topics))].sort();
  const shown = ranked
    .filter((n) => (filter === "para-vos" ? n.personal : filter === "alto" ? n.impact === "alto" : true))
    .filter((n) => !topic || n.topics.includes(topic));
  const sample = items.some((n) => n.sample);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Noticias</h1>
          <p className="page-lead">
            {level === "principiante"
              ? "Lo que pasa en el mercado y cómo puede afectar a lo que tenés. Las primeras son las que más te tocan."
              : "Ordenadas por exposición de tu cartera, activos que seguís, impacto y antigüedad."}
          </p>
        </div>
      </div>

      {sample && (
        <div className="notice" style={{ marginBottom: 20 }}>
          <IconInfo />
          <span>Estas son noticias de ejemplo para mostrar cómo funciona el feed personalizado. Las noticias reales llegan al conectar un proveedor de noticias con licencia.</span>
        </div>
      )}

      {error && (
        <div className="notice" style={{ marginBottom: 20 }}>
          <IconInfo />
          <span>No pudimos traer las noticias en este momento. Probá de nuevo en unos minutos.</span>
        </div>
      )}

      <div className="grid g-main">
        <div className="panel">
          <div className="panel-head" style={{ flexWrap: "wrap" }}>
            <div className="chips" role="group" aria-label="Filtro">
              <button className="chip" aria-pressed={filter === "para-vos"} onClick={() => setFilter("para-vos")}>Para vos</button>
              <button className="chip" aria-pressed={filter === "alto"} onClick={() => setFilter("alto")}>Impacto alto</button>
              <button className="chip" aria-pressed={filter === "todas"} onClick={() => setFilter("todas")}>Todas</button>
            </div>
            <span className="sub">{shown.length} noticias</span>
          </div>
          {loading && <div className="skeleton" style={{ height: 300 }} />}
          {!loading && shown.length === 0 && (
            <div className="empty">
              <h3>Nada por acá</h3>
              <p>No hay noticias que afecten a tus activos con este filtro. Probá con “Todas”.</p>
            </div>
          )}
          {shown.map((n, i) => <NewsCard key={n.id} item={n} mine={symbols} lead={i === 0} />)}
        </div>
        <div className="grid" style={{ alignContent: "start" }}>
          <div className="panel">
            <div className="panel-head"><h2 className="h2">Temas</h2></div>
            <div className="chips">
              <button className="chip" aria-pressed={topic === null} onClick={() => setTopic(null)}>Todos</button>
              {topics.map((t) => <button key={t} className="chip" aria-pressed={topic === t} onClick={() => setTopic(t)}>{t}</button>)}
            </div>
          </div>
          {level === "principiante" && (
            <div className="panel">
              <h2 className="h2" style={{ marginBottom: 8 }}>Cómo leer una noticia</h2>
              <ul className="prose" style={{ paddingLeft: 18, margin: 0 }}>
                <li>“▲ Positiva” y “▼ Negativa” indican cómo podría afectar al precio.</li>
                <li>“Impacto alto” significa que suele mover los precios con fuerza.</li>
                <li>Una noticia no es una orden de compra o venta: pensá en tus objetivos antes de actuar.</li>
              </ul>
            </div>
          )}
        </div>
      </div>
      <Legal source={attribution} />
    </>
  );
}
