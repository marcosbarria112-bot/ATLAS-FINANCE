import { withUser } from "@/lib/server/api";
import { listAlerts } from "@/lib/server/repo";

export const dynamic = "force-dynamic";

export function GET() {
  return withUser(async (user, pool) => Response.json({ alerts: await listAlerts(pool, user.id) }));
}
