export type Score = 'A' | 'B' | 'C';

export interface ScoreInput {
  logement?: string | undefined;
  chauffage?: string | undefined;
  emetteurs?: string | undefined;
  surface?: string | undefined;
  horsZone: boolean;
}

/**
 * Score du lead (brief §5).
 * C = appartement, ou radiateurs électriques (pas de réseau d'eau), ou hors zone.
 * A = maison + fioul/gaz/électrique + radiateurs à eau ou plancher + surface ≥ 80 m² + dans la zone.
 *     (Le statut propriétaire est garanti en amont : un locataire ne crée pas de lead.)
 * B = le reste.
 */
export function scoreLead(i: ScoreInput): Score {
  if (i.logement === 'appartement' || i.emetteurs === 'radiateurs_electriques' || i.horsZone) return 'C';
  const a =
    i.logement === 'maison' &&
    ['fioul', 'gaz', 'electrique'].includes(i.chauffage ?? '') &&
    ['radiateurs_eau', 'plancher'].includes(i.emetteurs ?? '') &&
    ['80_120', '120_160', 'gt160'].includes(i.surface ?? '');
  return a ? 'A' : 'B';
}
