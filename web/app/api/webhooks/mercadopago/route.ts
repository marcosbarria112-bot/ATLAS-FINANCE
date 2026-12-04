import { after } from "next/server";
import { handleNotification } from "@/lib/billing/service";
import { parseTopic, verifySignature } from "@/lib/billing/webhook";

export const runtime = "nodejs";

/**
 * POST /api/webhooks/mercadopago
 * Configurar en el panel de Mercado Pago (Tus integraciones → Webhooks) con los eventos
 * "Planes y suscripciones": subscription_preapproval y subscription_authorized_payment.
 *
 * 1. Valida la firma x-signature con MP_WEBHOOK_SECRET.
 * 2. Responde 200 enseguida.
 * 3. Después consulta el estado real en Mercado Pago y activa o desactiva Premium.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  let body: { type?: string; topic?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    body = await req.json();
  } catch {
    /* Algunas notificaciones llegan solo con query string. */
  }
  // Mercado Pago firma el data.id que manda en la URL; si no está, se usa el del cuerpo.
  const dataId = url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? (body.data?.id != null ? String(body.data.id) : null);
  const topic = parseTopic(body.type ?? body.topic ?? url.searchParams.get("type") ?? url.searchParams.get("topic"));

  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[atlas-billing] Falta MP_WEBHOOK_SECRET: se rechazan las notificaciones.");
    return new Response(null, { status: 503 });
  }
  const valid = verifySignature({
    secret,
    signature: req.headers.get("x-signature"),
    requestId: req.headers.get("x-request-id"),
    dataId,
  });
  if (!valid) return new Response(null, { status: 401 });

  // Otros eventos (por ejemplo payment) se aceptan para que Mercado Pago no reintente.
  if (!topic || !dataId) return new Response(null, { status: 200 });

  after(async () => {
    try {
      await handleNotification(topic, dataId);
    } catch (e) {
      // El estado se vuelve a reconciliar cuando el usuario abre la app (/api/billing/me).
      console.error("[atlas-billing] webhook", topic, e instanceof Error ? e.message : "error");
    }
  });
  return new Response(null, { status: 200 });
}
