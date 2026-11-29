/**
 * Tests d'intégration avec une vraie base PostgreSQL.
 * Lancer avec TEST_DATABASE_URL=postgres://… (la base est vidée). Sans cette variable, ils sont ignorés.
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { TEST_DB_URL, resetDatabase } from '../helpers/db.ts';
import { flows } from '../../src/forms/index.ts';
import { consentText } from '../../src/lib/consent.ts';
import { validateLead, type LeadInput } from '../../src/lib/lead-validation.ts';
import { RATE_LIMIT, submitLead, telegramMessage } from '../../src/lib/leads.ts';
import { checkRetraitToken, withdrawConsent } from '../../src/lib/withdraw.ts';
import { runRetention } from '../../src/lib/retention.ts';
import type { DB } from '../../src/lib/db/client.ts';
import { consents, leadEvents, leads, rateHits } from '../../src/lib/db/schema.ts';
import { validBody } from '../helpers/fixtures.ts';

const flow = flows['pac-v1']!;

describe.skipIf(!TEST_DB_URL)('submitLead (PostgreSQL)', () => {
  let db: DB;
  const now = new Date('2026-11-29T10:00:00Z');

  function input(over: Partial<LeadInput> = {}): LeadInput {
    const b = validBody();
    b.consent.version = consentText(flow).version;
    b.started_at = now.getTime() - 30_000;
    const r = validateLead(flow, b, { emailObligatoire: false });
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    return { ...r.data, ...over };
  }

  beforeAll(async () => {
    process.env['NETLIFY_DB_URL'] = TEST_DB_URL;
    const { db: getDb } = await import('../../src/lib/db/client.ts');
    db = getDb();
  });

  beforeEach(async () => {
    await resetDatabase(TEST_DB_URL!);
  });

  it('enregistre le lead, son score et la preuve de consentement', async () => {
    const r = await submitLead(db, flow, input(), { ip: '203.0.113.7', userAgent: 'Mozilla/5.0 test', now });
    expect(r.kind).toBe('created');
    if (r.kind !== 'created') return;
    expect(r.score).toBe('A');

    const [lead] = await db.select().from(leads).where(eq(leads.id, r.leadId));
    expect(lead?.telephone).toBe('+33612345678');
    expect(lead?.commune).toBe('Lille');
    expect(lead?.gclid).toBe('Cj0KCQ');
    expect(lead?.horsZone).toBe(false);
    expect(lead?.statut).toBe('nouveau');

    const [c] = await db.select().from(consents).where(eq(consents.leadId, r.leadId));
    expect(c?.texte).toBe(consentText(flow).texte);
    expect(c?.version).toBe(consentText(flow).version);
    expect(c?.ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(c?.ipHash).not.toContain('203.0.113.7');
    expect(c?.userAgent).toBe('Mozilla/5.0 test');
    expect(c?.pageUrl).toContain('/pac/radiateurs');
    expect(c?.steps.length).toBeGreaterThan(0);
  });

  it('hors zone : enregistré quand même, avec hors_zone et score C', async () => {
    const i = input();
    i.answers = { ...i.answers, code_postal: '62000' };
    const r = await submitLead(db, flow, i, { ip: '203.0.113.7', userAgent: null, now });
    expect(r.kind === 'created' && r.score).toBe('C');
    const [lead] = await db.select().from(leads);
    expect(lead?.horsZone).toBe(true);
  });

  it('fusionne un doublon (même téléphone sous 30 jours) et garde une preuve par demande', async () => {
    const a = await submitLead(db, flow, input(), { ip: '203.0.113.7', userAgent: null, now });
    const later = new Date(now.getTime() + 3 * 86_400_000);
    const b = await submitLead(db, flow, { ...input(), startedAt: later.getTime() - 30_000 }, { ip: '198.51.100.2', userAgent: null, now: later });
    expect(b.kind).toBe('merged');
    expect(a.kind === 'created' && b.kind === 'merged' && a.leadId === b.leadId).toBe(true);
    const all = await db.select().from(leads);
    expect(all).toHaveLength(1);
    expect(all[0]?.nbDemandes).toBe(2);
    expect(await db.select().from(consents)).toHaveLength(2);
    const ev = await db.select().from(leadEvents);
    expect(ev.map((e) => e.type)).toEqual(expect.arrayContaining(['creation', 'relance']));
  });

  it('au-delà de 30 jours, crée un nouveau lead', async () => {
    await submitLead(db, flow, input(), { ip: '203.0.113.7', userAgent: null, now });
    const later = new Date(now.getTime() + 31 * 86_400_000);
    const b = await submitLead(db, flow, { ...input(), startedAt: later.getTime() - 30_000 }, { ip: '203.0.113.7', userAgent: null, now: later });
    expect(b.kind).toBe('created');
    expect(await db.select().from(leads)).toHaveLength(2);
  });

  it('anti-spam : champ piège et remplissage trop rapide → ignorés, rien en base', async () => {
    expect((await submitLead(db, flow, { ...input(), honeypot: 'http://spam' }, { ip: '1.1.1.1', userAgent: null, now })).kind).toBe('ignored');
    expect((await submitLead(db, flow, { ...input(), startedAt: now.getTime() - 1000 }, { ip: '1.1.1.1', userAgent: null, now })).kind).toBe('ignored');
    expect(await db.select().from(leads)).toHaveLength(0);
  });

  it('limite de débit par empreinte d’IP', async () => {
    const results: string[] = [];
    for (let i = 0; i < RATE_LIMIT.max + 1; i++) {
      const tel = `+3361234567${i}`;
      results.push((await submitLead(db, flow, { ...input(), telephone: tel }, { ip: '192.0.2.50', userAgent: null, now })).kind);
    }
    expect(results.slice(0, RATE_LIMIT.max).every((k) => k === 'created')).toBe(true);
    expect(results[RATE_LIMIT.max]).toBe('rate_limited');
    const hits = await db.select().from(rateHits);
    expect(hits.every((h) => /^[0-9a-f]{64}$/.test(h.ipHash))).toBe(true);
  });

  it('refuse une version de consentement périmée', async () => {
    const r = await submitLead(db, flow, { ...input(), consentVersion: 'pac-v1.r1.deadbeef' }, { ip: '1.1.1.1', userAgent: null, now });
    expect(r.kind).toBe('consent_mismatch');
  });

  it('retrait du consentement : jeton vérifié, lead en opposition, preuve datée', async () => {
    const r = await submitLead(db, flow, input(), { ip: '203.0.113.7', userAgent: null, now });
    if (r.kind !== 'created') throw new Error(r.kind);
    expect(await checkRetraitToken(db, r.leadId, 'mauvais-jeton')).toBe(false);
    expect(await checkRetraitToken(db, r.leadId, r.retraitToken)).toBe(true);
    await withdrawConsent(db, r.leadId, 'prospect');
    const [lead] = await db.select().from(leads);
    expect(lead?.statut).toBe('opposition');
    const [c] = await db.select().from(consents);
    expect(c?.retireLe).not.toBeNull();
  });

  it('notification Telegram au format du brief, numéro masqué', async () => {
    const i = input();
    const r = await submitLead(db, flow, i, { ip: '203.0.113.7', userAgent: null, now });
    if (r.kind !== 'created') throw new Error(r.kind);
    const msg = telegramMessage(flow, i, r, 'PAC radiateurs');
    expect(msg.split('\n')[0]).toBe('🔥 Lead A · PAC radiateurs · Lille · fioul · 120 à 160 m² · 06 12 •• •• 78 · créneau le matin');
    expect(msg).toContain(`/admin/leads/${r.leadId}`);
  });

  it('purge : anonymise après la durée de conservation', async () => {
    const r = await submitLead(db, flow, input(), { ip: '203.0.113.7', userAgent: null, now });
    if (r.kind !== 'created') throw new Error(r.kind);
    const res = await runRetention(db, new Date('2030-01-01T00:00:00Z'));
    expect(res.anonymises).toBe(1);
    const [lead] = await db.select().from(leads);
    expect(lead?.telephone).toBeNull();
    expect(lead?.nom).toBeNull();
    expect(lead?.anonymiseLe).not.toBeNull();
    expect(await db.select().from(consents)).toHaveLength(0);
  });
});
