import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { TITULAR } from "@/lib/legal";

export const metadata: Metadata = { title: "Términos y condiciones" };

export default function TerminosPage() {
  return (
    <LegalPage title="Términos y condiciones" lead="Las reglas para usar Atlas, en lenguaje claro.">
      <h2>1. Quién presta el servicio</h2>
      <p>
        Atlas (&quot;la App&quot;) es un servicio de {TITULAR.nombre}, CUIT {TITULAR.cuit}, con domicilio en {TITULAR.domicilio}.
        Contacto: {TITULAR.email}. Atención: {TITULAR.horarioAtencion}.
      </p>
      <h2>2. Aceptación</h2>
      <p>
        Al usar la App aceptás estos Términos, la <Link href="/legal/privacidad">Política de privacidad</Link> y el{" "}
        <Link href="/legal/aviso">aviso de no asesoramiento financiero</Link>. Tenés que ser mayor de 18 años. Si no estás
        de acuerdo, no uses la App.
      </p>
      <h2>3. Qué es la App</h2>
      <p>
        La App es una herramienta educativa y de seguimiento: muestra cotizaciones, gráficos, indicadores técnicos,
        comparaciones, noticias y un Analista IA, y te permite registrar una cartera de acciones, CEDEARs, bonos, ETFs e
        índices. La App no compra ni vende activos, no recibe dinero para invertir, no administra carteras y no es un
        agente registrado ante la Comisión Nacional de Valores (CNV).
      </p>
      <h2>4. No es asesoramiento financiero</h2>
      <p>
        Nada de lo que muestra la App, incluidas las respuestas del Analista IA, la lectura de comparaciones y las
        noticias, es una recomendación de comprar, vender o mantener un activo. Ver el{" "}
        <Link href="/legal/aviso">aviso completo</Link>, que forma parte de estos Términos.
      </p>
      <h2>5. Tu cuenta y tus datos de cartera</h2>
      <p>
        Sos responsable de la información que cargás y de mantener segura tu cuenta. Los datos de tu cartera son tuyos.
        Podemos suspender cuentas que hagan uso abusivo, automatizado o ilegal de la App, avisándote el motivo.
      </p>
      <h2>6. Planes y precios</h2>
      <p>
        La App tiene un plan gratuito y planes pagos (Premium). Los precios se muestran en pesos argentinos, con impuestos
        incluidos, en la página de planes antes de contratar. Si cambiamos el precio te avisamos por email con al menos 30
        días de anticipación; el nuevo precio rige desde el período siguiente al aviso y podés darte de baja antes sin costo.
      </p>
      <h2>7. Cobro y renovación automática</h2>
      <p>
        Los planes pagos se cobran por adelantado a través de Mercado Pago y se renuevan automáticamente cada mes o cada año
        hasta que los des de baja. Antes de confirmar te mostramos el precio, la frecuencia del cobro y cómo darte de baja.
        Por cada cobro emitimos factura electrónica. Los datos de tu tarjeta los procesa Mercado Pago; nosotros no los
        guardamos.
      </p>
      <h2>8. Botón de arrepentimiento</h2>
      <p>
        Podés revocar la contratación dentro de los 10 días corridos desde que contrataste, sin costo ni explicación,
        usando el <Link href="/arrepentimiento">Botón de arrepentimiento</Link>, visible en todas las pantallas. No necesitás
        iniciar sesión. Te informamos un código de trámite dentro de las 24 horas y te devolvemos el importe completo por el
        mismo medio de pago.
      </p>
      <h2>9. Botón de baja de servicio</h2>
      <p>
        Podés dar de baja tu suscripción en cualquier momento con el <Link href="/baja">Botón de baja de servicio</Link>,
        visible en todas las pantallas, sin requisitos adicionales. Te informamos un código de trámite dentro de las 24
        horas por el mismo medio. La renovación se cancela y conservás el acceso Premium hasta el fin del período pagado.
      </p>
      <h2>10. Datos de mercado y noticias</h2>
      <p>
        Los precios, datos y noticias provienen de proveedores externos, pueden tener demora y pueden contener errores u
        omisiones. Las noticias pertenecen a sus medios; la App muestra títulos, resúmenes y enlaces a la fuente. En modo
        demostración los precios son simulados y las noticias son ejemplos, y la App lo indica en pantalla.
      </p>
      <h2>11. Analista IA</h2>
      <p>
        El Analista IA responde de forma automática a partir de los datos que calcula la App. Puede equivocarse. No le
        compartas datos sensibles ni información que no quieras enviar a un proveedor externo de inteligencia artificial
        (ver la <Link href="/legal/privacidad">Política de privacidad</Link>).
      </p>
      <h2>12. Uso permitido</h2>
      <p>
        No podés copiar ni revender los datos de mercado, extraer contenido en forma automatizada, intentar acceder a
        cuentas ajenas ni usar la App para actividades ilegales o para ofrecer asesoramiento a terceros.
      </p>
      <h2>13. Disponibilidad</h2>
      <p>
        Hacemos lo posible para que la App funcione sin interrupciones, pero puede haber cortes por mantenimiento o por
        fallas de proveedores. Si un corte prolongado afecta un plan pago, podés pedirnos la parte proporcional.
      </p>
      <h2>14. Responsabilidad</h2>
      <p>
        No somos responsables por las decisiones de inversión que tomes ni por sus resultados. Esta cláusula no limita los
        derechos que te reconocen la Ley 24.240 de Defensa del Consumidor y el Código Civil y Comercial.
      </p>
      <h2>15. Propiedad intelectual</h2>
      <p>El software, el diseño y la marca Atlas pertenecen a {TITULAR.nombre}.</p>
      <h2>16. Cambios a estos Términos</h2>
      <p>
        Si cambiamos estos Términos te avisamos por email o en la App al menos 15 días antes de que rijan. Si no estás de
        acuerdo, podés darte de baja antes sin costo.
      </p>
      <h2>17. Ley aplicable y reclamos</h2>
      <p>
        Se aplica la ley argentina. Como consumidor, podés reclamar ante nosotros ({TITULAR.email}), ante la autoridad de
        Defensa del Consumidor y ante los tribunales de tu domicilio.
      </p>
    </LegalPage>
  );
}
