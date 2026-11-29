/** Corps de requête valide pour POST /api/lead (formulaire pac-v1). */
export function validBody() {
  return {
    flow: 'pac-v1',
    landing_slug: 'pac/radiateurs',
    landing_version: 'abc123',
    variant: null,
    page_url: 'https://exemple.test/pac/radiateurs?utm_source=google',
    answers: { statut: 'proprietaire', logement: 'maison', chauffage: 'fioul', emetteurs: 'radiateurs_eau', surface: '120_160', code_postal: '59000', personnes: '3' },
    commune: 'Lille',
    contact: { prenom: 'Jeanne', nom: 'Martin', telephone: '06 12 34 56 78', email: 'Jeanne@Exemple.fr', creneau: 'matin' },
    consent: { checked: true, version: 'v' },
    steps: [{ step: 1, id: 'statut', value: 'proprietaire', at: '2026-11-29T10:00:00.000Z' }],
    started_at: 1,
    website: '',
    tracking: { utm_source: 'google', gclid: 'Cj0KCQ', session_id: '6f1b2a9e-1111-4222-8333-944455556666' },
  };
}
