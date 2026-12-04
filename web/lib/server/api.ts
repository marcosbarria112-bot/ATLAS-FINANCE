import "server-only";
import { authConfigured, currentUser, type SessionUser } from "./auth";
import { getPool } from "./db";
import { ValidationError } from "../userdata";
import type { Pool } from "pg";

/** Ejecuta un handler que requiere sesión; responde 401/400/500 con mensajes claros. */
export async function withUser(fn: (user: SessionUser, pool: Pool) => Promise<Response>): Promise<Response> {
  if (!authConfigured()) return Response.json({ error: "El login no está configurado" }, { status: 404 });
  try {
    const user = await currentUser();
    if (!user) return Response.json({ error: "Tenés que iniciar sesión" }, { status: 401 });
    return await fn(user, getPool());
  } catch (e) {
    if (e instanceof ValidationError) return Response.json({ error: e.message }, { status: 400 });
    console.error("[api/me]", e);
    return Response.json({ error: "No se pudo guardar. Probá de nuevo en un momento." }, { status: 500 });
  }
}

export async function readJson(req: Request, maxBytes = 512_000): Promise<unknown> {
  const text = await req.text();
  if (text.length > maxBytes) throw new ValidationError("Los datos son demasiado grandes");
  try {
    return JSON.parse(text);
  } catch {
    throw new ValidationError("JSON inválido");
  }
}
