import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getFlow } from '../../forms/index.ts';
import { site } from '../../config/site.ts';
import { db } from '../../lib/db/client.ts';
import { validateLead } from '../../lib/lead-validation.ts';
import { notifyLead, submitLead } from '../../lib/leads.ts';

export const prerender = false;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export const POST: APIRoute = async ({ request, clientAddress, locals }) => {
  // Même origine uniquement (les formulaires sont sur ce site).
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return json(403, { message: 'Origine refusée.' });
  if (!request.headers.get('content-type')?.includes('application/json')) return json(415, { message: 'JSON attendu.' });

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 20_000) return json(413, { message: 'Requête trop volumineuse.' });
    body = JSON.parse(text);
  } catch {
    return json(400, { message: 'Requête invalide.' });
  }

  const flowId = typeof (body as { flow?: unknown })?.flow === 'string' ? (body as { flow: string }).flow : '';
  const flow = getFlow(flowId);
  if (!flow) return json(400, { message: 'Formulaire inconnu.' });

  const v = validateLead(flow, body, { emailObligatoire: site.formulaire.email_obligatoire });
  if (!v.ok) return json(422, { message: 'Certains champs sont à corriger.', errors: v.errors });

  const landings = await getCollection('landings');
  const landing = landings.find((l) => l.data.slug === v.data.landingSlug);
  if (!landing || landing.data.formFlow !== flow.id) return json(422, { message: 'Page inconnue.' });

  const r = await submitLead(db(), flow, v.data, {
    ip: clientAddress,
    userAgent: request.headers.get('user-agent'),
  });

  switch (r.kind) {
    case 'rate_limited':
      return json(429, { message: 'Trop de demandes en peu de temps. Réessayez dans quelques minutes, ou appelez-nous.' });
    case 'consent_mismatch':
      return json(409, { message: 'La page a été mise à jour entre-temps. Rechargez-la puis renvoyez votre demande.' });
    case 'ignored':
      return json(200, { ok: true });
    default: {
      const task = notifyLead(flow, v.data, r, landing.data.nom).catch((e) => console.error('[notify]', e));
      // Sur Netlify, on répond tout de suite et les notifications partent en arrière-plan.
      const ctx = (locals as { netlify?: { context?: { waitUntil?: (p: Promise<unknown>) => void } } }).netlify?.context;
      if (ctx?.waitUntil) ctx.waitUntil(task);
      else await task;
      return json(200, { ok: true });
    }
  }
};
