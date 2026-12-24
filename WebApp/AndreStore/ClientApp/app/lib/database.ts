import { createPool, type Pool } from 'mysql2/promise';

const globalForMySql = globalThis as typeof globalThis & { andresStorePool?: Pool };

function createDatabasePool() {
  const host = process.env.DB_HOST;
  const database = process.env.DB_NAME;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;

  if (!host || !database || !user || password === undefined) {
    throw new Error('Database connection settings are not configured.');
  }

  const port = Number(process.env.DB_PORT ?? '3306');
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be a valid TCP port.');
  }

  return createPool({
    host,
    port,
    database,
    user,
    password,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

export function getDatabasePool() {
  if (!globalForMySql.andresStorePool) {
    globalForMySql.andresStorePool = createDatabasePool();
  }

  return globalForMySql.andresStorePool;
}
