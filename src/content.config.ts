import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { ICONS, type IconName } from './lib/icons.ts';

export const SECTIONS = [
  'visuel',
  'schema',
  'avantApres',
  'atouts',
  'pourVous',
  'solutions',
  'aides',
  'exempleDevis',
  'prix',
  'etapes',
  'realisations',
  'avis',
  'produit',
  'identite',
  'certifications',
  'faq',
  'ctaFinal',
] as const;

/** Noms d'icônes utilisables dans le contenu (voir src/lib/icons.ts). */
const icone = z.enum(Object.keys(ICONS) as [IconName, ...IconName[]]);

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
    /** {ville} est remplacé par « à Lille » ou, à défaut, « dans le Nord ». *texte* = partie en vert. */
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
    atouts: z
      .object({
        titre: z.string(),
        texte: z.string().optional(),
        cartes: z.array(z.object({ icone, titre: z.string(), texte: z.string(), badge: z.string().optional() })),
      })
      .optional(),
    pourVous: z
      .object({
        titre: z.string(),
        texte: z.string().optional(),
        conditions: z.array(z.object({ icone, titre: z.string(), texte: z.string() })),
      })
      .optional(),
    solutions: z
      .object({
        titre: z.string(),
        cartes: z.array(z.object({ titre: z.string(), texte: z.string(), tag: z.string().optional() })),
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
