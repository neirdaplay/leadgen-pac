import { getDatabase } from '@netlify/database';
import { drizzle } from 'drizzle-orm/netlify-db';
import * as schema from './schema.ts';

function create() {
  // NETLIFY_DB_URL est fourni par Netlify (et par `netlify dev` en local).
  return drizzle({ client: getDatabase(), schema });
}

export type DB = ReturnType<typeof create>;

let instance: DB | undefined;

export function db(): DB {
  instance ??= create();
  return instance;
}
