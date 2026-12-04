import { readJson, withUser } from "@/lib/server/api";
import { loadDrawings, saveDrawings } from "@/lib/server/repo";
import { parseDrawings, parseSymbol } from "@/lib/userdata";

type Ctx = { params: Promise<{ symbol: string }> };

export function GET(_req: Request, { params }: Ctx) {
  return withUser(async (user, pool) => {
    const symbol = parseSymbol((await params).symbol);
    return Response.json({ drawings: await loadDrawings(pool, user.id, symbol) });
  });
}

export function PUT(req: Request, { params }: Ctx) {
  return withUser(async (user, pool) => {
    const symbol = parseSymbol((await params).symbol);
    await saveDrawings(pool, user.id, symbol, parseDrawings(await readJson(req)));
    return Response.json({ ok: true });
  });
}
