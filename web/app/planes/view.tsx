"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FEATURES, FREE_LIMITS, type Offer, type OfferId } from "@/lib/billing/plans";
import { IconCheck, IconCrown } from "@/components/icons";
import { Legal } from "@/components/Legal";
import { usePlan } from "@/components/plan";

const ars = (n: number) => `$${n.toLocaleString("es-AR")}`;

const FREE_INCLUDES = [
  "Inicio, noticias y comparador completos",
  `Cartera de hasta ${FREE_LIMITS.holdings} posiciones`,
  "Gráficos con medias, volumen y RSI",
  "Líneas de tendencia y niveles con alerta",
  "Analista con motor local de reglas",
];

const PREMIUM_INCLUDES = [
  "Todo lo del plan Gratis",
  ...FEATURES.map((f) => f.title),
];

const FAQ = [
  ["¿Cómo pago?", "Con Mercado Pago: tarjeta de crédito, débito o dinero en cuenta. El cobro se renueva solo en cada período."],
  ["¿Puedo darme de baja?", "Cuando quieras, con el botón de baja. Te damos un código de confirmación y seguís con Premium hasta el final del período que ya pagaste."],
  ["¿Y si me arrepiento?", "Tenés 10 días corridos desde el primer pago para revocar la contratación y te devolvemos el importe completo."],
  ["¿Los precios incluyen impuestos?", "Sí, son precios finales en pesos argentinos."],
];

export function PlansView({ offers }: { offers: Record<OfferId, Offer> }) {
  const params = useSearchParams();
  const highlight = params.get("f");
  const { me, loading } = usePlan();
  const [cycle, setCycle] = useState<OfferId>("premium-anual");
  const offer = offers[cycle];
  const monthly = offers["premium-mensual"];
  const saving = monthly.amount * 12 - offers["premium-anual"].amount;
  const isPremium = me?.entitlement.plan === "premium" && me.configured;
  const highlighted = FEATURES.find((f) => f.id === highlight);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Elegí cómo usar Atlas</h1>
          <p className="page-lead">
            {highlighted
              ? `${highlighted.title} es parte de Premium. ${highlighted.desc}`
              : "Empezá gratis. Cuando quieras más profundidad, Premium suma la IA avanzada y las herramientas de un analista profesional."}
          </p>
        </div>
        <div className="seg billing-cycle" role="group" aria-label="Frecuencia de pago">
          <button aria-pressed={cycle === "premium-mensual"} onClick={() => setCycle("premium-mensual")}>Mensual</button>
          <button aria-pressed={cycle === "premium-anual"} onClick={() => setCycle("premium-anual")}>
            Anual {saving > 0 && <span className="save-pill">Ahorrás {ars(saving)}</span>}
          </button>
        </div>
      </div>

      <div className="plans">
        <section className="plan" aria-labelledby="plan-free">
          <header>
            <h2 id="plan-free" className="plan-name">Gratis</h2>
            <p className="plan-tag">Para conocer tus inversiones y aprender.</p>
          </header>
          <div className="plan-price"><span className="serif-num">$0</span><span className="sub">para siempre</span></div>
          <ul className="plan-list">
            {FREE_INCLUDES.map((t) => <li key={t}><IconCheck />{t}</li>)}
          </ul>
          <div className="plan-cta">
            <span className="btn btn-ghost" aria-disabled>{!loading && !isPremium ? "Tu plan actual" : "Incluido"}</span>
          </div>
        </section>

        <section className="plan plan-premium" aria-labelledby="plan-premium">
          <div className="plan-glow" aria-hidden />
          <header>
            <h2 id="plan-premium" className="plan-name"><IconCrown /> Premium</h2>
            <p className="plan-tag">Para seguir el mercado con criterio profesional.</p>
          </header>
          <div className="plan-price">
            <span className="serif-num">{ars(offer.amount)}</span>
            <span className="sub">{cycle === "premium-anual" ? `por año · equivale a ${ars(offer.monthlyEquivalent)} por mes` : "por mes"}</span>
          </div>
          <ul className="plan-list">
            {PREMIUM_INCLUDES.map((t) => (
              <li key={t} className={highlighted?.title === t ? "is-highlight" : undefined}><IconCheck />{t}</li>
            ))}
          </ul>
          <div className="plan-cta">
            {isPremium ? (
              <Link href="/suscripcion" className="btn btn-primary btn-lg">Gestionar mi suscripción</Link>
            ) : (
              <Link href={`/suscripcion?oferta=${cycle}`} className="btn btn-primary btn-lg">Suscribirme a Premium</Link>
            )}
            <span className="sub">Pago seguro con Mercado Pago · Cancelás cuando quieras</span>
          </div>
        </section>
      </div>

      <section className="faq" aria-label="Preguntas frecuentes">
        {FAQ.map(([q, a]) => (
          <div key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </div>
        ))}
      </section>
      <Legal />
    </>
  );
}
