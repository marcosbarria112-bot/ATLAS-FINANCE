import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { PlanProvider } from "@/components/plan";
import { StoreProvider } from "@/components/store";

export const metadata: Metadata = {
  title: { default: "Atlas · Inversiones con criterio", template: "%s · Atlas" },
  description:
    "Tu cartera de acciones, CEDEARs, bonos e índices, gráficos profesionales, noticias que te afectan y un analista con IA que se adapta a tu nivel.",
};

export const viewport: Viewport = { themeColor: "#15181f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" data-theme="oscuro" data-palette="clasica" suppressHydrationWarning>
      <body>
        <StoreProvider>
          <PlanProvider>
            <Shell>{children}</Shell>
          </PlanProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
