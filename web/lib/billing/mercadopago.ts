// Cliente mínimo de la API de Suscripciones de Mercado Pago (preapproval).
// Solo se usa desde el servidor: el access token nunca llega al navegador.

import type { Offer } from "./plans";

const MP_API = "https://api.mercadopago.com";

export class MercadoPagoError extends Error {
  constructor(public readonly httpStatus: number, public readonly mpRequestId: string | null) {
    super(`Mercado Pago respondió ${httpStatus}`);
  }
}

/** Forma mínima de una preapproval que usamos. */
export interface Preapproval {
  id: string;
  status: string;
  external_reference?: string | null;
  payer_email?: string | null;
  init_point?: string;
  next_payment_date?: string | null;
  reason?: string;
}

export interface AuthorizedPayment {
  id: number | string;
  preapproval_id: string;
  status?: string;
}

function accessToken(): string {
  const t = process.env.MP_ACCESS_TOKEN;
  if (!t) throw new Error("Falta la variable MP_ACCESS_TOKEN");
  return t;
}

export function isBillingConfigured(): boolean {
  return !!process.env.MP_ACCESS_TOKEN;
}

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${accessToken()}`,
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    console.error("[atlas-billing] Mercado Pago no respondió");
    throw new MercadoPagoError(0, null);
  }
  if (!res.ok) {
    // Se registra solo el estado HTTP y el id de la petición; nunca el cuerpo ni credenciales.
    const requestId = res.headers.get("x-request-id");
    console.error("[atlas-billing] Mercado Pago", res.status, requestId ?? "");
    throw new MercadoPagoError(res.status, requestId);
  }
  return (await res.json()) as T;
}

/** URL pública de la app, para el back_url. En producción tiene que ser https. */
export function appUrl(): string {
  const raw = process.env.APP_URL || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

function mpFetch<T>(url: string, init: RequestInit): Promise<T> {
  return call<T>(url, init);
}

/**
 * Crea la suscripción en estado pendiente. Mercado Pago devuelve init_point: el usuario
 * paga ahí (tarjeta o dinero en cuenta) y la suscripción pasa a "authorized".
 * Es el único lugar de la app que crea suscripciones.
 */
export async function createPendingPreapproval(args: {
  offer: Offer;
  payerEmail: string;
  externalReference: string;
}): Promise<Preapproval> {
  const { offer: trustedOffer, payerEmail, externalReference } = args;
  const subscriptionBackUrl = `${appUrl()}/suscripcion?estado=retorno`;
  const body = {
    reason: trustedOffer.reason,
    external_reference: externalReference,
    payer_email: payerEmail,
    auto_recurring: {
      frequency: trustedOffer.frequency,
      frequency_type: trustedOffer.frequencyType,
      transaction_amount: trustedOffer.amount,
      currency_id: trustedOffer.currency,
    },
    back_url: subscriptionBackUrl,
    status: "pending",
  };
  return mpFetch("https://api.mercadopago.com/preapproval", { method: "POST", body: JSON.stringify(body) });
}

export async function getPreapproval(id: string): Promise<Preapproval> {
  return call<Preapproval>(`https://api.mercadopago.com/preapproval/${encodeURIComponent(id)}`);
}

/** Cambia el estado: solo "paused", "authorized" (reactivar) o "canceled". */
export async function updatePreapprovalStatus(id: string, status: "paused" | "authorized" | "canceled"): Promise<Preapproval> {
  return call<Preapproval>(`https://api.mercadopago.com/preapproval/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

/** Cobro recurrente de una suscripción (topic subscription_authorized_payment). */
export async function getAuthorizedPayment(id: string): Promise<AuthorizedPayment> {
  return call<AuthorizedPayment>(`${MP_API}/authorized_payments/${encodeURIComponent(id)}`);
}
