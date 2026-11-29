/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    env: {
      IP_HASH_SALT: 'sel-de-test-0123456789abcdef',
      SITE_URL: 'https://exemple.test',
    },
    // Les tests d'intégration partagent une base PostgreSQL : pas de parallélisme entre fichiers.
    fileParallelism: false,
  },
});
