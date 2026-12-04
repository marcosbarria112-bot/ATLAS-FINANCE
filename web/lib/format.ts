const ars0 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const ars2 = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function money(v: number, currency: "ARS" | "USD" = "ARS", decimals?: number): string {
  if (!Number.isFinite(v)) return "—";
  const f = decimals === 0 || (decimals === undefined && Math.abs(v) >= 1000) ? ars0 : ars2;
  return `${currency === "USD" ? "US$" : "$"} ${f.format(v)}`;
}

export function price(v: number): string {
  if (!Number.isFinite(v)) return "—";
  return Math.abs(v) >= 1000 ? ars0.format(v) : ars2.format(v);
}

export function pct(v: number, decimals = 2, signed = true): string {
  if (!Number.isFinite(v)) return "—";
  const s = new Intl.NumberFormat("es-AR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(Math.abs(v));
  if (!signed) return `${v < 0 ? "−" : ""}${s}%`;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${s}%`;
}

export function compact(v: number): string {
  return new Intl.NumberFormat("es-AR", { notation: "compact", maximumFractionDigits: 1 }).format(v);
}

export function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `hace ${Math.max(mins, 1)} min`;
  const h = Math.round(mins / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ayer" : `hace ${d} días`;
}

export function tone(v: number): "up" | "down" | "flat" {
  return v > 0 ? "up" : v < 0 ? "down" : "flat";
}
