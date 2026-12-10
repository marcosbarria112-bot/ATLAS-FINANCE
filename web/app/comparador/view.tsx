"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { compare, describeComparison, profile, riskLabel, type Profile } from "@/lib/analysis";
import { benchmarkFor, getAsset, TYPE_LABEL } from "@/lib/catalog";
import { pct, price } from "@/lib/format";
import { atLeast } from "@/lib/level";
import type { Range } from "@/lib/market/types";
import { AssetPicker } from "@/components/AssetPicker";
import { CompareChart, COMPARE_COLORS } from "@/components/CompareChart";
import { useHistory } from "@/components/data";
import { IconCompare } from "@/components/icons";
import { Legal } from "@/components/Legal";
import { Markdown } from "@/components/Markdown";
import { useStore } from "@/components/store";
import { Term } from "@/components/Term";
import type { Level } from "@/lib/level";

const RANGES: Range[] = ["3M", "6M", "1A", "2A"];

interface Row { label: React.ReactNode; get: (p: Profile) => number; fmt: (v: number) => string; better: "high" | "low" | null; min: Level }

export function CompareView() {
  const params = useSearchParams();
  const router = useRouter();
  const A = (params.get("a") ?? "AAPL").toUpperCase();
  const B = (params.get("b") ?? "MSFT").toUpperCase();
  const [range, setRange] = useState<Range>("1A");
  const { level } = useStore();
  const assetA = getAsset(A) ?? getAsset("AAPL")!;
  const assetB = getAsset(B) ?? getAsset("MSFT")!;

  const ha = useHistory(assetA.symbol, "2A");
  const hb = useHistory(assetB.symbol, "2A");
  const ba = useHistory(benchmarkFor(assetA), "2A");
  const bb = useHistory(benchmarkFor(assetB), "2A");
  const ra = useHistory(assetA.symbol, range);
  const rb = useHistory(assetB.symbol, range);

  const cmp = useMemo(() => {
    if (!ha.candles || !hb.candles || !ba.candles || !bb.candles) return null;
    return compare(profile(assetA.symbol, ha.candles, ba.candles), profile(assetB.symbol, hb.candles, bb.candles), ha.candles, hb.candles);
  }, [ha.candles, hb.candles, ba.candles, bb.candles, assetA.symbol, assetB.symbol]);

  // Cuánto valdrían hoy $100 invertidos al inicio del período, sobre las ruedas que comparten ambos.
  const grown = useMemo(() => {
    if (!ra.candles || !rb.candles) return null;
    const bT = new Set(rb.candles.map((c) => c.time));
    const aT = new Set(ra.candles.map((c) => c.time));
    const a = ra.candles.filter((c) => bT.has(c.time));
    const b = rb.candles.filter((c) => aT.has(c.time));
    if (a.length < 2 || b.length < 2) return null;
    return [(a[a.length - 1].close / a[0].close) * 100, (b[b.length - 1].close / b[0].close) * 100] as const;
  }, [ra.candles, rb.candles]);

  const set = (a: string, b: string) => router.replace(`/comparador?a=${a}&b=${b}`);

  const rows: Row[] = [
    { label: "Rendimiento 1 año", get: (p) => p.ret1y * 100, fmt: (v) => pct(v), better: "high", min: "principiante" },
    { label: "Rendimiento 3 meses", get: (p) => p.ret3m * 100, fmt: (v) => pct(v), better: "high", min: "principiante" },
    { label: <Term k="volatilidad">Volatilidad anual</Term>, get: (p) => p.vol * 100, fmt: (v) => pct(v, 1, false), better: "low", min: "principiante" },
    { label: <Term k="drawdown">Caída máxima</Term>, get: (p) => p.maxDD * 100, fmt: (v) => pct(v, 1), better: "high", min: "principiante" },
    { label: <Term k="sharpe">Sharpe</Term>, get: (p) => p.sharpe, fmt: (v) => v.toFixed(2).replace(".", ","), better: "high", min: "intermedio" },
    { label: <Term k="rsi">RSI 14</Term>, get: (p) => p.rsi ?? NaN, fmt: (v) => v.toFixed(1).replace(".", ","), better: null, min: "intermedio" },
    { label: <Term k="beta">Beta</Term>, get: (p) => p.beta, fmt: (v) => v.toFixed(2).replace(".", ","), better: null, min: "experto" },
    { label: "Precio", get: (p) => p.price, fmt: (v) => price(v), better: null, min: "experto" },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Comparador</h1>
          <p className="page-lead">
            {level === "principiante"
              ? "Elegí dos activos y mirá cuál rindió más, cuál fue más tranquilo y si conviene combinarlos."
              : "Rendimiento normalizado, riesgo y correlación de dos activos sobre las mismas ruedas."}
          </p>
        </div>
      </div>

      <div className="vs">
        <div className="vs-side">
          <i style={{ background: COMPARE_COLORS[0] }} />
          <div style={{ flex: 1 }}>
            <AssetPicker value={assetA.symbol} exclude={assetB.symbol} onChange={(s) => set(s, assetB.symbol)} label="Primer activo" />
            <div className="sub" style={{ marginTop: 6 }}>{assetA.name} · {TYPE_LABEL[assetA.type]}</div>
          </div>
          <div className="vs-result">
            <span>$100 hoy valen</span>
            <b>{grown ? `$ ${grown[0].toFixed(1).replace(".", ",")}` : "—"}</b>
            {grown && <span className={grown[0] >= 100 ? "up" : "down"}>{grown[0] >= 100 ? "▲" : "▼"} {pct(grown[0] - 100)}</span>}
          </div>
        </div>
        <button className="btn vs-swap" aria-label="Intercambiar activos" onClick={() => set(assetB.symbol, assetA.symbol)}>
          <IconCompare width={18} height={18} />
        </button>
        <div className="vs-side">
          <i style={{ background: COMPARE_COLORS[1] }} />
          <div style={{ flex: 1 }}>
            <AssetPicker value={assetB.symbol} exclude={assetA.symbol} onChange={(s) => set(assetA.symbol, s)} label="Segundo activo" />
            <div className="sub" style={{ marginTop: 6 }}>{assetB.name} · {TYPE_LABEL[assetB.type]}</div>
          </div>
          <div className="vs-result">
            <span>$100 hoy valen</span>
            <b>{grown ? `$ ${grown[1].toFixed(1).replace(".", ",")}` : "—"}</b>
            {grown && <span className={grown[1] >= 100 ? "up" : "down"}>{grown[1] >= 100 ? "▲" : "▼"} {pct(grown[1] - 100)}</span>}
          </div>
        </div>
      </div>

      <div className="grid g-main" style={{ marginTop: 20 }}>
        <div className="panel">
          <div className="panel-head">
            <h2 className="h2">Si hubieras invertido $100</h2>
            <div className="chips" role="group" aria-label="Período">
              {RANGES.map((r) => <button key={r} className="chip" aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>)}
            </div>
          </div>
          {ra.candles && rb.candles ? <CompareChart a={ra.candles} b={rb.candles} /> : <div className="skeleton" style={{ height: 380 }} />}
          {assetA.currency !== assetB.currency && (
            <p className="sub" style={{ marginTop: 10 }}>Atención: {assetA.symbol} cotiza en {assetA.currency} y {assetB.symbol} en {assetB.currency}. La comparación es en la moneda de cada uno.</p>
          )}
        </div>
        <div className="grid" style={{ alignContent: "start" }}>
          <div className="panel ask">
            <div className="panel-head"><h2 className="h2">Lectura de la comparación</h2></div>
            <div className="prose">{cmp ? <Markdown text={describeComparison(cmp, level)} /> : <div className="skeleton" style={{ height: 120 }} />}</div>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-head"><h2 className="h2">Frente a frente</h2><span className="sub">Último año</span></div>
        {cmp ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Métrica</th><th className="num">{cmp.a.symbol}</th><th className="num">{cmp.b.symbol}</th><th className="num">Ventaja</th></tr>
              </thead>
              <tbody>
                {rows.filter((r) => atLeast(level, r.min)).map((r, i) => {
                  const va = r.get(cmp.a);
                  const vb = r.get(cmp.b);
                  const win = r.better === null || !Number.isFinite(va) || !Number.isFinite(vb) ? null : (r.better === "high" ? va >= vb : va <= vb) ? "a" : "b";
                  return (
                    <tr key={i}>
                      <td>{r.label}</td>
                      <td className="num" style={{ fontWeight: win === "a" ? 700 : 400, color: win === "a" ? "var(--text)" : "var(--text-2)" }}>{r.fmt(va)}</td>
                      <td className="num" style={{ fontWeight: win === "b" ? 700 : 400, color: win === "b" ? "var(--text)" : "var(--text-2)" }}>{r.fmt(vb)}</td>
                      <td className="num">{win ? <span className="tag" style={{ color: COMPARE_COLORS[win === "a" ? 0 : 1] }}>{win === "a" ? cmp.a.symbol : cmp.b.symbol}</span> : <span className="sub">—</span>}</td>
                    </tr>
                  );
                })}
                <tr>
                  <td>Nivel de riesgo</td>
                  <td className="num">{riskLabel(cmp.a.vol)}</td>
                  <td className="num">{riskLabel(cmp.b.vol)}</td>
                  <td />
                </tr>
                <tr>
                  <td><Term k="correlacion">Correlación entre ambos</Term></td>
                  <td className="num" colSpan={2} style={{ textAlign: "center" }}>{cmp.corr.toFixed(2).replace(".", ",")}</td>
                  <td className="num sub">{cmp.corr < 0.3 ? "Diversifican" : cmp.corr < 0.6 ? "Diversifican en parte" : "Se mueven parecido"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="skeleton" style={{ height: 240 }} />
        )}
      </div>
      <Legal />
    </>
  );
}
