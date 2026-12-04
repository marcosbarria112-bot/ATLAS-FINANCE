import "server-only";
import { Pool } from "pg";

// Un solo pool por instancia de función (Vercel Fluid Compute reutiliza instancias).
const g = globalThis as unknown as { __atlasPool?: Pool };

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL");
  g.__atlasPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 10_000 });
  return g.__atlasPool;
}
