-- Suscripciones Premium cobradas con Mercado Pago (una fila por preapproval).
-- El estado se actualiza desde el webhook y al reconciliar con Mercado Pago.
create table if not exists subscription (
  preapproval_id text primary key,
  user_id text not null references "user" ("id") on delete cascade,
  external_reference text not null unique,
  offer_id text not null check (offer_id in ('premium-mensual', 'premium-anual')),
  status text not null check (status in ('pending', 'authorized', 'paused', 'canceled')),
  payer_email text not null,
  init_point text,
  next_payment_date timestamptz,
  paid_through timestamptz,
  cancel_code text,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists subscription_user_idx on subscription (user_id, created_at desc);
