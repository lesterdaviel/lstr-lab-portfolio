import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.object({
  category: z.string(),
  status: z.string(),
  /** Meta description: máximo 160 caracteres. */
  summary: z.string().max(160),
  overview: z.array(z.string()),
  role: z.array(z.string()),
  challenge: z.array(z.string()),
  direction: z.array(z.string()),
  process: z.array(z.string()),
  features: z.object({
    implemented: z.array(z.string()).default([]),
    experimental: z.array(z.string()).default([]),
    planned: z.array(z.string()).default([]),
  }),
  performance: z.array(z.string()),
  outcome: z.array(z.string()),
  /** Aviso bajo la imagen principal (imágenes provisionales, por ejemplo). */
  notice: z.string().optional(),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: ({ image }) => {
    const picture = z.object({ src: image(), en: z.string(), es: z.string() });
    return z.object({
      order: z.number().int(),
      name: z.string(),
      year: z.string(),
      layout: z.enum(['full', 'half']),
      /** true = concepto sin desarrollo publicado: se etiqueta como CONCEPT en la portada. */
      concept: z.boolean().default(false),
      cover: picture,
      /** Recorte panorámico opcional para la portada en escritorio. */
      coverWide: image().optional(),
      gallery: z.array(picture).default([]),
      video: z
        .object({ src: z.string(), poster: image(), width: z.number(), height: z.number(), en: z.string(), es: z.string() })
        .optional(),
      technologies: z.array(z.string()).default([]),
      links: z.object({ demo: z.url().optional(), repo: z.url().optional() }).default({}),
      credits: z.object({ en: z.string(), es: z.string() }).optional(),
      en: text,
      es: text,
    });
  },
});

export const collections = { projects };
