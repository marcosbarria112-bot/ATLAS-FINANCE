"use client";

// Gráfico profesional: velas o línea, indicadores, panel de RSI y herramientas
// de dibujo (tendencia, horizontal con alerta, rectángulo, Fibonacci, medición).
// Motor: TradingView Lightweight Charts (Apache 2.0, requiere atribución: se
// mantiene el logo que la librería muestra por defecto).

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
  type Time,
} from "lightweight-charts";
import { ema, rsi, sma } from "@/lib/indicators";
import { atLeast, type Level } from "@/lib/level";
import type { Candle } from "@/lib/market/types";
import { price as fmtPrice, pct } from "@/lib/format";
import { alpha, readChartTheme, useChartTheme, type ChartTheme } from "./prefs";
import {
  IconBell, IconCursor, IconFib, IconHLine, IconLock, IconMeasure, IconRect, IconTrash, IconTrend,
} from "./icons";
import { useStore } from "./store";
import type { Drawing, DrawingPoint } from "@/lib/userdata";
import { usePlan } from "./plan";

type Tool = "cursor" | "trend" | "hline" | "rect" | "fib" | "measure";
type Pt = DrawingPoint;
export type { Drawing };

const TOOLS: { id: Tool; label: string; Icon: (p: React.SVGProps<SVGSVGElement>) => React.ReactElement; min: Level; premium?: boolean }[] = [
  { id: "cursor", label: "Mover y seleccionar", Icon: IconCursor, min: "principiante" },
  { id: "hline", label: "Línea horizontal (soporte o resistencia)", Icon: IconHLine, min: "principiante" },
  { id: "trend", label: "Línea de tendencia", Icon: IconTrend, min: "principiante" },
  { id: "rect", label: "Rectángulo (zona de precio)", Icon: IconRect, min: "intermedio", premium: true },
  { id: "measure", label: "Medir variación", Icon: IconMeasure, min: "intermedio", premium: true },
  { id: "fib", label: "Retroceso de Fibonacci", Icon: IconFib, min: "experto", premium: true },
];

const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
// Colores como tokens CSS (para la interfaz); el gráfico los resuelve con el tema actual.
const COLORS = { up: "var(--up)", down: "var(--down)", brass: "var(--series-2)", sky: "var(--series-3)", violet: "var(--series-4)", text: "var(--text)", muted: "var(--muted)", grid: "var(--border)" };

type Indicator = "sma20" | "sma50" | "sma200" | "ema21" | "vol" | "rsi";
const IND_META: Record<Indicator, { label: string; color: string; min: Level }> = {
  sma20: { label: "Media 20", color: COLORS.sky, min: "intermedio" },
  sma50: { label: "Media 50", color: COLORS.brass, min: "principiante" },
  sma200: { label: "Media 200", color: COLORS.violet, min: "intermedio" },
  ema21: { label: "EMA 21", color: "var(--series-5)", min: "experto" },
  vol: { label: "Volumen", color: COLORS.muted, min: "intermedio" },
  rsi: { label: "RSI 14", color: COLORS.brass, min: "intermedio" },
};

function addBusinessDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  let left = n;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) left--;
  }
  return d.toISOString().slice(0, 10);
}

function businessDaysBetween(a: string, b: string): number {
  let n = 0;
  const d = new Date(`${a}T00:00:00Z`);
  const end = new Date(`${b}T00:00:00Z`);
  while (d < end) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) n++;
  }
  return n;
}

