// Aplica las migraciones SQL de db/migrations en orden, una sola vez cada una.
// Uso: DATABASE_URL=postgres://... npm run db:migrate
// Con --vercel-production solo corre en el build de producción de Vercel (VERCEL_ENV=production)
// y si hay DATABASE_URL; en cualquier otro build no hace nada.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (process.argv.includes("--vercel-production") && (process.env.VERCEL_ENV !== "production" || !url)) {
  process.exit(0);
}
if (!url) {
  console.error("Falta DATABASE_URL.");
  process.exit(1);
}

const dir = join(import.meta.dirname, "..", "db", "migrations");
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((r) => r.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = await readFile(join(dir, f), "utf8");
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("insert into schema_migrations (name) values ($1)", [f]);
      await client.query("commit");
      console.log(`✓ ${f}`);
    } catch (e) {
      await client.query("rollback");
      throw e;
    }
  }
  console.log("Base al día.");
} finally {
  await client.end();
}
