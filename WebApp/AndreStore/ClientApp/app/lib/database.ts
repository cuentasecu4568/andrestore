import { Pool } from 'pg';

const globalForPostgres = globalThis as typeof globalThis & { andresStorePool?: Pool };

function createDatabasePool() {
  const connectionString = process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error('POSTGRES_URL is not configured.');
  }

  return new Pool({
    connectionString,
    max: 2,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
  });
}

export function getDatabasePool() {
  if (!globalForPostgres.andresStorePool) {
    globalForPostgres.andresStorePool = createDatabasePool();
  }

  return globalForPostgres.andresStorePool;
}
