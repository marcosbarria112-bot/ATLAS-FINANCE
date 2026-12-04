// Respuestas JSON de las rutas de cobro: errores con código estable y mensaje para el usuario,
// sin reenviar nunca el cuerpo de error de Mercado Pago al navegador.

import { BillingError } from "./service";
import { MercadoPagoError } from "./mercadopago";

const STATUS: Record<BillingError["code"], number> = {
  already_subscribed: 409,
  not_found: 404,
  forbidden: 403,
  invalid_action: 409,
  invalid_offer: 400,
  not_configured: 503,
};

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store, max-age=0" } });
}

export function unauthorized(): Response {
  return json({ error: "unauthenticated", message: "Iniciá sesión para gestionar tu plan." }, 401);
}

export function errorResponse(e: unknown): Response {
  if (e instanceof BillingError) return json({ error: e.code, message: e.message }, STATUS[e.code]);
  if (e instanceof MercadoPagoError) {
    return json({ error: "mercadopago_error", message: "Mercado Pago no pudo procesar el pedido. Intentá nuevamente en unos minutos." }, 502);
  }
  console.error("[atlas-billing]", e instanceof Error ? e.message : "error desconocido");
  return json({ error: "internal_error", message: "Algo salió mal. Intentá nuevamente." }, 500);
}
