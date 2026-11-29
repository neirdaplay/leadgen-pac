import { site } from '../config/site.ts';

/** Motifs de zone : la liste de la CONFIG, ou le département par défaut. */
export function zonePatterns(): string[] {
  return site.zone.codes_postaux_couverts ?? [`${site.zone.departement}*`];
}

export function isCodePostal(cp: string): boolean {
  return /^\d{5}$/.test(cp);
}

/** Vrai si le code postal est couvert. Motif « 59* » = tout code commençant par 59. */
export function inZone(cp: string, patterns: string[] = zonePatterns()): boolean {
  if (!isCodePostal(cp)) return false;
  return patterns.some((p) => (p.endsWith('*') ? cp.startsWith(p.slice(0, -1)) : cp === p));
}
