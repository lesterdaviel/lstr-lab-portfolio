import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const topics = z.array(z.object({ title: z.string(), body: z.string() })).default([]);

const text = z.object({
  category: z.string(),
  /** Mi papel en una línea, para la tarjeta y los datos de la ficha. */
  short: z.string(),
  /** Una o dos líneas bajo el título en la portada. `summary` queda para buscadores y redes. */
  cardDescription: z.string(),
  /** Meta description: máximo 160 caracteres. */
  summary: z.string().max(160),
  overview: z.array(z.string()),
  role: z.array(z.string()),
  challenge: z.array(z.string()),
  direction: z.array(z.string()),
  /** Secciones opcionales: sistemas del juego y decisiones técnicas. */
  systems: topics,
  decisions: topics,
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
  /** Rótulos propios de esta ficha; los demás salen de src/i18n/ui.ts. */
  labels: z.object({ overview: z.string(), performance: z.string(), outcome: z.string(), planned: z.string() }).partial().default({}),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: ({ image }) => {
    const picture = z.object({ src: image(), en: z.string(), es: z.string() });
    return z.object({
      order: z.number().int(),
      name: z.string(),
      /** Titular en varias líneas cuando el nombre es largo. */
      headline: z.array(z.string()).optional(),
      year: z.string(),
      /** Ancho en la portada. `full` es el proyecto destacado. */
      layout: z.enum(['full', 'half']),
      /** true = sección «Laboratorio» en lugar de «Trabajo seleccionado». */
      lab: z.boolean().default(false),
      state: z.enum(['live', 'development', 'concept', 'experimental']),
      /** true = aviso «Concepto independiente, no encargado por la marca»: bajo los datos en la portada, sobre la imagen en la ficha. */
      seal: z.boolean().default(false),
      cover: picture,
      /** Recorte propio en móvil (4:3), para la portada y la ficha. */
      coverSmall: image().optional(),
      gallery: z.array(picture).default([]),
      video: z
        .object({ src: z.string(), poster: image(), width: z.number(), height: z.number(), en: z.string(), es: z.string() })
        .optional(),
      technologies: z.array(z.string()).default([]),
      links: z.object({ demo: z.url().optional(), repo: z.url().optional() }).default({}),
      /** Dónde comprobar las cifras citadas: CI, informe o código. */
      proof: z.array(z.object({ url: z.url(), en: z.string(), es: z.string() })).default([]),
      credits: z.object({ en: z.string(), es: z.string() }).optional(),
      en: text,
      es: text,
    });
  },
});

export const collections = { projects };
