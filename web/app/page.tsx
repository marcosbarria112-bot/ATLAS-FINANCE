"use client";

import Link from "next/link";
import { SymBadge } from "@/components/SymBadge";
import { useMemo, useState } from "react";
import { getAsset, TYPE_LABEL } from "@/lib/catalog";
import { money, pct, price, tone } from "@/lib/format";
import { rankNews } from "@/lib/news";
import { diversificationLabel, equityCurve, summarize } from "@/lib/portfolio";
import { useAllQuotes, useHistories, useNews, useQuotes } from "@/components/data";
import { EquityCurve } from "@/components/EquityCurve";
import { Sparkline } from "@/components/Sparkline";
import { Legal } from "@/components/Legal";
import { NewsCard } from "@/components/NewsCard";
import { useStore } from "@/components/store";
import { Term } from "@/components/Term";
import { Watchlist } from "@/components/Watchlist";

const MARKETS = ["MERV", "SPX", "NDX", "GD30"];

/** Franja de mercados: los índices de referencia y el dólar, con su recorrido del último mes. */
function MarketStrip({ fx }: { fx: number }) {
  const { quotes } = useAllQuotes();
  const bySym = new Map(quotes.map((q) => [q.symbol, q]));
  return (
    <section className="mkt-strip" aria-label="Mercados de referencia">
      {MARKETS.map((sym) => {
        const q = bySym.get(sym);
        const a = getAsset(sym);
        return (
          <Link key={sym} href={`/graficos?s=${sym}`} className="mkt">
            <span className="mkt-name">{a?.name ?? sym}</span>
            <span className="mkt-val">{q ? price(q.price) : "—"}</span>
            {q ? (
              <span className={`mkt-chg ${tone(q.changePct)}`}>{q.changePct >= 0 ? "▲" : "▼"} {pct(q.changePct)}</span>
            ) : (
              <span className="mkt-chg flat">…</span>
            )}
            <span className="mkt-spark">{q && <Sparkline values={q.spark} width={112} height={38} area />}</span>
          </Link>
        );
      })}
      <Link href="/cartera" className="mkt">
        <span className="mkt-name">Dólar de referencia</span>
        <span className="mkt-val">{money(fx, "ARS", 0)}</span>
        <span className="mkt-chg flat">Lo editás en Cartera</span>
      </Link>
    </section>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
}

export default function Home() {
  const { holdings, fx, level, watchlist } = useStore();
  const [moverTab, setMoverTab] = useState<"suben" | "bajan">("suben");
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
  const best = movers.slice(0, 5);
  const worst = movers.slice(-5).reverse();
  const topMover = [...s.positions].sort((a, b) => Math.abs(b.dayChangePct) - Math.abs(a.dayChangePct))[0];

  const insight =
    s.positions.length === 0
      ? "Cargá tus activos en Cartera para ver acá cómo te va cada día."
      : level === "principiante"
        ? `Hoy tu dinero ${s.dayChangeArs >= 0 ? "creció" : "bajó"} ${money(Math.abs(s.dayChangeArs))}. ${topMover ? `Lo que más se movió fue ${topMover.name} (${pct(topMover.dayChangePct)}).` : ""} Tu cartera está ${div.label.toLowerCase()}.`
        : level === "intermedio"
          ? `Variación diaria ${pct((s.dayChangeArs / (s.valueArs - s.dayChangeArs)) * 100)}. Mayor movimiento: ${topMover?.symbol} ${pct(topMover?.dayChangePct ?? 0)}. Exposición al dólar ${pct(s.usdExposure * 100, 0, false)}; mayor posición ${pct(s.topWeight * 100, 0, false)} del total.`
          : `Δd ${pct((s.dayChangeArs / (s.valueArs - s.dayChangeArs)) * 100)} · 6M ${pct(ret6m * 100)} · USD ${pct(s.usdExposure * 100, 0, false)} · HHI ${s.concentration.toFixed(2).replace(".", ",")} · máx. peso ${topMover ? s.positions[0].symbol : "—"} ${pct(s.topWeight * 100, 0, false)}`;

  const breadth = movers.reduce((a, q) => (q.changePct > 0 ? { ...a, up: a.up + 1 } : q.changePct < 0 ? { ...a, down: a.down + 1 } : { ...a, flat: a.flat + 1 }), { up: 0, down: 0, flat: 0 });
  const dayPct = s.valueArs ? (s.dayChangeArs / (s.valueArs - s.dayChangeArs)) * 100 : 0;
  const list = moverTab === "suben" ? best : worst;
  let maxMove = 0;
  for (const q of list) maxMove = Math.max(maxMove, Math.abs(q.changePct));

  return (
    <>
      <h1 className="visually-hidden">Inicio</h1>
      <MarketStrip fx={fx} />

      <div className="grid g-main">
        <div className="grid" style={{ alignContent: "start" }}>
          <section className="hero" aria-label="Resumen de tu cartera">
            <div className="hero-top">
              <div className="hero-figure">
                <span className="hero-label" suppressHydrationWarning>{greeting()}. Tu patrimonio invertido</span>
                <span className="hero-value">{s.valueArs ? money(s.valueArs, "ARS", 0) : "$ —"}</span>
                <span className="hero-day">
                  <b className={tone(s.dayChangeArs)}>
                    {s.dayChangeArs >= 0 ? "▲ +" : "▼ −"}{money(Math.abs(s.dayChangeArs), "ARS", 0)} ({pct(dayPct)})
                  </b>
                  <span>hoy</span>
                  <span className="hero-usd">≈ US$ {Math.round(s.valueArs / fx).toLocaleString("es-AR")}</span>
                </span>
              </div>
              <div className="hero-actions">
                <Link href="/cartera" className="btn">Ver cartera</Link>
                <Link href="/analista" className="btn btn-primary">Preguntar al analista</Link>
              </div>
            </div>
            <div className="hero-chart">
              <span className="hero-caption">Evolución de los últimos 6 meses, en pesos</span>
              <EquityCurve points={curve} height={230} />
            </div>
            <dl className="hero-stats">
              <div>
                <dt><Term k="rendimiento">Resultado total</Term></dt>
                <dd className={tone(s.pnlArs)}>{pct(s.pnlPct * 100)}</dd>
              </div>
              {level !== "principiante" && Number.isFinite(ret6m) && (
                <div><dt>6 meses</dt><dd className={tone(ret6m)}>{pct(ret6m * 100)}</dd></div>
              )}
              <div><dt>Atado al dólar</dt><dd>{pct(s.usdExposure * 100, 0, false)}</dd></div>
              <div>
                <dt><Term k="diversificacion">Diversificación</Term></dt>
                <dd><span className={`tag tag-${div.tone}`}>{div.label}</span></dd>
                {s.byType.length > 0 && (
                  <span className="hero-split" role="img" aria-label={s.byType.map((t) => `${TYPE_LABEL[t.type]} ${pct(t.weight * 100, 0, false)}`).join(", ")}>
                    {s.byType.map((t) => <i key={t.type} data-type={t.type} style={{ flexGrow: t.weight }} title={`${TYPE_LABEL[t.type]}: ${pct(t.weight * 100, 1, false)}`} />)}
                  </span>
                )}
              </div>
            </dl>
            <p className="hero-insight">{insight}</p>
          </section>
          <div className="panel">
            <div className="panel-head">
              <h2 className="h2">Lo que mueve a tus activos</h2>
              <Link href="/noticias" className="btn btn-sm btn-ghost">Todas las noticias</Link>
            </div>
            {news.map((n) => (
              <NewsCard key={n.id} item={n} mine={symbols} compact={level === "experto"} />
            ))}
          </div>
        </div>
        <div className="grid" style={{ alignContent: "start" }}>
          <div className="panel panel-flush">
            <div className="panel-head">
              <h2 className="h2">Mercado hoy</h2>
              <div className="chips" role="group" aria-label="Movimientos">
                <button className="chip" aria-pressed={moverTab === "suben"} onClick={() => setMoverTab("suben")}>Suben más</button>
                <button className="chip" aria-pressed={moverTab === "bajan"} onClick={() => setMoverTab("bajan")}>Bajan más</button>
              </div>
            </div>
            {movers.length > 0 && (
              <div className="breadth" style={{ padding: "12px 16px" }}>
                <div className="breadth-legend">
                  <span><b className="up">▲ {breadth.up}</b> suben</span>
                  {breadth.flat > 0 && <span>{breadth.flat} sin cambio</span>}
                  <span>bajan <b className="down">{breadth.down} ▼</b></span>
                </div>
                <div className="breadth-bar" role="img" aria-label={`${breadth.up} activos suben y ${breadth.down} bajan`}>
                  <span style={{ flex: breadth.up, background: "var(--up)" }} />
                  {breadth.flat > 0 && <span style={{ flex: breadth.flat, background: "var(--muted)" }} />}
                  <span style={{ flex: breadth.down, background: "var(--down)" }} />
                </div>
              </div>
            )}
            <div style={{ borderTop: "1px solid var(--border)" }}>
              {list.map((q) => {
                const a = getAsset(q.symbol)!;
                return (
                  <Link key={q.symbol} href={`/graficos?s=${q.symbol}`} className="mover">
                    <SymBadge symbol={q.symbol} type={a.type} />
                    <span style={{ minWidth: 0 }}>
                      <span className="sym-name" style={{ display: "block" }}>{q.symbol}</span>
                      <span className="sym-sub" style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name} · {TYPE_LABEL[a.type]}</span>
                    </span>
                    <span className="mover-bar" aria-hidden="true">
                      <i className={q.changePct >= 0 ? "is-up" : "is-down"} style={{ width: `${maxMove ? (Math.abs(q.changePct) / maxMove) * 100 : 0}%` }} />
                    </span>
                    <span style={{ textAlign: "right" }}>
                      <span style={{ display: "block", fontWeight: 700 }}>{price(q.price)}</span>
                      <span className={tone(q.changePct)} style={{ fontSize: 12.5, fontWeight: 600 }}>{pct(q.changePct)}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
          <Watchlist />
          <div className="panel ask">
            <div className="panel-head"><h2 className="h2">¿Dudas sobre un activo?</h2></div>
            <p className="sub" style={{ margin: "0 0 12px", fontSize: 13 }}>
              El analista de Atlas lee tu cartera y los gráficos, y te responde a tu nivel.
            </p>
            <div style={{ display: "grid", gap: 6 }}>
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
