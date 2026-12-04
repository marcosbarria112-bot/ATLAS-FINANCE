import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { TITULAR } from "@/lib/legal";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function PrivacidadPage() {
  return (
    <LegalPage title="Política de privacidad" lead="Qué datos usa Atlas, para qué y cómo podés controlarlos (Ley 25.326).">
      <h2>1. Responsable</h2>
      <p>
        El responsable de tus datos es {TITULAR.nombre}, CUIT {TITULAR.cuit}, con domicilio en {TITULAR.domicilio}.
        Contacto para datos personales: {TITULAR.emailDatos}.
      </p>
      <h2>2. Qué datos usamos</h2>
      <ul>
        <li><strong>Cuenta:</strong> nombre, email y foto de perfil que nos comparte Google cuando entrás con tu cuenta de Google.</li>
        <li><strong>Cartera y preferencias:</strong> activos, cantidades, precios de compra, activos seguidos, dibujos en gráficos y tu nivel de conocimiento.</li>
        <li><strong>Preguntas al Analista IA:</strong> el texto que escribís y el resumen de tu cartera necesario para responder.</li>
        <li><strong>Pagos:</strong> estado de tu suscripción y comprobantes. Los datos de la tarjeta los procesa Mercado Pago, no nosotros.</li>
        <li><strong>Datos técnicos:</strong> dirección IP, navegador y registros de errores, para seguridad y funcionamiento.</li>
      </ul>
      <p>
        Si usás Atlas sin iniciar sesión, la cartera y las preferencias se guardan solo en tu navegador (almacenamiento
        local) y no llegan a nuestros servidores salvo cuando consultás al Analista IA. Si entrás con Google, se guardan en
        nuestra base de datos para que las veas en cualquier dispositivo.
      </p>
      <h2>3. Para qué los usamos</h2>
      <ul>
        <li>Prestar el servicio: mostrar tu cartera, calcular métricas y personalizar noticias.</li>
        <li>Responder tus preguntas al Analista IA.</li>
        <li>Cobrar la suscripción, facturar y atender arrepentimientos y bajas.</li>
        <li>Seguridad, prevención de fraude y cumplimiento de obligaciones legales.</li>
      </ul>
      <p>No vendemos tus datos ni los usamos para publicidad de terceros.</p>
      <h2>4. Con quién los compartimos</h2>
      <ul>
        <li><strong>Proveedor de inteligencia artificial</strong> (Anthropic, Estados Unidos): recibe tus preguntas y el resumen de cartera cuando usás el Analista IA con el modelo externo.</li>
        <li><strong>Mercado Pago</strong>: procesa los pagos.</li>
        <li><strong>Google</strong>: para iniciar sesión.</li>
        <li><strong>Proveedores de infraestructura</strong> (hosting, base de datos y email) que actúan por nuestra cuenta.</li>
        <li>Autoridades, solo cuando la ley lo exija.</li>
      </ul>
      <h2>5. Transferencia internacional</h2>
      <p>
        Algunos proveedores están en países, como Estados Unidos, que la autoridad argentina no considera con nivel de
        protección adecuado. En esos casos usamos cláusulas contractuales modelo aprobadas por la Agencia de Acceso a la
        Información Pública (AAIP) y, cuando corresponde, te pedimos tu consentimiento expreso antes de enviar datos.
      </p>
      <h2>6. Cuánto tiempo los guardamos</h2>
      <p>
        Mientras tengas la cuenta activa. Podés eliminarla desde la página Cuenta; borramos tus datos dentro de los 30 días, salvo los que debamos
        conservar por obligaciones fiscales (por ejemplo, facturas).
      </p>
      <h2>7. Tus derechos</h2>
      <p>
        Podés pedir acceso, rectificación, actualización o supresión de tus datos escribiendo a {TITULAR.emailDatos}.
        Respondemos los pedidos de acceso dentro de los 10 días corridos y los de rectificación o supresión dentro de los 5
        días hábiles. Darnos tus datos es voluntario, pero sin email no podemos crear la cuenta ni cobrar la suscripción.
      </p>
      <p>
        La Agencia de Acceso a la Información Pública, órgano de control de la Ley 25.326, atiende las denuncias y
        reclamos que se presenten por incumplimiento de las normas sobre protección de datos personales.
      </p>
      <h2>8. Seguridad</h2>
      <p>
        Aplicamos medidas técnicas y organizativas para proteger tus datos: conexión cifrada, acceso restringido y copias
        de seguridad. Ningún sistema es infalible; si ocurre un incidente que te afecte, te avisaremos.
      </p>
      <h2>9. Cookies y almacenamiento local</h2>
      <p>
        Usamos el almacenamiento del navegador para guardar tu cartera, preferencias y dibujos, y cookies técnicas para la
        sesión. No usamos cookies publicitarias.
      </p>
      <h2>10. Cambios</h2>
      <p>Si cambiamos esta política te avisamos por email o en la App antes de que rija.</p>
    </LegalPage>
  );
}
