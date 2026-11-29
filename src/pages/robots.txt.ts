import type { APIRoute } from 'astro';

// robots.txt avec l'URL absolue du sitemap (l'URL du site vient de Netlify au build).
export const GET: APIRoute = ({ site }) =>
  new Response(
    ['User-agent: *', 'Disallow: /admin', 'Disallow: /api/', 'Disallow: /merci', 'Disallow: /retrait', '', `Sitemap: ${new URL('/sitemap.xml', site)}`, ''].join('\n'),
    { headers: { 'content-type': 'text/plain; charset=utf-8' } },
  );
