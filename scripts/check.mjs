// Comprobación funcional del sitio ya compilado (dist/) con Chrome. Uso: npm run build && npm test
// Con --external comprueba también demos, repositorios y GitHub.
import assert from 'node:assert/strict';
import { preview } from 'astro';
import { chromium } from 'playwright-core';

const server = await preview({ logLevel: 'error', server: { port: 4399 } });
const browser = await chromium.launch({ channel: 'chrome' });
const fail = [];
const check = async (name, fn) => {
  try { await fn(); console.log('ok   ', name); } catch (e) { fail.push(name); console.log('FALLO', name, '\n      ', String(e.message).split('\n').slice(0, 6).join('\n       ')); }
};

const base = process.env.BASE_PATH ?? '/lstr-lab-portfolio';
const root = `http://localhost:${server.port}${base.replace(/\/?$/, '/')}`;
const sitemap = await (await fetch(`${root}sitemap.xml`)).text();
const pages = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const url = (path) => new URL(path, root).href;
const links = new Set();
const external = new Set();

// 1. Todas las páginas a todos los anchos
const widths = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920];
await Promise.all(widths.map((width) => check(`${width}px: ${pages.length + 1} páginas sin desbordes, recortes ni errores`, async () => {
  const mobile = width < 600;
  const ctx = await browser.newContext({ viewport: { width, height: mobile ? 800 : 900 }, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(`${page.url()} ${e}`));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && problems.push(`${page.url()} ${m.text()}`));
  for (const path of [...pages, `${new URL(root).pathname}no-existe/`]) {
    await page.goto(url(path));
    await page.evaluate(() => document.fonts.ready);
    const r = await page.evaluate(() => ({
      over: document.documentElement.scrollWidth - innerWidth,
      clipped: [...document.querySelectorAll('h1,h2,h3,p,li,dd,a')].filter((e) => !e.closest('.sr,.skip') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.textContent.trim().slice(0, 40)),
      h1: document.querySelectorAll('h1').length,
      noAlt: [...document.images].filter((i) => !i.alt.trim() || !i.width || !i.height).length,
      dupIds: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((id, i, a) => a.indexOf(id) !== i),
      levels: [...document.querySelectorAll('h1,h2,h3')].map((h) => +h.tagName[1]).some((l, i, a) => i && l - a[i - 1] > 1),
      hashes: [...document.querySelectorAll('a[href^="#"]')].filter((a) => !document.querySelector(a.getAttribute('href'))).length,
      hrefs: [...document.querySelectorAll('a[href]:not([href^="#"], [href^="mailto:"]), link[href]')].map((a) => a.href),
    }));
    if (r.over > 0 || r.clipped.length || r.h1 !== 1 || r.noAlt || r.dupIds.length || r.levels || r.hashes) problems.push(`${path} ${JSON.stringify({ ...r, hrefs: undefined })}`);
    for (const h of r.hrefs) (h.startsWith(root) ? links : /^http/.test(h) ? external : links).add(h.split('#')[0]);
  }
  await ctx.close();
  assert.deepEqual(problems, []);
})));

await check('Orden, contador y ciclo de proyectos; el simulador de Dota 2 nunca se carga desde el portfolio', async () => {
  const order = ['cold-culture', 'footdistrict', 'fuencarral', 'lifesim', 'shakedablockkk', 'dota-2-career-simulator', 'virtual-hq'];
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const foreign = [];
  page.on('request', (r) => r.url().startsWith('http') && !r.url().startsWith(root) && foreign.push(r.url()));
  const slugs = () => page.$$eval('.card a', (all) => all.map((a) => a.pathname.split('/').at(-2)));
  for (const lang of ['', 'es/']) {
    await page.goto(url(lang));
    assert.deepEqual(await slugs(), order);
    assert.match(await page.textContent('#work .projects-head'), /01–04/);
    assert.match(await page.textContent('#lab .projects-head'), /05–07/);
    for (const [i, slug] of order.entries()) {
      await page.goto(url(`${lang}work/${slug}/`), { waitUntil: 'networkidle' });
      assert.deepEqual(await slugs(), [order[(i + 1) % order.length]]);
      assert.equal(await page.locator('iframe, object, embed').count(), 0);
    }
  }
  assert.deepEqual(foreign, []);
  await ctx.close();
});

