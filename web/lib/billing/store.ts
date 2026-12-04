// Dónde se guardan las suscripciones.
//
// Hoy: en memoria del proceso (sirve para desarrollo y para probar con un solo servidor).
// Cuando exista la base por usuario, implementá SubscriptionStore contra esa base
// (tabla sugerida en web/README.md) y devolvela en getSubscriptionStore().
// En Vercel cada función puede correr en otra instancia: sin base, lo que guarda el
// webhook puede no verlo la siguiente petición. Por eso /api/billing/me además
// reconcilia con Mercado Pago cuando conoce el id de la suscripción.

import type { SubscriptionRecord } from "./entitlement";

export interface SubscriptionStore {
  /** La suscripción más reciente del usuario, o null. */
  getByUser(userId: string): Promise<SubscriptionRecord | null>;
  getByPreapprovalId(id: string): Promise<SubscriptionRecord | null>;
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
    async save(rec) {
      byId.set(rec.preapprovalId, { ...rec });
    },
  };
}

const g = globalThis as unknown as { __atlasSubs?: SubscriptionStore };

export function getSubscriptionStore(): SubscriptionStore {
  // globalThis evita perder los datos con la recarga en caliente de `next dev`.
  if (!g.__atlasSubs) {
    if (process.env.NODE_ENV === "production") {
      console.warn("[atlas-billing] Usando almacenamiento en memoria: conectá la base de datos antes de cobrar en producción.");
    }
    g.__atlasSubs = createMemoryStore();
  }
  return g.__atlasSubs;
}

/** Para tests. */
export function setSubscriptionStore(s: SubscriptionStore) {
  g.__atlasSubs = s;
}
