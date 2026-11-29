import type { Config } from '@netlify/functions';
import { db } from '../../src/lib/db/client.ts';
import { runRetention } from '../../src/lib/retention.ts';

/** Tâche planifiée : purge / anonymisation selon la durée de conservation. */
export default async () => {
  const r = await runRetention(db());
  console.log('[purge]', JSON.stringify(r));
};

export const config: Config = {
  schedule: '17 3 * * *',
};
