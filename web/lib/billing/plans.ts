// Catálogo de planes. Es la única fuente de precios y frecuencias: el navegador solo
// envía el id de la oferta y el servidor resuelve el resto (nunca se confía en montos del cliente).
// Los precios son un supuesto de la propuesta comercial; se pueden ajustar por variables de entorno.

export type PlanId = "free" | "premium";
export type OfferId = "premium-mensual" | "premium-anual";

export interface Offer {
  id: OfferId;
  label: string;
  /** Texto que Mercado Pago muestra en el checkout y en el resumen de la tarjeta. */
  reason: string;
  amount: number;
  currency: "ARS";
  frequency: number;
  frequencyType: "months";
  /** Precio mensual equivalente, para mostrar el ahorro del plan anual. */
  monthlyEquivalent: number;
}

function envAmount(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? Math.round(v) : fallback;
}

export function subscriptionOffers(): Record<OfferId, Offer> {
  const monthly = envAmount("ATLAS_PREMIUM_MENSUAL_ARS", 7900);
  const annual = envAmount("ATLAS_PREMIUM_ANUAL_ARS", 69900);
  return {
    "premium-mensual": {
      id: "premium-mensual",
      label: "Premium mensual",
      reason: "Atlas Premium · mensual",
      amount: monthly,
      currency: "ARS",
      frequency: 1,
      frequencyType: "months",
      monthlyEquivalent: monthly,
    },
    "premium-anual": {
      id: "premium-anual",
      label: "Premium anual",
      reason: "Atlas Premium · anual",
      amount: annual,
      currency: "ARS",
      frequency: 12,
      frequencyType: "months",
      monthlyEquivalent: Math.round(annual / 12),
    },
  };
}

export function resolveOffer(id: unknown): Offer | null {
  if (id !== "premium-mensual" && id !== "premium-anual") return null;
  return subscriptionOffers()[id];
}

/** Límites del plan gratis. Se usan en el cliente para mostrar el bloqueo y en el servidor para hacerlo cumplir. */
export const FREE_LIMITS = {
  holdings: 10,
} as const;

export type Feature = "ai-claude" | "advanced-drawing" | "unlimited-holdings" | "correlations";

export const FEATURES: { id: Feature; title: string; desc: string }[] = [
  { id: "ai-claude", title: "Analista con IA avanzada", desc: "Respuestas redactadas por IA con tus datos, sin límite de preguntas." },
  { id: "advanced-drawing", title: "Dibujo profesional", desc: "Fibonacci, zonas y medición de recorridos en los gráficos." },
  { id: "unlimited-holdings", title: "Cartera sin límite", desc: `Más de ${FREE_LIMITS.holdings} posiciones en tu cartera.` },
  { id: "correlations", title: "Correlaciones de cartera", desc: "Mirá qué activos se mueven juntos para entender tu diversificación." },
];
