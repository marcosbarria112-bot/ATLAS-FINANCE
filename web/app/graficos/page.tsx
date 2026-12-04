import { Suspense } from "react";
import { ChartsView } from "./view";

export const metadata = { title: "Gráficos" };

export default function Page() {
  return (
    <Suspense>
      <ChartsView />
    </Suspense>
  );
}
