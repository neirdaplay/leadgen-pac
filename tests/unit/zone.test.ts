import { describe, expect, it } from 'vitest';
import { inZone, isCodePostal } from '../../src/lib/zone.ts';

describe('zone', () => {
  it('reconnaît un code postal à 5 chiffres', () => {
    expect(isCodePostal('59000')).toBe(true);
    expect(isCodePostal('5900')).toBe(false);
    expect(isCodePostal('59a00')).toBe(false);
  });
  it('par défaut, couvre le département 59', () => {
    expect(inZone('59000')).toBe(true);
    expect(inZone('59800')).toBe(true);
    expect(inZone('62000')).toBe(false);
  });
  it('accepte une liste exacte et des motifs', () => {
    const p = ['59000', '591*'];
    expect(inZone('59000', p)).toBe(true);
    expect(inZone('59130', p)).toBe(true);
    expect(inZone('59200', p)).toBe(false);
  });
});
