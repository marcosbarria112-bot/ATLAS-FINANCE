import { authConfigured, currentUser } from "@/lib/server/auth";
import { readJson, withUser } from "@/lib/server/api";
import { getPool } from "@/lib/server/db";
import { deleteAccount, loadUserData, saveUserData } from "@/lib/server/repo";
import { parseUserData } from "@/lib/userdata";

export const dynamic = "force-dynamic";

/** Quién está conectado y sus datos guardados (null si es una cuenta nueva). */
export async function GET() {
  if (!authConfigured()) return Response.json({ configured: false, user: null, data: null });
  try {
    const user = await currentUser();
    if (!user) return Response.json({ configured: true, user: null, data: null });
    return Response.json({ configured: true, user, data: await loadUserData(getPool(), user.id) });
  } catch (e) {
    console.error("[api/me]", e);
    return Response.json({ error: "No se pudo leer tu cuenta" }, { status: 500 });
  }
}

export function PUT(req: Request) {
  return withUser(async (user, pool) => {
    await saveUserData(pool, user.id, parseUserData(await readJson(req)));
    return Response.json({ ok: true });
  });
}

/** Borra la cuenta y todos sus datos. */
export function DELETE() {
  return withUser(async (user, pool) => {
    await deleteAccount(pool, user.id);
    return Response.json({ ok: true });
  });
}
