// Casos de uso del cobro: suscribirse, reconciliar con Mercado Pago, procesar webhooks
// y pausar/reactivar/dar de baja. Las rutas de la API solo validan la entrada y llaman acá.

import {
  allowedActions,
  entitlementFor,
  isLive,
  LIFECYCLE,
  newCancelCode,
  normalizeStatus,
  type Entitlement,
  type LifecycleAction,
  type SubscriptionRecord,
} from "./entitlement";
import {
  createPendingPreapproval,
  getAuthorizedPayment,
  getPreapproval,
  isBillingConfigured,
  updatePreapprovalStatus,
  type Preapproval,
} from "./mercadopago";
import { resolveOffer, subscriptionOffers, type OfferId } from "./plans";
import { getSubscriptionStore } from "./store";
import type { BillingTopic } from "./webhook";

export class BillingError extends Error {
  constructor(public readonly code: "already_subscribed" | "not_found" | "forbidden" | "invalid_action" | "invalid_offer" | "not_configured", message: string) {
    super(message);
  }
}

// ---------- external_reference ----------
// Formato: atlas:<offerId>:<uuid>:<userId>. El userId va al final porque puede contener ":".

export function buildExternalReference(offerId: OfferId, userId: string, uuid: string = crypto.randomUUID()): string {
  return `atlas:${offerId}:${uuid}:${userId}`;
}

export function parseExternalReference(ref: string | null | undefined): { offerId: OfferId; userId: string } | null {
  if (!ref) return null;
  const m = /^atlas:(premium-mensual|premium-anual):[0-9a-f-]{36}:(.+)$/.exec(ref);
  return m ? { offerId: m[1] as OfferId, userId: m[2] } : null;
}

// ---------- reglas puras ----------

/** Funde lo que informa Mercado Pago sobre lo que ya sabíamos de la suscripción. */
export function applyPreapproval(prev: SubscriptionRecord | null, pre: Preapproval, now: Date = new Date()): SubscriptionRecord | null {
  const ref = parseExternalReference(pre.external_reference);
  const userId = prev?.userId ?? ref?.userId;
  if (!userId) return null; // No es una suscripción creada por Atlas.
  const status = normalizeStatus(pre.status);
  const next: SubscriptionRecord = {
    userId,
    preapprovalId: pre.id,
    externalReference: pre.external_reference ?? prev?.externalReference ?? "",
    offerId: prev?.offerId ?? ref?.offerId ?? "premium-mensual",
    status,
    payerEmail: pre.payer_email ?? prev?.payerEmail ?? "",
    initPoint: pre.init_point ?? prev?.initPoint,
    nextPaymentDate: pre.next_payment_date ?? prev?.nextPaymentDate,
    paidThrough: prev?.paidThrough,
    cancelCode: prev?.cancelCode,
    canceledAt: prev?.canceledAt,
    createdAt: prev?.createdAt ?? now.toISOString(),
    updatedAt: now.toISOString(),
  };
  // Mientras está activa, el período pagado llega hasta el próximo cobro.
  // Si después se pausa o se da de baja, conserva Premium hasta esa fecha.
  if (status === "authorized" && pre.next_payment_date) next.paidThrough = pre.next_payment_date;
  if (status === "canceled" && !next.canceledAt) next.canceledAt = now.toISOString();
  return next;
}

// ---------- vista pública ----------

export interface PublicSubscription {
  id: string;
  status: SubscriptionRecord["status"];
  offerId: OfferId;
  offerLabel: string;
  amount: number;
  nextPaymentDate?: string;
  paidThrough?: string;
  cancelCode?: string;
  canceledAt?: string;
  actions: LifecycleAction[];
}

export interface BillingState {
  configured: boolean;
  entitlement: Entitlement;
  subscription: PublicSubscription | null;
}

export function toPublic(rec: SubscriptionRecord | null): PublicSubscription | null {
  if (!rec) return null;
  const offer = subscriptionOffers()[rec.offerId];
  return {
    id: rec.preapprovalId,
    status: rec.status,
    offerId: rec.offerId,
    offerLabel: offer.label,
    amount: offer.amount,
    nextPaymentDate: rec.status === "authorized" ? rec.nextPaymentDate : undefined,
    paidThrough: rec.paidThrough,
    cancelCode: rec.cancelCode,
    canceledAt: rec.canceledAt,
    actions: allowedActions(rec.status),
  };
}

// ---------- casos de uso ----------

const RECONCILE_AFTER_MS = 6 * 60 * 60 * 1000;

/** Estado de cobro del usuario. Reconcilia con Mercado Pago si el dato puede estar viejo. */
export async function billingStateFor(userId: string): Promise<BillingState> {
  const store = getSubscriptionStore();
  let rec = await store.getByUser(userId);
  if (rec && isBillingConfigured()) {
    const stale = rec.status === "pending" || Date.now() - new Date(rec.updatedAt).getTime() > RECONCILE_AFTER_MS;
    if (stale) {
      try {
        const updated = applyPreapproval(rec, await getPreapproval(rec.preapprovalId));
        if (updated) {
          await store.save(updated);
          rec = updated;
        }
      } catch {
        /* Si Mercado Pago no responde se usa el último estado conocido. */
      }
    }
  }
  return { configured: isBillingConfigured(), entitlement: entitlementFor(rec), subscription: toPublic(rec) };
}

export async function isPremium(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false;
  const rec = await getSubscriptionStore().getByUser(userId);
  return entitlementFor(rec).plan === "premium";
}

