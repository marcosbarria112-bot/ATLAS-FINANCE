"use client";

import Link from "next/link";
import { SymBadge } from "@/components/SymBadge";
import { useMemo, useState } from "react";
import { getAsset, TYPE_LABEL, type AssetType } from "@/lib/catalog";
import { money, pct, price, tone } from "@/lib/format";
import { correlation, returns } from "@/lib/indicators";
import { diversificationLabel, summarize, type Holding } from "@/lib/portfolio";
import { AssetPicker } from "@/components/AssetPicker";
import { useHistories, useQuotes } from "@/components/data";
import { IconPlus, IconTrash, Logo } from "@/components/icons";
import { Legal } from "@/components/Legal";
import { FREE_LIMITS, PremiumLock, usePlan } from "@/components/plan";
import { useStore } from "@/components/store";
import { Term } from "@/components/Term";

// El color sigue al tipo de activo, nunca a su puesto: si cambia el reparto, los colores no se mueven.
const TYPE_COLOR: Record<AssetType, string> = {
  accion: "var(--series-1)",
  bono: "var(--series-2)",
  cedear: "var(--series-3)",
  indice: "var(--series-4)",
  etf: "var(--series-5)",
};

/** Reparto por tipo: barra segmentada fina + lista con muestra de color, monto y porcentaje. */
function Split({ parts }: { parts: { key: AssetType; valueArs: number; weight: number }[] }) {
  return (
    <div className="split">
      <div className="split-bar" role="img" aria-label={parts.map((t) => `${TYPE_LABEL[t.key]} ${pct(t.weight * 100, 1, false)}`).join(", ")}>
        {parts.map((t) => (
          <span key={t.key} style={{ flexGrow: t.weight, background: TYPE_COLOR[t.key] }} title={`${TYPE_LABEL[t.key]}: ${pct(t.weight * 100, 1, false)}`} />
        ))}
      </div>
      <ul className="split-list">
        {parts.map((t) => (
          <li key={t.key}>
            <i style={{ background: TYPE_COLOR[t.key] }} aria-hidden="true" />
            <span>{TYPE_LABEL[t.key]}</span>
            <span className="split-ars">{money(t.valueArs, "ARS", 0)}</span>
            <b>{pct(t.weight * 100, 1, false)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Quitar pide confirmación en el mismo lugar: el peligro se ve antes del clic definitivo. */
function RemoveButton({ symbol, onConfirm }: { symbol: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (asking) {
    return (
      <span className="confirm-remove" role="group" aria-label={`¿Quitar ${symbol}?`}>
        <button className="btn btn-sm btn-danger-solid" onClick={onConfirm} autoFocus>Quitar</button>
        <button className="btn btn-sm btn-ghost" onClick={() => setAsking(false)}>No</button>
      </span>
    );
  }
  return (
    <button className="pc-tool" style={{ width: 30, height: 30 }} aria-label={`Quitar ${symbol}`} title={`Quitar ${symbol}`} onClick={() => setAsking(true)}>
      <IconTrash width={16} height={16} />
    </button>
  );
}

function AddForm({ onDone }: { onDone: () => void }) {
  const { addHolding } = useStore();
  const [symbol, setSymbol] = useState<string>("");
  const [qty, setQty] = useState("");
  const [avg, setAvg] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const asset = symbol ? getAsset(symbol) : undefined;
  const { quotes } = useQuotes(symbol ? [symbol] : []);
  const q = Number(qty.replace(",", "."));
  const a = Number(avg.replace(",", "."));
  const valid = asset && q > 0 && a > 0;

  return (
    <form
      className="panel add-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        addHolding({ symbol: asset.symbol, quantity: q, avgPrice: a, date });
        onDone();
      }}
    >
      <div className="panel-head"><h2 className="h2">Agregar a tu cartera</h2></div>
      <div className="add-grid">
        <label className="field">
          Activo
          <AssetPicker value={symbol || undefined} onChange={(s) => { setSymbol(s); const qq = quotes.find((x) => x.symbol === s); if (qq && !avg) setAvg(String(qq.price)); }} />
        </label>
        <label className="field">
          {asset?.type === "bono" ? "Valor nominal" : "Cantidad"}
          <input className="input" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} placeholder={asset?.type === "bono" ? "Ej. 1000" : "Ej. 10"} />
        </label>
        <label className="field">
          <span><Term k="ppc">Precio de compra</Term>{asset ? ` (${asset.currency}${asset.type === "bono" ? " c/100 VN" : ""})` : ""}</span>
          <input className="input" inputMode="decimal" value={avg} onChange={(e) => setAvg(e.target.value)} placeholder={quotes[0] ? `Hoy: ${price(quotes[0].price)}` : "Ej. 5000"} />
        </label>
        <label className="field">
          Fecha
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button className="btn btn-primary" type="submit" disabled={!valid}>Agregar posición</button>
        <button className="btn btn-ghost" type="button" onClick={onDone}>Cancelar</button>
      </div>
    </form>
  );
}

function Correlations({ symbols }: { symbols: string[] }) {
  const hist = useHistories(symbols, "1A");
  if (!hist) return <div className="skeleton" style={{ height: 180 }} />;
  const rets = Object.fromEntries(symbols.map((s) => [s, returns((hist[s] ?? []).map((c) => c.close))]));
  return (
    <div className="table-wrap">
      <table className="corr">
        <thead>
          <tr><th />{symbols.map((s) => <th key={s}>{s}</th>)}</tr>
        </thead>
        <tbody>
          {symbols.map((a) => (
            <tr key={a}>
              <th>{a}</th>
              {symbols.map((b) => {
                const c = a === b ? 1 : correlation(rets[a], rets[b]);
                const mix = Math.round(Math.min(Math.abs(c), 1) * 55);
                const bg = `color-mix(in srgb, var(${c >= 0 ? "--series-1" : "--series-2"}) ${mix}%, transparent)`;
                return <td key={b} style={{ background: bg }}>{c.toFixed(2).replace(".", ",")}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Portfolio() {
  const { holdings, fx, setFx, level, removeHolding, updateHolding } = useStore();
  const { premium } = usePlan();
  const atLimit = !premium && holdings.length >= FREE_LIMITS.holdings;
  const { quotes } = useQuotes(holdings.map((h) => h.symbol));
  const s = useMemo(() => summarize(holdings, quotes, fx), [holdings, quotes, fx]);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Holding | null>(null);
  const div = diversificationLabel(s);

  const parts = s.byType.map((t) => ({ key: t.type, valueArs: t.valueArs, weight: t.weight }));

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Tu cartera</h1>
          <p className="page-lead">
            {level === "principiante"
              ? "Todo lo que tenés invertido, cuánto vale hoy y cuánto ganaste o perdiste."
              : "Posiciones valuadas a precio de mercado, en pesos. Los activos en dólares se convierten al dólar de referencia."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
          <label className="field" style={{ width: 170 }}>
            <span><Term k="mep">Dólar de referencia</Term></span>
            <input className="input" inputMode="decimal" value={fx} onChange={(e) => setFx(Number(e.target.value.replace(",", ".")) || fx)} />
          </label>
          <button className="btn btn-primary" onClick={() => setAdding(true)}><IconPlus width={16} height={16} />Agregar activo</button>
        </div>
      </div>

      {adding && (
        <div style={{ marginBottom: 20 }}>
          {atLimit ? <PremiumLock feature="unlimited-holdings" /> : <AddForm onDone={() => setAdding(false)} />}
        </div>
      )}

      <div className="stats">
        <div><span className="sub">Valor actual</span><b className="serif-num">{money(s.valueArs, "ARS", 0)}</b><span className="sub">≈ US$ {Math.round(s.valueArs / fx).toLocaleString("es-AR")}</span></div>
        <div><span className="sub">Invertido</span><b className="serif-num">{money(s.costArs, "ARS", 0)}</b></div>
        <div><span className="sub"><Term k="rendimiento">Resultado</Term></span><b className={`serif-num ${tone(s.pnlArs)}`}>{s.pnlArs >= 0 ? "+" : "−"}{money(Math.abs(s.pnlArs), "ARS", 0)}</b><span className={tone(s.pnlPct)}>{pct(s.pnlPct * 100)}</span></div>
        <div><span className="sub">Hoy</span><b className={`serif-num ${tone(s.dayChangeArs)}`}>{s.dayChangeArs >= 0 ? "+" : "−"}{money(Math.abs(s.dayChangeArs), "ARS", 0)}</b></div>
      </div>

      {holdings.length === 0 ? (
        <div className="panel empty empty-rich">
          <span className="empty-mark"><Logo /></span>
          <h3>Tu cartera está vacía</h3>
          <p>Agregá tu primer activo para ver su valor, tu resultado y cómo está repartido tu dinero.</p>
          <button className="btn btn-primary" onClick={() => setAdding(true)}>Agregar activo</button>
        </div>
      ) : (
        <div className="grid">
          <div className="panel">
            <div className="panel-head"><h2 className="h2">Posiciones</h2><span className="sub">{s.positions.length} activos</span></div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Activo</th>
                    <th className="num col-opt">{level === "principiante" ? "Tenés" : "Cantidad"}</th>
                    <th className="num col-opt">{level === "principiante" ? "Pagaste" : "PPC"}</th>
                    <th className="num col-opt">Precio</th>
                    {level !== "principiante" && <th className="num col-opt">Hoy</th>}
                    <th className="num">Valor</th>
                    <th className="num">Resultado</th>
                    {level !== "principiante" && <th className="num col-opt">Peso</th>}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {s.positions.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link href={`/graficos?s=${p.symbol}`} className="sym">
                          <SymBadge symbol={p.symbol} type={p.type} />
                          <span><span className="sym-name" style={{ display: "block" }}>{p.symbol}</span><span className="sym-sub">{TYPE_LABEL[p.type]}</span></span>
                        </Link>
                      </td>
                      <td className="num col-opt">
                        {editing?.id === p.id ? (
                          <input className="input" style={{ width: 90, height: 32 }} defaultValue={p.quantity}
                            onBlur={(e) => { const v = Number(e.target.value.replace(",", ".")); if (v > 0) updateHolding({ ...editing, quantity: v }); setEditing(null); }}
                            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} autoFocus />
                        ) : (
                          <button className="btn-link" onClick={() => setEditing(p)} title="Editar cantidad">{p.quantity.toLocaleString("es-AR")}</button>
                        )}
                      </td>
                      <td className="num col-opt">{price(p.avgPrice)}</td>
                      <td className="num col-opt">{price(p.price)}</td>
                      {level !== "principiante" && <td className={`num col-opt ${tone(p.dayChangePct)}`}>{pct(p.dayChangePct)}</td>}
                      <td className="num">{money(p.valueArs, "ARS", 0)}</td>
                      <td className={`num ${tone(p.pnlArs)}`}>
                        {pct(p.pnlPct * 100)}
                        {level !== "experto" && <span className="sym-sub" style={{ display: "block" }}>{p.pnlArs >= 0 ? "+" : "−"}{money(Math.abs(p.pnlArs), "ARS", 0)}</span>}
                      </td>
                      {level !== "principiante" && (
                        <td className="num col-opt">
                          <span className="weight"><span className="weight-track" aria-hidden="true"><i style={{ width: `${Math.min(p.weight * 100 / Math.max(s.topWeight, 0.01), 100)}%` }} /></span>{pct(p.weight * 100, 1, false)}</span>
                        </td>
                      )}
                      <td className="num">
                        <RemoveButton symbol={p.symbol} onConfirm={() => removeHolding(p.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="grid g-2" style={{ alignItems: "start" }}>
            <div className="panel">
              <div className="panel-head"><h2 className="h2"><Term k="diversificacion">Cómo está repartida</Term></h2><span className={`tag tag-${div.tone}`}>{div.label}</span></div>
              <Split parts={parts} />
              <div className="bar-row">
                <div className="sub" style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Atado al dólar</span><span>{pct(s.usdExposure * 100, 0, false)}</span>
                </div>
                <div className="bar"><span style={{ width: `${s.usdExposure * 100}%` }} /></div>
              </div>
              <p className="sub" style={{ margin: "14px 0 0" }}>
                {div.tone === "up"
                  ? "Ningún activo domina tu cartera y combinás distintos tipos."
                  : `Tu mayor posición es ${s.positions[0]?.symbol} con el ${pct(s.topWeight * 100, 0, false)}. ${level === "principiante" ? "Si le va mal, lo vas a sentir en toda tu cartera." : "Considerá el riesgo de concentración."}`}
              </p>
            </div>
            {level === "experto" && s.positions.length > 1 && (
              <div className="panel">
                <div className="panel-head"><h2 className="h2">Correlaciones (1 año)</h2></div>
                {premium ? <Correlations symbols={s.positions.slice(0, 6).map((p) => p.symbol)} /> : <PremiumLock feature="correlations" compact />}
              </div>
            )}
          </div>
        </div>
      )}
      <p className="sub" style={{ marginTop: 16 }}>
        Tu cartera se guarda en este navegador. Al iniciar sesión se sincronizará con tu cuenta.
      </p>
      <Legal />
    </>
  );
}
