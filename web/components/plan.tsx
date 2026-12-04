"use client";

// Plan del usuario (Gratis o Premium) para toda la interfaz.
// La fuente de verdad es el servidor (/api/billing/me); acá solo se lee y se muestra.

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { FEATURES, FREE_LIMITS, type Feature } from "@/lib/billing/plans";
import type { Entitlement } from "@/lib/billing/entitlement";
import type { PublicSubscription } from "@/lib/billing/service";
import { IconLock } from "./icons";

export interface BillingMe {
  signedIn: boolean;
  email?: string;
  configured: boolean;
  entitlement: Entitlement;
  subscription: PublicSubscription | null;
}

interface PlanCtx {
  loading: boolean;
  me: BillingMe | null;
  /** true si el usuario puede usar las funciones Premium. */
  premium: boolean;
  refresh: () => Promise<BillingMe | null>;
}

const Ctx = createContext<PlanCtx | null>(null);

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<BillingMe | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/billing/me", { cache: "no-store" });
      const data = res.ok ? ((await res.json()) as BillingMe) : null;
      setMe(data);
      return data;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<PlanCtx>(
    () => ({
      loading,
      me,
      // Mientras el cobro no está configurado (desarrollo, demo) no se bloquea nada.
      premium: !me || !me.configured || me.entitlement.plan === "premium",
      refresh,
    }),
    [loading, me, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePlan(): PlanCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("usePlan fuera de PlanProvider");
  return c;
}

export { FREE_LIMITS };

/** Tarjeta que reemplaza una función Premium para usuarios del plan gratis. */
export function PremiumLock({ feature, compact = false }: { feature: Feature; compact?: boolean }) {
  const f = FEATURES.find((x) => x.id === feature)!;
  return (
    <div className={`premium-lock ${compact ? "compact" : ""}`}>
      <span className="premium-lock-icon" aria-hidden><IconLock width={18} height={18} /></span>
      <div>
        <b>{f.title}</b>
        <p>{f.desc}</p>
      </div>
      <Link href={`/planes?f=${feature}`} className="btn btn-primary btn-sm">Ver Premium</Link>
    </div>
  );
}

export function PremiumBadge() {
  return <span className="tag tag-brass premium-badge">Premium</span>;
}
