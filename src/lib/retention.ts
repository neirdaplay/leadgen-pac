import { and, eq, inArray, isNull, lt } from 'drizzle-orm';
import { site } from '../config/site.ts';
import type { DB } from './db/client.ts';
import { consents, events, leadEvents, leads, rateHits, sessions, settings } from './db/schema.ts';

/** Durée de conservation (années après le dernier contact) : réglage admin, sinon CONFIG. */
export async function retentionYears(db: DB): Promise<number> {
  const [row] = await db.select().from(settings).where(eq(settings.key, 'conservation_annees')).limit(1);
  const v = typeof row?.value === 'number' ? row.value : site.conservation_annees;
  return Math.min(Math.max(v, 1), 10);
}

/**
 * Purge planifiée (chaque nuit) :
 * - leads dont le dernier contact dépasse la durée de conservation → anonymisés, preuves supprimées ;
 * - limites de débit (empreintes d'IP) de plus de 24 h → supprimées ;
 * - statistiques d'audience de plus de 25 mois → supprimées.
 */
export async function runRetention(db: DB, now = new Date()) {
  const years = await retentionYears(db);
  const limit = new Date(now);
  limit.setFullYear(limit.getFullYear() - years);
  const nowIso = now.toISOString();

  const expired = await db
    .select({ id: leads.id })
    .from(leads)
    .where(and(isNull(leads.anonymiseLe), lt(leads.dernierContactAt, limit.toISOString())));
  const ids = expired.map((e) => e.id);
  if (ids.length > 0) {
    await db.transaction(async (tx) => {
      await tx
        .update(leads)
        .set({
          prenom: null,
          nom: null,
          telephone: null,
          email: null,
          commune: null,
          notes: null,
          gclid: null,
          gbraid: null,
          wbraid: null,
          referrer: null,
          sessionId: null,
          retraitTokenHash: null,
          anonymiseLe: nowIso,
          updatedAt: nowIso,
        })
        .where(inArray(leads.id, ids));
      await tx.delete(consents).where(inArray(consents.leadId, ids));
      await tx.insert(leadEvents).values(ids.map((leadId) => ({ leadId, ts: nowIso, type: 'anonymisation', detail: { annees: years } })));
    });
  }

  const dayAgo = new Date(now.getTime() - 86_400_000).toISOString();
  await db.delete(rateHits).where(lt(rateHits.ts, dayAgo));

  const stats = new Date(now);
  stats.setMonth(stats.getMonth() - 25);
  await db.delete(events).where(lt(events.ts, stats.toISOString()));
  await db.delete(sessions).where(lt(sessions.startedAt, stats.toISOString()));

  return { anonymises: ids.length, annees: years, at: nowIso };
}
