import { NextResponse } from "next/server";
import { codigoTramite, type TramiteTipo } from "@/lib/legal";

export const runtime = "nodejs";

// Recibe solicitudes de arrepentimiento y de baja. No exige cuenta ni registro previo (Disposición 954/2025).
// PENDIENTE antes de lanzar: guardar la solicitud en la base de datos, cancelar la suscripción en Mercado Pago
// y enviar el código por email (el mismo medio) dentro de las 24 h. Hoy solo devuelve el código en pantalla.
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
  return NextResponse.json({ codigo, tipo, recibido: new Date().toISOString() });
}
