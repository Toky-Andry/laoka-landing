import { Pool } from 'pg';

// Un seul pool par processus serveur : en dev, Next recharge les modules à chaque édition.
const cache = globalThis as unknown as { laokaPool?: Pool };

export function getPool(): Pool {
  if (!cache.laokaPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL absent : voir .env.example');
    cache.laokaPool = new Pool({ connectionString, max: 5 });
  }
  return cache.laokaPool;
}