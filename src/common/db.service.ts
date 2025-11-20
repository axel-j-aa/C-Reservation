import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';

function buildPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');

  // Detecta SSL por env o por query param
  const envSsl =
    String(process.env.PG_SSL || process.env.DATABASE_SSL || '').toLowerCase() === 'true';
  const urlWantsSsl = /\bsslmode=require\b/i.test(url);

  const useSSL = envSsl || urlWantsSsl;

  return new Pool({
    connectionString: url,
    ssl: useSSL ? { rejectUnauthorized: false } : undefined,
    keepAlive: true,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 30000,
    max: 10,
  });
}

@Injectable()
export class DbService implements OnModuleInit, OnModuleDestroy {
  pool: Pool;

  constructor() {
    this.pool = buildPool();
  }

  // Reintenta conexión (si DB tarda en estar lista o hay handshake TLS)
  private async waitForDb(maxAttempts = 10, delayMs = 1000) {
    let lastErr: unknown;
    for (let i = 1; i <= maxAttempts; i++) {
      try {
        const client: PoolClient = await this.pool.connect();
        client.release();
        return; // ok
      } catch (err) {
        lastErr = err;
        const msg = (err as any)?.message || err;
        console.warn(`[DB] intento ${i}/${maxAttempts} falló: ${msg}`);
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
    throw lastErr;
  }

  async onModuleInit() {
    await this.waitForDb();
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  query(text: string, params?: any[]) {
    return this.pool.query(text, params);
  }
}
