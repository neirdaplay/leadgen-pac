import { defineConfig } from 'drizzle-kit';

// Les migrations sont générées dans le dossier lu par Netlify Database,
// qui les applique automatiquement à chaque déploiement.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/db/schema.ts',
  out: 'netlify/database/migrations',
  dbCredentials: {
    url: process.env.NETLIFY_DB_URL ?? '',
  },
});
