/**
 * Mesure d'audience maison, côté navigateur : sans cookie, sans identifiant durable.
 * - session_id aléatoire dans sessionStorage (disparaît à la fermeture de l'onglet) ;
 * - paramètres de campagne mémorisés pour la session.
 */

const TRACK_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'mt', 'loc', 'dev'] as const;

function ss(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function sessionId(): string {
  const s = ss();
  let id = s?.getItem('lf:sid');
  if (!id) {
    id = crypto.randomUUID();
    s?.setItem('lf:sid', id);
  }
  return id;
}

/** Paramètres de campagne de la première page vue dans la session (puis réutilisés). */
export function trackingParams(): Record<string, string | null> {
  const s = ss();
  const stored = s?.getItem('lf:track');
  if (stored) {
    try {
      return { ...(JSON.parse(stored) as Record<string, string | null>), session_id: sessionId() };
    } catch {
      /* on recalcule */
    }
  }
  const q = new URLSearchParams(location.search);
  const t: Record<string, string | null> = {};
  for (const k of TRACK_KEYS) t[k] = q.get(k);
  t['referrer'] = document.referrer ? document.referrer.slice(0, 500) : null;
  s?.setItem('lf:track', JSON.stringify(t));
  return { ...t, session_id: sessionId() };
}

export interface TrackData {
  landing?: string;
  variant?: string | null;
  step?: number;
  value?: string;
}

/** Envoie un événement non personnel à /api/track. */
export function track(type: string, data: TrackData = {}): void {
  try {
    // Opposition à la mesure d'audience (bouton sur /cookies) : simple préférence, pas un identifiant.
    if (localStorage.getItem('lf:optout') === '1') return;
    const t = trackingParams();
    const body = JSON.stringify({ type, ...data, tracking: t });
    if (!navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' }))) {
      void fetch('/api/track', { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true });
    }
  } catch {
    /* la mesure ne doit jamais casser la page */
  }
}
