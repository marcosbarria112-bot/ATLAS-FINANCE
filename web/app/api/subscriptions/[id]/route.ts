import { getSessionUser } from "@/lib/auth/session";
import { parseAction } from "@/lib/billing/entitlement";
import { errorResponse, json, unauthorized } from "@/lib/billing/http";
import { changeSubscription, subscriptionForUser } from "@/lib/billing/service";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/subscriptions/:id: consulta y reconcilia la suscripción con Mercado Pago. */
export async function GET(_req: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  try {
    return json(await subscriptionForUser(user.id, (await params).id));
  } catch (e) {
    return errorResponse(e);
  }
}

/**
 * POST /api/subscriptions/:id  { action: "pause" | "reactivate" | "cancel" }
 * Solo acepta esas tres acciones; se mapean a paused, authorized y canceled en el servidor.
 * "cancel" es el botón de baja: devuelve un código de confirmación.
 */
export async function POST(req: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  let action: ReturnType<typeof parseAction> = null;
  try {
    action = parseAction(((await req.json()) as { action?: unknown })?.action);
  } catch {
    /* cuerpo inválido */
  }
  if (!action) return json({ error: "invalid_action", message: "Acción no válida." }, 400);
  try {
    return json(await changeSubscription(user.id, (await params).id, action));
  } catch (e) {
    return errorResponse(e);
  }
}
