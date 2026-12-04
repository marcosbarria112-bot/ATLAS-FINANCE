import type { Metadata } from "next";
import Link from "next/link";
import { ConsumerForm } from "@/components/ConsumerForm";
import { TITULAR } from "@/lib/legal";

export const metadata: Metadata = { title: "Botón de arrepentimiento" };

export default function ArrepentimientoPage() {
  return (
    <article className="legal-doc">
      <div className="page-head">
        <div>
          <h1 className="page-title">Botón de arrepentimiento</h1>
          <p className="page-lead">
            Podés revocar la contratación de un plan pago dentro de los 10 días corridos desde que contrataste, sin costo y
            sin dar explicaciones. No necesitás iniciar sesión.
          </p>
        </div>
      </div>
      <div className="prose" style={{ marginBottom: 20 }}>
        <p>
          Te informamos un código de trámite dentro de las 24 horas y te devolvemos el importe completo por el mismo medio
          de pago. Si preferís, escribinos a {TITULAR.email}. Si lo que querés es dejar de pagar más adelante, usá el{" "}
          <Link href="/baja">Botón de baja de servicio</Link>.
        </p>
      </div>
      <ConsumerForm tipo="arrepentimiento" />
    </article>
  );
}
