// Validación de la firma de los webhooks de Mercado Pago (header x-signature, HMAC-SHA256).
// Manifiesto firmado: "id:{data.id};request-id:{x-request-id};ts:{ts};"

import { createHmac, timingSafeEqual } from "node:crypto";

export function parseSignature(header: string | null): { ts: string; v1: string } | null {
  if (!header) return null;
  const parts: Record<string, string> = {};
  for (const p of header.split(",")) {
    const i = p.indexOf("=");
    if (i > 0) parts[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  }
  return parts.ts && parts.v1 ? { ts: parts.ts, v1: parts.v1 } : null;
}

export function manifest(dataId: string, requestId: string, ts: string): string {
  // Mercado Pago firma el id en minúsculas cuando es alfanumérico.
  return `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
}

export function verifySignature(args: {
  secret: string;
  signature: string | null;
  requestId: string | null;
  dataId: string | null;
}): boolean {
  const sig = parseSignature(args.signature);
  if (!sig || !args.requestId || !args.dataId || !args.secret) return false;
  const expected = createHmac("sha256", args.secret).update(manifest(args.dataId, args.requestId, sig.ts)).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(sig.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Topics que nos interesan. Mercado Pago a veces manda `type` y otras `topic`. */
export type BillingTopic = "subscription_preapproval" | "subscription_authorized_payment";

export function parseTopic(t: unknown): BillingTopic | null {
  if (t === "subscription_preapproval" || t === "preapproval") return "subscription_preapproval";
  if (t === "subscription_authorized_payment" || t === "authorized_payment") return "subscription_authorized_payment";
  return null;
}
