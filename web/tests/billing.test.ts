import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { allowedActions, entitlementFor, normalizeStatus, parseAction, type SubscriptionRecord } from "@/lib/billing/entitlement";
import { resolveOffer } from "@/lib/billing/plans";
import {
  applyPreapproval,
  buildExternalReference,
  changeSubscription,
  handleNotification,
  parseExternalReference,
  startSubscription,
  cancelForConsumerRequest,
} from "@/lib/billing/service";
import { createMemoryStore, getSubscriptionStore, setSubscriptionStore } from "@/lib/billing/store";
import { parseTopic, verifySignature } from "@/lib/billing/webhook";

const UUID = "123e4567-e89b-42d3-a456-426614174000";
const now = new Date("2026-12-04T12:00:00Z");

function rec(p: Partial<SubscriptionRecord> = {}): SubscriptionRecord {
  return {
    userId: "google:42",
    preapprovalId: "pre_1",
    externalReference: buildExternalReference("premium-mensual", "google:42", UUID),
    offerId: "premium-mensual",
    status: "pending",
    payerEmail: "a@b.com",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    ...p,
  };
}

describe("planes", () => {
  it("resuelve solo ofertas conocidas, con precio del servidor", () => {
    expect(resolveOffer("premium-mensual")?.amount).toBe(7900);
    expect(resolveOffer("premium-anual")?.frequency).toBe(12);
    expect(resolveOffer("gratis")).toBeNull();
    expect(resolveOffer({ amount: 1 })).toBeNull();
  });
});

describe("entitlement", () => {
  it("authorized da Premium", () => {
    expect(entitlementFor(rec({ status: "authorized" }), now).plan).toBe("premium");
  });
  it("pending y sin suscripción es gratis", () => {
    expect(entitlementFor(rec(), now)).toEqual({ plan: "free", reason: "pending" });
    expect(entitlementFor(null, now)).toEqual({ plan: "free", reason: "none" });
  });
  it("dado de baja conserva Premium hasta el fin del período pagado", () => {
    const r = rec({ status: "canceled", paidThrough: "2026-12-20T00:00:00Z" });
    expect(entitlementFor(r, now)).toEqual({ plan: "premium", reason: "grace", until: "2026-12-20T00:00:00Z" });
    expect(entitlementFor(r, new Date("2026-12-21T00:00:00Z")).plan).toBe("free");
  });
  it("normaliza estados y acciones", () => {
    expect(normalizeStatus("cancelled")).toBe("canceled");
    expect(normalizeStatus("raro")).toBe("pending");
    expect(parseAction("cancel")).toBe("cancel");
    expect(parseAction("authorized")).toBeNull();
    expect(allowedActions("authorized")).toEqual(["pause", "cancel"]);
    expect(allowedActions("canceled")).toEqual([]);
  });
});

describe("external_reference", () => {
  it("ida y vuelta, con ':' en el userId", () => {
    const ref = buildExternalReference("premium-anual", "google:42", UUID);
    expect(parseExternalReference(ref)).toEqual({ offerId: "premium-anual", userId: "google:42" });
    expect(parseExternalReference("otra-cosa")).toBeNull();
  });
});

describe("applyPreapproval", () => {
  it("al autorizarse guarda el período pagado y lo conserva al cancelar", () => {
    const a = applyPreapproval(rec(), { id: "pre_1", status: "authorized", next_payment_date: "2027-01-04T00:00:00Z" }, now)!;
    expect(a.status).toBe("authorized");
    expect(a.paidThrough).toBe("2027-01-04T00:00:00Z");
    const c = applyPreapproval(a, { id: "pre_1", status: "cancelled", next_payment_date: null }, now)!;
    expect(c.status).toBe("canceled");
    expect(c.paidThrough).toBe("2027-01-04T00:00:00Z");
    expect(c.canceledAt).toBeTruthy();
  });
  it("reconstruye el registro desde external_reference (otra instancia del servidor)", () => {
    const r = applyPreapproval(null, { id: "pre_9", status: "authorized", external_reference: buildExternalReference("premium-anual", "u1", UUID) }, now)!;
    expect(r.userId).toBe("u1");
    expect(r.offerId).toBe("premium-anual");
  });
  it("ignora suscripciones que no son de Atlas", () => {
    expect(applyPreapproval(null, { id: "x", status: "authorized", external_reference: "ajena" }, now)).toBeNull();
  });
});

describe("firma de webhooks", () => {
  const secret = "secreto-de-prueba";
  const sign = (id: string, req: string, ts: string) =>
    createHmac("sha256", secret).update(`id:${id};request-id:${req};ts:${ts};`).digest("hex");

  it("acepta una firma válida y rechaza alteraciones", () => {
    const v1 = sign("abc123", "req-1", "1733300000000");
    const signature = `ts=1733300000000,v1=${v1}`;
    expect(verifySignature({ secret, signature, requestId: "req-1", dataId: "ABC123" })).toBe(true);
    expect(verifySignature({ secret, signature, requestId: "req-2", dataId: "abc123" })).toBe(false);
    expect(verifySignature({ secret, signature, requestId: "req-1", dataId: "otro" })).toBe(false);
    expect(verifySignature({ secret, signature: null, requestId: "req-1", dataId: "abc123" })).toBe(false);
    expect(verifySignature({ secret: "otro", signature, requestId: "req-1", dataId: "abc123" })).toBe(false);
  });
  it("reconoce los topics de suscripciones", () => {
    expect(parseTopic("subscription_preapproval")).toBe("subscription_preapproval");
    expect(parseTopic("subscription_authorized_payment")).toBe("subscription_authorized_payment");
    expect(parseTopic("payment")).toBeNull();
  });
});

