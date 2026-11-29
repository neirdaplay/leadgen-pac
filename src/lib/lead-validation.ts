import type { FormFlow } from '../forms/types.ts';
import { normalizePhoneFR } from './phone.ts';
import { isCodePostal } from './zone.ts';

/** Données d'un lead après validation. Tout ce qui vient du navigateur est revérifié ici. */
export interface LeadInput {
  flow: string;
  landingSlug: string;
  landingVersion: string;
  variant: string | null;
  pageUrl: string;
  answers: Record<string, string>;
  commune: string | null;
  prenom: string;
  nom: string;
  telephone: string;
  email: string | null;
  creneau: string;
  consentVersion: string;
  steps: { step: number; id: string; value: string; at: string }[];
  startedAt: number;
  honeypot: string;
  tracking: Tracking;
}

export interface Tracking {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  gclid: string | null;
  gbraid: string | null;
  wbraid: string | null;
  mt: string | null;
  loc: string | null;
  dev: string | null;
  referrer: string | null;
  sessionId: string | null;
}

export type Result = { ok: true; data: LeadInput } | { ok: false; errors: Record<string, string> };

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

function str(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s ? s.slice(0, max) : null;
}

function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export function validateLead(flow: FormFlow, body: unknown, opts: { emailObligatoire: boolean }): Result {
  const b = obj(body);
  const errors: Record<string, string> = {};
  const answersIn = obj(b['answers']);
  const answers: Record<string, string> = {};

  for (const step of flow.steps) {
    if (step.type === 'choice') {
      const v = str(answersIn[step.id], 40);
      const opt = step.options.find((o) => o.value === v);
      if (!opt) errors[step.id] = 'Réponse manquante.';
      else if (opt.exit) errors[step.id] = 'Ce parcours ne donne pas lieu à une demande.';
      else answers[step.id] = opt.value;
    } else if (step.type === 'postal') {
      const v = str(answersIn[step.id], 5);
      if (!v || !isCodePostal(v)) errors[step.id] = 'Code postal invalide.';
      else answers[step.id] = v;
    } else if (step.type === 'optional') {
      for (const f of step.fields) {
        const v = str(answersIn[f.id], 40);
        if (v && f.options.some((o) => o.value === v)) answers[f.id] = v;
      }
    }
  }

  const contact = obj(b['contact']);
  const prenom = str(contact['prenom'], 60);
  const nom = str(contact['nom'], 80);
  const telRaw = str(contact['telephone'], 30);
  const telephone = telRaw ? normalizePhoneFR(telRaw) : null;
  const email = str(contact['email'], 254);
  const contactStep = flow.steps.find((s) => s.type === 'contact');
  const creneau = str(contact['creneau'], 30);

  if (!prenom) errors['prenom'] = 'Indiquez votre prénom.';
  if (!nom) errors['nom'] = 'Indiquez votre nom.';
  if (!telephone) errors['telephone'] = 'Numéro de téléphone français invalide.';
  if (email && !EMAIL_RE.test(email)) errors['email'] = 'Adresse email invalide.';
  if (!email && opts.emailObligatoire) errors['email'] = 'Indiquez votre email.';
  if (contactStep?.type === 'contact' && !contactStep.creneaux.some((c) => c.value === creneau)) {
    errors['creneau'] = 'Choisissez un créneau.';
  }

  const consent = obj(b['consent']);
  if (consent['checked'] !== true) errors['consent'] = 'Cochez la case pour demander à être rappelé(e).';
  const consentVersion = str(consent['version'], 80);
  if (!consentVersion) errors['consent'] = 'Version du consentement manquante.';

  const landingSlug = str(b['landing_slug'], 80);
  if (!landingSlug || !/^[a-z0-9/-]+$/.test(landingSlug)) errors['landing_slug'] = 'Page inconnue.';
  const landingVersion = str(b['landing_version'], 40) ?? 'inconnue';
  const pageUrl = str(b['page_url'], 500) ?? '';

  const stepsIn = Array.isArray(b['steps']) ? (b['steps'] as unknown[]).slice(0, 30) : [];
  const steps = stepsIn
    .map((s) => obj(s))
    .map((s) => ({
      step: typeof s['step'] === 'number' ? Math.trunc(s['step']) : -1,
      id: str(s['id'], 40) ?? '',
      // Les réponses aux étapes sont non personnelles ; l'étape coordonnées est notée « envoyé ».
      value: str(s['value'], 40) ?? '',
      at: str(s['at'], 40) ?? '',
    }))
    .filter((s) => s.step >= 0 && s.id);

  const t = obj(b['tracking']);
  const tracking: Tracking = {
    utmSource: str(t['utm_source'], 100),
    utmMedium: str(t['utm_medium'], 100),
    utmCampaign: str(t['utm_campaign'], 100),
    utmContent: str(t['utm_content'], 100),
    utmTerm: str(t['utm_term'], 200),
    gclid: str(t['gclid'], 200),
    gbraid: str(t['gbraid'], 200),
    wbraid: str(t['wbraid'], 200),
    mt: str(t['mt'], 10),
    loc: str(t['loc'], 20),
    dev: str(t['dev'], 10),
    referrer: str(t['referrer'], 500),
    sessionId: str(t['session_id'], 64),
  };

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      flow: flow.id,
      landingSlug: landingSlug!,
      landingVersion,
      variant: str(b['variant'], 10),
      pageUrl,
      answers,
      commune: str(b['commune'], 80),
      prenom: prenom!,
      nom: nom!,
      telephone: telephone!,
      email: email ? email.toLowerCase() : null,
      creneau: creneau!,
      consentVersion: consentVersion!,
      steps,
      startedAt: typeof b['started_at'] === 'number' ? b['started_at'] : 0,
      honeypot: typeof b['website'] === 'string' ? b['website'] : '',
      tracking,
    },
  };
}
