// Punto único de identidad para el cobro: el usuario logueado con Better Auth (lib/server/auth.ts).

import { currentUser } from "@/lib/server/auth";

export interface SessionUser {
  /** Id del usuario en la tabla "user" (Better Auth). */
  id: string;
  /** Email de la cuenta: se envía a Mercado Pago como payer_email. */
  email: string;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const user = await currentUser();
  if (user) return { id: user.id, email: user.email };
  // Solo desarrollo: usuario fijo para probar el cobro sin configurar Google.
  // Nunca se activa en producción aunque la variable quede cargada por error.
  if (process.env.ATLAS_DEV_AUTH === "1" && process.env.NODE_ENV !== "production") {
    return {
      id: process.env.ATLAS_DEV_USER_ID || "dev-user",
      email: process.env.ATLAS_DEV_USER_EMAIL || "comprador@example.com",
    };
  }
  return null;
}