describe("flujo con Mercado Pago simulado", () => {
  const calls: { url: string; method: string; body?: unknown }[] = [];
  const remote = new Map<string, Record<string, unknown>>();

  beforeEach(() => {
    calls.length = 0;
    remote.clear();
    setSubscriptionStore(createMemoryStore());
    vi.stubEnv("MP_ACCESS_TOKEN", "token-de-prueba");
    vi.stubEnv("APP_URL", "https://atlas.example");
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      const body = init.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, method, body });
      let data: Record<string, unknown>;
      if (method === "POST" && url.endsWith("/preapproval")) {
        data = { id: "pre_new", status: "pending", init_point: "https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_id=pre_new", ...body };
        remote.set("pre_new", data);
      } else if (url.includes("/authorized_payments/")) {
        data = { id: 777, preapproval_id: "pre_new", status: "processed" };
      } else {
        const id = decodeURIComponent(url.split("/preapproval/")[1]);
        data = { ...remote.get(id)!, ...(method === "PUT" ? body : {}) };
        remote.set(id, data);
      }
      return new Response(JSON.stringify(data), { status: 200, headers: { "content-type": "application/json" } });
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("alta → webhook activa → baja con código", async () => {
    const user = { id: "google:42", email: "a@b.com" };
    const r = await startSubscription(user, "premium-mensual");
    expect(r.initPoint).toContain("mercadopago");
    const sent = calls[0].body as Record<string, any>;
    expect(sent.status).toBe("pending");
    expect(sent.auto_recurring).toMatchObject({ transaction_amount: 7900, currency_id: "ARS", frequency: 1, frequency_type: "months" });
    expect(sent.back_url).toBe("https://atlas.example/suscripcion?estado=retorno");
    expect(parseExternalReference(sent.external_reference)?.userId).toBe("google:42");

    // Un segundo intento con el mismo plan reutiliza el link: no crea otra suscripción.
    await startSubscription(user, "premium-mensual");
    expect(calls.filter((c) => c.method === "POST").length).toBe(1);

    // Mercado Pago autoriza y avisa por webhook (cobro recurrente).
    remote.set("pre_new", { ...remote.get("pre_new")!, status: "authorized", next_payment_date: "2027-01-04T00:00:00Z" });
    await handleNotification("subscription_authorized_payment", "777");
    const stored = await getSubscriptionStore().getByUser("google:42");
    expect(entitlementFor(stored).plan).toBe("premium");

    await expect(startSubscription(user, "premium-anual")).rejects.toMatchObject({ code: "already_subscribed" });
    await expect(changeSubscription("otro-usuario", "pre_new", "cancel")).rejects.toMatchObject({ code: "forbidden" });

    const canceled = await changeSubscription("google:42", "pre_new", "cancel");
    expect(calls.at(-1)).toMatchObject({ method: "PUT", body: { status: "canceled" } });
    expect(canceled.status).toBe("canceled");
    expect(canceled.cancelCode).toMatch(/^BAJA-[A-Z0-9]{8}$/);
    // Sigue con Premium hasta el fin del período pagado.
    expect(entitlementFor(await getSubscriptionStore().getByUser("google:42"), new Date("2026-12-10")).reason).toBe("grace");
  });

  it("botón de baja sin login cancela por email y usa el código del trámite", async () => {
    await startSubscription({ id: "u9", email: "Cliente@Example.com" }, "premium-anual");
    remote.set("pre_new", { ...remote.get("pre_new")!, status: "authorized", next_payment_date: "2027-12-04T00:00:00Z" });
    await handleNotification("subscription_preapproval", "pre_new");

    expect(await cancelForConsumerRequest({ email: "otra@example.com", code: "BAJ-1" })).toBe(0);
    expect(await cancelForConsumerRequest({ email: "cliente@example.com", code: "BAJ-20261204-ABCDE" })).toBe(1);
    expect(calls.at(-1)).toMatchObject({ method: "PUT", body: { status: "canceled" } });
    const rec = await getSubscriptionStore().getByUser("u9");
    expect(rec?.status).toBe("canceled");
    expect(rec?.cancelCode).toBe("BAJ-20261204-ABCDE");
    // Una segunda solicitud no vuelve a cancelar.
    expect(await cancelForConsumerRequest({ email: "cliente@example.com", code: "BAJ-2" })).toBe(0);
  });

  it("rechaza ofertas inventadas desde el navegador", async () => {
    await expect(startSubscription({ id: "u", email: "u@x.com" }, "premium-gratis")).rejects.toMatchObject({ code: "invalid_offer" });
    expect(calls.length).toBe(0);
  });
});
