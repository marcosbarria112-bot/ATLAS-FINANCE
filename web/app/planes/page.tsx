import { Suspense } from "react";
import { subscriptionOffers } from "@/lib/billing/plans";
import { PlansView } from "./view";

export const metadata = { title: "Planes" };
export const dynamic = "force-dynamic";

export default function Page() {
  // Los precios salen del catálogo del servidor: la misma fuente que usa el cobro.
  const offers = subscriptionOffers();
  return (
    <Suspense>
      <PlansView offers={offers} />
    </Suspense>
  );
}
