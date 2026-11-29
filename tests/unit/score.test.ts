import { describe, expect, it } from 'vitest';
import { scoreLead } from '../../src/lib/score.ts';

const base = { logement: 'maison', chauffage: 'fioul', emetteurs: 'radiateurs_eau', surface: '120_160', horsZone: false };

describe('scoreLead', () => {
  it('A : maison + fioul/gaz/électrique + radiateurs à eau ou plancher + ≥ 80 m² + dans la zone', () => {
    expect(scoreLead(base)).toBe('A');
    for (const chauffage of ['fioul', 'gaz', 'electrique']) expect(scoreLead({ ...base, chauffage })).toBe('A');
    expect(scoreLead({ ...base, emetteurs: 'plancher' })).toBe('A');
    for (const surface of ['80_120', '120_160', 'gt160']) expect(scoreLead({ ...base, surface })).toBe('A');
  });

  it('C : appartement', () => expect(scoreLead({ ...base, logement: 'appartement' })).toBe('C'));
  it('C : radiateurs électriques (pas de réseau d’eau)', () =>
    expect(scoreLead({ ...base, emetteurs: 'radiateurs_electriques' })).toBe('C'));
  it('C : hors zone, même si tout le reste est A', () => expect(scoreLead({ ...base, horsZone: true })).toBe('C'));

  it('B : le reste', () => {
    expect(scoreLead({ ...base, surface: 'lt80' })).toBe('B');
    expect(scoreLead({ ...base, chauffage: 'bois' })).toBe('B');
    expect(scoreLead({ ...base, chauffage: 'autre' })).toBe('B');
    expect(scoreLead({ ...base, emetteurs: 'ne_sait_pas' })).toBe('B');
  });
});
