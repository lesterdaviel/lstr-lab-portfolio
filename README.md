# LSTR LAB — Portfolio

Portfolio of Lester Gutiérrez. *Creative technologist — fashion, retail and interactive.* Static, bilingual (EN/ES) and built with Astro, TypeScript and plain CSS. No client framework, no 3D, no trackers.

**Live:** https://lesterdaviel.github.io/lstr-lab-portfolio/

![Home page on desktop](docs/home-desktop.jpg)

<img src="docs/home-mobile.jpg" alt="Home page on a phone" width="260">

## How it was made

I set the concept, the art direction, the texts and the order of the work, and I review every version on screen. The code is written with the help of AI, under my direction.

## Run it

Requires Node 22.23 or later.

```bash
npm install
npm run dev       # development, http://localhost:4321/lstr-lab-portfolio/
npm run build     # type check + production build in dist/
npm run preview   # serves dist/
npm test          # functional checks over dist/ (needs Google Chrome)
```

`npm test -- --external` also checks the links to demos and repositories.

## Structure

| Path | Contents |
| --- | --- |
| `src/content/projects/*.yaml` | One file per project, with its texts in both languages |
| `src/data/site.ts` | Contact, CV, capabilities and tools |
| `src/i18n/ui.ts` | Every other text of the interface |
| `src/assets/work/` | Master images. AVIF, WebP and sizes are generated when building |
| `src/components/`, `src/layouts/`, `src/pages/` | Interface |
| `src/styles/global.css` | Design tokens and styles. `1u` equals 1 px of the 1024 px design reference |

## Guía de mantenimiento

**Editar un proyecto.** Abre su archivo en `src/content/projects/`. Cada texto está en `en:` y en `es:`. Si falta un campo o la descripción (`summary`) supera 160 caracteres, `npm run build` avisa de cuál.

**Añadir un proyecto.** Copia un archivo `.yaml`, cambia `order`, `name` y los textos, y pon sus imágenes en `src/assets/work/<proyecto>/`. El nombre del archivo es su dirección: `mi-proyecto.yaml` → `/work/mi-proyecto/`. La portada, el menú de siguiente proyecto y el mapa del sitio se actualizan solos. `layout: full` ocupa todo el ancho y es el proyecto destacado; `half` ocupa la mitad. `state` es el estado (`live`, `development`, `concept` o `experimental`), `short` es tu papel en una línea, `cardDescription` es la descripción de la portada (una o dos líneas) y las tres primeras `technologies` salen en la tarjeta. Con `lab: true` el proyecto va a «Laboratorio» y con `seal: true` lleva el aviso de concepto independiente. En `proof` van los enlaces donde se comprueban las cifras. Son opcionales `headline` (titular en varias líneas), `systems` y `decisions` (secciones con temas titulados) y `labels` (rótulos propios de la ficha).

**Cambiar imágenes.** Sustituye el archivo conservando el nombre o cambia la ruta en el `.yaml`. Conviene un WebP o PNG de 2400 px de ancho. En la portada, el proyecto destacado se recorta a 21:9 y los demás a 16:9; `coverSmall` es el recorte opcional para móvil (4:3).

**SHAKEDABLOCKKK.** Las capturas son reales, pero sin la foto del concierto: falta el permiso para publicarla y los dos campos `notice` lo indican. Cuando lo haya, sustituye `poster.webp`, `poster-small.webp` y `mobile.webp` en `src/assets/work/shakedablockkk/` y cambia los `notice`. Cuando esa web esté en línea, añade `links.demo`.

**Cambiar el CV.** Sustituye `public/cv/lester-gutierrez-cv.pdf`. Si cambias el nombre del archivo, actualiza `cv` en `src/data/site.ts`.

**Titular.** Es el mismo en la web, el CV y Virtual HQ. En la web está en `tagline`, en `src/i18n/ui.ts`.

**LinkedIn y correo.** Rellena `linkedin` o `email` en `src/data/site.ts`. Mientras estén vacíos, el enlace no aparece.

**Vídeos.** Van en `public/video/` y se declaran en `video:` con su imagen de espera. Solo se descargan al pulsar reproducir.

## Deployment

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`. In the repository, set **Settings → Pages → Source** to **GitHub Actions**. The workflow passes the domain and base path to the build, so a different repository name or a custom domain needs no code changes. Anywhere else, define `SITE` and `BASE_PATH` when building.

On a project site (`user.github.io/repository/`) search engines only read the `robots.txt` at the root of the domain, so submit `sitemap.xml` in Search Console. With a custom domain it works as is.

## Measured results

Lighthouse 13, local production build. Home page: 2 January 2027. Other pages: 1 January 2027, on a desktop computer that was rendering another job at the time. Mobile figures use Lighthouse's simulated phone and slow 4G network, not a physical device.

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | Transfer |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Home, mobile | 100 | 100 | 100 | 100 | 0.8 s | 0 | 194 KB |
| Home, desktop | 100 | 100 | 100 | 100 | 0.5 s | 0 | 244 KB |
| Cold Culture, mobile | 100 | 100 | 100 | 100 | 1.3 s | 0 | 155 KB |
| Virtual HQ, mobile | 100 | 100 | 100 | 100 | 1.6 s | 0 | 269 KB |
| DOTA 2 CAREER SIMULATOR, desktop | 100 | 100 | 100 | 100 | 0.3 s | 0 | 84 KB |

INP needs real visits, so it is not listed; total blocking time in these runs was between 0 and 120 ms.

## Credits

Typefaces: [Archivo](https://github.com/Omnibus-Type/Archivo) for headlines and logotype, [Inter Tight](https://github.com/rsms/inter) for everything else, SIL Open Font License 1.1 (licences in `src/assets/fonts/`). Headline letter pairs are kerned by hand in `src/data/kerning.ts`. Each project page lists its own sources. The brands shown belong to their owners and have no relationship with LSTR LAB.
