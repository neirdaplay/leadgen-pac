import { and, count, desc, eq, gt, ne, sql } from 'drizzle-orm';
import type { FormFlow } from '../forms/types.ts';
import { site } from '../config/site.ts';
import { majuscule, marque, quiRappelle } from './config.ts';
import { consentText } from './consent.ts';
import { hashIp, newToken, sha256 } from './crypto.ts';
import type { DB } from './db/client.ts';
import { consents, landingsVersions, leadEvents, leads, rateHits } from './db/schema.ts';
import { env, siteUrl } from './env.ts';
import type { LeadInput } from './lead-validation.ts';
import { sendEmail } from './notify/email.ts';
import { sendTelegram } from './notify/telegram.ts';
import { formatPhoneFR } from './phone.ts';
import { scoreLead, type Score } from './score.ts';
import { inZone } from './zone.ts';

export const RATE_LIMIT = { max: 5, minutes: 10 };
export const MIN_FILL_MS = 6000;
export const DUPLICATE_DAYS = 30;

export interface RequestMeta {
  ip: string;
  userAgent: string | null;
  now?: Date;
}

export type SubmitResult =
  | { kind: 'created' | 'merged'; leadId: string; score: Score; retraitToken: string }
  | { kind: 'ignored' }
  | { kind: 'rate_limited' }
  | { kind: 'consent_mismatch' };

/** Libellé lisible d'une réponse (« 120_160 » → « 120 à 160 m² »). */
export function answerLabel(flow: FormFlow, id: string, value: string | undefined): string {
  if (!value) return '';
  for (const s of flow.steps) {
    if (s.type === 'choice' && s.id === id) return s.options.find((o) => o.value === value)?.label ?? value;
    if (s.type === 'optional') {
      const f = s.fields.find((x) => x.id === id);
      if (f) return f.options.find((o) => o.value === value)?.label ?? value;
    }
    if (s.type === 'contact' && id === 'creneau') return s.creneaux.find((o) => o.value === value)?.label ?? value;
  }
  return value;
}

/**
 * Enregistre une demande. Anti-spam (piège, durée minimale, débit), contrôle de la version du
 * consentement, score, fusion des doublons (même téléphone sous 30 jours) et preuve de consentement.
 */
export async function submitLead(db: DB, flow: FormFlow, input: LeadInput, meta: RequestMeta): Promise<SubmitResult> {
  const now = meta.now ?? new Date();

  // Robots : on répond « OK » sans rien enregistrer, pour ne pas leur indiquer le filtre.
  if (input.honeypot) return { kind: 'ignored' };
  if (!input.startedAt || now.getTime() - input.startedAt < MIN_FILL_MS) return { kind: 'ignored' };

  const ipHash = hashIp(meta.ip);
  const since = new Date(now.getTime() - RATE_LIMIT.minutes * 60_000).toISOString();
  const [hits] = await db
    .select({ n: count() })
    .from(rateHits)
    .where(and(eq(rateHits.ipHash, ipHash), gt(rateHits.ts, since)));
  await db.insert(rateHits).values({ ipHash, ts: now.toISOString() });
  if ((hits?.n ?? 0) >= RATE_LIMIT.max) return { kind: 'rate_limited' };

  // Le texte stocké est celui que le serveur sait avoir affiché (même version), jamais un texte envoyé par le navigateur.
  const consent = consentText(flow);
  if (input.consentVersion !== consent.version) return { kind: 'consent_mismatch' };

  const cp = input.answers['code_postal'] ?? '';
  const horsZone = !inZone(cp);
  const score = scoreLead({
    logement: input.answers['logement'],
    chauffage: input.answers['chauffage'],
    emetteurs: input.answers['emetteurs'],
    surface: input.answers['surface'],
    horsZone,
  });

  const token = newToken();
  const nowIso = now.toISOString();
  const dupSince = new Date(now.getTime() - DUPLICATE_DAYS * 86_400_000).toISOString();
  const t = input.tracking;

  const result = await db.transaction(async (tx) => {
    await tx
      .insert(landingsVersions)
      .values({ slug: input.landingSlug, version: input.landingVersion, contentHash: input.landingVersion })
      .onConflictDoNothing();

    const [existing] = await tx
      .select({ id: leads.id })
      .from(leads)
      .where(
        and(
          eq(leads.telephone, input.telephone),
          gt(leads.derniereDemandeAt, dupSince),
          ne(leads.statut, 'opposition'),
          sql`${leads.anonymiseLe} is null`,
        ),
      )
      .orderBy(desc(leads.derniereDemandeAt))
      .limit(1);

    const fields = {
      niche: flow.niche,
      formFlow: flow.id,
      landingSlug: input.landingSlug,
      variant: input.variant,
      answers: input.answers,
      score,
      horsZone,
      prenom: input.prenom,
      nom: input.nom,
      telephone: input.telephone,
      email: input.email,
      codePostal: cp,
      commune: input.commune,
      creneau: input.creneau,
      retraitTokenHash: sha256(token),
      updatedAt: nowIso,
      derniereDemandeAt: nowIso,
    };

    let leadId: string;
    let kind: 'created' | 'merged';
    if (existing) {
      kind = 'merged';
      leadId = existing.id;
      await tx
        .update(leads)
        .set({ ...fields, nbDemandes: sql`${leads.nbDemandes} + 1` })
        .where(eq(leads.id, leadId));
      await tx.insert(leadEvents).values({
        leadId,
        ts: nowIso,
        type: 'relance',
        detail: { landing: input.landingSlug, score, answers: input.answers },
      });
    } else {
      kind = 'created';
      const [row] = await tx
        .insert(leads)
        .values({
          ...fields,
          createdAt: nowIso,
          dernierContactAt: nowIso,
          gclid: t.gclid,
          gbraid: t.gbraid,
          wbraid: t.wbraid,
          utmSource: t.utmSource,
          utmMedium: t.utmMedium,
          utmCampaign: t.utmCampaign,
          utmContent: t.utmContent,
          utmTerm: t.utmTerm,
          mt: t.mt,
          loc: t.loc,
          dev: t.dev,
          referrer: t.referrer,
          sessionId: t.sessionId,
        })
        .returning();
      leadId = row!.id;
      await tx.insert(leadEvents).values({ leadId, ts: nowIso, type: 'creation', detail: { score } });
    }

    await tx.insert(consents).values({
      leadId,
      texte: consent.texte,
      version: consent.version,
      ts: nowIso,
      pageUrl: input.pageUrl,
      landingVersion: input.landingVersion,
      ipHash,
      userAgent: meta.userAgent?.slice(0, 500) ?? null,
      steps: input.steps,
    });
    return { kind, leadId };
  });

  return { ...result, score, retraitToken: token };
}