// 2. Enlaces
await check(`${links.size} enlaces y archivos internos responden`, async () => {
  const bad = (await Promise.all([...links].map(async (l) => [(await fetch(l)).status, l]))).filter(([s]) => s !== 200);
  assert.deepEqual(bad, []);
});
// Estado y año de cada proyecto: cambiarlos en el YAML exige cambiarlos también aquí.
const cards = [
  ['cold-culture', 'live', '2026'], ['footdistrict', 'live', '2026'], ['fuencarral', 'development', '2026'], ['lifesim', 'development', '2026'],
  ['shakedablockkk', 'concept', '2027'], ['dota-2-career-simulator', 'development', '2026'], ['virtual-hq', 'experimental', '2026'],
];
const words = {
  'es/': { live: 'En línea', development: 'En desarrollo', concept: 'Concepto', experimental: 'Experimental', year: 'Año', cta: 'Ver caso', featured: 'Proyecto destacado', legal: 'Concepto independiente, no encargado por la marca', labels: ['Categoría', 'Mi papel', 'Tecnologías'] },
  '': { live: 'Online', development: 'In development', concept: 'Concept', experimental: 'Experimental', year: 'Year', cta: 'View case', featured: 'Featured project', legal: 'Independent concept, not commissioned by the brand', labels: ['Category', 'My Role', 'Technologies'] },
};
const readCards = (page) => page.$$eval('.projects .card', (all) => all.map((c) => {
  const q = (s) => c.querySelector(s), box = (s) => q(s).getBoundingClientRect(), text = (s) => q(s)?.textContent.trim();
  const shown = (e) => e.checkVisibility({ opacityProperty: true }) && e.getBoundingClientRect().width > 1;
  const order = ['.frame', 'h3', '.status', '.description', '.cta', '.specs', '.legal'].filter(q).map((s) => box(s));
  return {
    section: c.closest('section').id, number: text('.num'), links: [...c.querySelectorAll('a')].map((a) => a.href), state: text('.state'), year: text('.year'), featured: text('.featured'),
    description: text('.description'), cta: text('.cta'), arrow: shown(q('.cta .arrow')), labels: [...c.querySelectorAll('dt')].filter(shown).map((e) => e.textContent), values: [...c.querySelectorAll('dd')].filter((e) => shown(e) && e.textContent.trim()).length,
    legal: text('.legal'), overImage: q('.frame').textContent.trim(), stacked: order.every((b, i) => !i || b.top >= order[i - 1].bottom), x: box('.frame').x, width: box('.frame').width, height: box('.frame').height, top: box('.frame').top + scrollY, bottom: c.getBoundingClientRect().bottom + scrollY,
    gap: box('h3').top - box('.frame').bottom, border: getComputedStyle(q('.frame'), '::after').border, specs: box('.specs').width,
  };
}));
await check('Portada: siete tarjetas completas, con su estado, su año y su enlace, en los dos idiomas', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  for (const [lang, w] of Object.entries(words)) {
    await page.goto(url(lang));
    const found = await readCards(page);
    assert.deepEqual(found.map((c) => [c.section, c.number]), [['work', '01'], ['work', '02'], ['work', '03'], ['work', '04'], ['lab', '05'], ['lab', '06'], ['lab', '07']]);
    for (const [i, c] of found.entries()) {
      const [slug, state, year] = cards[i];
      assert.deepEqual(c.links, [url(`${lang}work/${slug}/`)], 'un solo enlace, al caso correcto');
      assert.deepEqual([c.state, c.year, c.featured], [w[state], `${w.year} ${year}`, i ? undefined : w.featured]);
      assert.deepEqual([c.cta, c.arrow, c.labels, c.values], [w.cta, true, w.labels, 3], slug);
      assert.ok(c.description.length > 40, `${slug} sin descripción`);
      assert.deepEqual([c.legal, c.overImage], [i < 2 ? w.legal : undefined, ''], `aviso de ${slug}`);
      assert.ok(c.stacked, `${slug}: orden de lectura`);
    }
    assert.equal(new Set(found.map((c) => c.description)).size, 7);
  }
  await ctx.close();
});
await check('Portada: composición y espacios en escritorio, tableta y móvil', async () => {
  // ancho: imagen-texto, entre filas, canalón
  for (const [width, image, row, column] of [[390, 16, 72, 0], [768, 20, 88, 28], [1024, 22, 112, 44], [1440, 22, 112, 44], [1920, 22, 112, 44]]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(url('es/'));
    await page.evaluate(() => document.fonts.ready);
    const c = await readCards(page);
    const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.6, `${width}px, ${what}: ${a} en vez de ${b}`);
    const full = c[0].width;
    for (const k of c) {
      near(k.gap, image, `${k.number} imagen-texto`);
      assert.equal(k.border, '1px solid rgba(0, 0, 0, 0.12)');
      assert.ok(k.specs <= 640);
    }
    const rows = width < 600 ? [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6]] : [[0, 1], [1, 3], [4, 6]];
    for (const [a, b] of rows) near(c[b].top - Math.max(...c.slice(a, b).map((k) => k.bottom)), row, `${c[a].number}→${c[b].number}`);
    if (width < 600) { assert.ok(c.every((k) => k.width === full)); } else {
      near(c[0].width / c[0].height, 21 / 9, 'proporción de 01');
      for (const k of c.slice(1)) { near(k.width, (full - column) / 2, `${k.number} media columna`); near(k.width / k.height, 16 / 9, `proporción de ${k.number}`); }
      near(c[2].x - c[1].x - c[1].width, column, 'canalón');
      assert.deepEqual([c[3].x, c[6].x], [c[1].x, c[2].x], 'LIFE//SIM a la izquierda y Virtual HQ a la derecha');
    }
    await ctx.close();
  }
});
await check('Fichas: captura antes del botón de demo y galería a todo el ancho', async () => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  for (const [id] of cards) {
    await page.goto(url(`es/work/${id}/`));
    const r = await page.evaluate(() => ({ labels: [...document.querySelectorAll('.case > .actions a')].map((a) => a.firstChild.textContent.trim()), after: [...document.querySelectorAll('.case > .actions')].every((a) => a.previousElementSibling.matches('.case-cover')) }));
    assert.ok(r.after && r.labels.every((l) => ['Abrir demo', 'Ver código'].includes(l)), `${id} ${r.labels}`);
    const narrow = await page.$$eval('.gallery > .full', (all) => all.filter((e) => e.offsetWidth !== e.parentElement.offsetWidth).length);
    assert.equal(narrow, 0, `${id}: imagen grande de la galería a media columna`);
  }
  await ctx.close();
});
await check('El CV es un PDF', async () => assert.equal((await fetch([...links].find((l) => l.endsWith('.pdf')))).headers.get('content-type'), 'application/pdf'));
if (process.argv.includes('--external')) {
  const site = new URL(sitemap.match(/<loc>(.*?)<\/loc>/)[1]).origin + base;
  await check('Enlaces externos responden', async () => {
    const list = [...external].filter((l) => !l.startsWith(site));
    const res = await Promise.all(list.map(async (l) => [(await fetch(l)).status, l]));
    res.forEach(([s, l]) => console.log('      ', s, l));
    assert.deepEqual(res.filter(([s]) => s >= 400), []);
  });
}

