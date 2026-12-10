"use client";

import Link from "next/link";
import { SymBadge } from "@/components/SymBadge";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { describeProfile, profile, riskLabel } from "@/lib/analysis";
import { benchmarkFor, getAsset, TYPE_EXPLAIN, TYPE_LABEL } from "@/lib/catalog";
import { pct, price, tone } from "@/lib/format";
import type { Range } from "@/lib/market/types";
import { useHistory } from "@/components/data";
import { IconStar } from "@/components/icons";
import { Legal } from "@/components/Legal";
import { Markdown } from "@/components/Markdown";
import { ProChart } from "@/components/ProChart";
import { useStore } from "@/components/store";
import { Term } from "@/components/Term";

const RANGES: Range[] = ["1M", "3M", "6M", "1A", "2A"];

export function ChartsView() {
  const params = useSearchParams();
  const symbol = (params.get("s") ?? "GGAL").toUpperCase();
  const asset = getAsset(symbol) ?? getAsset("GGAL")!;
  const [range, setRange] = useState<Range>("2A");
  const { level, watchlist, toggleWatch } = useStore();
  const { candles, error } = useHistory(asset.symbol, range);
  const full = useHistory(asset.symbol, "2A");
  const bench = useHistory(benchmarkFor(asset), "2A");

  const p = useMemo(
    () => (full.candles && bench.candles ? profile(asset.symbol, full.candles, bench.candles) : null),
    [full.candles, bench.candles, asset.symbol],
  );
  const last = candles?.[candles.length - 1];
  const prev = candles?.[candles.length - 2];
  const dayChg = last && prev ? (last.close / prev.close - 1) * 100 : 0;
  const watched = watchlist.includes(asset.symbol);
  // Rango de las últimas 52 semanas (~252 ruedas): dónde está el precio entre su mínimo y su máximo.
  const yr = useMemo(() => {
    const c = full.candles?.slice(-252);
    if (!c?.length) return null;
    let lo = Infinity;
    let hi = -Infinity;
    for (const k of c) { if (k.low < lo) lo = k.low; if (k.high > hi) hi = k.high; }
    const now = c[c.length - 1].close;
    return { lo, hi, pos: hi > lo ? (now - lo) / (hi - lo) : 0.5 };
  }, [full.candles]);

  return (
    <>
      <section className="quote-head" aria-label="Cotización">
        <div className="quote-id">
          <SymBadge symbol={asset.symbol} type={asset.type} />
          <div style={{ minWidth: 0 }}>
            <h1>{asset.name}</h1>
            <div className="sub">{asset.symbol} · {TYPE_LABEL[asset.type]} · {asset.market} · {asset.currency}</div>
          </div>
        </div>
        <div className="quote-price">
          <span className="serif-num">{last ? price(last.close) : "—"}</span>
          <span className={tone(dayChg)} style={{ fontWeight: 700 }}>{dayChg >= 0 ? "▲" : "▼"} {pct(dayChg)}</span>
        </div>
        {last && (
          <dl className="quote-stats">
            <div><dt>Apertura</dt><dd>{price(last.open)}</dd></div>
            <div><dt>Máximo</dt><dd>{price(last.high)}</dd></div>
            <div><dt>Mínimo</dt><dd>{price(last.low)}</dd></div>
            {p && <div><dt>1 año</dt><dd className={tone(p.ret1y)}>{pct(p.ret1y * 100)}</dd></div>}
            {yr && (
              <div className="range52">
                <dt>Rango 52 semanas</dt>
                <dd>
                  <span>{price(yr.lo)}</span>
                  <span className="range52-track" role="img" aria-label={`El precio está al ${Math.round(yr.pos * 100)} % del camino entre el mínimo y el máximo del año`}>
                    <i style={{ left: `${yr.pos * 100}%` }} />
                  </span>
                  <span>{price(yr.hi)}</span>
                </dd>
              </div>
            )}
            {p && <div><dt>Sector</dt><dd>{asset.sector}</dd></div>}
          </dl>
        )}
        <div className="quote-actions">
          <button className="btn" aria-pressed={watched} onClick={() => toggleWatch(asset.symbol)}>
            <IconStar filled={watched} width={15} height={15} style={{ color: "var(--accent)" }} />
            {watched ? "Siguiendo" : "Seguir"}
          </button>
          <Link className="btn btn-primary" href={`/comparador?a=${asset.symbol}&b=${benchmarkFor(asset)}`}>Comparar</Link>
        </div>
      </section>
      {level === "principiante" && <p className="page-lead" style={{ margin: "0 0 12px" }}>{TYPE_EXPLAIN[asset.type]}</p>}

      <div className="grid g-chart">
        <div className="panel">
          <div className="panel-head">
            <div className="chips" role="group" aria-label="Período">
              {RANGES.map((r) => (
                <button key={r} className="chip" aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>
              ))}
            </div>
            {level === "principiante" && (
              <span className="sub">Marcá precios importantes con las herramientas de la izquierda.</span>
            )}
          </div>
          {error && <p className="down">No pudimos cargar el gráfico: {error}</p>}
          {candles ? (
            <ProChart symbol={asset.symbol} candles={candles} level={level} height={560} />
          ) : (
            <div className="skeleton" style={{ height: 600 }} />
          )}
        </div>

        <div className="grid" style={{ alignContent: "start" }}>
          <div className="panel">
            <div className="panel-head"><h2 className="h2">Ficha del activo</h2><span className="sub">Último año</span></div>
            {p ? (
              <dl className="facts">
                <div><dt>Rendimiento 1 año</dt><dd className={tone(p.ret1y)}>{pct(p.ret1y * 100)}</dd></div>
                <div><dt>Rendimiento 3 meses</dt><dd className={tone(p.ret3m)}>{pct(p.ret3m * 100)}</dd></div>
                <div><dt><Term k="volatilidad">Riesgo</Term></dt><dd>{riskLabel(p.vol)}{level !== "principiante" && <span className="sub"> · {pct(p.vol * 100, 1, false)}</span>}</dd></div>
                <div><dt><Term k="drawdown">Caída máxima</Term></dt><dd className="down">{pct(p.maxDD * 100, 1)}</dd></div>
                <div><dt><Term k="tendencia">Tendencia</Term></dt><dd className={p.trend === "alcista" ? "up" : p.trend === "bajista" ? "down" : ""}>{p.trend}</dd></div>
                {level !== "principiante" && (
                  <div><dt><Term k="rsi">RSI 14</Term></dt><dd>{p.rsi?.toFixed(1).replace(".", ",")} <span className="sub">{p.rsiZone}</span></dd></div>
                )}
                {level === "experto" && (
                  <>
                    <div><dt><Term k="sharpe">Sharpe</Term></dt><dd>{p.sharpe.toFixed(2).replace(".", ",")}</dd></div>
                    <div><dt><Term k="beta">Beta vs {benchmarkFor(asset)}</Term></dt><dd>{p.beta.toFixed(2).replace(".", ",")}</dd></div>
                    <div><dt>SMA 50 / 200</dt><dd>{price(p.sma50 ?? NaN)} / {price(p.sma200 ?? NaN)}</dd></div>
                  </>
                )}
              </dl>
            ) : (
              <div className="skeleton" style={{ height: 200 }} />
            )}
          </div>
          <div className="panel ask">
            <div className="panel-head"><h2 className="h2">Lectura del analista</h2></div>
            <div className="prose">{p ? <Markdown text={describeProfile(p, level, asset)} /> : <div className="skeleton" style={{ height: 120 }} />}</div>
            <Link className="btn btn-sm" style={{ marginTop: 12 }} href={`/analista?q=${encodeURIComponent(`Analizá ${asset.symbol}`)}`}>Profundizar con el analista</Link>
          </div>
        </div>
      </div>
      <Legal />
    </>
  );
}
