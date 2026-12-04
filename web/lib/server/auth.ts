import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { getPool, hasDatabase } from "./db";

// Login con Google (Better Auth). Usuarios y sesiones viven en la misma base Postgres
// que los datos de cada usuario. Sin DATABASE_URL o sin credenciales de Google la app
// sigue funcionando en modo invitado, guardando todo en el navegador.

export function authConfigured(): boolean {
  return hasDatabase() && Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.BETTER_AUTH_SECRET);
}

function createAuth() {
  return betterAuth({
    appName: "Atlas",
    database: getPool(),
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        prompt: "select_account",
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      // Cookie firmada: la mayoría de las lecturas de sesión no consultan la base.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    plugins: [nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;
const g = globalThis as unknown as { __atlasAuth?: Auth };

export function getAuth(): Auth | null {
  if (!authConfigured()) return null;
  g.__atlasAuth ??= createAuth();
  return g.__atlasAuth;
}

export interface SessionUser { id: string; name: string; email: string; image: string | null }

/** Usuario de la sesión actual, o null si no hay login (o no está configurado). */
export async function currentUser(): Promise<SessionUser | null> {
  const auth = getAuth();
  if (!auth) return null;
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s) return null;
  return { id: s.user.id, name: s.user.name, email: s.user.email, image: s.user.image ?? null };
}