export function ProChart({ symbol, candles, level, height = 520, compact = false }: { symbol: string; candles: Candle[]; level: Level; height?: number; compact?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainRef = useRef<ISeriesApi<SeriesType> | null>(null);

  const [style, setStyle] = useState<"velas" | "linea">(level === "principiante" ? "linea" : "velas");
  const [tool, setTool] = useState<Tool>("cursor");
  const { premium } = usePlan();
  const router = useRouter();
  const [inds, setInds] = useState<Set<Indicator>>(
    () => new Set<Indicator>(level === "principiante" ? ["sma50"] : level === "intermedio" ? ["sma50", "vol", "rsi"] : ["sma20", "sma50", "sma200", "vol", "rsi"]),
  );
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [legend, setLegend] = useState<Candle | null>(null);
  const pending = useRef<Drawing | null>(null);
  const framedFor = useRef<string>("");
  const [seriesVersion, setSeriesVersion] = useState(0);
  const drawingsRef = useRef<Drawing[]>([]);
  drawingsRef.current = drawings;
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selected;

  // Nivel cambia → estilo y herramientas por defecto acordes.
  useEffect(() => {
    setStyle(level === "principiante" ? "linea" : "velas");
    setInds(new Set<Indicator>(level === "principiante" ? ["sma50"] : level === "intermedio" ? ["sma50", "vol", "rsi"] : ["sma20", "sma50", "sma200", "vol", "rsi"]));
  }, [level]);

  // Dibujos persistidos por símbolo: en la cuenta del usuario o, como invitado, en el navegador.
  const { loadDrawings, saveDrawings, mode } = useStore();
  useEffect(() => {
    let alive = true;
    setDrawings([]);
    setSelected(null);
    if (mode === "loading") return;
    loadDrawings(symbol).then((d) => alive && setDrawings(Array.isArray(d) ? d : []));
    return () => {
      alive = false;
    };
  }, [symbol, mode, loadDrawings]);
  const save = useCallback((next: Drawing[]) => {
    setDrawings(next);
    saveDrawings(symbol, next);
  }, [symbol, saveDrawings]);

  const index = useMemo(() => new Map(candles.map((c, i) => [c.time, i])), [candles]);

  const toLogical = useCallback((t: string): number | null => {
    const i = index.get(t);
    if (i !== undefined) return i;
    if (!candles.length) return null;
    const lastT = candles[candles.length - 1].time;
    if (t > lastT) return candles.length - 1 + businessDaysBetween(lastT, t);
    const firstT = candles[0].time;
    if (t < firstT) return -businessDaysBetween(t, firstT);
    // Fecha sin rueda (feriado): se usa la siguiente disponible.
    const j = candles.findIndex((c) => c.time > t);
    return j === -1 ? null : j;
  }, [candles, index]);

  const fromLogical = useCallback((l: number): string => {
    const i = Math.round(l);
    if (i >= 0 && i < candles.length) return candles[i].time;
    if (i >= candles.length) return addBusinessDays(candles[candles.length - 1].time, i - (candles.length - 1));
    return candles[0].time;
  }, [candles]);

  const [th, themeKey] = useChartTheme();
  const thRef = useRef<ChartTheme | null>(null);
  thRef.current = th;

  // ---- Creación del gráfico ----
  useEffect(() => {
    if (!holder.current) return;
    const chart = createChart(holder.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, fontFamily: "Manrope Variable, system-ui, sans-serif", fontSize: 11.5 },
      crosshair: { mode: CrosshairMode.Normal },
      timeScale: { rightOffset: 8, barSpacing: 7 },
      localization: { locale: "es-AR", priceFormatter: (p: number) => fmtPrice(p) },
    });
    chartRef.current = chart;
    return () => {
      chart.remove();
      chartRef.current = null;
      mainRef.current = null;
    };
  }, []);

  // Colores del gráfico según el tema elegido.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const t = readChartTheme();
    chart.applyOptions({
      layout: { textColor: t.muted, panes: { separatorColor: t.border, separatorHoverColor: alpha(t.accent, 0.3) } },
      grid: { vertLines: { color: alpha(t.grid, 0.6) }, horzLines: { color: alpha(t.grid, 0.6) } },
      crosshair: {
        vertLine: { color: alpha(t.muted, 0.7), labelBackgroundColor: t.label, style: LineStyle.Dashed },
        horzLine: { color: alpha(t.muted, 0.7), labelBackgroundColor: t.label, style: LineStyle.Dashed },
      },
      rightPriceScale: { borderColor: t.border },
      timeScale: { borderColor: t.border },
    });
  }, [themeKey]);

  // ---- Series ----
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !candles.length || !th) return;
    const IND_COLOR: Record<Indicator, string> = { sma20: th.s3, sma50: th.s2, sma200: th.s4, ema21: th.s5, vol: th.muted, rsi: th.s2 };
    const prevRange = chart.timeScale().getVisibleLogicalRange();
    const created: ISeriesApi<SeriesType>[] = [];
    const closes = candles.map((c) => c.close);
    const times = candles.map((c) => c.time as Time);

    let main: ISeriesApi<SeriesType>;
    if (style === "velas") {
      main = chart.addSeries(CandlestickSeries, {
        upColor: th.up, downColor: th.down, borderVisible: false,
        wickUpColor: th.up, wickDownColor: th.down,
      });
      main.setData(candles.map((c) => ({ time: c.time as Time, open: c.open, high: c.high, low: c.low, close: c.close })));
    } else {
      main = chart.addSeries(AreaSeries, {
        lineColor: th.accent, lineWidth: 2,
        topColor: alpha(th.accent, 0.22), bottomColor: alpha(th.accent, 0),
      });
      main.setData(candles.map((c) => ({ time: c.time as Time, value: c.close })));
    }
    created.push(main);
    mainRef.current = main;

    const line = (vals: (number | null)[], color: string, pane = 0, width: 1 | 2 = 1) => {
      const s = chart.addSeries(LineSeries, { color, lineWidth: width, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }, pane);
      s.setData(vals.flatMap((v, i) => (v === null ? [] : [{ time: times[i], value: v }])));
      created.push(s);
      return s;
    };

    if (inds.has("sma20")) line(sma(closes, 20), IND_COLOR.sma20);
    if (inds.has("sma50")) line(sma(closes, 50), IND_COLOR.sma50);
    if (inds.has("sma200")) line(sma(closes, 200), IND_COLOR.sma200);
    if (inds.has("ema21")) line(ema(closes, 21), IND_COLOR.ema21);
    if (inds.has("vol") && candles.some((c) => c.volume > 0)) {
      const v = chart.addSeries(HistogramSeries, { priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
      chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      v.setData(candles.map((c) => ({ time: c.time as Time, value: c.volume, color: alpha(c.close >= c.open ? th.up : th.down, 0.3) })));
      created.push(v);
    }
    if (inds.has("rsi")) {
      const r = line(rsi(closes), IND_COLOR.rsi, 1, 1);
      r.createPriceLine({ price: 70, color: alpha(th.muted, 0.6), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: "" });
      r.createPriceLine({ price: 30, color: alpha(th.muted, 0.6), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: "" });
      const panes = chart.panes();
      if (panes[1]) {
        panes[0].setStretchFactor(3);
        panes[1].setStretchFactor(1);
      }
    }

    // Conserva el encuadre al cambiar estilo o indicadores; lo reinicia al cambiar de activo.
    const keepRange = framedFor.current === `${symbol}:${candles.length}` ? prevRange : null;
    if (keepRange) chart.timeScale().setVisibleLogicalRange(keepRange);
    else {
      const visible = compact ? 90 : 160;
      chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, candles.length - visible), to: candles.length + 6 });
      framedFor.current = `${symbol}:${candles.length}`;
    }
    setSeriesVersion((v) => v + 1);

    const onMove: Parameters<IChartApi["subscribeCrosshairMove"]>[0] = (param) => {
      if (!param.time) return setLegend(null);
      const i = index.get(String(param.time));
      setLegend(i === undefined ? null : candles[i]);
    };
    chart.subscribeCrosshairMove(onMove);

    return () => {
      chart.unsubscribeCrosshairMove(onMove);
      for (const s of created) {
        try { chart.removeSeries(s); } catch { /* ya removida */ }
      }
    };
  }, [candles, style, inds, compact, index, symbol, th]);

  // Alertas: las líneas marcadas para seguir se muestran también en el eje de precios.
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const lines = drawings
      .filter((d) => d.kind === "hline" && d.alert)
      .map((d) => main.createPriceLine({ price: d.a.p, color: thRef.current?.accent ?? "#7b8cff", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: "alerta" }));
    return () => {
      for (const l of lines) {
        try { main.removePriceLine(l); } catch { /* serie ya removida */ }
      }
    };
  }, [drawings, seriesVersion]);

  // ---- Capa de dibujo ----
  const coords = useCallback((pt: Pt): [number, number] | null => {
    const chart = chartRef.current;
    const main = mainRef.current;
    if (!chart || !main) return null;
    const l = toLogical(pt.t);
    if (l === null) return null;
    const x = chart.timeScale().logicalToCoordinate(l as never);
    const y = main.priceToCoordinate(pt.p);
    if (x === null || y === null) return null;
    return [x, y];
  }, [toLogical]);

  const toPoint = useCallback((x: number, y: number): Pt | null => {
    const chart = chartRef.current;
    const main = mainRef.current;
    if (!chart || !main) return null;
    const l = chart.timeScale().coordinateToLogical(x);
    const p = main.coordinateToPrice(y);
    if (l === null || p === null) return null;
    return { t: fromLogical(l), p: Number(p) };
  }, [fromLogical]);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const cv = canvas.current;
      const chart = chartRef.current;
      const t = thRef.current;
      if (!cv || !chart || !mainRef.current || !t) return;
      const dpr = window.devicePixelRatio || 1;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      const ctx = cv.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const paneW = chart.timeScale().width();
      const paneH = chart.panes()[0]?.getHeight() ?? h;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, paneW, paneH);
      ctx.clip();
      ctx.font = "600 11.5px Manrope Variable, system-ui, sans-serif";
      const all = pending.current ? [...drawingsRef.current, pending.current] : drawingsRef.current;
      for (const d of all) {
        const sel = d.id === selectedRef.current || d === pending.current;
        const A = coords(d.a);
        const B = d.b ? coords(d.b) : null;
        ctx.lineWidth = sel ? 2 : 1.5;
        ctx.strokeStyle = d.alert ? t.accent : sel ? t.accentStrong : t.drawing;
        ctx.fillStyle = ctx.strokeStyle;
        ctx.setLineDash([]);
        if (d.kind === "hline" && A) {
          ctx.beginPath();
          ctx.moveTo(0, A[1]);
          ctx.lineTo(paneW, A[1]);
          ctx.stroke();
          ctx.fillText(`${d.alert ? "Alerta " : ""}${fmtPrice(d.a.p)}`, 8, A[1] - 6);
        }
        if (!A || !B) continue;
        if (d.kind === "trend") {
          ctx.beginPath();
          ctx.moveTo(A[0], A[1]);
          ctx.lineTo(B[0], B[1]);
          ctx.stroke();
          for (const P of [A, B]) { ctx.beginPath(); ctx.arc(P[0], P[1], sel ? 4 : 3, 0, Math.PI * 2); ctx.fill(); }
        }
        if (d.kind === "rect") {
          ctx.fillStyle = alpha(t.s3, 0.1);
          ctx.fillRect(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1]));
          ctx.strokeStyle = sel ? t.accentStrong : alpha(t.s3, 0.8);
          ctx.strokeRect(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1]));
        }
        if (d.kind === "fib") {
          const x0 = Math.min(A[0], B[0]);
          const x1 = Math.max(paneW, Math.max(A[0], B[0]));
          for (const f of FIB) {
            const p = d.b!.p + (d.a.p - d.b!.p) * f;
            const y = mainRef.current!.priceToCoordinate(p);
            if (y === null) continue;
            ctx.strokeStyle = alpha(t.s2, f === 0.618 || f === 0.5 ? 0.9 : 0.45);
            ctx.setLineDash(f === 0 || f === 1 ? [] : [4, 4]);
            ctx.beginPath();
            ctx.moveTo(x0, y);
            ctx.lineTo(x1, y);
            ctx.stroke();
            ctx.fillStyle = t.s2;
            ctx.fillText(`${(f * 100).toFixed(1).replace(".", ",")}%  ${fmtPrice(p)}`, x0 + 6, y - 4);
          }
        }
        if (d.kind === "measure") {
          const change = d.b!.p / d.a.p - 1;
          const up = change >= 0;
          ctx.fillStyle = alpha(up ? t.up : t.down, 0.13);
          ctx.fillRect(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1]));
          ctx.strokeStyle = up ? t.up : t.down;
          ctx.beginPath();
          ctx.moveTo(A[0], A[1]);
          ctx.lineTo(B[0], B[1]);
          ctx.stroke();
          const bars = Math.abs((toLogical(d.b!.t) ?? 0) - (toLogical(d.a.t) ?? 0));
          const label = `${pct(change * 100)} · ${bars} ruedas`;
          const tw = ctx.measureText(label).width + 16;
          const lx = (A[0] + B[0]) / 2 - tw / 2;
          const ly = Math.min(A[1], B[1]) - 26;
          ctx.fillStyle = t.label;
          ctx.beginPath();
          ctx.roundRect(lx, ly, tw, 20, 6);
          ctx.fill();
          ctx.fillStyle = up ? t.up : t.down;
          ctx.fillText(label, lx + 8, ly + 14);
        }
      }
      ctx.restore();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [coords, toLogical]);

  // Distancia de un punto a un dibujo, para seleccionar con el cursor.
  const hit = useCallback((x: number, y: number): string | null => {
    let best: { id: string; d: number } | null = null;
    for (const d of drawingsRef.current) {
      const A = coords(d.a);
      const B = d.b ? coords(d.b) : null;
      let dist = Infinity;
      if (d.kind === "hline" && A) dist = Math.abs(y - A[1]);
      else if (A && B) {
        if (d.kind === "trend" || d.kind === "measure") {
          const dx = B[0] - A[0];
          const dy = B[1] - A[1];
          const t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy || 1)));
          dist = Math.hypot(x - (A[0] + t * dx), y - (A[1] + t * dy));
        } else {
          const inside = x >= Math.min(A[0], B[0]) - 4 && x <= Math.max(A[0], B[0], d.kind === "fib" ? 1e9 : 0) + 4 && y >= Math.min(A[1], B[1]) - 4 && y <= Math.max(A[1], B[1]) + 4;
          dist = inside ? 0 : Infinity;
        }
      }
      if (dist < 7 && (!best || dist < best.d)) best = { id: d.id, d: dist };
    }
    return best?.id ?? null;
  }, [coords]);

  // Selección en modo cursor (el gráfico conserva desplazamiento y zoom).
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const onClick: Parameters<IChartApi["subscribeClick"]>[0] = (param) => {
      if (tool !== "cursor" || !param.point) return;
      setSelected(hit(param.point.x, param.point.y));
    };
    chart.subscribeClick(onClick);
    return () => chart.unsubscribeClick(onClick);
  }, [tool, hit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "Delete" || e.key === "Backspace") && selectedRef.current && !(e.target instanceof HTMLInputElement)) {
        save(drawingsRef.current.filter((d) => d.id !== selectedRef.current));
        setSelected(null);
      }
      if (e.key === "Escape") {
        pending.current = null;
        setTool("cursor");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  const localXY = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const downAt = useRef<[number, number] | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if (tool === "cursor") return;
    const [x, y] = localXY(e);
    const pt = toPoint(x, y);
    if (!pt) return;
    if (tool === "hline") {
      save([...drawings, { id: crypto.randomUUID(), kind: "hline", a: pt }]);
      setTool("cursor");
      return;
    }
    if (pending.current) {
      pending.current.b = pt;
      save([...drawings, pending.current]);
      pending.current = null;
      setTool("cursor");
      return;
    }
    pending.current = { id: crypto.randomUUID(), kind: tool, a: pt, b: pt };
    downAt.current = [x, y];
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!pending.current) return;
    const [x, y] = localXY(e);
    const pt = toPoint(x, y);
    if (pt) pending.current.b = pt;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!pending.current || !downAt.current) return;
    const [x, y] = localXY(e);
    const moved = Math.hypot(x - downAt.current[0], y - downAt.current[1]) > 5;
    downAt.current = null;
    if (moved) {
      save([...drawings, pending.current]);
      pending.current = null;
      setTool("cursor");
    }
    // Si no se movió, queda esperando un segundo clic para el punto final.
  };

  const sel = drawings.find((d) => d.id === selected);
  const lastC = candles[candles.length - 1];
  const shown = legend ?? lastC;
  const prevIdx = shown ? (index.get(shown.time) ?? 0) - 1 : -1;
  const shownChange = shown && prevIdx >= 0 ? (shown.close / candles[prevIdx].close - 1) * 100 : 0;
  const tools = TOOLS.filter((t) => atLeast(level, t.min));
  const indicators = (Object.keys(IND_META) as Indicator[]).filter((k) => atLeast(level, IND_META[k].min));
  const alerts = drawings.filter((d) => d.kind === "hline" && d.alert);

  return (
    <div className="prochart" ref={wrap}>
      <div className="pc-bar">
        <div className="chips" role="group" aria-label="Tipo de gráfico">
          <button className="chip" aria-pressed={style === "linea"} onClick={() => setStyle("linea")}>Línea</button>
          <button className="chip" aria-pressed={style === "velas"} onClick={() => setStyle("velas")}>Velas</button>
        </div>
        <span className="pc-sep" />
        <div className="chips" role="group" aria-label="Indicadores">
          {indicators.map((k) => (
            <button key={k} className="chip" aria-pressed={inds.has(k)} onClick={() => {
              const n = new Set(inds);
              if (n.has(k)) n.delete(k); else n.add(k);
              setInds(n);
            }}>
              <i className="pc-dot" style={{ background: IND_META[k].color }} />
              {IND_META[k].label}
            </button>
          ))}
        </div>
      </div>

      <div className="pc-body">
        {!compact && (
          <div className="pc-tools" role="toolbar" aria-label="Herramientas de dibujo" aria-orientation="vertical">
            {tools.map(({ id, label, Icon, premium: needsPremium }) => {
              const locked = needsPremium && !premium;
              return (
                <button key={id} className={`pc-tool ${locked ? "locked" : ""}`} aria-pressed={tool === id}
                  title={locked ? `${label} · Premium` : label} aria-label={locked ? `${label} (Premium)` : label}
                  onClick={() => {
                    if (locked) { router.push("/planes?f=advanced-drawing"); return; }
                    pending.current = null; setTool(id); setSelected(null);
                  }}>
                  <Icon />
                  {locked && <IconLock className="pc-tool-lock" aria-hidden />}
                </button>
              );
            })}
            <span className="pc-tools-sep" />
            <button className="pc-tool" title="Borrar todos los dibujos" aria-label="Borrar todos los dibujos" disabled={!drawings.length}
              onClick={() => { save([]); setSelected(null); }}>
              <IconTrash />
            </button>
          </div>
        )}
        <div className="pc-stage" style={{ height }}>
          {shown && (
            <div className="pc-legend" aria-live="off">
              <b>{symbol}</b>
              {style === "velas" && (
                <>
                  <span>A <em>{fmtPrice(shown.open)}</em></span>
                  <span>Máx <em>{fmtPrice(shown.high)}</em></span>
                  <span>Mín <em>{fmtPrice(shown.low)}</em></span>
                </>
              )}
              <span>C <em>{fmtPrice(shown.close)}</em></span>
              <span className={shownChange >= 0 ? "up" : "down"}>{pct(shownChange)}</span>
              <span className="sub">{new Date(`${shown.time}T12:00:00Z`).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" })}</span>
            </div>
          )}
          <div ref={holder} style={{ position: "absolute", inset: 0 }} />
          <canvas
            ref={canvas}
            className="pc-canvas"
            style={{ pointerEvents: tool === "cursor" ? "none" : "auto", cursor: tool === "cursor" ? "default" : "crosshair" }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          />
          {tool !== "cursor" && (
            <div className="pc-hint">
              {tool === "hline" ? "Hacé clic en el precio que querés marcar" : "Hacé clic y arrastrá, o clic en dos puntos"} · Esc para cancelar
            </div>
          )}
        </div>
      </div>

      {!compact && (sel || alerts.length > 0) && (
        <div className="pc-foot">
          {sel && (
            <div className="pc-selected">
              <span>
                {sel.kind === "hline" ? `Línea en ${fmtPrice(sel.a.p)}` : sel.kind === "trend" ? "Línea de tendencia" : sel.kind === "rect" ? "Zona" : sel.kind === "fib" ? "Fibonacci" : "Medición"}
              </span>
              {sel.kind === "hline" && (
                <button className="btn btn-sm" onClick={() => save(drawings.map((d) => (d.id === sel.id ? { ...d, alert: !d.alert } : d)))}>
                  <IconBell width={15} height={15} />
                  {sel.alert ? "Quitar alerta" : "Seguir este precio"}
                </button>
              )}
              <button className="btn btn-sm btn-ghost" onClick={() => { save(drawings.filter((d) => d.id !== sel.id)); setSelected(null); }}>
                Borrar
              </button>
            </div>
          )}
          {alerts.length > 0 && lastC && (
            <div className="pc-alerts">
              {alerts.map((a) => {
                const dist = (a.a.p / lastC.close - 1) * 100;
                return (
                  <span key={a.id} className="tag tag-brass">
                    <IconBell width={13} height={13} /> {fmtPrice(a.a.p)} · {dist >= 0 ? "a " : ""}{pct(dist)} del precio
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