/** « +33612345678 » → « 06 12 •• •• 78 » : le numéro complet reste dans l'admin. */
export function maskPhone(e164: string): string {
  const n = formatPhoneFR(e164);
  const parts = n.split(' ');
  if (parts.length !== 5) return n.slice(0, 4) + '…';
  return `${parts[0]} ${parts[1]} •• •• ${parts[4]}`;
}

export function telegramMessage(
  flow: FormFlow,
  input: LeadInput,
  r: { kind: 'created' | 'merged'; leadId: string; score: Score },
  landingNom: string,
): string {
  const icon = r.kind === 'merged' ? '🔁 Relance' : r.score === 'A' ? '🔥' : r.score === 'B' ? '👍' : '🧊';
  const a = input.answers;
  const horsZone = !inZone(a['code_postal'] ?? '');
  const parts = [
    `${icon} Lead ${r.score}`,
    landingNom,
    input.commune ?? a['code_postal'] ?? '',
    horsZone ? 'HORS ZONE' : '',
    answerLabel(flow, 'chauffage', a['chauffage']).toLowerCase(),
    answerLabel(flow, 'surface', a['surface']),
    maskPhone(input.telephone),
    `créneau ${answerLabel(flow, 'creneau', input.creneau).toLowerCase()}`,
  ].filter(Boolean);
  return `${parts.join(' · ')}\n${siteUrl()}/admin/leads/${r.leadId}`;
}

/** Notifications après l'enregistrement : Telegram, email d'alerte, email de confirmation au prospect. */
export async function notifyLead(
  flow: FormFlow,
  input: LeadInput,
  r: { kind: 'created' | 'merged'; leadId: string; score: Score; retraitToken: string },
  landingNom: string,
): Promise<void> {
  const tasks: Promise<unknown>[] = [sendTelegram(telegramMessage(flow, input, r, landingNom))];

  const alerte = env('ALERT_EMAIL') ?? site.notifications.email_alerte;
  if (alerte) {
    const a = input.answers;
    const lignes = flow.steps
      .flatMap((s) => (s.type === 'choice' ? [s.id] : s.type === 'optional' ? s.fields.map((f) => f.id) : []))
      .map((id) => `${id} : ${answerLabel(flow, id, a[id]) || '—'}`);
    tasks.push(
      sendEmail({
        to: alerte,
        subject: `${r.kind === 'merged' ? 'Relance' : 'Nouveau lead'} ${r.score} · ${landingNom} · ${input.commune ?? a['code_postal']}`,
        text: [
          `${input.prenom} ${input.nom} · ${formatPhoneFR(input.telephone)} · ${input.email ?? 'pas d’email'}`,
          `Code postal : ${a['code_postal']} ${input.commune ?? ''}${inZone(a['code_postal'] ?? '') ? '' : ' (HORS ZONE)'}`,
          `Créneau : ${answerLabel(flow, 'creneau', input.creneau)}`,
          '',
          ...lignes,
          '',
          `Fiche : ${siteUrl()}/admin/leads/${r.leadId}`,
        ].join('\n'),
      }),
    );
  }

  if (input.email) {
    const retrait = `${siteUrl()}/retrait?l=${r.leadId}&t=${r.retraitToken}`;
    const delai = site.delai_rappel_promis ? ` ${site.delai_rappel_promis}` : '';
    tasks.push(
      sendEmail({
        to: input.email,
        subject: `Votre demande de rappel – ${marque}`,
        text: [
          `Bonjour ${input.prenom},`,
          '',
          `Nous avons bien reçu votre demande au sujet de votre projet de ${flow.projet}.`,
          `${majuscule(quiRappelle)} vous rappelle${delai}${site.telephone_affiche ? ` depuis le ${site.telephone_affiche}` : ''}.`,
          '',
          'Avant de vous engager, le service public vous informe gratuitement pour préparer et sécuriser votre projet : www.france-renov.gouv.fr',
          '',
          `Vous ne souhaitez plus être rappelé(e) ? Retirez votre demande ici : ${retrait}`,
          '',
          `${marque} est une entreprise privée, sans lien avec l'administration.`,
        ].join('\n'),
      }),
    );
  }

  await Promise.allSettled(tasks);
}
