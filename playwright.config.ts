import { defineConfig, devices } from '@playwright/test';

/**
 * Parcours du formulaire, sur mobile et desktop.
 * Le serveur de dev Astro démarre la base locale de Netlify (.netlify/db) : les tests la vident
 * et y rejouent les migrations. L'admin est ouvert en local (ADMIN_DEV_BYPASS).
 */
const PORT = 4399;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, trace: 'off' },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 860 } } },
  ],
  webServer: {
    // --ignore-lock : garde le serveur au premier plan (Astro le passe sinon en arrière-plan quand un agent IA le lance).
    command: `npx astro dev --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}/pac/radiateurs`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      IP_HASH_SALT: 'sel-de-test-0123456789abcdef',
      ADMIN_DEV_BYPASS: '1',
      SITE_URL: `http://localhost:${PORT}`,
    },
  },
});
