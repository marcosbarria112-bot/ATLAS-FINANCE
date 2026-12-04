"use client";

import "@fontsource-variable/manrope";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LEVELS, type Level } from "@/lib/level";
import { money, price, pct, tone } from "@/lib/format";
import { AssetPicker } from "./AssetPicker";
import { useAllQuotes } from "./data";
import { AccountButton, SaveNudge } from "./Account";
import { IconChart, IconCompare, IconCrown, IconHome, IconNews, IconSliders, IconSpark, IconWallet, Logo } from "./icons";
import { Onboarding } from "./Onboarding";
import { usePlan } from "./plan";
import { SiteFooter } from "./SiteFooter";
import { PREFS_SCRIPT, PrefsProvider, usePrefs } from "./prefs";
import { useStore } from "./store";

const NAV = [
  { href: "/", label: "Inicio", short: "Inicio", Icon: IconHome },
  { href: "/graficos", label: "Gráficos", short: "Gráficos", Icon: IconChart },
  { href: "/cartera", label: "Cartera", short: "Cartera", Icon: IconWallet },
  { href: "/comparador", label: "Comparador", short: "Comparar", Icon: IconCompare },
  { href: "/noticias", label: "Noticias", short: "Noticias", Icon: IconNews },
  { href: "/analista", label: "Analista IA", short: "Analista", Icon: IconSpark },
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
            <span>{price(q.price)}</span>
            <span className={tone(q.changePct)}>{pct(q.changePct)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function LevelSwitch({ className = "" }: { className?: string }) {
  const { level, setLevel } = useStore();
  return (
    <div className={`seg ${className}`} role="group" aria-label="Nivel de conocimiento">
      {LEVELS.map((l) => (
        <button key={l.id} aria-pressed={level === l.id} onClick={() => setLevel(l.id as Level)} title={l.hint}>
          {l.label}
        </button>
      ))}
    </div>
  );
}

function PrefsMenu({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const { theme, setTheme, palette, setPalette } = usePrefs();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open, setOpen]);

  return (
    <div ref={box} style={{ position: "relative" }}>
      <button className="icon-btn" aria-expanded={open} aria-haspopup="true" aria-label="Preferencias" title="Preferencias" onClick={() => setOpen(!open)}>
        <IconSliders />
      </button>
      {open && (
        <div className="menu" role="dialog" aria-label="Preferencias">
          <SaveNudge />
          <div className="menu-group">
            <span className="menu-label">Tu nivel</span>
            <LevelSwitch className="seg-block" />
            <p className="menu-note">Cambia el lenguaje, las métricas y las herramientas que ves.</p>
          </div>
          <div className="menu-group">
            <span className="menu-label">Tema</span>
            <div className="seg seg-block" role="group" aria-label="Tema">
              <button aria-pressed={theme === "oscuro"} onClick={() => setTheme("oscuro")}>Oscuro</button>
              <button aria-pressed={theme === "claro"} onClick={() => setTheme("claro")}>Claro</button>
            </div>
          </div>
          <div className="menu-group">
            <span className="menu-label">Colores de suba y baja</span>
            <div className="seg seg-block" role="group" aria-label="Colores de suba y baja">
              <button aria-pressed={palette === "clasica"} onClick={() => setPalette("clasica")}>
                <span style={{ color: "#3cc68a" }}>▲</span>&nbsp;<span style={{ color: "#f0616d" }}>▼</span>&nbsp;Verde y rojo
              </button>
              <button aria-pressed={palette === "daltonismo"} onClick={() => setPalette("daltonismo")}>
                <span style={{ color: "#4aa3ff" }}>▲</span>&nbsp;<span style={{ color: "#f5a03a" }}>▼</span>&nbsp;Azul y naranja
              </button>
            </div>
            <p className="menu-note">Azul y naranja se distinguen bien con daltonismo. Los cambios siempre llevan signo y flecha.</p>
          </div>
        </div>
      )}
    </div>
  );
}

/** Rueda de BYMA: lunes a viernes de 11 a 17 h, hora de Buenos Aires (no contempla feriados). */
function useMarketClock() {
  const [now, setNow] = useState<{ time: string; open: boolean } | null>(null);
  useEffect(() => {
    const tick = () => {
      const parts = new Intl.DateTimeFormat("es-AR", { timeZone: "America/Argentina/Buenos_Aires", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
      const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
      const h = Number(get("hour"));
      const wd = get("weekday").toLowerCase();
      const weekend = wd.startsWith("sáb") || wd.startsWith("dom");
      setNow({ time: `${get("hour")}:${get("minute")}`, open: !weekend && h >= 11 && h < 17 });
    };
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function StatusBar({ onLevel }: { onLevel: () => void }) {
  const { level, fx } = useStore();
  const { live } = useAllQuotes();
  const clock = useMarketClock();
  return (
    <footer className="statusbar">
      <span><i className={`dot ${live ? "live" : ""}`} />{live ? "Datos de mercado en vivo" : "Datos de demostración: los precios son simulados"}</span>
      <span className="sep" />
      <button onClick={onLevel}>Nivel: {LEVELS.find((l) => l.id === level)?.label}</button>
      <span className="sep" />
      <span>Dólar de referencia {money(fx, "ARS", 0)}</span>
      {clock && (
        <span className="end">
          BYMA {clock.open ? "en rueda" : "cerrado"}<span className="sep" />{clock.time} Buenos Aires
        </span>
      )}
    </footer>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { ready, onboarded } = useStore();
  const [menu, setMenu] = useState(false);
  const { me } = usePlan();
  const isPremium = me?.configured && me.entitlement.plan === "premium";
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <div className="app">
      <header className="appbar">
        <Link href="/" className="brand" aria-label="Atlas, inicio">
          <Logo className="brand-mark" />
          <span className="brand-name">Atlas</span>
        </Link>
        <nav className="topnav" aria-label="Secciones">
          {NAV.map(({ href, label, Icon }) => (
            <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined} title={label}>
              <Icon />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="appbar-search">
          <AssetPicker onChange={(s) => router.push(`/graficos?s=${s}`)} label="Buscar acción, bono, CEDEAR…" />
        </div>
        <div className="appbar-end">
          <LevelSwitch className="seg-level" />
          <Link href={isPremium ? "/suscripcion" : "/planes"} className={`plan-link ${isPremium ? "is-premium" : ""}`}
            aria-current={path.startsWith("/planes") || path.startsWith("/suscripcion") ? "page" : undefined}
            title={isPremium ? "Gestioná tu suscripción" : "IA avanzada, dibujo pro y más"}>
            <IconCrown />
            <span>{isPremium ? "Premium" : "Pasate a Premium"}</span>
          </Link>
          <PrefsMenu open={menu} setOpen={setMenu} />
          <div className="topbar-account"><AccountButton /></div>
        </div>
      </header>
      <Tape />
      <main className="content">
        {children}
        <SiteFooter />
      </main>
      <StatusBar onLevel={() => setMenu(true)} />
      <nav className="tabbar" aria-label="Secciones">
        {NAV.map(({ href, short, Icon }) => (
          <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}>
            <Icon />
            {short}
          </Link>
        ))}
      </nav>
      {ready && !onboarded && !NO_ONBOARDING.some((p) => path.startsWith(p)) && <Onboarding />}
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <PrefsProvider>
      <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      <Frame>{children}</Frame>
    </PrefsProvider>
  );
}
