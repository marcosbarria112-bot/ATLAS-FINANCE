// Dónde se guardan las suscripciones.
//
// Con DATABASE_URL: Postgres (tabla `subscription`, migración 002), la misma base del login.
// Sin base: en memoria del proceso, solo para desarrollo. En Vercel cada función puede correr
// en otra instancia, así que sin base no se puede cobrar en producción.

import type { SubscriptionRecord } from "./entitlement";
import { createPgStore } from "./pg-store";

export interface SubscriptionStore {
  /** La suscripción más reciente del usuario, o null. */
  getByUser(userId: string): Promise<SubscriptionRecord | null>;
  getByPreapprovalId(id: string): Promise<SubscriptionRecord | null>;
  /** Suscripciones activas o pausadas cuyo email de pago (o de la cuenta) coincide. Para el botón de baja sin login. */
  findLiveByEmail(email: string): Promise<SubscriptionRecord[]>;
  /** Inserta o actualiza por preapprovalId. */
  save(rec: SubscriptionRecord): Promise<void>;
}

export function createMemoryStore(): SubscriptionStore {
  const byId = new Map<string, SubscriptionRecord>();
  return {
    async getByUser(userId) {
      let latest: SubscriptionRecord | null = null;
      for (const r of byId.values()) {
        if (r.userId !== userId) continue;
        if (!latest || r.createdAt > latest.createdAt) latest = r;
      }
      return latest ? { ...latest } : null;
    },
    async getByPreapprovalId(id) {
      const r = byId.get(id);
      return r ? { ...r } : null;
    },
    async findLiveByEmail(email) {
      const e = email.trim().toLowerCase();
      return [...byId.values()]
        .filter((r) => r.payerEmail.toLowerCase() === e && (r.status === "authorized" || r.status === "paused"))
        .map((r) => ({ ...r }));
    },
    async save(rec) {
      byId.set(rec.preapprovalId, { ...rec });
    },
  };
}

const g = globalThis as unknown as { __atlasSubs?: SubscriptionStore };

export function getSubscriptionStore(): SubscriptionStore {
  // globalThis evita perder los datos con la recarga en caliente de `next dev`.
  if (!g.__atlasSubs && process.env.DATABASE_URL) {
    // Import diferido: el pool vive en un módulo solo de servidor.
    g.__atlasSubs = createPgStore(async () => (await import("@/lib/server/db")).getPool());
  }
  if (!g.__atlasSubs) {
    if (process.env.NODE_ENV === "production") {
      console.warn("[atlas-billing] Sin DATABASE_URL: las suscripciones se guardan en memoria. No cobres así en producción.");
    }
    g.__atlasSubs = createMemoryStore();
  }
  return g.__atlasSubs;
}

/** Para tests. */
export function setSubscriptionStore(s: SubscriptionStore) {
  g.__atlasSubs = s;
}
