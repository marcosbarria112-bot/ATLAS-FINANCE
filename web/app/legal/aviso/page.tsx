import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "No es asesoramiento financiero" };

export default function AvisoPage() {
  return (
    <LegalPage title="No es asesoramiento financiero" lead="Atlas te ayuda a entender el mercado. Las decisiones de inversión son tuyas.">
      <p>
        <strong>Atlas no brinda asesoramiento financiero.</strong> Atlas no está registrado ante la Comisión Nacional de
        Valores (CNV) como agente de ningún tipo y no presta servicios de asesoramiento, administración de carteras,
        recepción de órdenes ni intermediación. No compra ni vende activos por vos y no recibe tu dinero.
      </p>
      <p>
        Los precios, gráficos, indicadores técnicos (como medias móviles o RSI), herramientas de dibujo, comparaciones,
        noticias y respuestas del Analista IA son información general con fines educativos. No son una recomendación ni
        una invitación a comprar, vender o mantener acciones, CEDEARs, bonos, ETFs ni ningún otro activo, y no tienen en
        cuenta tu situación financiera, tus objetivos ni tu tolerancia al riesgo, aunque usen los datos de tu cartera.
      </p>
      <h2>Analista IA</h2>
      <p>
        Las respuestas del Analista IA se generan de forma automática con un modelo de inteligencia artificial o con un
        motor de reglas. Pueden contener errores, omisiones o datos desactualizados. Verificá cualquier cifra antes de
        usarla y no la tomes como una opinión profesional.
      </p>
      <h2>Riesgos</h2>
      <ul>
        <li>Invertir implica riesgo: el valor de los activos puede bajar y podés perder parte o todo lo invertido.</li>
        <li>Los rendimientos pasados no garantizan rendimientos futuros.</li>
        <li>Los CEDEARs y los bonos en dólares además dependen del tipo de cambio y del mercado de origen.</li>
      </ul>
      <h2>Datos de mercado</h2>
      <p>
        Los datos provienen de terceros y pueden tener demora, errores u omisiones. Cuando la app muestra el aviso
        &quot;Datos de demostración&quot;, los precios son simulados y las noticias son ejemplos. Verificá la información con
        tu agente (ALyC) antes de operar.
      </p>
      <p>
        Si necesitás asesoramiento personalizado, consultá a un profesional registrado ante la CNV. Podés verificar si un
        agente está registrado en el sitio de la CNV.
      </p>
      <p>
        Este aviso forma parte de los <Link href="/legal/terminos">Términos y condiciones</Link>.
      </p>
    </LegalPage>
  );
}
