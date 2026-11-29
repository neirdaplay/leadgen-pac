import { getUser } from '@netlify/identity';

export interface AdminUser {
  id: string;
  email: string;
}

/**
 * Renvoie l'utilisateur s'il est connecté avec le rôle « admin » (Netlify Identity, app_metadata.roles).
 * En développement local uniquement, ADMIN_DEV_BYPASS=1 simule un admin (jamais actif dans un build).
 */
export async function getAdmin(): Promise<AdminUser | null> {
  if (import.meta.env.DEV && process.env['ADMIN_DEV_BYPASS'] === '1') return { id: 'dev', email: 'dev@localhost' };
  const user = await getUser();
  if (!user || !user.roles?.includes('admin')) return null;
  return { id: user.id, email: user.email ?? '' };
}

export function unauthorized(): Response {
  return new Response(JSON.stringify({ message: 'Non autorisé.' }), {
    status: 401,
    headers: { 'content-type': 'application/json' },
  });
}
