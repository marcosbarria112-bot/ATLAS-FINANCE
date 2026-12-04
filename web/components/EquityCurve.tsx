"use client";

import { useMemo, useRef, useState } from "react";
import { money } from "@/lib/format";

/** Curva del valor de la cartera. Escala fluida; muestra el valor al pasar el cursor. */
export function EquityCurve({ points, height = 180 }: { points: { time: string; value: number }[]; height?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 1000;
  const geo = useMemo(() => {
    if (points.length < 2) return null;
    const vals = points.map((p) => p.value);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = (max - min) * 0.12 || 1;
    const lo = min - pad;
    const hi = max + pad;
    const xy = points.map((p, i) => [(i / (points.length - 1)) * W, height - ((p.value - lo) / (hi - lo)) * height] as const);
    const line = xy.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
    return { xy, line, area: `${line}L${W},${height}L0,${height}Z` };
  }, [points, height]);

  if (!geo) return <div className="skeleton" style={{ height }} />;
  // Línea neutra (índigo) aunque baje: el resultado ya se muestra con color y signo en las cifras,
  // y una gran área roja empuja a decisiones por pánico.
  const stroke = "var(--accent)";
  const h = hover !== null ? geo.xy[hover] : null;

  return (
    <div style={{ position: "relative" }}>
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${height}`}
        preserveAspectRatio="none"
        width="100%"
        height={height}
        role="img"
        aria-label="Evolución del valor de tu cartera"
        onMouseMove={(e) => {
          const r = ref.current!.getBoundingClientRect();
          setHover(Math.round(((e.clientX - r.left) / r.width) * (points.length - 1)));
        }}
        onMouseLeave={() => setHover(null)}
        style={{ display: "block", overflow: "visible" }}
      >
        <defs>
          <linearGradient id="eq-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={stroke} stopOpacity="0.20" />
            <stop offset="1" stopColor={stroke} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={geo.area} fill="url(#eq-fill)" />
        <path d={geo.line} fill="none" stroke={stroke} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {h && <line x1={h[0]} x2={h[0]} y1={0} y2={height} stroke="var(--border-strong)" vectorEffect="non-scaling-stroke" />}
      </svg>
      {h && hover !== null && (
        <div style={{ position: "absolute", top: -6, left: `${(h[0] / W) * 100}%`, transform: "translate(-50%,-100%)", background: "var(--surface-2)", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "5px 9px", fontSize: 12.5, whiteSpace: "nowrap", pointerEvents: "none" }}>
          <b>{money(points[hover].value)}</b>{" "}
          <span className="sub">{new Date(`${points[hover].time}T12:00:00Z`).toLocaleDateString("es-AR", { day: "numeric", month: "short" })}</span>
        </div>
      )}
    </div>
  );
}
