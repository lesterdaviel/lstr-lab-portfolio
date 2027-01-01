import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { href, langs } from '../i18n/ui';

export const GET: APIRoute = async ({ site }) => {
  const paths = ['', ...(await getCollection('projects')).sort((a, b) => a.data.order - b.data.order).map((p) => `work/${p.id}/`)];
  const abs = (lang: (typeof langs)[number], path: string) => new URL(href(lang, path), site).href;
  const urls = paths.flatMap((path) =>
    langs.map(
      (lang) =>
        `<url><loc>${abs(lang, path)}</loc>${langs.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(l, path)}"/>`).join('')}</url>`,
    ),
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
