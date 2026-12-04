"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LEVELS, type Level } from "@/lib/level";
import { price, pct, tone } from "@/lib/format";
import { useAllQuotes } from "./data";
import { IconChart, IconCompare, IconCrown, IconHome, IconNews, IconSpark, IconWallet, Logo } from "./icons";
import { usePlan } from "./plan";
import { AccountButton, SaveNudge } from "./Account";
import { Onboarding } from "./Onboarding";
import { SiteFooter } from "./SiteFooter";
import { useStore } from "./store";

const NAV = [
  { href: "/", label: "Inicio", desc: "Tu resumen del día", Icon: IconHome },
  { href: "/graficos", label: "Gráficos", desc: "Analizá y marcá precios", Icon: IconChart },
  { href: "/cartera", label: "Cartera", desc: "Lo que tenés y cómo rinde", Icon: IconWallet },
  { href: "/comparador", label: "Comparador", desc: "Dos activos frente a frente", Icon: IconCompare },
  { href: "/noticias", label: "Noticias", desc: "Lo que mueve tus activos", Icon: IconNews },
  { href: "/analista", label: "Analista IA", desc: "Preguntá lo que quieras", Icon: IconSpark },
];

// Trámites y textos legales: accesibles sin pasos previos (Disposición 954/2025).
const NO_ONBOARDING = ["/baja", "/arrepentimiento", "/legal"];

function Tape() {
  const { quotes } = useAllQuotes();
  if (!quotes.length) return <div className="tape" />;
  const items = [...quotes, ...quotes];
  return (
    <div className="tape" aria-label="Cotizaciones">
      <div className="tape-track">
        {items.map((q, i) => (
          <Link href={`/graficos?s=${q.symbol}`} key={`${q.symbol}-${i}`} className="tape-item" tabIndex={i < quotes.length ? 0 : -1}>
            <b>{q.symbol}</b>
            <span style={{ color: "var(--text-2)" }}>{price(q.price)}</span>
            <span className={tone(q.changePct)}>{pct(q.changePct)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { level, setLevel, ready, onboarded } = useStore();
  const { live } = useAllQuotes();
  const { me } = usePlan();
  const isPremium = me?.configured && me.entitlement.plan === "premium";

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="ATLAS, inicio">
          <Logo className="brand-mark" />
          <div>
            <div className="brand-name">Atlas</div>
            <div className="brand-sub">Inversiones con criterio</div>
          </div>
        </Link>
        <nav className="nav" aria-label="Secciones">
          {NAV.map(({ href, label, desc, Icon }) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                <Icon />
                <span>
                  {label}
                  {level === "principiante" && <span className="nav-desc">{desc}</span>}
                </span>
              </Link>
            );
          })}
        </nav>
        <Link href={isPremium ? "/suscripcion" : "/planes"} className={`plan-card ${isPremium ? "is-premium" : ""}`}
          aria-current={path.startsWith("/planes") || path.startsWith("/suscripcion") ? "page" : undefined}>
          <IconCrown />
          <span>
            <b>{isPremium ? "Atlas Premium" : "Pasate a Premium"}</b>
            <span className="nav-desc">{isPremium ? "Gestioná tu suscripción" : "IA avanzada, dibujo pro y más"}</span>
          </span>
        </Link>
        <div className="sidebar-foot">
          <SaveNudge />
          <div className="level-switch">
            <p>Tu nivel: la app ajusta lo que ves y cómo te lo explica.</p>
            <div className="seg" role="group" aria-label="Nivel de conocimiento">
              {LEVELS.map((l) => (
                <button key={l.id} aria-pressed={level === l.id} onClick={() => setLevel(l.id as Level)} title={l.hint}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <Link href="/suscripcion#baja" className="unsubscribe-link">Botón de baja</Link>
          <div className={`data-badge ${live ? "live" : ""}`}>
            <i />
            <span>{live ? "Datos de mercado en vivo" : "Datos de demostración: los precios son simulados"}</span>
          </div>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <Tape />
          <div className="topbar-account">
            <AccountButton />
          </div>
        </header>
        <main className="content">
          {children}
          <SiteFooter />
        </main>
      </div>
      {ready && !onboarded && !NO_ONBOARDING.some((p) => path.startsWith(p)) && <Onboarding />}
    </div>
  );
}
