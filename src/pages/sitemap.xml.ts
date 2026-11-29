import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

// Seules les pages indexables : l'accueil, les pages légales, et les landings dont noindex est faux.
export const GET: APIRoute = async ({ site }) => {
  const landings = await getCollection('landings', (e) => e.data.enabled && !e.data.noindex);
  const paths = ['/', '/mentions-legales', '/confidentialite', '/cookies', '/partenaires', ...landings.map((l) => `/${l.data.slug}`)];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'content-type': 'application/xml; charset=utf-8' },
  });
};
