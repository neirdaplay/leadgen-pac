import type { APIRoute } from 'astro';
import { sql } from 'drizzle-orm';
import { db } from '../../lib/db/client.ts';
import { env } from '../../lib/env.ts';

export const prerender = false;

/**
 * Diagnostic de la mise en ligne : dit seulement si chaque élément est en place (oui / non),
 * jamais la valeur d'un secret. À ouvrir dans le navigateur : /api/sante
 */
export const GET: APIRoute = async () => {
  let base: string;
  try {
    await db().execute(sql`select 1 from leads limit 1`);
    base = 'ok';
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    base = /does not exist|n'existe pas/i.test(m)
      ? 'tables absentes : les migrations ne sont pas appliquées'
      : /NETLIFY_DB_URL|connection string|getDatabase/i.test(m)
        ? 'aucune base : activer Netlify Database sur le projet'
        : 'base injoignable';
    console.error('[sante] base', e);
  }

  const salt = env('IP_HASH_SALT');
  const etat = {
    base_de_donnees: base,
    IP_HASH_SALT: salt && salt.length >= 16 ? 'ok' : 'MANQUANT (obligatoire : les demandes ne peuvent pas être enregistrées)',
    telegram: env('TELEGRAM_BOT_TOKEN') && env('TELEGRAM_CHAT_ID') ? 'ok' : 'non configuré',
    email: env('EMAIL_PROVIDER') && env('EMAIL_FROM') ? 'ok' : 'non configuré',
    email_alerte: env('ALERT_EMAIL') ? 'ok' : 'non configuré',
  };
  const pret = base === 'ok' && etat.IP_HASH_SALT === 'ok';
  return new Response(JSON.stringify({ pret_a_recevoir_des_demandes: pret, ...etat }, null, 2), {
    status: pret ? 200 : 503,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
};