// 3. Comportamiento
// Estado de una tarjeta de la portada: la recibida o, sin ella, la que tiene el foco
const motion = (a) => {
  const css = (s) => getComputedStyle((a ?? document.activeElement).querySelector(s));
  return { scale: css('.frame img').scale, arrow: css('.cta .arrow').translate, underline: !/(,|\/) ?0\)$/.test(css('.name').textDecorationColor), time: css('.frame img').transitionDuration.split(',')[0], cta: css('.cta').opacity };
};
const moved = { scale: '1.02', arrow: '4px -4px', underline: true, time: '0.3s', cta: '1' };
const open = async (options = {}, path = '') => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  const page = await ctx.newPage();
  await page.goto(root + path);
  return page;
};
await Promise.all([
  check('Selector ES/EN: cambia, conserva la página, se recuerda y no atrapa el botón Atrás', async () => {
    const page = await open({}, 'work/fuencarral/');
    await page.click('[data-lang=es]');
    await page.waitForURL('**/es/work/fuencarral/');
    assert.equal(await page.getAttribute('html', 'lang'), 'es');
    await page.goBack();
    await page.waitForTimeout(400);
    assert.ok(!page.url().includes('/es/'), 'Atrás debe volver a la versión inglesa');
    await page.goto(root);
    await page.waitForURL('**/es/');
    await page.click('[data-lang=en]');
    await page.waitForURL(root);
    await page.goto(root);
    await page.waitForTimeout(300);
    assert.equal(page.url(), root);
  }),
  check('Portada → ficha → siguiente proyecto → todo el trabajo', async () => {
    const page = await open();
    await page.click('#work .card >> nth=0');
    await page.waitForURL('**/work/cold-culture/');
    await page.click('.next .card a');
    await page.waitForURL('**/work/footdistrict/');
    await page.click('.meta > a');
    await page.waitForURL('**/#work');
  }),
  check('Teclado: saltar al contenido, foco visible y orden', async () => {
    const page = await open();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.className), 'skip');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => { const e = document.activeElement; return [e.getAttribute('href'), getComputedStyle(e).outlineStyle]; });
    assert.equal(f[0], '#work');
    assert.equal(f[1], 'solid');
  }),
  check('Primera pantalla: nombre, titular y botones sin hacer scroll; cabecera fija al bajar', async () => {
    for (const [width, height] of [[320, 640], [390, 750], [768, 1024], [1366, 650]]) for (const path of ['', 'es/']) {
      const page = await open({ viewport: { width, height } }, path);
      assert.equal(await page.evaluate(() => document.querySelector('h1').textContent.trim().replace(/\s+/g, ' ')), 'Lester Gutiérrez');
      const low = await page.$$eval('.tagline, .hero .btn', (all) => all.map((e) => e.getBoundingClientRect().bottom).filter((y) => y > innerHeight));
      assert.deepEqual(low, [], `${path} ${width}×${height}`);
      await page.evaluate(() => scrollTo({ top: 2500, behavior: 'instant' }));
      const hidden = await page.$$eval('.nav a, .tools a', (all) => all.filter((a) => { const r = a.getBoundingClientRect(); return !a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).map((a) => a.textContent));
      assert.deepEqual(hidden, [], `cabecera tapada a ${width}`);
      await page.context().close();
    }
  }),
  check('Sin JavaScript todo el contenido es visible', async () => {
    const page = await open({ javaScriptEnabled: false });
    assert.equal(await page.locator('.reveal').count(), 0);
    assert.ok(await page.locator('#contact .display').isVisible());
  }),
  check('Aparición al hacer scroll', async () => {
    const page = await open();
    const last = page.locator('.card .frame').last();
    assert.equal(await page.locator('.entry').last().evaluate((e) => getComputedStyle(e.closest('.card')).opacity), '1');
    assert.equal(await last.evaluate((e) => getComputedStyle(e).opacity), '0');
    await last.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    assert.equal(await last.evaluate((e) => getComputedStyle(e).opacity), '1');
  }),
  check('Con movimiento reducido no hay animaciones, pero sí subrayado y foco', async () => {
    const page = await open({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('.reveal').count(), 0);
    const card = page.locator('.projects .card a').first();
    await card.hover();
    await page.waitForTimeout(100);
    assert.deepEqual(await card.evaluate(motion), { ...moved, scale: 'none', arrow: 'none', time: '0s' });
  }),
  check('Las siete tarjetas responden igual al ratón y al teclado', async () => {
    const page = await open();
    for (const card of await page.locator('.projects .card a').all()) {
      await page.mouse.move(0, 0);
      await page.waitForTimeout(400);
      assert.deepEqual(await card.evaluate(motion), { scale: '1', arrow: '0px', underline: false, time: '0.3s', cta: '1' });
      await card.hover();
      await page.waitForTimeout(400);
      assert.deepEqual(await card.evaluate(motion), moved);
    }
    await page.mouse.move(0, 0);
    await page.locator('.hero .btn').last().focus();
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(400);
      assert.deepEqual(await page.evaluate(motion, null), moved, `tarjeta ${i + 1} con teclado`);
      const o = await page.evaluate(() => { const c = getComputedStyle(document.activeElement); return [document.activeElement.closest('.card') !== null, c.outlineStyle, c.outlineWidth, c.outlineOffset]; });
      assert.deepEqual(o, [true, 'solid', '2px', '8px']);
    }
  }),
  check('Toda la tarjeta es táctil en móvil', async () => {
    const page = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const dead = await page.evaluate(() => [...document.querySelectorAll('.projects .card')].flatMap((c) => ['.frame', '.name', '.description', '.cta', '.specs dd'].filter((s) => {
      const e = c.querySelector(s); e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('a') !== c.querySelector('a');
    })));
    assert.deepEqual(dead, []);
    await page.locator('.projects .description').nth(1).tap();
    await page.waitForURL('**/work/footdistrict/');
  }),
  check('El vídeo no se descarga hasta pulsar play', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const hits = [];
    page.on('request', (r) => r.url().endsWith('.mp4') && hits.push(r.url()));
    await page.goto(`${root}work/lifesim/`);
    await page.locator('video').scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    assert.equal(hits.length, 0);
    await page.locator('video').evaluate((v) => v.play());
    await page.waitForTimeout(500);
    assert.ok(hits.length > 0 && (await page.locator('video').evaluate((v) => v.currentTime > 0)));
  }),
  check('La llegada de las fuentes no mueve la página en móvil', async () => {
    const top = async (path, width, block) => {
      const ctx = await browser.newContext({ viewport: { width, height: 823 }, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      if (block) await page.route('**/*.woff2', (r) => r.abort());
      await page.goto(root + path);
      return page.evaluate(() => document.fonts.ready.then(() => document.querySelector('#work').getBoundingClientRect().top));
    };
    for (const path of ['', 'es/']) for (const width of [320, 412]) {
      const move = Math.abs((await top(path, width, true)) - (await top(path, width, false)));
      assert.ok(move <= 2, `${path || 'en'} ${width}px: se mueve ${move}px`);
    }
  }),
  check('Zonas táctiles de la cabecera ≥ 44 px de alto en móvil', async () => {
    const page = await open({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    const small = await page.evaluate(() => [...document.querySelectorAll('.nav a, .brand, .tools a, .contact a, .footer a')].filter((a) => Math.max(a.offsetHeight, parseFloat(getComputedStyle(a, '::after').height) || 0) < 44).map((a) => a.textContent));
    assert.deepEqual(small, []);
  }),
  check('Cabecera SEO: títulos y descripciones únicos, canónica, hreflang y JSON-LD válidos', async () => {
    const seen = new Set();
    for (const path of pages) {
      const html = await (await fetch(url(path))).text();
      const title = html.match(/<title>(.*?)<\/title>/)[1];
      const desc = html.match(/name="description" content="(.*?)"/)[1];
      assert.ok(!seen.has(title) && !seen.has(desc), `repetido en ${path}`);
      seen.add(title).add(desc);
      assert.ok(desc.length <= 160, `${path}: descripción de ${desc.length}`);
      assert.equal(new URL(html.match(/rel="canonical" href="(.*?)"/)[1]).pathname, path);
      assert.equal(html.match(/hreflang="(en|es|x-default)" href/g).length, 3);
      const ld = JSON.parse(html.match(/application\/ld\+json">(.*?)<\/script>/s)[1]);
      assert.ok(['Person', 'CreativeWork'].includes(ld['@type']));
      const image = new URL(html.match(/og:image" content="(.*?)"/)[1]).pathname;
      assert.equal((await fetch(url(image))).status, 200);
    }
  }),
]);

await browser.close();
await server.stop();
console.log(fail.length ? `\n${fail.length} comprobaciones fallidas` : '\nTodo correcto');
process.exit(fail.length ? 1 : 0);
