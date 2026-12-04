"use client";

import { useEffect, useRef } from "react";
import { ColorType, LineSeries, LineStyle, createChart, type Time } from "lightweight-charts";
import type { Candle } from "@/lib/market/types";
import { alpha, useChartTheme } from "./prefs";

/** Colores de cada lado del comparador (tokens CSS, iguales en la leyenda y en el gráfico). */
export const COMPARE_COLORS = ["var(--series-1)", "var(--series-2)"] as const;

/** Dos series normalizadas a base 100 sobre las fechas que comparten. */
export function CompareChart({ a, b, height = 380 }: { a: Candle[]; b: Candle[]; height?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const [th] = useChartTheme();
  useEffect(() => {
    if (!el.current || !th) return;
    const chart = createChart(el.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: th.muted, fontFamily: "Manrope Variable, system-ui, sans-serif", fontSize: 11.5 },
      grid: { vertLines: { visible: false }, horzLines: { color: alpha(th.grid, 0.6) } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false },
      crosshair: { vertLine: { labelBackgroundColor: th.label }, horzLine: { labelBackgroundColor: th.label } },
      localization: { locale: "es-AR", priceFormatter: (p: number) => p.toFixed(1).replace(".", ",") },
    });
    const bTimes = new Set(b.map((c) => c.time));
    const aTimes = new Set(a.map((c) => c.time));
    const sa = a.filter((c) => bTimes.has(c.time));
    const sb = b.filter((c) => aTimes.has(c.time));
    const colors = [th.s1, th.s2];
    [sa, sb].forEach((series, i) => {
      if (!series.length) return;
      const base = series[0].close;
      const s = chart.addSeries(LineSeries, { color: colors[i], lineWidth: 2, priceLineVisible: false });
      s.setData(series.map((c) => ({ time: c.time as Time, value: (c.close / base) * 100 })));
      if (i === 0) s.createPriceLine({ price: 100, color: alpha(th.muted, 0.6), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: "" });
    });
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [a, b, th]);
  return <div ref={el} style={{ height, position: "relative" }} />;
}
