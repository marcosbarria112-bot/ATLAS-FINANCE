import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tu cuenta" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
