// Prueba las suscripciones en Postgres contra una base real. Se salta si no hay TEST_DATABASE_URL.
// Ejemplo: TEST_DATABASE_URL=postgres://atlas:atlas@localhost/atlas_test npm test
import { execFileSync } from "node:child_process";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { entitlementFor, type SubscriptionRecord } from "@/lib/billing/entitlement";
import { createPgStore } from "@/lib/billing/pg-store";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("suscripciones en Postgres", () => {
  let pool: Pool;
  const base: SubscriptionRecord = {
    preapprovalId: "pre_1",
    userId: "sub-u1",
    externalReference: "atlas:premium-mensual:123e4567-e89b-42d3-a456-426614174000:sub-u1",
    offerId: "premium-mensual",
    status: "pending",
    payerEmail: "u1@example.com",
    initPoint: "https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_id=pre_1",
    createdAt: "2026-12-04T10:00:00.000Z",
    updatedAt: "2026-12-04T10:00:00.000Z",
  };

  beforeAll(async () => {
    execFileSync("node", ["scripts/migrate.mjs"], { env: { ...process.env, DATABASE_URL: url } });
    pool = new Pool({ connectionString: url });
  });
  beforeEach(async () => {
    await pool.query("delete from subscription where user_id like 'sub-%'");
    await pool.query(`delete from "user" where id in ('sub-u1', 'sub-u2')`);
    for (const id of ["sub-u1", "sub-u2"]) {
      await pool.query(`insert into "user" (id, name, email, "emailVerified") values ($1, $1, $1 || '@example.com', true)`, [id]);
    }
  });
  afterAll(async () => {
    await pool?.end();
  });

  it("guarda, actualiza y devuelve la suscripción más reciente del usuario", async () => {
    const store = createPgStore(() => pool);
    await store.save(base);
    expect(await store.getByPreapprovalId("pre_1")).toEqual(base);

    await store.save({ ...base, status: "authorized", nextPaymentDate: "2027-01-04T00:00:00.000Z", paidThrough: "2027-01-04T00:00:00.000Z", updatedAt: "2026-12-04T11:00:00.000Z" });
    const got = await store.getByUser("sub-u1");
    expect(got?.status).toBe("authorized");
    expect(got?.createdAt).toBe(base.createdAt);
    expect(entitlementFor(got, new Date("2026-12-10")).plan).toBe("premium");
    // Botón de baja sin login: encuentra la suscripción por el email de pago o el de la cuenta.
    expect(await store.findLiveByEmail("U1@example.com")).toHaveLength(1);
    expect(await store.findLiveByEmail("sub-u1@EXAMPLE.com")).toHaveLength(1);
    expect(await store.findLiveByEmail("nadie@example.com")).toHaveLength(0);

    await store.save({ ...base, preapprovalId: "pre_2", externalReference: base.externalReference + "x", createdAt: "2026-12-05T00:00:00.000Z" });
    expect((await store.getByUser("sub-u1"))?.preapprovalId).toBe("pre_2");
    expect(await store.getByUser("sub-u2")).toBeNull();
  });

  it("borra las suscripciones si se borra la cuenta", async () => {
    const store = createPgStore(() => pool);
    await store.save(base);
    await pool.query(`delete from "user" where id = 'sub-u1'`);
    expect(await store.getByPreapprovalId("pre_1")).toBeNull();
  });
});
