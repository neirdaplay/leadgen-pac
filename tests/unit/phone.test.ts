import { describe, expect, it } from 'vitest';
import { formatPhoneFR, normalizePhoneFR } from '../../src/lib/phone.ts';
import { maskPhone } from '../../src/lib/leads.ts';

describe('téléphone', () => {
  it('normalise les numéros français', () => {
    expect(normalizePhoneFR('06 12 34 56 78')).toBe('+33612345678');
    expect(normalizePhoneFR('+33 3 20 12 34 56')).toBe('+33320123456');
    expect(normalizePhoneFR('0612345678')).toBe('+33612345678');
  });
  it('refuse les numéros invalides ou étrangers', () => {
    expect(normalizePhoneFR('0012')).toBeNull();
    expect(normalizePhoneFR('06 12 34')).toBeNull();
    expect(normalizePhoneFR('+32 470 12 34 56')).toBeNull();
  });
  it('formate et masque', () => {
    expect(formatPhoneFR('+33612345678')).toBe('06 12 34 56 78');
    expect(maskPhone('+33612345678')).toBe('06 12 •• •• 78');
  });
});
