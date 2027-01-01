import { defineConfig } from 'astro/config';

// Dominio y subcarpeta de publicación. El workflow de GitHub Pages los rellena solo;
// para otro alojamiento basta con definir SITE y BASE_PATH al compilar.
export default defineConfig({
  site: process.env.SITE ?? 'https://lesterdaviel.github.io',
  base: process.env.BASE_PATH ?? '/lstr-lab-portfolio',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
