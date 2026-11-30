import { expect, test, type Page } from '@playwright/test';
import pg from 'pg';
import { readFileSync } from 'node:fs';
import { resetDatabase } from '../helpers/db.ts';

/**
 * Base locale démarrée par l'émulation Netlify du serveur de dev (dossier .netlify/db).
 * Son adresse est écrite dans .netlify/state.json au démarrage.
 */
function devDbUrl(): string {
  const state = JSON.parse(readFileSync('.netlify/state.json', 'utf8')) as { dbConnectionString?: string };
  if (!state.dbConnectionString) throw new Error('Base locale Netlify introuvable (.netlify/state.json)');
  return state.dbConnectionString;
}

async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const c = new pg.Client({ connectionString: devDbUrl() });
  await c.connect();
  try {
    return (await c.query(sql, params)).rows as T[];
  } finally {
    await c.end();
  }
}

/** Réponse simulée de l'API Géo (le test ne dépend pas d'un service extérieur). */
async function mockGeo(page: Page) {
  await page.route('https://geo.api.gouv.fr/**', (route) => {
    const cp = new URL(route.request().url()).searchParams.get('codePostal');
    const data = cp === '59000' ? [{ nom: 'Lille' }] : cp === '59160' ? [{ nom: 'Lomme' }, { nom: 'Capinghem' }] : [];
    return route.fulfill({ json: data, headers: { 'access-control-allow-origin': '*' } });
  });
}

/** Ouvre une page et attend que le formulaire soit interactif (île Preact hydratée). */
async function open(page: Page, url: string) {
  await page.goto(url);
  await page.locator('astro-island:not([ssr])').first().waitFor({ state: 'attached', timeout: 20_000 });
}

test.beforeEach(async () => {
  await resetDatabase(devDbUrl());
});

test('le haut de page présente l’offre et le bouton mène au formulaire', async ({ page }) => {
  await open(page, '/pac/radiateurs');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Une pompe à chaleur sur vos radiateurs existants dans le Nord');
  const cta = page.locator('.hero__cta');
  await expect(cta).toBeInViewport();
  await cta.click();
  await expect(page.getByRole('button', { name: 'Propriétaire' })).toBeInViewport();
  await expect(page.locator('#demande').getByText('Gratuit et sans engagement · 4 étapes rapides')).toBeVisible();
  await expect(page.locator('#demande .lf__count')).toHaveText('Étape 1 sur 4');
  // Bloc France Rénov' obligatoire et mention « entreprise privée ».
  await expect(page.getByText('Avant de vous engager, le service public vous informe gratuitement pour préparer et sécuriser votre projet')).toBeVisible();
  await expect(page.locator('.ftr').getByText("est une entreprise privée, sans lien avec l'administration")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
});

test('aucune page ne défile horizontalement', async ({ page }) => {
  for (const url of ['/pac/radiateurs', '/', '/merci', '/confidentialite', '/mentions-legales', '/partenaires', '/cookies']) {
    await page.goto(url);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, url).toBeLessThanOrEqual(0);
  }
});

test('parcours complet : le lead est enregistré avec sa preuve de consentement', async ({ page }) => {
  await page.clock.install({ time: Date.now() - 60_000 });
  await mockGeo(page);
  await open(page, '/pac/radiateurs?utm_source=google&utm_medium=cpc&utm_campaign=123&utm_content=456&utm_term=pac%20radiateur&mt=p&loc=9054884&dev=m&gclid=TEST-GCLID');

  await page.getByRole('button', { name: 'Propriétaire' }).click();
  await page.getByRole('button', { name: 'Maison' }).click();
  await page.getByRole('button', { name: 'Fioul' }).click();
  await page.getByRole('button', { name: 'Des radiateurs à eau' }).click();
  await page.getByRole('button', { name: '120 à 160 m²' }).click();

  await page.getByLabel('Le code postal du logement').fill('59000');
  await expect(page.getByText('Commune : Lille')).toBeVisible();
  await page.getByRole('button', { name: 'Continuer' }).click();

  await page.getByLabel('Personnes dans le foyer').selectOption('3');
  await page.getByRole('button', { name: 'Continuer' }).click();

  await page.getByLabel('Prénom').fill('Jeanne');
  await page.getByLabel('Nom', { exact: true }).fill('Martin');
  await page.getByLabel('Téléphone').fill('06 12 34 56 78');
  await page.getByRole('radio', { name: 'Le matin' }).check();

  const consent = page.getByRole('checkbox');
  await expect(consent).not.toBeChecked();
  await expect(page.locator('#demande').getByText(/Je demande à être rappelé\(e\) par .* au sujet de mon projet de pompe à chaleur/)).toBeVisible();

  // Sans la case : erreur, pas d'envoi.
  await page.getByRole('button', { name: 'Être rappelé(e)' }).click();
  await expect(page.getByText('Cochez la case pour demander à être rappelé(e).')).toBeVisible();
  expect(await query('select id from leads')).toHaveLength(0);

  await consent.check();
  await page.getByRole('button', { name: 'Être rappelé(e)' }).click();
  await page.waitForURL('**/merci');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Merci Jeanne');

  const leads = await query<Record<string, unknown>>('select * from leads');
  expect(leads).toHaveLength(1);
  const l = leads[0]!;
  expect(l['score']).toBe('A');
  expect(l['telephone']).toBe('+33612345678');
  expect(l['commune']).toBe('Lille');
  expect(l['gclid']).toBe('TEST-GCLID');
  expect(l['utm_term']).toBe('pac radiateur');
  expect(l['loc']).toBe('9054884');
  expect((l['answers'] as Record<string, string>)['personnes']).toBe('3');

  const consents = await query<Record<string, unknown>>('select * from consents where lead_id = $1', [l['id']]);
  expect(consents).toHaveLength(1);
  expect(String(consents[0]!['texte'])).toMatch(/^Je demande à être rappelé\(e\) par /);
  expect(String(consents[0]!['page_url'])).toContain('/pac/radiateurs');
  const steps = consents[0]!['steps'] as { id: string }[];
  expect(steps.map((s) => s.id)).toEqual(['statut', 'logement', 'chauffage', 'emetteurs', 'surface', 'code_postal', 'foyer', 'contact']);

  // Les événements d'audience ne contiennent aucune donnée personnelle.
  const events = await query<{ type: string; value: string | null }>('select type, value from events');
  expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['form_start', 'form_step']));
  expect(JSON.stringify(events)).not.toMatch(/Jeanne|Martin|0612|59000/);
});

