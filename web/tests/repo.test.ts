// Prueba el acceso a Postgres contra una base real. Se salta si no hay TEST_DATABASE_URL.
// Ejemplo: TEST_DATABASE_URL=postgres://atlas:atlas@localhost/atlas_test npm test
import { execFileSync } from "node:child_process";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Pool } from "pg";
import {
  deleteAccount, importGuestData, listAlerts, loadDrawings, loadUserData, saveDrawings, saveUserData,
} from "@/lib/server/repo";
import type { Drawing, UserData } from "@/lib/userdata";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("datos por usuario en Postgres", () => {
  let pool: Pool;
  const data: UserData = {
    level: "experto",
    onboarded: true,
    holdings: [
      { id: "h1", symbol: "GGAL", quantity: 10, avgPrice: 5000.5, date: "2026-03-01" },
      { id: "h2", symbol: "GD30", quantity: 1000, avgPrice: 60, date: "" },
    ],
    watchlist: ["SPY"],
    fx: 1200,
  };
  const hline = (id: string, p: number, alert = true): Drawing => ({ id, kind: "hline", a: { t: "2026-11-01", p }, alert });

  beforeAll(() => {
    execFileSync("node", ["scripts/migrate.mjs"], { env: { ...process.env, DATABASE_URL: url } });
    pool = new Pool({ connectionString: url });
  });
  afterAll(() => pool.end());
  beforeEach(async () => {
    await pool.query(`delete from "user" where id in ('u1', 'u2')`);
    await pool.query(
      `insert into "user" (id, name, email, "emailVerified") values ('u1', 'Uno', 'u1@test.dev', true), ('u2', 'Dos', 'u2@test.dev', true)`,
    );
  });

  it("guarda y lee cartera y preferencias, separadas por usuario", async () => {
    expect(await loadUserData(pool, "u1")).toBeNull();
    await saveUserData(pool, "u1", data);
    expect(await loadUserData(pool, "u1")).toEqual(data);
    expect(await loadUserData(pool, "u2")).toBeNull();
    await saveUserData(pool, "u1", { ...data, holdings: [data.holdings[1]] });
    expect((await loadUserData(pool, "u1"))!.holdings.map((h) => h.id)).toEqual(["h2"]);
  });

  it("guarda dibujos y mantiene las alertas en sincronía", async () => {
    await saveDrawings(pool, "u1", "GGAL", [hline("d1", 5000), hline("d2", 4000, false)]);
    expect(await loadDrawings(pool, "u1", "GGAL")).toHaveLength(2);
    expect(await loadDrawings(pool, "u2", "GGAL")).toEqual([]);
    expect((await listAlerts(pool, "u1")).map((a) => [a.symbol, a.price])).toEqual([["GGAL", 5000]]);

    await pool.query(`update price_alert set triggered_at = now() where drawing_id = 'd1'`);
    await saveDrawings(pool, "u1", "GGAL", [hline("d1", 5000), hline("d3", 6000)]);
    let alerts = await listAlerts(pool, "u1");
    expect(alerts.find((a) => a.drawingId === "d1")!.triggeredAt).not.toBeNull();
    // Mover la línea la vuelve a dejar pendiente.
    await saveDrawings(pool, "u1", "GGAL", [hline("d1", 5100)]);
    alerts = await listAlerts(pool, "u1");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ price: 5100, triggeredAt: null });

    await saveDrawings(pool, "u1", "GGAL", []);
    expect(await listAlerts(pool, "u1")).toEqual([]);
  });

  it("importa lo del invitado solo en cuentas nuevas", async () => {
    const first = await importGuestData(pool, "u1", { data, drawings: { GGAL: [hline("d1", 5000)] } });
    expect(first.imported).toBe(true);
    expect(await loadDrawings(pool, "u1", "GGAL")).toHaveLength(1);
    const second = await importGuestData(pool, "u1", { data: { ...data, holdings: [] }, drawings: {} });
    expect(second.imported).toBe(false);
    expect(second.data.holdings).toHaveLength(2);
  });

  it("borrar la cuenta elimina todos sus datos", async () => {
    await saveUserData(pool, "u1", data);
    await saveDrawings(pool, "u1", "GGAL", [hline("d1", 5000)]);
    await deleteAccount(pool, "u1");
    for (const t of ["user_profile", "holding", "chart_drawing", "price_alert"]) {
      const r = await pool.query(`select count(*)::int as n from ${t} where user_id = 'u1'`);
      expect(r.rows[0].n).toBe(0);
    }
  });
});
