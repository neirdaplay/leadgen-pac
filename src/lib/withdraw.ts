import { and, eq, isNull } from 'drizzle-orm';
import type { DB } from './db/client.ts';
import { consents, leadEvents, leads } from './db/schema.ts';
import { safeEqual, sha256 } from './crypto.ts';

/** Vérifie le jeton du lien de retrait reçu par email. */
export async function checkRetraitToken(db: DB, leadId: string, token: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/.test(leadId) || !token) return false;
  const [l] = await db.select({ h: leads.retraitTokenHash }).from(leads).where(eq(leads.id, leadId)).limit(1);
  return !!l?.h && safeEqual(l.h, sha256(token));
}

/** Retrait du consentement : le lead passe en « opposition » et la preuve est datée du retrait. */
export async function withdrawConsent(db: DB, leadId: string, par: 'prospect' | 'admin', auteur?: string): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction(async (tx) => {
    await tx.update(leads).set({ statut: 'opposition', updatedAt: now }).where(eq(leads.id, leadId));
    await tx
      .update(consents)
      .set({ retireLe: now })
      .where(and(eq(consents.leadId, leadId), isNull(consents.retireLe)));
    await tx.insert(leadEvents).values({ leadId, ts: now, type: 'retrait', detail: { par, ...(auteur ? { auteur } : {}) } });
  });
}