/** Crea la suscripción y devuelve el link de pago de Mercado Pago. */
export async function startSubscription(user: { id: string; email: string }, offerId: unknown): Promise<{ id: string; status: string; initPoint: string }> {
  if (!isBillingConfigured()) throw new BillingError("not_configured", "El cobro todavía no está configurado.");
  const trustedOffer = resolveOffer(offerId);
  if (!trustedOffer) throw new BillingError("invalid_offer", "Elegí un plan válido.");
  const store = getSubscriptionStore();
  const current = await store.getByUser(user.id);
  if (isLive(current)) throw new BillingError("already_subscribed", "Ya tenés una suscripción Premium.");

  // Si quedó un intento pendiente con el mismo plan, se reutiliza su link en vez de crear otra suscripción.
  if (current?.status === "pending" && current.offerId === trustedOffer.id && current.initPoint) {
    return { id: current.preapprovalId, status: current.status, initPoint: current.initPoint };
  }

  const externalReference = buildExternalReference(trustedOffer.id, user.id);
  const pre = await createPendingPreapproval({ offer: trustedOffer, payerEmail: user.email, externalReference });
  if (!pre.init_point) throw new Error("Mercado Pago no devolvió init_point");
  const now = new Date().toISOString();
  await store.save({
    userId: user.id,
    preapprovalId: pre.id,
    externalReference,
    offerId: trustedOffer.id,
    status: normalizeStatus(pre.status),
    payerEmail: user.email,
    initPoint: pre.init_point,
    createdAt: now,
    updatedAt: now,
  });
  return { id: pre.id, status: pre.status, initPoint: pre.init_point };
}

/** Suscripción por id, solo si es del usuario. Se reconcilia con Mercado Pago. */
export async function subscriptionForUser(userId: string, id: string): Promise<PublicSubscription> {
  const store = getSubscriptionStore();
  const rec = await store.getByPreapprovalId(id);
  if (!rec) throw new BillingError("not_found", "No encontramos esa suscripción.");
  if (rec.userId !== userId) throw new BillingError("forbidden", "Esa suscripción no es tuya.");
  const updated = applyPreapproval(rec, await getPreapproval(id)) ?? rec;
  await store.save(updated);
  return toPublic(updated)!;
}

/** Pausar, reactivar o dar de baja. Solo acciones de la lista permitida. */
export async function changeSubscription(userId: string, id: string, action: LifecycleAction): Promise<PublicSubscription> {
  const store = getSubscriptionStore();
  const rec = await store.getByPreapprovalId(id);
  if (!rec) throw new BillingError("not_found", "No encontramos esa suscripción.");
  if (rec.userId !== userId) throw new BillingError("forbidden", "Esa suscripción no es tuya.");
  if (!allowedActions(rec.status).includes(action)) {
    throw new BillingError("invalid_action", "Esa acción no está disponible para el estado actual de tu suscripción.");
  }
  const pre = await updatePreapprovalStatus(id, LIFECYCLE[action]);
  const updated = applyPreapproval(rec, pre) ?? rec;
  if (action === "cancel") {
    updated.cancelCode = updated.cancelCode ?? newCancelCode();
    updated.canceledAt = updated.canceledAt ?? new Date().toISOString();
  }
  await store.save(updated);
  return toPublic(updated)!;
}

/**
 * Procesa una notificación ya validada. Es idempotente: siempre consulta el estado
 * actual en Mercado Pago y lo guarda, así los reenvíos no cambian el resultado.
 */
export async function handleNotification(topic: BillingTopic, dataId: string): Promise<SubscriptionRecord | null> {
  let preapprovalId = dataId;
  if (topic === "subscription_authorized_payment") {
    preapprovalId = (await getAuthorizedPayment(dataId)).preapproval_id;
    if (!preapprovalId) return null;
  }
  const store = getSubscriptionStore();
  const pre = await getPreapproval(preapprovalId);
  const prev = await store.getByPreapprovalId(preapprovalId);
  const next = applyPreapproval(prev, pre);
  if (next) await store.save(next);
  return next;
}

/**
 * Antes de borrar una cuenta: si tiene una suscripción activa o pausada, se cancela en
 * Mercado Pago para que no siga cobrando. Si Mercado Pago falla, lanza y la cuenta no se borra.
 */
export async function cancelBeforeAccountDeletion(userId: string): Promise<void> {
  const rec = await getSubscriptionStore().getByUser(userId);
  if (!rec || !isLive(rec) || !isBillingConfigured()) return;
  await updatePreapprovalStatus(rec.preapprovalId, LIFECYCLE.cancel);
}

/**
 * Botón de baja (Disposición 954/2025): cancela en Mercado Pago las suscripciones vivas del usuario
 * logueado, o si no hay sesión, las asociadas al email informado. Usa el código del trámite como
 * código de baja. Devuelve cuántas canceló (0 si no había ninguna).
 */
export async function cancelForConsumerRequest(args: { userId?: string | null; email: string; code: string }): Promise<number> {
  if (!isBillingConfigured()) return 0;
  const store = getSubscriptionStore();
  const targets: SubscriptionRecord[] = [];
  if (args.userId) {
    const rec = await store.getByUser(args.userId);
    if (rec && isLive(rec)) targets.push(rec);
  }
  for (const rec of await store.findLiveByEmail(args.email)) {
    if (!targets.some((t) => t.preapprovalId === rec.preapprovalId)) targets.push(rec);
  }
  for (const rec of targets) {
    const pre = await updatePreapprovalStatus(rec.preapprovalId, LIFECYCLE.cancel);
    const updated = applyPreapproval(rec, pre) ?? rec;
    updated.cancelCode = args.code;
    updated.canceledAt = updated.canceledAt ?? new Date().toISOString();
    await store.save(updated);
  }
  return targets.length;
}
