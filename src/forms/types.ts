export interface Option {
  value: string;
  label: string;
  /** Précision affichée sous le libellé. */
  description?: string;
  /** Si présent, choisir cette option termine le parcours sur l'écran de sortie indiqué. */
  exit?: string;
}

export interface ChoiceStep {
  id: string;
  type: 'choice';
  question: string;
  /** Phrase d'aide sous la question. */
  aide?: string;
  options: Option[];
}

export interface PostalStep {
  id: string;
  type: 'postal';
  question: string;
}

export interface OptionalStep {
  id: string;
  type: 'optional';
  question: string;
  aide?: string;
  fields: { id: string; label: string; options: Option[] }[];
}

export interface ContactStep {
  id: string;
  type: 'contact';
  question: string;
  creneaux: Option[];
}

export type Step = ChoiceStep | PostalStep | OptionalStep | ContactStep;

export interface FormFlow {
  id: string;
  niche: 'pac' | 'isolation' | 'toiture';
  /** Nom du projet repris dans le texte de consentement. */
  projet: string;
  steps: Step[];
  exits: Record<string, { titre: string; texte: string }>;
}
