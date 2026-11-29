/** Lecture des variables d'environnement (Netlify Functions ou Node). Voir .env.example. */
export function env(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
}

/** URL publique du site, pour les liens dans les emails et notifications. */
export function siteUrl(): string {
  return (env('SITE_URL') ?? env('URL') ?? 'http://localhost:4321').replace(/\/$/, '');
}
