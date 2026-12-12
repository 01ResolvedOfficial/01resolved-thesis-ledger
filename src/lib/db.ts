import pg from 'pg';

// Postgres returns numeric as string; theses keep targets as exact strings, so
// leave the parsing to the repository.
const globalForPool = globalThis as unknown as { thesisPool?: pg.Pool };

export function db(): pg.Pool {
  if (!globalForPool.thesisPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is not set');
    globalForPool.thesisPool = new pg.Pool({ connectionString, max: 5 });
  }
  return globalForPool.thesisPool;
}
