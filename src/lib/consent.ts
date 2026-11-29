import { createHash } from 'node:crypto';
import { quiRappelle } from './config.ts';
import type { FormFlow } from '../forms/types.ts';

/**
 * Texte de la case de consentement (brief §5).
 * Une demande de rappel à l'initiative du prospect, pour SON projet :
 * jamais un « accord pour recevoir des offres ».
 * Toute modification du texte change automatiquement sa version.
 */
export const CONSENT_TEMPLATE_REV = 1;

export interface ConsentText {
  /** Texte exact, sans mise en forme : c'est lui qui est stocké comme preuve. */
  texte: string;
  /** Partie du texte qui est un lien vers /confidentialite. */
  lien: string;
  version: string;
}

export function consentText(flow: Pick<FormFlow, 'id' | 'projet'>): ConsentText {
  const lien = 'politique de confidentialité';
  const texte =
    `Je demande à être rappelé(e) par ${quiRappelle} au sujet de mon projet de ${flow.projet}, ` +
    `aux coordonnées indiquées. Mes données sont traitées selon la ${lien}.`;
  const hash = createHash('sha256').update(texte).digest('hex').slice(0, 8);
  return { texte, lien, version: `${flow.id}.r${CONSENT_TEMPLATE_REV}.${hash}` };
}
