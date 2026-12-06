import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

function positiveInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlDb?: NodePgDatabase;
  __arenaNextJsPostgresqlPoolErrorHandler?: boolean;
};

/**
 * Lazily creates and caches the PostgreSQL connection pool only when a real
 * database operation is executed in non-demo mode.
 */
export function getPool(): Pool {
  if (process.env.DEMO_MODE === "true") {
    throw new Error("Database access is disabled when DEMO_MODE=true");
  }

  if (globalForDb.__arenaNextJsPostgresqlPool) {
    return globalForDb.__arenaNextJsPostgresqlPool;
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required (see .env.example)");
  }

  const poolConfig = {
    connectionString: databaseUrl,
    max: positiveInt("DB_POOL_MAX", 10),
    idleTimeoutMillis: positiveInt("DB_IDLE_TIMEOUT_MS", 30_000),
    connectionTimeoutMillis: positiveInt("DB_CONNECTION_TIMEOUT_MS", 5_000),
    ...(process.env.DB_SSL === "true"
      ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false" } }
      : {}),
  };

  const created = new Pool(poolConfig);

  if (!globalForDb.__arenaNextJsPostgresqlPoolErrorHandler) {
    created.on("error", (err) => {
      console.error("[db] idle client error", err);
    });
    globalForDb.__arenaNextJsPostgresqlPoolErrorHandler = true;
  }

  globalForDb.__arenaNextJsPostgresqlPool = created;
  return created;
}

export function getDb(): NodePgDatabase {
  if (globalForDb.__arenaNextJsPostgresqlDb) {
    return globalForDb.__arenaNextJsPostgresqlDb;
  }
  const instance = drizzle(getPool());
  globalForDb.__arenaNextJsPostgresqlDb = instance;
  return instance;
}

function lazyProxy<T extends object>(resolve: () => T): T {
  return new Proxy({} as T, {
    get(_target, prop) {
      const target = resolve();
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
    has(_target, prop) {
      return prop in resolve();
    },
    ownKeys() {
      return Reflect.ownKeys(resolve());
    },
    getOwnPropertyDescriptor(_target, prop) {
      return Reflect.getOwnPropertyDescriptor(resolve(), prop);
    },
  });
}

export const pool: Pool = lazyProxy(getPool);
export const db: NodePgDatabase = lazyProxy(getDb);
