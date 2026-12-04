"use client";

import Link from "next/link";
import { useMemo } from "react";
import { getAsset, TYPE_LABEL } from "@/lib/catalog";
import { money, pct, price, tone } from "@/lib/format";
import { rankNews } from "@/lib/news";
import { diversificationLabel, equityCurve, summarize } from "@/lib/portfolio";
import { useAllQuotes, useHistories, useNews, useQuotes } from "@/components/data";
import { EquityCurve } from "@/components/EquityCurve";
import { Legal } from "@/components/Legal";
import { NewsCard } from "@/components/NewsCard";
import { useStore } from "@/components/store";
import { Term } from "@/components/Term";
import { Watchlist } from "@/components/Watchlist";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
}

export default function Home() {
  const { holdings, fx, level, watchlist } = useStore();
  const symbols = holdings.map((h) => h.symbol);
  const { quotes } = useQuotes(symbols);
  const all = useAllQuotes();
  const histories = useHistories(symbols, "6M");
  const { items } = useNews(symbols);

  const s = useMemo(() => summarize(holdings, quotes, fx), [holdings, quotes, fx]);
  const curve = useMemo(() => (histories ? equityCurve(holdings, histories, fx) : []), [holdings, histories, fx]);
  const weights = Object.fromEntries(s.positions.map((p) => [p.symbol, p.weight]));
  const news = rankNews(items, weights, watchlist).slice(0, 4);
  const div = diversificationLabel(s);
  const ret6m = curve.length > 1 ? curve[curve.length - 1].value / curve[0].value - 1 : NaN;

  const movers = [...all.quotes].filter((q) => getAsset(q.symbol)?.type !== "indice").sort((a, b) => b.changePct - a.changePct);
  const best = movers.slice(0, 3);
  const worst = movers.slice(-3).reverse();
  const topMover = [...s.positions].sort((a, b) => Math.abs(b.dayChangePct) - Math.abs(a.dayChangePct))[0];

  const insight =
    s.positions.length === 0
      ? "Cargá tus activos en Cartera para ver acá cómo te va cada día."
      : level === "principiante"
        ? `Hoy tu dinero ${s.dayChangeArs >= 0 ? "creció" : "bajó"} ${money(Math.abs(s.dayChangeArs))}. ${topMover ? `Lo que más se movió fue ${topMover.name} (${pct(topMover.dayChangePct)}).` : ""} Tu cartera está ${div.label.toLowerCase()}.`
        : level === "intermedio"
          ? `Variación diaria ${pct((s.dayChangeArs / (s.valueArs - s.dayChangeArs)) * 100)}. Mayor movimiento: ${topMover?.symbol} ${pct(topMover?.dayChangePct ?? 0)}. Exposición al dólar ${pct(s.usdExposure * 100, 0, false)}; mayor posición ${pct(s.topWeight * 100, 0, false)} del total.`
          : `Δd ${pct((s.dayChangeArs / (s.valueArs - s.dayChangeArs)) * 100)} · 6M ${pct(ret6m * 100)} · USD ${pct(s.usdExposure * 100, 0, false)} · HHI ${s.concentration.toFixed(2).replace(".", ",")} · máx. peso ${topMover ? s.positions[0].symbol : "—"} ${pct(s.topWeight * 100, 0, false)}`;

  return (
    <>
      <section className="hero">
        <div className="hero-top">
          <div>
            <p className="hero-greet">{greeting()}. Tu patrimonio invertido</p>
            <div className="hero-value serif-num">{s.valueArs ? money(s.valueArs, "ARS", 0) : "$ —"}</div>
            <div className="hero-meta">
              <span className={tone(s.dayChangeArs)}>
                {s.dayChangeArs >= 0 ? "+" : "−"}{money(Math.abs(s.dayChangeArs), "ARS", 0).replace("$ ", "$")} hoy
              </span>
              <span>
                <Term k="rendimiento">Resultado total</Term>{" "}
                <b className={tone(s.pnlArs)}>{pct(s.pnlPct * 100)}</b>
              </span>
              {level !== "principiante" && Number.isFinite(ret6m) && (
                <span>6 meses <b className={tone(ret6m)}>{pct(ret6m * 100)}</b></span>
              )}
              <span>≈ US$ {Math.round(s.valueArs / fx).toLocaleString("es-AR")}</span>
            </div>
          </div>
          <div className="hero-actions">
            <Link href="/cartera" className="btn">Ver cartera</Link>
            <Link href="/analista" className="btn btn-primary">Preguntarle al analista</Link>
          </div>
        </div>
        <EquityCurve points={curve} height={170} />
        <p className="hero-insight">{insight}</p>
      </section>

      <div className="grid g-main" style={{ marginTop: 24 }}>
        <div className="grid" style={{ alignContent: "start" }}>
          <div className="panel">
            <div className="panel-head">
              <h2 className="h2">Lo que mueve a tus activos</h2>
              <Link href="/noticias" className="btn btn-sm btn-ghost">Todas las noticias</Link>
            </div>
            {news.map((n) => (
              <NewsCard key={n.id} item={n} mine={symbols} compact={level === "experto"} />
            ))}
          </div>
          <div className="panel">
            <div className="panel-head">
              <h2 className="h2">Movimientos del día</h2>
              <span className="sub">Acciones, CEDEARs, bonos y ETFs</span>
            </div>
            <div className="grid g-2">
              {[{ t: "Suben más", l: best }, { t: "Bajan más", l: worst }].map((col) => (
                <div key={col.t}>
                  <div className="sub" style={{ marginBottom: 6 }}>{col.t}</div>
                  {col.l.map((q) => {
                    const a = getAsset(q.symbol)!;
                    return (
                      <Link key={q.symbol} href={`/graficos?s=${q.symbol}`} className="mover">
                        <span className="sym-badge">{q.symbol.slice(0, 4)}</span>
                        <span style={{ minWidth: 0, flex: 1 }}>
                          <span className="sym-name" style={{ display: "block" }}>{a.name}</span>
                          <span className="sym-sub">{TYPE_LABEL[a.type]}</span>
                        </span>
                        <span style={{ textAlign: "right" }}>
                          <span style={{ display: "block" }}>{price(q.price)}</span>
                          <span className={tone(q.changePct)} style={{ fontSize: 13 }}>{pct(q.changePct)}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="grid" style={{ alignContent: "start" }}>
          <Watchlist />
          <div className="panel ask">
            <h2 className="h2" style={{ marginBottom: 6 }}>¿Dudas sobre un activo?</h2>
            <p className="sub" style={{ margin: "0 0 14px" }}>
              El analista de Atlas lee tu cartera y los gráficos, y te responde a tu nivel.
            </p>
            <div style={{ display: "grid", gap: 8 }}>
              {(level === "principiante"
                ? ["¿Mi cartera está bien repartida?", "¿Qué es un CEDEAR?"]
                : level === "intermedio"
                  ? ["Compará AAPL y MSFT", "¿Cuánto riesgo tiene mi cartera?"]
                  : ["NVDA vs NDX", "Analizá GD30"]
              ).map((q) => (
                <Link key={q} className="btn" style={{ justifyContent: "flex-start" }} href={`/analista?q=${encodeURIComponent(q)}`}>{q}</Link>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Legal />
    </>
  );
}
