"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { money } from "@/lib/format";

type Point = { time: string; value: number };

const PAD = { top: 12, right: 64, bottom: 24, left: 0 };
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];

/** Valor de eje compacto: 3,1 M · 950 k. */
function compact(v: number) {
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1).replace(".", ",")} M`;
  if (Math.abs(v) >= 1e3) return `${Math.round(v / 1e3)} k`;
  return String(Math.round(v));
}

/** Tres o cuatro marcas redondas entre min y max. */
function niceTicks(lo: number, hi: number, count = 4) {
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
  return out;
}

function fmtDate(t: string) {
  return new Date(`${t}T12:00:00Z`).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Curva del valor de la cartera.
 * Línea de 2 px con un lavado plano al 10 %, grilla de líneas finas, eje a la derecha con cifras
 * redondas, meses abajo y una mira que sigue al cursor (o a las flechas del teclado) con el valor exacto.
 * La línea es índigo aunque baje: el resultado ya se lee en las cifras con signo y color.
 */
export function EquityCurve({ points, height = 240 }: { points: Point[]; height?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(() => {
    if (points.length < 2 || !width) return null;
    const vals = points.map((p) => p.value);
    let min = Infinity;
    let max = -Infinity;
    for (const v of vals) { if (v < min) min = v; if (v > max) max = v; }
    const pad = (max - min) * 0.15 || 1;
    const lo = min - pad;
    const hi = max + pad;
    const plotW = width - PAD.left - PAD.right;
    const plotH = height - PAD.top - PAD.bottom;
    const x = (i: number) => PAD.left + (i / (points.length - 1)) * plotW;
    const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * plotH;
    const xy = points.map((p, i) => [x(i), y(p.value)] as const);
    const line = xy.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
    const base = PAD.top + plotH;
    const area = `${line}L${xy[xy.length - 1][0].toFixed(1)},${base}L${xy[0][0].toFixed(1)},${base}Z`;
    const yTicks = niceTicks(lo, hi).map((v) => ({ v, y: y(v) }));
    // Primer día de cada mes visible: etiqueta del eje X.
    const xTicks: { i: number; label: string }[] = [];
    let prev = -1;
    points.forEach((p, i) => {
      const m = Number(p.time.slice(5, 7)) - 1;
      if (m !== prev) {
        if (prev !== -1 && x(i) > 24 && x(i) < PAD.left + plotW - 24) xTicks.push({ i, label: MONTHS[m] });
        prev = m;
      }
    });
    return { xy, line, area, yTicks, xTicks, plotW, base };
  }, [points, width, height]);

  const last = points.length - 1;
  const active = hover ?? last;
  const h = geo ? geo.xy[active] : null;

  const onMove = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    const i = Math.round(((clientX - r.left - PAD.left) / (geo?.plotW || 1)) * last);
    setHover(Math.max(0, Math.min(last, i)));
  };

  return (
    <div
      ref={box}
      className="eq"
      style={{ height }}
      tabIndex={points.length > 1 ? 0 : -1}
      role="img"
      aria-label={points.length > 1 ? `Evolución del valor de tu cartera: de ${money(points[0].value, "ARS", 0)} a ${money(points[last].value, "ARS", 0)}. Usá las flechas para recorrerla.` : "Cargando la evolución de tu cartera"}
      onPointerMove={(e) => geo && onMove(e.clientX)}
      onPointerLeave={() => setHover(null)}
      onBlur={() => setHover(null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") { e.preventDefault(); setHover((v) => Math.max(0, (v ?? last) - 1)); }
        if (e.key === "ArrowRight") { e.preventDefault(); setHover((v) => Math.min(last, (v ?? last) + 1)); }
      }}
    >
      {!geo ? (
        <div className="skeleton" style={{ height: "100%" }} />
      ) : (
        <>
          <svg width={width} height={height} aria-hidden="true">
            {geo.yTicks.map((t) => (
              <g key={t.v}>
                <line x1={PAD.left} x2={PAD.left + geo.plotW} y1={t.y} y2={t.y} stroke="var(--border)" strokeWidth="1" />
                <text x={PAD.left + geo.plotW + 10} y={t.y + 4} className="eq-tick">{compact(t.v)}</text>
              </g>
            ))}
            {geo.xTicks.map((t) => (
              <text key={t.i} x={geo.xy[t.i][0]} y={height - 6} textAnchor="middle" className="eq-tick">{t.label}</text>
            ))}
            <path d={geo.area} fill="var(--accent)" fillOpacity="0.1" />
            <path d={geo.line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {hover !== null && h && (
              <line x1={h[0]} x2={h[0]} y1={PAD.top} y2={geo.base} stroke="var(--text-2)" strokeOpacity="0.5" strokeWidth="1" />
            )}
            {h && <circle cx={h[0]} cy={h[1]} r="4.5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />}
          </svg>
          {hover !== null && h && (
            <div
              className="eq-tip"
              style={{ left: Math.min(Math.max(h[0], 70), width - PAD.right - 70), top: Math.max(h[1] - 14, 4) }}
            >
              <b>{money(points[hover].value, "ARS", 0)}</b>
              <span>{fmtDate(points[hover].time)}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
