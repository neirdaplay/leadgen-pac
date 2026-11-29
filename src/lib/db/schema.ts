import { sql } from 'drizzle-orm';
import {
  bigserial,
  boolean,
  char,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'string' });

export const LEAD_STATUTS = [
  'nouveau',
  'injoignable',
  'qualifie',
  'rdv',
  'devis',
  'signe',
  'perdu',
  'revendu',
  'opposition',
] as const;
export type LeadStatut = (typeof LEAD_STATUTS)[number];

/** Version de chaque landing au moment d'un lead (preuve : quelle page le prospect a vue). */
export const landingsVersions = pgTable(
  'landings_versions',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull(),
    version: text('version').notNull(),
    contentHash: text('content_hash').notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('landings_versions_slug_version').on(t.slug, t.version)],
);

/** Sessions de visite. Aucune donnée personnelle : pas d'IP, seulement un hash du jour. */
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    startedAt: ts('started_at').notNull().defaultNow(),
    landingSlug: text('landing_slug'),
    variant: text('variant'),
    utmSource: text('utm_source'),
    utmMedium: text('utm_medium'),
    utmCampaign: text('utm_campaign'),
    utmContent: text('utm_content'),
    utmTerm: text('utm_term'),
    mt: text('mt'),
    gclidPresent: boolean('gclid_present').notNull().default(false),
    device: text('device'),
    loc: text('loc'),
    referrer: text('referrer'),
    visitorHashDay: text('visitor_hash_day'),
  },
  (t) => [index('sessions_started_at').on(t.startedAt), index('sessions_landing').on(t.landingSlug, t.startedAt)],
);

/** Événements d'audience. Jamais de donnée personnelle ici. */
export const events = pgTable(
  'events',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    ts: ts('ts').notNull().defaultNow(),
    sessionId: text('session_id').notNull(),
    type: text('type').notNull(),
    landingSlug: text('landing_slug'),
    variant: text('variant'),
    step: smallint('step'),
    value: text('value'),
    meta: jsonb('meta').$type<Record<string, unknown>>(),
  },
  (t) => [
    index('events_ts').on(t.ts),
    index('events_landing_ts').on(t.landingSlug, t.ts),
    index('events_type_ts').on(t.type, t.ts),
  ],
);

export const buyers = pgTable('buyers', {
  id: serial('id').primaryKey(),
  nom: text('nom').notNull(),
  webhookUrl: text('webhook_url'),
  /** Secret HMAC de signature des envois. */
  secret: text('secret'),
  codesPostaux: text('codes_postaux').array().notNull().default(sql`'{}'::text[]`),
  niches: text('niches').array().notNull().default(sql`'{}'::text[]`),
  prix: numeric('prix', { precision: 10, scale: 2 }),
  actif: boolean('actif').notNull().default(false),
  createdAt: ts('created_at').notNull().defaultNow(),
});

