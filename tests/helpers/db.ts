import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

/** URL d'une base PostgreSQL de test (jetable : elle est vidée à chaque lancement). */
export const TEST_DB_URL = process.env['TEST_DATABASE_URL'];

const MIGRATIONS = join(import.meta.dirname, '../../netlify/database/migrations');

/** Vide la base et rejoue toutes les migrations, dans l'ordre (comme Netlify au déploiement). */
export async function resetDatabase(url: string): Promise<void> {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('drop schema if exists public cascade; create schema public;');
    const dirs = readdirSync(MIGRATIONS, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
    for (const d of dirs) {
      const file = join(MIGRATIONS, d, 'migration.sql');
      if (existsSync(file)) await client.query(readFileSync(file, 'utf8'));
    }
  } finally {
    await client.end();
  }
}
