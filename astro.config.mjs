// @ts-check
import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import preact from '@astrojs/preact';

// Sortie « hybride » : toutes les pages sont statiques par défaut,
// /admin et /api/* déclarent `export const prerender = false`.
export default defineConfig({
  site: process.env.URL ?? 'http://localhost:4321',
  output: 'static',
  adapter: netlify(),
  integrations: [preact()],
  trailingSlash: 'never',
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
  build: { format: 'file', inlineStylesheets: 'auto' },
  security: {
    // Astro calcule les empreintes (hash) des scripts et styles en ligne
    // et pose une balise <meta> CSP sur chaque page.
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self' https://geo.api.gouv.fr",
        "form-action 'self'",
        "base-uri 'self'",
        "object-src 'none'",
      ],
    },
  },
  vite: {
    build: { assetsInlineLimit: 0 },
  },
});
