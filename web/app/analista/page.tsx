import { Suspense } from "react";
import { AnalystView } from "./view";

export const metadata = { title: "Analista IA" };

export default function Page() {
  return (
    <Suspense>
      <AnalystView />
    </Suspense>
  );
}
