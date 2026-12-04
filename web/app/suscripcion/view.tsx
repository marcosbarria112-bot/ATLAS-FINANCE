"use client";

// Página única de alta y gestión de la suscripción Premium.
// Contrato de Mercado Pago: suscripción sin plan asociado, estado pending → el usuario
// paga en init_point (checkout de Mercado Pago) y vuelve acá. Solo el botón final crea la suscripción.

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Offer, OfferId } from "@/lib/billing/plans";
import type { LifecycleAction } from "@/lib/billing/entitlement";
import type { PublicSubscription } from "@/lib/billing/service";
import { IconCheck, IconCrown, IconInfo, IconLock } from "@/components/icons";
import { SignInButton } from "@/components/Account";
import { Legal } from "@/components/Legal";
import { usePlan } from "@/components/plan";

const ars = (n: number) => `$${n.toLocaleString("es-AR")}`;
const date = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" }) : "—";

const STATUS_COPY: Record<PublicSubscription["status"], { label: string; tone: string }> = {
  pending: { label: "Pendiente de pago", tone: "tag-warn" },
  authorized: { label: "Activa", tone: "tag-up" },
  paused: { label: "Pausada", tone: "tag-warn" },
  canceled: { label: "Dada de baja", tone: "tag-down" },
};

const ACTION_COPY: Record<LifecycleAction, string> = {
  pause: "Pausar cobros",
  reactivate: "Reactivar",
  cancel: "Dar de baja mi suscripción",
};