export const leads = pgTable(
  'leads',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    createdAt: ts('created_at').notNull().defaultNow(),
    updatedAt: ts('updated_at').notNull().defaultNow(),
    /** Dernière demande du prospect (une relance sous 30 jours fusionne dans le même lead). */
    derniereDemandeAt: ts('derniere_demande_at').notNull().defaultNow(),
    /** Dernier contact (appel, statut) : sert au calcul de la durée de conservation. */
    dernierContactAt: ts('dernier_contact_at').notNull().defaultNow(),
    nbDemandes: integer('nb_demandes').notNull().default(1),
    niche: text('niche').notNull(),
    formFlow: text('form_flow').notNull(),
    landingSlug: text('landing_slug').notNull(),
    variant: text('variant'),
    answers: jsonb('answers').$type<Record<string, string>>().notNull(),
    score: char('score', { length: 1 }).notNull(),
    horsZone: boolean('hors_zone').notNull().default(false),
    prenom: text('prenom'),
    nom: text('nom'),
    /** Format E.164 (+33…). */
    telephone: text('telephone'),
    telephoneVerifie: boolean('telephone_verifie').notNull().default(false),
    email: text('email'),
    codePostal: text('code_postal'),
    commune: text('commune'),
    creneau: text('creneau'),
    statut: text('statut').$type<LeadStatut>().notNull().default('nouveau'),
    notes: text('notes'),
    montantSigne: numeric('montant_signe', { precision: 10, scale: 2 }),
    acheteurId: integer('acheteur_id').references(() => buyers.id),
    prixRevente: numeric('prix_revente', { precision: 10, scale: 2 }),
    gclid: text('gclid'),
    gbraid: text('gbraid'),
    wbraid: text('wbraid'),
    utmSource: text('utm_source'),
    utmMedium: text('utm_medium'),
    utmCampaign: text('utm_campaign'),
    utmContent: text('utm_content'),
    utmTerm: text('utm_term'),
    mt: text('mt'),
    loc: text('loc'),
    dev: text('dev'),
    referrer: text('referrer'),
    sessionId: text('session_id'),
    /** Empreinte du jeton du lien de retrait (le jeton lui-même n'est jamais stocké). */
    retraitTokenHash: text('retrait_token_hash'),
    /** Date d'anonymisation à l'expiration de la durée de conservation. */
    anonymiseLe: ts('anonymise_le'),
  },
  (t) => [
    index('leads_created_at').on(t.createdAt),
    index('leads_telephone').on(t.telephone, t.derniereDemandeAt),
    index('leads_statut').on(t.statut),
    index('leads_landing').on(t.landingSlug, t.createdAt),
  ],
);

/** Preuve de consentement : une ligne par demande (y compris les relances fusionnées). */
export const consents = pgTable(
  'consents',
  {
    id: serial('id').primaryKey(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    texte: text('texte').notNull(),
    version: text('version').notNull(),
    ts: ts('ts').notNull().defaultNow(),
    pageUrl: text('page_url').notNull(),
    landingVersion: text('landing_version').notNull(),
    ipHash: text('ip_hash').notNull(),
    userAgent: text('user_agent'),
    /** Historique des étapes : [{ step, id, value, at }]. */
    steps: jsonb('steps').$type<{ step: number; id: string; value: string; at: string }[]>().notNull(),
    retireLe: ts('retire_le'),
  },
  (t) => [index('consents_lead').on(t.leadId), index('consents_ip_ts').on(t.ipHash, t.ts)],
);

/** Historique d'un lead : statuts, appels, relances, retrait. */
export const leadEvents = pgTable(
  'lead_events',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    ts: ts('ts').notNull().defaultNow(),
    type: text('type').notNull(),
    detail: jsonb('detail').$type<Record<string, unknown>>(),
  },
  (t) => [index('lead_events_lead').on(t.leadId, t.ts)],
);

export const costs = pgTable(
  'costs',
  {
    date: date('date', { mode: 'string' }).notNull(),
    campaignId: text('campaign_id').notNull(),
    adgroupId: text('adgroup_id').notNull(),
    cout: numeric('cout', { precision: 12, scale: 2 }).notNull(),
    clics: integer('clics').notNull().default(0),
    impressions: integer('impressions').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.date, t.campaignId, t.adgroupId] })],
);

export const deliveries = pgTable('deliveries', {
  id: serial('id').primaryKey(),
  leadId: uuid('lead_id')
    .notNull()
    .references(() => leads.id, { onDelete: 'cascade' }),
  buyerId: integer('buyer_id')
    .notNull()
    .references(() => buyers.id),
  ts: ts('ts').notNull().defaultNow(),
  statut: text('statut').notNull(),
  httpStatus: integer('http_status'),
  reponse: text('reponse'),
});

/** Limite de débit des envois de formulaire, par empreinte d'IP. Purgée chaque jour. */
export const rateHits = pgTable(
  'rate_hits',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    ipHash: text('ip_hash').notNull(),
    ts: ts('ts').notNull().defaultNow(),
  },
  (t) => [index('rate_hits_ip_ts').on(t.ipHash, t.ts)],
);

/** Réglages modifiables depuis /admin (clé → valeur JSON). */
export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});
