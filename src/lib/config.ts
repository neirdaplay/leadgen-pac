import { site } from '../config/site.ts';

export const TODO = '⚠ À COMPLÉTER';

/** Renvoie la valeur, ou le texte « ⚠ À COMPLÉTER (libellé) » si elle manque. */
export function orTodo(value: string | null | undefined, label: string): string {
  return value && value.trim() ? value : `${TODO} : ${label}`;
}

export function isTodo(text: string): boolean {
  return text.startsWith(TODO);
}

export const marque = orTodo(site.marque, 'marque');
/** Qui rappelle le prospect. Sans CONFIG : « un conseiller <marque> » (le texte du consentement en dépend). */
export const quiRappelle =
  site.qui_rappelle_le_prospect && site.qui_rappelle_le_prospect.trim() ? site.qui_rappelle_le_prospect : `un conseiller ${marque}`;

/** Première lettre en majuscule, pour un début de phrase. */
export function majuscule(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Numéro au format E.164 pour les liens tel:, ou null. */
export function telHref(): string | null {
  const t = site.telephone_affiche;
  if (!t) return null;
  const digits = t.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return `tel:${digits}`;
  if (digits.startsWith('0')) return `tel:+33${digits.slice(1)}`;
  return `tel:${digits}`;
}

export interface Manque {
  champ: string;
  legal: boolean;
}

/** Liste des champs de la CONFIG pas encore remplis. `legal` = obligatoire légalement. */
export function manques(): Manque[] {
  const out: Manque[] = [];
  const add = (champ: string, vide: boolean, legal = false) => {
    if (vide) out.push({ champ, legal });
  };
  add("preuves.demo : MODE MAQUETTE, une note Google d'exemple est affichée (passer demo à false avant le trafic réel)", site.preuves.demo, true);
  add('marque', !site.marque, true);
  add('domaine', !site.domaine);
  for (const [k, v] of Object.entries(site.editeur)) add(`editeur.${k}`, !v, true);
  add('qui_rappelle_le_prospect', !site.qui_rappelle_le_prospect, true);
  add('partenaires_destinataires', site.partenaires_destinataires.length === 0, true);
  add('telephone_affiche', !site.telephone_affiche);
  add('delai_rappel_promis', !site.delai_rappel_promis);
  add('zone.codes_postaux_couverts (contrôle provisoire sur le département 59)', !site.zone.codes_postaux_couverts);
  for (const [k, v] of Object.entries(site.offres_vraies)) add(`offres_vraies.${k}`, v === null);
  for (const [k, v] of Object.entries(site.prix_indicatifs_pac_pose)) add(`prix_indicatifs_pac_pose.${k}`, !v);
  add('exemple_devis.fourniture_pose', site.exemple_devis.fourniture_pose === null);
  add('exemple_devis.prime_cee', site.exemple_devis.prime_cee === null);
  add('exemple_devis.maprimerenov', site.exemple_devis.maprimerenov === null);
  add('preuves.photos_chantiers (section masquée)', site.preuves.photos_chantiers.length === 0);
  add('preuves.avis (section masquée)', site.preuves.avis.length === 0);
  add('preuves.certifications (bandeau masqué)', site.preuves.certifications.length === 0);
  add('logos (certifications du partenaire, avec autorisation)', !site.logos.some((l) => l.type === 'certification'));
  add('logos (marques posées)', !site.logos.some((l) => l.type === 'marque'));
  add('produit_exemple.nom / description', !site.produit_exemple.nom || !site.produit_exemple.description);
  add('produit_exemple.caracteristiques (fiche technique)', site.produit_exemple.caracteristiques.length === 0);
  add('notifications.email_alerte', !site.notifications.email_alerte);
  add('google_ads.conversion_id', !site.google_ads.conversion_id);
  add('google_ads.conversion_label_lead', !site.google_ads.conversion_label_lead);
  return out;
}
