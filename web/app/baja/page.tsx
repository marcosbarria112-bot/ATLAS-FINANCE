import type { Metadata } from "next";
import { ConsumerForm } from "@/components/ConsumerForm";
import { TITULAR } from "@/lib/legal";

export const metadata: Metadata = { title: "Botón de baja de servicio" };

export default function BajaPage() {
  return (
    <article className="legal-doc">
      <div className="page-head">
        <div>
          <h1 className="page-title">Botón de baja de servicio</h1>
          <p className="page-lead">
            Dá de baja tu suscripción en cualquier momento. No necesitás iniciar sesión ni hacer otros trámites.
          </p>
        </div>
      </div>
      <div className="prose" style={{ marginBottom: 20 }}>
        <p>
          Cancelamos la renovación automática y conservás el acceso Premium hasta el fin del período ya pagado. Te
          informamos un código de trámite dentro de las 24 horas. También podés escribirnos a {TITULAR.email}.
        </p>
      </div>
      <ConsumerForm tipo="baja" />
    </article>
  );
}
