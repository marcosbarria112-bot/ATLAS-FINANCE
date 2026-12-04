// SubscriptionStore sobre Postgres (tabla `subscription`, migración 002).
// Recibe el pool por parámetro para poder probarlo contra una base de test.

import type { Pool } from "pg";
import type { SubscriptionRecord } from "./entitlement";
import type { SubscriptionStore } from "./store";

interface Row {
  preapproval_id: string;
  user_id: string;
  external_reference: string;
  offer_id: SubscriptionRecord["offerId"];
  status: SubscriptionRecord["status"];
  payer_email: string;
  init_point: string | null;
  next_payment_date: Date | null;
  paid_through: Date | null;
  cancel_code: string | null;
  canceled_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

const iso = (d: Date | null) => (d ? new Date(d).toISOString() : undefined);

function fromRow(r: Row): SubscriptionRecord {
  return {
    preapprovalId: r.preapproval_id,
    userId: r.user_id,
    externalReference: r.external_reference,
    offerId: r.offer_id,
    status: r.status,
    payerEmail: r.payer_email,
    initPoint: r.init_point ?? undefined,
    nextPaymentDate: iso(r.next_payment_date),
    paidThrough: iso(r.paid_through),
    cancelCode: r.cancel_code ?? undefined,
    canceledAt: iso(r.canceled_at),
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at)!,
  };
}

export function createPgStore(getPool: () => Pool | Promise<Pool>): SubscriptionStore {
  return {
    async getByUser(userId) {
      const pool = await getPool();
      const r = await pool.query<Row>("select * from subscription where user_id = $1 order by created_at desc limit 1", [userId]);
      return r.rows[0] ? fromRow(r.rows[0]) : null;
    },
    async getByPreapprovalId(id) {
      const pool = await getPool();
      const r = await pool.query<Row>("select * from subscription where preapproval_id = $1", [id]);
      return r.rows[0] ? fromRow(r.rows[0]) : null;
    },
    async findLiveByEmail(email) {
      const pool = await getPool();
      const r = await pool.query<Row>(
        `select s.* from subscription s join "user" u on u.id = s.user_id
         where (lower(s.payer_email) = lower($1) or lower(u.email) = lower($1)) and s.status in ('authorized', 'paused')`,
        [email.trim()],
      );
      return r.rows.map(fromRow);
    },
    async save(s) {
      const pool = await getPool();
      // user_id y created_at no cambian una vez creada la fila.
      await pool.query(
        `insert into subscription (preapproval_id, user_id, external_reference, offer_id, status, payer_email, init_point,
           next_payment_date, paid_through, cancel_code, canceled_at, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         on conflict (preapproval_id) do update set
           status = excluded.status, payer_email = excluded.payer_email, init_point = excluded.init_point,
           next_payment_date = excluded.next_payment_date, paid_through = excluded.paid_through,
           cancel_code = excluded.cancel_code, canceled_at = excluded.canceled_at, updated_at = excluded.updated_at`,
        [
          s.preapprovalId, s.userId, s.externalReference, s.offerId, s.status, s.payerEmail, s.initPoint ?? null,
          s.nextPaymentDate ?? null, s.paidThrough ?? null, s.cancelCode ?? null, s.canceledAt ?? null, s.createdAt, s.updatedAt,
        ],
      );
    },
  };
}
