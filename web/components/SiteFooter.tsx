import Link from "next/link";
import { TITULAR } from "@/lib/legal";

// Visible en todas las pantallas, también en móvil (Disposición 954/2025: los botones deben verse desde el primer acceso).
export function SiteFooter() {
  return (
    <footer className="site-foot">
      <nav aria-label="Legales y trámites" className="site-foot-links">
        <Link href="/arrepentimiento" className="foot-key">Botón de arrepentimiento</Link>
        <Link href="/baja" className="foot-key">Botón de baja de servicio</Link>
        <Link href="/legal/terminos">Términos y condiciones</Link>
        <Link href="/legal/privacidad">Política de privacidad</Link>
        <Link href="/legal/aviso">No es asesoramiento financiero</Link>
      </nav>
      <p>
        {TITULAR.nombre} · CUIT {TITULAR.cuit} · {TITULAR.domicilio} · Atención: {TITULAR.email}, {TITULAR.horarioAtencion}.
      </p>
    </footer>
  );
}
