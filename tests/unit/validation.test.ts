import { describe, expect, it } from 'vitest';
import { flows } from '../../src/forms/index.ts';
import { validateLead } from '../../src/lib/lead-validation.ts';
import { validBody } from '../helpers/fixtures.ts';

const flow = flows['pac-v1']!;

describe('validateLead', () => {
  it('accepte une demande complète et normalise', () => {
    const r = validateLead(flow, validBody(), { emailObligatoire: false });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.telephone).toBe('+33612345678');
    expect(r.data.email).toBe('jeanne@exemple.fr');
    expect(r.data.answers['personnes']).toBe('3');
    expect(r.data.tracking.gclid).toBe('Cj0KCQ');
  });

  it('refuse une case de consentement non cochée', () => {
    const b = validBody();
    b.consent.checked = false;
    const r = validateLead(flow, b, { emailObligatoire: false });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors['consent']).toBeDefined();
  });

  it('refuse un locataire (sortie du parcours, pas de lead)', () => {
    const b = validBody();
    b.answers.statut = 'locataire';
    const r = validateLead(flow, b, { emailObligatoire: false });
    expect(r.ok).toBe(false);
  });

  it('refuse une réponse hors liste et un téléphone invalide', () => {
    const b = validBody();
    b.answers.chauffage = 'charbon';
    b.contact.telephone = '123';
    const r = validateLead(flow, b, { emailObligatoire: false });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors['chauffage']).toBeDefined();
      expect(r.errors['telephone']).toBeDefined();
    }
  });

  it('ignore les réponses facultatives inconnues', () => {
    const b = validBody();
    (b.answers as Record<string, string>)['revenus'] = 'beaucoup';
    const r = validateLead(flow, b, { emailObligatoire: false });
    expect(r.ok && r.data.answers['revenus']).toBe(undefined);
  });

  it('email obligatoire selon la CONFIG', () => {
    const b = validBody();
    b.contact.email = '';
    expect(validateLead(flow, b, { emailObligatoire: false }).ok).toBe(true);
    expect(validateLead(flow, b, { emailObligatoire: true }).ok).toBe(false);
  });
});

describe('sorties du parcours', () => {
  it('refuse un appartement (pas de pompe à chaleur air/eau en appartement)', async () => {
    const { validBody } = await import('../helpers/fixtures.ts');
    const b = validBody();
    b.answers.logement = 'appartement';
    const r = validateLead(flow, b, { emailObligatoire: false });
    expect(r.ok).toBe(false);
  });
});
