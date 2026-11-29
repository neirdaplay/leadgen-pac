import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

function secret(name: string): string {
  const v = process.env[name];
  if (!v || v.length < 16) throw new Error(`Variable d'environnement ${name} manquante (16 caractères minimum).`);
  return v;
}

/** Empreinte de l'IP avec un sel secret : l'IP n'est jamais stockée en clair. */
export function hashIp(ip: string): string {
  return createHmac('sha256', secret('IP_HASH_SALT')).update(ip).digest('hex');
}

/** Hash visiteur du jour (sel du jour + IP + user-agent) : impossible de suivre quelqu'un d'un jour à l'autre. */
export function visitorHashDay(ip: string, ua: string, day = new Date().toISOString().slice(0, 10)): string {
  return createHmac('sha256', secret('IP_HASH_SALT')).update(`${day}|${ip}|${ua}`).digest('hex').slice(0, 32);
}

export function sha256(s: string): string {
  return createHash('sha256').update(s).digest('hex');
}

/** Jeton aléatoire (lien de retrait du consentement). On ne stocke que son empreinte. */
export function newToken(): string {
  return randomBytes(24).toString('base64url');
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
