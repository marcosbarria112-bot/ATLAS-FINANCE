"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore, type AccountUser, type SyncState } from "./store";

export function GoogleMark(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true" {...props}>
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

export function Avatar({ user, size = 32 }: { user: AccountUser; size?: number }) {
  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";
  return user.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="avatar" src={user.image} alt="" width={size} height={size} referrerPolicy="no-referrer" />
  ) : (
    <span className="avatar avatar-initials" style={{ width: size, height: size, fontSize: size * 0.4 }}>{initials}</span>
  );
}

const SYNC_LABEL: Record<SyncState, string> = {
  idle: "Guardado en tu cuenta",
  saved: "Guardado en tu cuenta",
  saving: "Guardando…",
  error: "No se pudo guardar. Reintentamos con tu próximo cambio.",
};

export function SyncDot({ sync }: { sync: SyncState }) {
  return <i className={`sync-dot sync-${sync}`} aria-hidden="true" />;
}

export function SignInButton({ className = "btn btn-sm btn-google", label = "Entrar con Google" }: { className?: string; label?: string }) {
  const { signIn } = useStore();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await signIn();
        } catch {
          setBusy(false);
        }
      }}
    >
      <GoogleMark width={16} height={16} />
      <span>{busy ? "Abriendo Google…" : label}</span>
    </button>
  );
}

/** Botón de cuenta de la barra superior (visible también en el celular). */
export function AccountButton() {
  const { mode, user, sync } = useStore();
  if (mode === "disabled") return null;
  if (mode === "loading") return <span className="skeleton" style={{ width: 34, height: 34, borderRadius: "50%" }} />;
  if (mode === "guest" || !user) return <SignInButton />;
  return (
    <Link href="/cuenta" className="account-chip" title={SYNC_LABEL[sync]} aria-label={`Tu cuenta: ${user.name}. ${SYNC_LABEL[sync]}`}>
      <Avatar user={user} size={30} />
      <SyncDot sync={sync} />
    </Link>
  );
}

/** Aviso en la barra lateral para invitados: su cartera vive solo en este navegador. */
export function SaveNudge() {
  const { mode, user, sync } = useStore();
  if (mode === "guest") {
    return (
      <div className="save-nudge">
        <b>Tu cartera vive en este navegador</b>
        <p>Entrá con Google para guardarla en tu cuenta y verla en cualquier dispositivo.</p>
        <SignInButton className="btn btn-sm btn-google btn-block" />
      </div>
    );
  }
  if (mode === "user" && user) {
    return (
      <Link href="/cuenta" className="account-card">
        <Avatar user={user} size={34} />
        <span className="account-card-text">
          <b>{user.name}</b>
          <span>
            <SyncDot sync={sync} /> {SYNC_LABEL[sync]}
          </span>
        </span>
      </Link>
    );
  }
  return null;
}
