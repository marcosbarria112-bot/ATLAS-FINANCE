"use client";

import { useEffect, useRef } from "react";
import { ColorType, LineSeries, LineStyle, createChart, type Time } from "lightweight-charts";
import type { Candle } from "@/lib/market/types";

export const COMPARE_COLORS = ["#c8a96a", "#7fa7d9"] as const;

/** Dos series normalizadas a base 100 sobre las fechas que comparten. */
export function CompareChart({ a, b, height = 380 }: { a: Candle[]; b: Candle[]; height?: number }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const chart = createChart(el.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#8494aa", fontFamily: "Hanken Grotesk Variable, system-ui, sans-serif" },
      grid: { vertLines: { visible: false }, horzLines: { color: "rgba(34,51,79,0.45)" } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false },
      crosshair: { vertLine: { labelBackgroundColor: "#1a2a44" }, horzLine: { labelBackgroundColor: "#1a2a44" } },
      localization: { locale: "es-AR", priceFormatter: (p: number) => p.toFixed(1).replace(".", ",") },
    });
    const bTimes = new Set(b.map((c) => c.time));
    const aTimes = new Set(a.map((c) => c.time));
    const sa = a.filter((c) => bTimes.has(c.time));
    const sb = b.filter((c) => aTimes.has(c.time));
    [sa, sb].forEach((series, i) => {
      if (!series.length) return;
      const base = series[0].close;
      const s = chart.addSeries(LineSeries, { color: COMPARE_COLORS[i], lineWidth: 2, priceLineVisible: false });
      s.setData(series.map((c) => ({ time: c.time as Time, value: (c.close / base) * 100 })));
      if (i === 0) s.createPriceLine({ price: 100, color: "rgba(233,238,244,0.25)", lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: "" });
    });
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [a, b]);
  return <div ref={el} style={{ height, position: "relative" }} />;
}
