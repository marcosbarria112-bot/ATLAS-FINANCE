import { getSessionUser } from "@/lib/auth/session";
import { errorResponse, json } from "@/lib/billing/http";
import { billingStateFor } from "@/lib/billing/service";
import { isBillingConfigured } from "@/lib/billing/mercadopago";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/billing/me: plan actual del usuario y su suscripción. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return json({ signedIn: false, configured: isBillingConfigured(), entitlement: { plan: "free", reason: "none" }, subscription: null });
  }
  try {
    return json({ signedIn: true, email: user.email, ...(await billingStateFor(user.id)) });
  } catch (e) {
    return errorResponse(e);
  }
}
