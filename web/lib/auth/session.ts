// Punto único de identidad para el cobro.
//
// El login y la base por usuario se agregan en otro trabajo. Cuando estén, reemplazá
// el cuerpo de getSessionUser() por la sesión real (por ejemplo `const s = await auth()`)
// y devolvé el mismo shape. Nada más del módulo de cobro depende de cómo se hace el login.

export interface SessionUser {
  /** Identificador estable del usuario (el mismo que usa la base de datos). */
  id: string;
  /** Email verificado: se envía a Mercado Pago como payer_email. */
  email: string;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  // Modo desarrollo: un usuario fijo para probar el flujo de cobro sin login.
  // Nunca se activa en producción aunque la variable quede cargada por error.
  if (process.env.ATLAS_DEV_AUTH === "1" && process.env.NODE_ENV !== "production") {
    return {
      id: process.env.ATLAS_DEV_USER_ID || "dev-user",
      email: process.env.ATLAS_DEV_USER_EMAIL || "comprador@example.com",
    };
  }
  return null;
}
