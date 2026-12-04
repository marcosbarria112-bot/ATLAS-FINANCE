"use client";

import { useState } from "react";
import type { TramiteTipo } from "@/lib/legal";

export function ConsumerForm({ tipo }: { tipo: TramiteTipo }) {
  const [email, setEmail] = useState("");
  const [detalle, setDetalle] = useState("");
  const [state, setState] = useState<{ codigo?: string; error?: string; sending?: boolean }>({});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ sending: true });
    try {
      const r = await fetch("/api/consumo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tipo, email, detalle: detalle.slice(0, 1000) }),
      });
      const data = await r.json();
      setState(r.ok ? { codigo: data.codigo } : { error: data.error ?? "No pudimos registrar la solicitud" });
    } catch {
      setState({ error: "No pudimos registrar la solicitud. Probá de nuevo o escribinos por email." });
    }
  };

  if (state.codigo) {
    return (
      <div className="notice" role="status">
        <span>
          Recibimos tu solicitud. Tu código de trámite es <strong>{state.codigo}</strong>. Guardalo: también te lo
          enviamos por email dentro de las 24 horas.
        </span>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid" style={{ gap: 14, maxWidth: 520 }}>
      <label className="field">
        Email con el que contrataste
        <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </label>
      <label className="field">
        Comentario (opcional)
        <textarea className="input" rows={3} value={detalle} onChange={(e) => setDetalle(e.target.value)} style={{ height: "auto", paddingTop: 8 }} />
      </label>
      {state.error && <p className="sub" role="alert" style={{ color: "var(--down)" }}>{state.error}</p>}
      <div>
        <button className="btn btn-primary" type="submit" disabled={state.sending}>
          {tipo === "baja" ? "Dar de baja el servicio" : "Revocar la contratación"}
        </button>
      </div>
    </form>
  );
}
