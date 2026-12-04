import { Suspense } from "react";
import { subscriptionOffers } from "@/lib/billing/plans";
import { SubscriptionView } from "./view";

export const metadata = { title: "Tu suscripción" };
export const dynamic = "force-dynamic";

export default function Page() {
  // Los precios salen del catálogo del servidor: la misma fuente que usa el cobro.
  const offers = subscriptionOffers();
  return (
    <Suspense>
      <SubscriptionView offers={offers} />
    </Suspense>
  );
}
