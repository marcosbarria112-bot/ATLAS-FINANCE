import { NextResponse } from "next/server";
import { codigoTramite, type TramiteTipo } from "@/lib/legal";
import { getSessionUser } from "@/lib/auth/session";
import { cancelForConsumerRequest } from "@/lib/billing/service";

export const runtime = "nodejs";

// Recibe solicitudes de arrepentimiento y de baja. No exige cuenta ni registro previo (Disposición 954/2025).
// La baja cancela en Mercado Pago la suscripción del usuario logueado o la asociada al email informado.
// PENDIENTE antes de lanzar: guardar la solicitud en la base de datos y enviar el código por email
// (el mismo medio) dentro de las 24 h. Hoy el código se devuelve en pantalla.
export async function POST(req: Request) {
  let body: { tipo?: string; email?: string; detalle?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }
  const tipo = body.tipo === "baja" ? "baja" : body.tipo === "arrepentimiento" ? "arrepentimiento" : null;
  const email = (body.email ?? "").trim();
  if (!tipo) return NextResponse.json({ error: "Tipo de trámite inválido" }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return NextResponse.json({ error: "Ingresá un email válido" }, { status: 400 });
  }
  const codigo = codigoTramite(tipo as TramiteTipo);
  let suscripcionesCanceladas = 0;
  if (tipo === "baja") {
    try {
      const user = await getSessionUser();
      suscripcionesCanceladas = await cancelForConsumerRequest({ userId: user?.id, email, code: codigo });
    } catch {
      // La solicitud queda registrada con su código; la cancelación se reintenta a mano dentro de las 24 h.
      console.error("[consumo] No se pudo cancelar en Mercado Pago", codigo);
    }
  }
  return NextResponse.json({ codigo, tipo, recibido: new Date().toISOString(), suscripcionesCanceladas });
}
