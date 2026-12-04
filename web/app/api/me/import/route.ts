import { readJson, withUser } from "@/lib/server/api";
import { importGuestData } from "@/lib/server/repo";
import { parseImport } from "@/lib/userdata";

/** Sube los datos de invitado a una cuenta nueva. Si la cuenta ya tiene datos, no los pisa. */
export function POST(req: Request) {
  return withUser(async (user, pool) => {
    const payload = parseImport(await readJson(req, 2_000_000));
    return Response.json(await importGuestData(pool, user.id, payload));
  });
}
