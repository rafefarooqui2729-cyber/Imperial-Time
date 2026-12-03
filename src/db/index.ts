import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required (see .env.example)");
}

function positiveInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

const poolConfig = {
  connectionString: databaseUrl,
  max: positiveInt("DB_POOL_MAX", 10),
  idleTimeoutMillis: positiveInt("DB_IDLE_TIMEOUT_MS", 30_000),
  connectionTimeoutMillis: positiveInt("DB_CONNECTION_TIMEOUT_MS", 5_000),
  options: `-c statement_timeout=${positiveInt("DB_STATEMENT_TIMEOUT_MS", 30_000)}`,
  ...(process.env.DB_SSL === "true"
    ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false" } }
    : {}),
};

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlPoolErrorHandler?: boolean;
};

export const pool = globalForDb.__arenaNextJsPostgresqlPool ?? new Pool(poolConfig);

if (!globalForDb.__arenaNextJsPostgresqlPoolErrorHandler) {
  pool.on("error", (err) => {
    console.error("[db] idle client error", err);
  });
  globalForDb.__arenaNextJsPostgresqlPoolErrorHandler = true;
}

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
