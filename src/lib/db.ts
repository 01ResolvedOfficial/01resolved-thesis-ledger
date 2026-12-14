import net from 'node:net';
import pg from 'pg';

// Node tries each of the database host's addresses for only 250 ms by default. A first connection
// to Neon takes longer, so every attempt timed out (ETIMEDOUT) and the first page after a start
// failed. Give each attempt 2 s.
net.setDefaultAutoSelectFamilyAttemptTimeout(2000);

// Postgres returns numeric as string; theses keep targets as exact strings, so
// leave the parsing to the repository.
const globalForPool = globalThis as unknown as { thesisPool?: pg.Pool };

export function db(): pg.Pool {
  if (!globalForPool.thesisPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is not set');
    // A new connection to the database costs about 2 s, a query on an open one about 0.25 s. Keep
    // idle connections for 5 minutes (pg closes them after 10 s by default) so visits reuse them.
    globalForPool.thesisPool = new pg.Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 5 * 60_000,
      keepAlive: true,
    });
  }
  return globalForPool.thesisPool;
}
