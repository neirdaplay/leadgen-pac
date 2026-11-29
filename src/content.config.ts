import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const SECTIONS = [
  'preuves',
  'avantApres',
  'solutions',
  'aides',
  'exempleDevis',
  'prix',
  'etapes',
  'realisations',
  'avis',
  'faq',
  'ctaFinal',
] as const;

/**
 * Une landing = ce fichier de contenu + le gabarit commun (src/pages/[...slug].astro).
 * Pour créer une page : dupliquer un fichier de src/content/landings/, changer slug et textes.
 */
const landings = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/landings' }),
  schema: z.object({
    slug: z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/),
    niche: z.enum(['pac', 'isolation', 'toiture']),
    /** Nom court, repris dans les notifications et le tableau de bord. ex. « PAC radiateurs ». */
    nom: z.string(),
    enabled: z.boolean(),
    noindex: z.boolean().default(true),
    /** Balise <title> : reprend les mots de l'annonce du groupe. */
    title: z.string(),
    metaDescription: z.string(),
    /** {ville} est remplacé par « à Lille » ou, à défaut, « dans le Nord ». */
    h1: z.string(),
    sousTitre: z.string(),
    puces: z.array(z.string()).min(1).max(4),
    formFlow: z.string(),
    sections: z.array(z.enum(SECTIONS)),
    avantApres: z
      .object({
        titre: z.string(),
        avant: z.object({ titre: z.string(), points: z.array(z.string()) }),
        apres: z.object({ titre: z.string(), points: z.array(z.string()) }),
        note: z.string().optional(),
      })
      .optional(),
    solutions: z
      .object({
        titre: z.string(),
        cartes: z.array(z.object({ titre: z.string(), texte: z.string() })),
      })
      .optional(),
    faq: z.array(z.object({ q: z.string(), r: z.string() })).default([]),
    ctaFinal: z.object({ titre: z.string(), texte: z.string() }).optional(),
    variantes: z
      .array(z.object({ id: z.string().regex(/^[A-Z]$/), h1: z.string().optional(), poids: z.number().min(0).max(100) }))
      .default([]),
  }),
});

export const collections = { landings };
