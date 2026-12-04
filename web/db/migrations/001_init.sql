-- Esquema inicial de Atlas.
-- Tablas de cuentas (Better Auth: user, session, account, verification) y
-- datos de cada usuario (perfil, cartera, dibujos y alertas de precio).
-- Si agregás plugins de Better Auth, generá su SQL con `npx auth@latest generate`
-- y sumalo como una migración nueva.

create table if not exists "user" (
  "id" text not null primary key,
  "name" text not null,
  "email" text not null unique,
  "emailVerified" boolean not null,
  "image" text,
  "createdAt" timestamptz default current_timestamp not null,
  "updatedAt" timestamptz default current_timestamp not null
);

create table if not exists "session" (
  "id" text not null primary key,
  "expiresAt" timestamptz not null,
  "token" text not null unique,
  "createdAt" timestamptz default current_timestamp not null,
  "updatedAt" timestamptz not null,
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null references "user" ("id") on delete cascade
);

create table if not exists "account" (
  "id" text not null primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references "user" ("id") on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  "scope" text,
  "password" text,
  "createdAt" timestamptz default current_timestamp not null,
  "updatedAt" timestamptz not null
);

create table if not exists "verification" (
  "id" text not null primary key,
  "identifier" text not null,
  "value" text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz default current_timestamp not null,
  "updatedAt" timestamptz default current_timestamp not null
);

create index if not exists "session_userId_idx" on "session" ("userId");
create index if not exists "account_userId_idx" on "account" ("userId");
create index if not exists "verification_identifier_idx" on "verification" ("identifier");

-- Preferencias de cada usuario.
create table if not exists user_profile (
  user_id text primary key references "user" ("id") on delete cascade,
  level text not null default 'principiante'
    check (level in ('principiante', 'intermedio', 'experto')),
  onboarded boolean not null default false,
  watchlist jsonb not null default '[]'::jsonb,
  fx double precision not null default 1185 check (fx > 0),
  updated_at timestamptz not null default now()
);

-- Posiciones de la cartera.
create table if not exists holding (
  user_id text not null references "user" ("id") on delete cascade,
  id text not null,
  symbol text not null,
  quantity double precision not null check (quantity > 0),
  avg_price double precision not null check (avg_price >= 0),
  bought_on date,
  position integer not null default 0,
  primary key (user_id, id)
);

-- Dibujos del gráfico, uno por usuario y activo.
create table if not exists chart_drawing (
  user_id text not null references "user" ("id") on delete cascade,
  symbol text not null,
  drawings jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, symbol)
);

-- Alertas de precio (líneas horizontales marcadas con "Seguir este precio").
-- Se derivan de chart_drawing al guardar, para poder avisar desde el servidor.
create table if not exists price_alert (
  user_id text not null references "user" ("id") on delete cascade,
  drawing_id text not null,
  symbol text not null,
  price double precision not null,
  created_at timestamptz not null default now(),
  triggered_at timestamptz,
  primary key (user_id, drawing_id)
);
create index if not exists price_alert_symbol_idx on price_alert (symbol) where triggered_at is null;
