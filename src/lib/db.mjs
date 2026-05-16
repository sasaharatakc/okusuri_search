import pg from "pg";

const { Pool } = pg;
const LOCAL_DEV_DATABASE_URL = process.env.LOCAL_DATABASE_URL || "postgres://postgres:postgres@127.0.0.1:5432/price_monitor";

let pool;

function getDatabaseUrl() {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  if (process.env.NODE_ENV === "production" || process.env.PRICE_MONITOR_LOCAL_DB === "false") {
    return null;
  }

  return LOCAL_DEV_DATABASE_URL;
}

function hasDatabaseConfig() {
  return Boolean(getDatabaseUrl() || process.env.PGHOST || process.env.PGDATABASE);
}

function buildPoolConfig() {
  const connectionString = getDatabaseUrl();
  if (!connectionString) {
    return {};
  }

  const useSsl = process.env.PGSSLMODE === "require" || process.env.DATABASE_SSL === "require";

  return {
    connectionString,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined
  };
}

export function isDatabaseConfigured() {
  return hasDatabaseConfig();
}

export function getPool() {
  if (!hasDatabaseConfig()) {
    return null;
  }

  if (!pool) {
    pool = new Pool(buildPoolConfig());
  }

  return pool;
}

export async function query(text, params = []) {
  const activePool = getPool();

  if (!activePool) {
    const error = new Error("DATABASE_NOT_CONFIGURED");
    error.code = "DATABASE_NOT_CONFIGURED";
    throw error;
  }

  return activePool.query(text, params);
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}

export function isConnectionError(error) {
  const connectionCodes = new Set([
    "DATABASE_NOT_CONFIGURED",
    "ECONNREFUSED",
    "ENOTFOUND",
    "ETIMEDOUT",
    "57P01"
  ]);

  return connectionCodes.has(error?.code) || /connect|database/i.test(error?.message || "");
}