export function SubscriptionView({ offers }: { offers: Record<OfferId, Offer> }) {
  const params = useSearchParams();
  const router = useRouter();
  const { me, loading, refresh } = usePlan();
  const returning = params.get("estado") === "retorno";
  const fresh = params.get("nueva") === "1";
  const initialOffer = params.get("oferta") === "premium-mensual" ? "premium-mensual" : "premium-anual";
  const [offerId, setOfferId] = useState<OfferId>(initialOffer);
  const [accepted, setAccepted] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busyAction, setBusyAction] = useState<LifecycleAction | null>(null);
  const inFlight = useRef(false);
  const [polls, setPolls] = useState(0);

  const sub = me?.subscription ?? null;
  const offer = offers[offerId];

  // Al volver de Mercado Pago el webhook puede tardar unos segundos: se consulta de nuevo.
  useEffect(() => {
    if (!returning || loading || polls >= 10) return;
    if (sub && sub.status !== "pending") return;
    const t = setTimeout(() => {
      void refresh();
      setPolls((n) => n + 1);
    }, 3000);
    return () => clearTimeout(t);
  }, [returning, loading, sub, polls, refresh]);

  useEffect(() => {
    if (location.hash === "#baja") document.getElementById("baja")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [loading]);

  async function subscribe() {
    if (inFlight.current) return; // Evita crear dos suscripciones con un doble clic.
    inFlight.current = true;
    setProcessing(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offerId }),
      });
      const data = (await res.json()) as { init_point?: string; message?: string };
      if (!res.ok || !data.init_point) throw new Error(data.message || "No pudimos iniciar el pago.");
      window.location.assign(data.init_point);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos iniciar el pago. Intentá nuevamente.");
      setProcessing(false);
      inFlight.current = false;
    }
  }

  async function act(action: LifecycleAction) {
    if (!sub || busyAction) return;
    setBusyAction(action);
    setError(null);
    try {
      const res = await fetch(`/api/subscriptions/${encodeURIComponent(sub.id)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message || "No pudimos actualizar tu suscripción.");
      setConfirmCancel(false);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos actualizar tu suscripción. Intentá nuevamente.");
    } finally {
      setBusyAction(null);
    }
  }

  let body: React.ReactNode;
  let managing = false;

  if (loading) {
    body = <div className="panel sub-state" aria-busy="true"><span className="spinner" />Cargando tu plan…</div>;
  } else if (!me?.signedIn) {
    body = (
      <div className="panel sub-state">
        <IconLock />
        <div>
          <b>Iniciá sesión para suscribirte</b>
          <p className="sub">Tu plan queda asociado a tu cuenta para que lo uses en cualquier dispositivo.</p>
        </div>
        <SignInButton className="btn btn-google" />
      </div>
    );
  } else if (!me.configured) {
    body = (
      <div className="panel sub-state">
        <IconInfo />
        <div>
          <b>Las suscripciones todavía no están habilitadas</b>
          <p className="sub">Muy pronto vas a poder pasarte a Premium desde acá.</p>
        </div>
      </div>
    );
  } else if (returning && (!sub || sub.status === "pending") && polls < 10) {
    body = (
      <div className="panel sub-state" aria-live="polite">
        <span className="spinner" />
        <div>
          <b>Procesando tu suscripción…</b>
          <p className="sub">Mercado Pago nos está confirmando el pago. Esto suele tardar unos segundos.</p>
        </div>
      </div>
    );
  } else if (sub && (sub.status === "authorized" || sub.status === "paused" || (sub.status === "canceled" && !fresh && (me.entitlement.plan === "premium" || returning)))) {
    // Gestión: activa, pausada o dada de baja (con o sin período pagado restante).
    managing = true;
    const st = STATUS_COPY[sub.status];
    body = (
      <div className="grid g-2" style={{ alignItems: "start" }}>
        <section className="panel manage">
          <div className="panel-head">
            <h2 className="h2"><IconCrown /> {sub.offerLabel}</h2>
            <span className={`tag ${st.tone}`}>{st.label}</span>
          </div>
          {sub.status === "authorized" && returning && (
            <p className="notice success" role="status"><IconCheck />¡Listo! Tu suscripción está activa y ya tenés Premium.</p>
          )}
          <dl className="facts-list">
            <div><dt>Importe</dt><dd className="serif-num">{ars(sub.amount)}</dd></div>
            {sub.status === "authorized" && <div><dt>Próximo cobro</dt><dd>{date(sub.nextPaymentDate)}</dd></div>}
            {me.entitlement.reason === "grace" && <div><dt>Premium hasta</dt><dd>{date(me.entitlement.until)}</dd></div>}
            {sub.status === "paused" && <div><dt>Cobros</dt><dd>En pausa: no se te cobra hasta que reactives</dd></div>}
          </dl>
          {sub.actions.includes("pause") || sub.actions.includes("reactivate") ? (
            <div className="manage-actions">
              {sub.actions.filter((a) => a !== "cancel").map((a) => (
                <button key={a} className="btn" disabled={!!busyAction} onClick={() => act(a)}>
                  {busyAction === a ? "Procesando…" : ACTION_COPY[a]}
                </button>
              ))}
            </div>
          ) : null}
        </section>

        <section className="panel baja" id="baja" aria-labelledby="baja-title">
          <h2 className="h2" id="baja-title">Botón de baja</h2>
          {sub.status === "canceled" ? (
            <>
              <p className="sub">Tu suscripción está dada de baja{sub.canceledAt ? ` desde el ${date(sub.canceledAt)}` : ""}. No se te va a cobrar de nuevo.</p>
              {sub.cancelCode && (
                <p className="cancel-code" role="status">Código de baja <b>{sub.cancelCode}</b></p>
              )}
              <p className="sub">Si te arrepentiste dentro de los 10 días del primer pago, escribinos y te devolvemos el importe completo.</p>
              <Link href="/suscripcion?nueva=1" className="btn">Volver a suscribirme</Link>
            </>
          ) : !confirmCancel ? (
            <>
              <p className="sub">Podés darte de baja en cualquier momento. Seguís con Premium hasta el final del período que ya pagaste.</p>
              <button className="btn btn-danger" onClick={() => setConfirmCancel(true)}>Dar de baja mi suscripción</button>
            </>
          ) : (
            <>
              <p><b>¿Confirmás la baja?</b> Mercado Pago deja de cobrarte y te damos un código de confirmación.</p>
              <div className="manage-actions">
                <button className="btn btn-danger" disabled={!!busyAction} onClick={() => act("cancel")}>
                  {busyAction === "cancel" ? "Procesando…" : "Sí, dar de baja"}
                </button>
                <button className="btn btn-ghost" disabled={!!busyAction} onClick={() => setConfirmCancel(false)}>No, mantener Premium</button>
              </div>
            </>
          )}
        </section>
      </div>
    );
  } else {
    // Alta: resumen del plan elegido y botón final hacia el checkout de Mercado Pago.
    body = (
      <div className="checkout">
        <section className="panel">
          <h2 className="h2" style={{ marginBottom: 14 }}>Elegí cómo pagar Premium</h2>
          <div className="offer-options" role="radiogroup" aria-label="Plan">
            {(Object.values(offers) as Offer[]).map((o) => (
              <label key={o.id} className={`offer-option ${offerId === o.id ? "is-selected" : ""}`}>
                <input type="radio" name="offer" value={o.id} checked={offerId === o.id} onChange={() => setOfferId(o.id)} disabled={processing} />
                <span>
                  <b>{o.id === "premium-anual" ? "Anual" : "Mensual"}</b>
                  <span className="sub">{o.id === "premium-anual" ? `Equivale a ${ars(o.monthlyEquivalent)} por mes` : "Sin permanencia"}</span>
                </span>
                <span className="serif-num offer-amount">{ars(o.amount)}<small>{o.id === "premium-anual" ? "/año" : "/mes"}</small></span>
              </label>
            ))}
          </div>
          {sub?.status === "canceled" && <p className="sub" style={{ marginTop: 12 }}>Tu suscripción anterior fue dada de baja. Podés volver a suscribirte cuando quieras.</p>}
          {sub?.status === "pending" && !returning && <p className="sub" style={{ marginTop: 12 }}>Tenés un pago iniciado sin terminar: al continuar retomás el mismo.</p>}
          {returning && sub?.status === "pending" && (
            <p className="notice" role="status" style={{ marginTop: 14 }}><IconInfo />Todavía no recibimos la confirmación del pago. Si lo completaste, puede demorar unos minutos; si no, podés intentarlo de nuevo.</p>
          )}
        </section>

        <aside className="panel summary" data-mp-subscriptions-page="without-plan-pending">
          <h2 className="h2">Resumen</h2>
          <dl className="facts-list">
            <div><dt>Plan</dt><dd>{offer.label}</dd></div>
            <div><dt>Cuenta</dt><dd>{me.email}</dd></div>
            <div><dt>Hoy pagás</dt><dd className="serif-num total">{ars(offer.amount)}</dd></div>
            <div><dt>Renovación</dt><dd>Automática cada {offer.frequency === 12 ? "año" : "mes"}</dd></div>
          </dl>
          <label className="accept">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} disabled={processing} />
            <span>Acepto los términos y condiciones y que el cobro se renueve automáticamente hasta que me dé de baja.</span>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button
            className="btn btn-primary btn-lg"
            data-mp-subscription-cta="without-plan-pending"
            disabled={!accepted || processing}
            onClick={subscribe}
          >
            {processing ? "Procesando… te llevamos a Mercado Pago" : "Continuar a Mercado Pago"}
          </button>
          <p className="sub secure"><IconLock width={14} height={14} />Pagás en Mercado Pago. Atlas no ve ni guarda los datos de tu tarjeta.</p>
          <button className="btn btn-ghost btn-sm" onClick={() => router.push("/planes")} disabled={processing}>Ver qué incluye Premium</button>
        </aside>
        <section className="panel baja" id="baja" aria-labelledby="baja-title">
          <h2 className="h2" id="baja-title">Botón de baja</h2>
          <p className="sub">No tenés una suscripción activa, así que no hay cobros para dar de baja. Si ves un cobro de Atlas que no reconocés, escribinos.</p>
        </section>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Tu suscripción</h1>
          <p className="page-lead">Atlas Premium: IA avanzada, dibujo profesional, cartera sin límite y correlaciones.</p>
        </div>
      </div>
      {error && managing && <p className="form-error" role="alert" style={{ marginBottom: 16 }}>{error}</p>}
      {body}
      <Legal />
    </>
  );
}
