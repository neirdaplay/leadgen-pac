import { parsePhoneNumberFromString } from 'libphonenumber-js/min';

/** Valide un numéro français (fixe ou mobile). Renvoie le format E.164, ou null. */
export function normalizePhoneFR(input: string): string | null {
  const p = parsePhoneNumberFromString(input.trim(), 'FR');
  if (!p || !p.isValid() || p.country !== 'FR') return null;
  return p.number;
}

/** « +33612345678 » → « 06 12 34 56 78 » */
export function formatPhoneFR(e164: string): string {
  const p = parsePhoneNumberFromString(e164, 'FR');
  return p ? p.formatNational() : e164;
}
