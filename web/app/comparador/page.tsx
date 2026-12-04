import { Suspense } from "react";
import { CompareView } from "./view";

export const metadata = { title: "Comparador" };

export default function Page() {
  return (
    <Suspense>
      <CompareView />
    </Suspense>
  );
}
