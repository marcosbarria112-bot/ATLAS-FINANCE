// Acceso a los datos de cada usuario en Postgres. Toda consulta filtra por user_id,
// que viene siempre de la sesión del servidor, nunca del navegador.
// Recibe el pool por parámetro para poder probarlo contra una base de test.

import type { Pool, PoolClient } from "pg";
import type { Holding } from "../portfolio";
import { alertsFrom, type Drawing, type ImportPayload, type UserData } from "../userdata";

async function tx<T>(pool: Pool, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const out = await fn(c);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}

/** Datos guardados del usuario, o null si todavía no guardó nada (cuenta nueva). */
export async function loadUserData(pool: Pool, userId: string): Promise<UserData | null> {
  const p = await pool.query<{ level: UserData["level"]; onboarded: boolean; watchlist: string[]; fx: number }>(
    "select level, onboarded, watchlist, fx from user_profile where user_id = $1",
    [userId],
  );
  if (!p.rowCount) return null;
  const h = await pool.query<{ id: string; symbol: string; quantity: number; avg_price: number; bought_on: string | null }>(
    "select id, symbol, quantity, avg_price, to_char(bought_on, 'YYYY-MM-DD') as bought_on from holding where user_id = $1 order by position, id",
    [userId],
  );
  const holdings: Holding[] = h.rows.map((r) => ({
    id: r.id,
    symbol: r.symbol,
    quantity: r.quantity,
    avgPrice: r.avg_price,
    date: r.bought_on ?? "",
  }));
  const { level, onboarded, watchlist, fx } = p.rows[0];
  return { level, onboarded, watchlist, fx, holdings };
}

async function writeUserData(c: PoolClient, userId: string, d: UserData) {
  await c.query(
    `insert into user_profile (user_id, level, onboarded, watchlist, fx, updated_at)
     values ($1, $2, $3, $4::jsonb, $5, now())
     on conflict (user_id) do update set level = excluded.level, onboarded = excluded.onboarded,
       watchlist = excluded.watchlist, fx = excluded.fx, updated_at = now()`,
    [userId, d.level, d.onboarded, JSON.stringify(d.watchlist), d.fx],
  );
  await c.query("delete from holding where user_id = $1", [userId]);
  if (d.holdings.length) {
    await c.query(
      `insert into holding (user_id, id, symbol, quantity, avg_price, bought_on, position)
       select $1, x.id, x.symbol, x.quantity, x.avg_price, nullif(x.bought_on, '')::date, x.position
       from unnest($2::text[], $3::text[], $4::float8[], $5::float8[], $6::text[], $7::int[])
         as x(id, symbol, quantity, avg_price, bought_on, position)`,
      [
        userId,
        d.holdings.map((h) => h.id),
        d.holdings.map((h) => h.symbol),
        d.holdings.map((h) => h.quantity),
        d.holdings.map((h) => h.avgPrice),
        d.holdings.map((h) => h.date),
        d.holdings.map((_, i) => i),
      ],
    );
  }
}

/** Reemplaza preferencias y cartera del usuario de una sola vez. */
export function saveUserData(pool: Pool, userId: string, d: UserData): Promise<void> {
  return tx(pool, (c) => writeUserData(c, userId, d));
}

export async function loadDrawings(pool: Pool, userId: string, symbol: string): Promise<Drawing[]> {
  const r = await pool.query<{ drawings: Drawing[] }>(
    "select drawings from chart_drawing where user_id = $1 and symbol = $2",
    [userId, symbol],
  );
  return r.rows[0]?.drawings ?? [];
}

async function writeDrawings(c: PoolClient, userId: string, symbol: string, drawings: Drawing[]) {
  if (drawings.length) {
    await c.query(
      `insert into chart_drawing (user_id, symbol, drawings, updated_at) values ($1, $2, $3::jsonb, now())
       on conflict (user_id, symbol) do update set drawings = excluded.drawings, updated_at = now()`,
      [userId, symbol, JSON.stringify(drawings)],
    );
  } else {
    await c.query("delete from chart_drawing where user_id = $1 and symbol = $2", [userId, symbol]);
  }
  // Alertas: se conservan las existentes (y su fecha), se actualiza el precio si la línea se movió
  // (vuelve a quedar pendiente) y se borran las que ya no están.
  const alerts = alertsFrom(drawings);
  await c.query(
    "delete from price_alert where user_id = $1 and symbol = $2 and not (drawing_id = any($3::text[]))",
    [userId, symbol, alerts.map((a) => a.drawingId)],
  );
  for (const a of alerts) {
    await c.query(
      `insert into price_alert (user_id, drawing_id, symbol, price) values ($1, $2, $3, $4)
       on conflict (user_id, drawing_id) do update set symbol = excluded.symbol, price = excluded.price,
         triggered_at = case when price_alert.price = excluded.price then price_alert.triggered_at end`,
      [userId, a.drawingId, symbol, a.price],
    );
  }
}

export function saveDrawings(pool: Pool, userId: string, symbol: string, drawings: Drawing[]): Promise<void> {
  return tx(pool, (c) => writeDrawings(c, userId, symbol, drawings));
}

export interface PriceAlert { drawingId: string; symbol: string; price: number; createdAt: string; triggeredAt: string | null }

export async function listAlerts(pool: Pool, userId: string): Promise<PriceAlert[]> {
  const r = await pool.query<{ drawing_id: string; symbol: string; price: number; created_at: Date; triggered_at: Date | null }>(
    "select drawing_id, symbol, price, created_at, triggered_at from price_alert where user_id = $1 order by symbol, price",
    [userId],
  );
  return r.rows.map((x) => ({
    drawingId: x.drawing_id,
    symbol: x.symbol,
    price: x.price,
    createdAt: x.created_at.toISOString(),
    triggeredAt: x.triggered_at?.toISOString() ?? null,
  }));
}

/**
 * Primer ingreso: sube lo que el usuario armó como invitado. Solo aplica si la cuenta
 * no tiene datos todavía, así un segundo dispositivo no pisa la cartera ya guardada.
 * Devuelve los datos que quedan en la cuenta.
 */
export function importGuestData(pool: Pool, userId: string, payload: ImportPayload): Promise<{ imported: boolean; data: UserData }> {
  return tx(pool, async (c) => {
    // Bloquea al usuario para que dos pestañas no importen a la vez.
    await c.query('select 1 from "user" where id = $1 for update', [userId]);
    const exists = await c.query("select 1 from user_profile where user_id = $1", [userId]);
    if (exists.rowCount) return { imported: false, data: (await loadUserDataWith(c, userId))! };
    await writeUserData(c, userId, payload.data);
    for (const [symbol, list] of Object.entries(payload.drawings)) await writeDrawings(c, userId, symbol, list);
    return { imported: true, data: payload.data };
  });
}

function loadUserDataWith(c: PoolClient, userId: string) {
  return loadUserData(c as unknown as Pool, userId);
}

/** Borra todos los datos del usuario y su cuenta (derecho de supresión). */
export async function deleteAccount(pool: Pool, userId: string): Promise<void> {
  await pool.query('delete from "user" where id = $1', [userId]);
}
