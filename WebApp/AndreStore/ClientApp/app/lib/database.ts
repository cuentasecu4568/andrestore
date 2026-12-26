import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';

const globalForPostgres = globalThis as typeof globalThis & { andresStorePool?: Pool };
const supabaseRootCa = readFileSync(join(process.cwd(), 'app/lib/supabase-root-ca.crt'), 'utf8');

function createDatabasePool() {
  const connectionString = process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error('POSTGRES_URL is not configured.');
  }

  const parsedConnectionString = new URL(connectionString);
  for (const parameter of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey']) {
    parsedConnectionString.searchParams.delete(parameter);
  }

  return new Pool({
    connectionString: parsedConnectionString.toString(),
    ssl: { ca: supabaseRootCa, rejectUnauthorized: true },
    max: 1,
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
