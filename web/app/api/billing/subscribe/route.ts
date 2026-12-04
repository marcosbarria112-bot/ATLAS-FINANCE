import { getSessionUser } from "@/lib/auth/session";
import { errorResponse, json, unauthorized } from "@/lib/billing/http";
import { startSubscription } from "@/lib/billing/service";

export const runtime = "nodejs";

/**
 * POST /api/billing/subscribe  { offerId: "premium-mensual" | "premium-anual" }
 * Crea la suscripción en Mercado Pago (estado pending) y devuelve init_point para redirigir.
 * El precio y la frecuencia salen del catálogo del servidor, nunca del cuerpo de la petición.
 */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  let offerId: unknown;
  try {
    offerId = ((await req.json()) as { offerId?: unknown })?.offerId;
  } catch {
    return json({ error: "invalid_body", message: "Pedido inválido." }, 400);
  }
  try {
    const { id, status, initPoint } = await startSubscription(user, offerId);
    return json({ id, status, init_point: initPoint });
  } catch (e) {
    return errorResponse(e);
  }
}
