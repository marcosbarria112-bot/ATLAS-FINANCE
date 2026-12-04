// Reglas puras para decidir si un usuario tiene Premium. Sin dependencias de red ni de base,
// así se pueden probar y reutilizar del lado del servidor y del cliente.

import type { OfferId, PlanId } from "./plans";

/** Estados de una suscripción de Mercado Pago (preapproval). */
export type SubscriptionStatus = "pending" | "authorized" | "paused" | "canceled";

export interface SubscriptionRecord {
  userId: string;
  /** Id de la suscripción en Mercado Pago (preapproval). Se conoce al crearla. */
  preapprovalId: string;
  /** Referencia propia, única por intento de suscripción: `atlas:<userId>:<uuid>`. */
  externalReference: string;
  offerId: OfferId;
  status: SubscriptionStatus;
  payerEmail: string;
  initPoint?: string;
  /** Próximo cobro informado por Mercado Pago. */
  nextPaymentDate?: string;
  /** Hasta cuándo está pagado el período en curso: se conserva Premium hasta esa fecha si se pausa o se da de baja. */
  paidThrough?: string;
  /** Código que confirma la baja (botón de baja, Disposición 954/2025). */
  cancelCode?: string;
  canceledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Entitlement {
  plan: PlanId;
  /** Por qué tiene (o no) Premium, para mostrarlo en la interfaz. */
  reason: "active" | "grace" | "none" | "pending";
  /** Si reason es "grace", fecha hasta la que sigue teniendo Premium. */
  until?: string;
}

export function normalizeStatus(s: unknown): SubscriptionStatus {
  // Mercado Pago devuelve "cancelled" en algunos recursos y "canceled" en otros.
  if (s === "authorized" || s === "paused" || s === "pending") return s;
  if (s === "canceled" || s === "cancelled") return "canceled";
  return "pending";
}

export function entitlementFor(rec: SubscriptionRecord | null | undefined, now: Date = new Date()): Entitlement {
  if (!rec) return { plan: "free", reason: "none" };
  switch (rec.status) {
    case "authorized":
      return { plan: "premium", reason: "active" };
    case "paused":
    case "canceled":
      if (rec.paidThrough && new Date(rec.paidThrough).getTime() > now.getTime()) {
        return { plan: "premium", reason: "grace", until: rec.paidThrough };
      }
      return { plan: "free", reason: "none" };
    case "pending":
    default:
      return { plan: "free", reason: "pending" };
  }
}

/** Una suscripción "viva" impide crear otra para el mismo usuario. */
export function isLive(rec: SubscriptionRecord | null | undefined): boolean {
  return !!rec && (rec.status === "authorized" || rec.status === "paused");
}

/** Acciones que el usuario puede pedir, mapeadas al estado que se envía a Mercado Pago. */
export const LIFECYCLE = {
  pause: "paused",
  reactivate: "authorized",
  cancel: "canceled",
} as const satisfies Record<string, SubscriptionStatus>;

export type LifecycleAction = keyof typeof LIFECYCLE;

export function parseAction(a: unknown): LifecycleAction | null {
  return a === "pause" || a === "reactivate" || a === "cancel" ? a : null;
}

/** Qué acciones tienen sentido según el estado actual. */
export function allowedActions(status: SubscriptionStatus): LifecycleAction[] {
  if (status === "authorized") return ["pause", "cancel"];
  if (status === "paused") return ["reactivate", "cancel"];
  return [];
}

export function newCancelCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return "BAJA-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
