import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';

// Applique db/migrations/*.sql dans l’ordre des noms.
// Usage : node --env-file=.env scripts/db-migrate.mjs
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db', 'migrations');
const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();

const connect = () =>
  new Promise((resolve, reject) => {
    const client = new Client({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 15000,
    });
    client.once('error', reject);
    client.connect().then(() => resolve(client), reject);
  });

// Une base fraîche peut refuser la connexion quelques secondes : on retente une fois.
let client;
for (let attempt = 1; attempt <= 2; attempt++) {
  try {
    client = await connect();
    break;
  } catch (error) {
    if (attempt === 2) throw error;
    await new Promise((r) => setTimeout(r, 3000));
  }
}

try {
  for (const file of files) {
    await client.query(await readFile(path.join(dir, file), 'utf8'));
    console.log('applied ' + file);
  }
  console.log('migrations done (' + files.length + ')');
} finally {
  await client.end();
}