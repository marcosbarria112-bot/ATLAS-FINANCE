"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAsset } from "@/lib/catalog";
import { LEVELS } from "@/lib/level";
import { price } from "@/lib/format";
import { Avatar, SignInButton, SyncDot } from "@/components/Account";
import { IconBell, Logo } from "@/components/icons";
import { useStore } from "@/components/store";

interface Alert { drawingId: string; symbol: string; price: number; createdAt: string; triggeredAt: string | null }

function Alerts() {
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch("/api/me/alerts")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setAlerts(d.alerts))
      .catch(() => setError(true));
  }, []);
  if (error) return <p className="sub">No pudimos cargar tus alertas.</p>;
  if (!alerts) return <div className="skeleton" style={{ height: 64 }} />;
  if (!alerts.length)
    return (
      <p className="sub">
        Todavía no seguís ningún precio. En <Link className="btn-link" href="/graficos">Gráficos</Link>, dibujá una línea
        horizontal y tocá «Seguir este precio».
      </p>
    );
  return (
    <dl className="facts">
      {alerts.map((a) => (
        <div key={a.drawingId}>
          <dt>
            <Link className="btn-link" href={`/graficos?s=${a.symbol}`}>{a.symbol}</Link>{" "}
            <span className="sub">{getAsset(a.symbol)?.name}</span>
          </dt>
          <dd>{price(a.price)}</dd>
        </div>
      ))}
    </dl>
  );
}

function DeleteAccount() {
  const { deleteAccount } = useStore();
  const [step, setStep] = useState<"idle" | "confirm" | "busy" | "error">("idle");
  return (
    <section className="panel danger-zone">
      <div className="panel-head"><h2 className="h2">Borrar tu cuenta</h2></div>
      <p className="sub" style={{ marginTop: 0 }}>
        Se eliminan tu cuenta, tu cartera, tus dibujos y tus alertas. No se puede deshacer.
      </p>
      {step === "idle" && <button className="btn btn-sm btn-danger" onClick={() => setStep("confirm")}>Borrar mi cuenta y mis datos</button>}
      {(step === "confirm" || step === "busy" || step === "error") && (
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button
            className="btn btn-sm btn-danger-solid"
            disabled={step === "busy"}
            onClick={async () => {
              setStep("busy");
              try {
                await deleteAccount();
              } catch {
                setStep("error");
              }
            }}
          >
            {step === "busy" ? "Borrando…" : "Sí, borrar todo"}
          </button>
          <button className="btn btn-sm btn-ghost" disabled={step === "busy"} onClick={() => setStep("idle")}>Cancelar</button>
          {step === "error" && <span className="down" style={{ fontSize: 13 }}>No se pudo borrar. Probá de nuevo.</span>}
        </div>
      )}
    </section>
  );
}

export default function AccountPage() {
  const { mode, user, sync, holdings, watchlist, level, signOut } = useStore();

  if (mode === "loading") return <div className="skeleton" style={{ height: 180 }} />;

  if (mode === "disabled")
    return (
      <div className="panel empty empty-rich">
        <span className="empty-mark"><Logo /></span>
        <h3>Las cuentas todavía no están activas</h3>
        <p>Por ahora tu cartera y tus dibujos se guardan en este navegador. Cuando activemos las cuentas vas a poder entrar con Google y verlos en cualquier dispositivo.</p>
        <Link href="/cartera" className="btn btn-primary">Ir a mi cartera</Link>
      </div>
    );

  if (mode === "guest" || !user)
    return (
      <>
        <header className="page-head">
          <div>
            <h1 className="page-title">Guardá tu cartera</h1>
            <p className="page-lead">
              Con tu cuenta de Google, tu cartera, tus dibujos en los gráficos, tu nivel y tus alertas quedan guardados y los
              ves en la compu y en el celular. Lo que ya cargaste en este navegador se pasa a tu cuenta al entrar.
            </p>
          </div>
        </header>
        <SignInButton className="btn btn-google" label="Entrar con Google" />
      </>
    );

  return (
    <>
      <header className="page-head">
        <div className="account-hero">
          <Avatar user={user} size={64} />
          <div>
            <h1 className="page-title">{user.name}</h1>
            <p className="page-lead" style={{ marginTop: 4 }}>{user.email}</p>
          </div>
        </div>
        <button className="btn btn-sm" onClick={() => signOut()}>Cerrar sesión</button>
      </header>

      <div className="grid g-2">
        <section className="panel">
          <div className="panel-head">
            <h2 className="h2">Tus datos</h2>
            <span className="tag" style={{ gap: 7 }}><SyncDot sync={sync} /> {sync === "saving" ? "Guardando…" : sync === "error" ? "Error al guardar" : "Guardado"}</span>
          </div>
          <dl className="facts">
            <div><dt>Posiciones en cartera</dt><dd>{holdings.length}</dd></div>
            <div><dt>Activos que seguís</dt><dd>{watchlist.length}</dd></div>
            <div><dt>Nivel</dt><dd>{LEVELS.find((l) => l.id === level)?.label}</dd></div>
            <div><dt>Dónde se guarda</dt><dd>En tu cuenta (servidor)</dd></div>
          </dl>
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2 className="h2">Precios que seguís</h2>
            <IconBell width={18} height={18} style={{ color: "var(--brass)" }} />
          </div>
          <Alerts />
        </section>
      </div>

      <div style={{ marginTop: 20 }}>
        <DeleteAccount />
      </div>
    </>
  );
}
