import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/server/auth";

const off = () => Response.json({ error: "El login no está configurado" }, { status: 404 });

export async function GET(req: Request) {
  const auth = getAuth();
  return auth ? toNextJsHandler(auth).GET(req) : off();
}

export async function POST(req: Request) {
  const auth = getAuth();
  return auth ? toNextJsHandler(auth).POST(req) : off();
}
