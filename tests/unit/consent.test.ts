import { describe, expect, it } from 'vitest';
import { consentText } from '../../src/lib/consent.ts';

describe('consentText', () => {
  const t = consentText({ id: 'pac-v1', projet: 'pompe à chaleur' });

  it('formule une demande de rappel pour le projet, pas un accord pour des offres', () => {
    expect(t.texte).toMatch(/^Je demande à être rappelé\(e\) par /);
    expect(t.texte).toContain('au sujet de mon projet de pompe à chaleur, aux coordonnées indiquées.');
    expect(t.texte).toContain('politique de confidentialité');
    expect(t.texte).not.toMatch(/offre/i);
  });

  it('versionne le texte : une modification change la version', () => {
    const autre = consentText({ id: 'pac-v1', projet: 'isolation des combles' });
    expect(t.version).toMatch(/^pac-v1\.r1\.[0-9a-f]{8}$/);
    expect(autre.version).not.toBe(t.version);
    expect(consentText({ id: 'pac-v1', projet: 'pompe à chaleur' }).version).toBe(t.version);
  });

  it('le lien fait partie du texte exact', () => expect(t.texte.includes(t.lien)).toBe(true));
});