test('locataire : écran de sortie poli, aucun lead', async ({ page }) => {
  await open(page, '/pac/radiateurs');
  await page.getByRole('button', { name: 'Locataire' }).click();
  await expect(page.getByRole('heading', { name: 'Merci, mais ce projet concerne le propriétaire' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Aller sur france-renov.gouv.fr' })).toBeVisible();
  await expect.poll(async () => (await query<{ n: string }>("select count(*) n from events where type = 'exit_locataire'"))[0]!.n).toBe('1');
  expect(await query('select id from leads')).toHaveLength(0);
  await page.getByRole('button', { name: 'Retour', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Propriétaire' })).toBeVisible();
});

test('retour arrière et reprise après rechargement', async ({ page }) => {
  await open(page, '/pac/radiateurs');
  await page.getByRole('button', { name: 'Propriétaire' }).click();
  await page.getByRole('button', { name: 'Une maison' }).click();
  await expect(page.getByRole('heading', { name: 'Votre chauffage actuel :' })).toBeVisible();
  await page.reload();
  await page.locator('astro-island:not([ssr])').first().waitFor({ state: 'attached' });
  await expect(page.getByRole('heading', { name: 'Votre chauffage actuel :' })).toBeVisible();
  await page.getByRole('button', { name: 'Retour', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Une maison' })).toHaveAttribute('aria-pressed', 'true');
});

test('appartement : écran de sortie, aucun lead', async ({ page }) => {
  await open(page, '/pac/radiateurs');
  await page.getByRole('button', { name: 'Propriétaire' }).click();
  await page.getByRole('button', { name: 'Un appartement' }).click();
  await expect(page.getByRole('heading', { name: 'Merci, mais nous intervenons uniquement en maison' })).toBeVisible();
  await expect.poll(async () => (await query<{ n: string }>("select count(*) n from events where type = 'exit_appartement'"))[0]!.n).toBe('1');
  expect(await query('select id from leads')).toHaveLength(0);
});

test('admin : la fiche et la preuve de consentement du lead', async ({ page, request }) => {
  await page.clock.install({ time: Date.now() - 60_000 });
  await mockGeo(page);
  await open(page, '/pac/radiateurs');
  for (const n of ['Propriétaire', 'Maison', 'Gaz', 'Un plancher chauffant', '80 à 120 m²']) await page.getByRole('button', { name: n }).click();
  await page.getByLabel('Le code postal du logement').fill('59160');
  await page.getByLabel('Votre commune').selectOption('Lomme');
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('button', { name: 'Passer cette question' }).click();
  await page.getByLabel('Prénom').fill('Paul');
  await page.getByLabel('Nom', { exact: true }).fill('Durand');
  await page.getByLabel('Téléphone').fill('03 20 12 34 56');
  await page.getByRole('radio', { name: 'Peu importe' }).check();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Être rappelé(e)' }).click();
  await page.waitForURL('**/merci');

  const [lead] = await query<{ id: string }>('select id from leads');
  await page.goto('/admin');
  await expect(page.getByRole('link', { name: 'Paul Durand' })).toBeVisible();
  await page.getByRole('link', { name: 'Paul Durand' }).click();
  await expect(page.getByRole('link', { name: /Appeler 03 20 12 34 56/ })).toHaveAttribute('href', 'tel:+33320123456');

  await page.goto(`/admin/leads/${lead!.id}/preuve`);
  await expect(page.getByRole('heading', { name: 'Preuve de consentement' })).toBeVisible();
  await expect(page.locator('blockquote')).toContainText('Je demande à être rappelé(e) par');

  const res = await request.get(`/admin/leads/${lead!.id}/preuve?format=json`);
  expect(res.headers()['content-disposition']).toContain('attachment');
  const json = (await res.json()) as { consentements: { texte: string; empreinte_ip: string }[] };
  expect(json.consentements[0]!.texte).toMatch(/^Je demande à être rappelé\(e\)/);
  expect(json.consentements[0]!.empreinte_ip).toMatch(/^[0-9a-f]{64}$/);

  // Retrait depuis l'admin → opposition.
  await page.goto(`/admin/leads/${lead!.id}`);
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Enregistrer un retrait du consentement' }).click();
  await expect(page.getByLabel('Statut')).toHaveValue('opposition');
});

test('mobile : le bouton flottant n’apparaît qu’une fois le formulaire dépassé', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'bouton réservé au mobile');
  await open(page, '/pac/radiateurs');
  const bar = page.locator('#sticky');
  await expect(bar).toHaveClass(/is-cache/);
  await page.locator('#demande').scrollIntoViewIfNeeded();
  await expect(bar).toHaveClass(/is-cache/);
  await page.locator('.ftr').scrollIntoViewIfNeeded();
  await expect(bar).not.toHaveClass(/is-cache/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(bar).toHaveClass(/is-cache/);
});
