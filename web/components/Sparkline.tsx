/** Minigráfico de los últimos cierres. Verde o rojo según el resultado del período; con `area`, un lavado plano al 10 %. */
export function Sparkline({ values, width = 96, height = 30, className, area }: { values: number[]; width?: number; height?: number; className?: string; area?: boolean }) {
  if (values.length < 2) return <svg width={width} height={height} />;
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) { if (v < min) min = v; if (v > max) max = v; }
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * width, height - 3 - ((v - min) / span) * (height - 6)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
  const color = values[values.length - 1] >= values[0] ? "var(--up)" : "var(--down)";
  const end = pts[pts.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden="true" style={{ overflow: "visible" }}>
      {area && <path d={`${d}L${width},${height}L0,${height}Z`} fill={color} fillOpacity="0.1" />}
      <path d={d} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      {area && <circle cx={end[0]} cy={end[1]} r="3" fill={color} stroke="var(--surface)" strokeWidth="2" />}
    </svg>
  );
}
