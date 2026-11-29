import type { APIRoute } from 'astro';
import { sql } from 'drizzle-orm';
import { db } from '../../lib/db/client.ts';
import { events, sessions } from '../../lib/db/schema.ts';
import { visitorHashDay } from '../../lib/crypto.ts';

export const prerender = false;

/** Types d'événements acceptés (brief §6). Rien de personnel n'est enregistré ici. */
const TYPES = new Set([
  'pageview',
  'scroll_50',
  'form_start',
  'form_step',
  'form_submit',
  'click_call',
  'click_cta',
  'exit_locataire',
  'variant_assigned',
]);

const s = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ok = new Response(null, { status: 204 });
  let b: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 4000) return ok;
    b = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return ok;
  }
  const type = s(b['type'], 40);
  const t = (b['tracking'] && typeof b['tracking'] === 'object' ? b['tracking'] : {}) as Record<string, unknown>;
  const sessionId = s(t['session_id'], 64);
  if (!type || !(TYPES.has(type) || /^exit_[a-z_]{2,30}$/.test(type)) || !sessionId || !/^[0-9a-f-]{36}$/.test(sessionId)) return ok;

  const landing = s(b['landing'], 80);
  const variant = s(b['variant'], 10);
  const ua = request.headers.get('user-agent') ?? '';
  try {
    await db()
      .insert(sessions)
      .values({
        id: sessionId,
        landingSlug: landing,
        variant,
        utmSource: s(t['utm_source'], 100),
        utmMedium: s(t['utm_medium'], 100),
        utmCampaign: s(t['utm_campaign'], 100),
        utmContent: s(t['utm_content'], 100),
        utmTerm: s(t['utm_term'], 200),
        mt: s(t['mt'], 10),
        gclidPresent: !!(s(t['gclid'], 200) || s(t['gbraid'], 200) || s(t['wbraid'], 200)),
        device: s(t['dev'], 10) ?? (/Mobi|Android/i.test(ua) ? 'm' : 'c'),
        loc: s(t['loc'], 20),
        referrer: s(t['referrer'], 300),
        visitorHashDay: visitorHashDay(clientAddress, ua),
      })
      .onConflictDoNothing();
    const step = typeof b['step'] === 'number' && b['step'] >= 0 && b['step'] < 100 ? Math.trunc(b['step']) : null;
    await db()
      .insert(events)
      .values({ sessionId, type, landingSlug: landing, variant, step, value: s(b['value'], 60), ts: sql`now()` });
  } catch (e) {
    console.error('[track]', e);
  }
  return ok;
};
