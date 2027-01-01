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
    assert.match(await page.textContent('#work .section-head'), /01–04/);
    assert.match(await page.textContent('#lab .section-head'), /05–07/);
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
await check('Tarjetas completas, sello en Cold Culture y FOOTDISTRICT, y captura antes del botón de demo', async () => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const states = ['En línea', 'En desarrollo', 'Concepto', 'Experimental'];
  await page.goto(url('es/'));
  const cards = await page.$$eval('.card', (all) => all.map((c) => ({ id: c.querySelector('a').pathname.split('/').at(-2), state: c.querySelector('.state .strong').textContent, year: c.querySelector('.state').textContent.slice(-4), stack: c.querySelector('.stack').lastChild.textContent.split(', ').length, rest: [...c.querySelectorAll('.category, .part')].every((e) => e.textContent.trim()), seal: c.querySelector('.seal')?.textContent })));
  for (const c of cards) assert.ok(states.includes(c.state) && /^20\d\d$/.test(c.year) && c.stack >= 2 && c.stack <= 3 && c.rest, JSON.stringify(c));
  assert.deepEqual(cards.filter((c) => c.seal === 'Concepto independiente, no encargado por la marca').map((c) => c.id), ['cold-culture', 'footdistrict']);
  for (const { id } of cards) {
    await page.goto(url(`es/work/${id}/`));
    const r = await page.evaluate(() => ({ labels: [...document.querySelectorAll('.case > .actions a')].map((a) => a.firstChild.textContent.trim()), after: [...document.querySelectorAll('.case > .actions')].every((a) => a.previousElementSibling.matches('.case-cover')) }));
    assert.ok(r.after && r.labels.every((l) => ['Abrir demo', 'Ver código'].includes(l)), `${id} ${r.labels}`);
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
    assert.equal(await page.locator('.caption').last().evaluate((e) => getComputedStyle(e.closest('.card')).opacity), '1');
    assert.equal(await last.evaluate((e) => getComputedStyle(e).opacity), '0');
    await last.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    assert.equal(await last.evaluate((e) => getComputedStyle(e).opacity), '1');
  }),
  check('Con movimiento reducido no hay animaciones', async () => {
    const page = await open({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('.reveal').count(), 0);
    assert.equal(await page.locator('.frame img').first().evaluate((e) => getComputedStyle(e).transitionDuration), '0s');
  }),
  check('Hover: zoom máximo 1.025 y flecha', async () => {
    const page = await open();
    const card = page.locator('.card a').first();
    assert.equal(await card.locator('.arrow').evaluate((e) => getComputedStyle(e).opacity), '0');
    await card.hover();
    await page.waitForTimeout(700);
    const s = +(await card.locator('img').evaluate((e) => getComputedStyle(e).scale));
    assert.ok(s > 1 && s <= 1.025, `escala ${s}`);
    assert.equal(await card.locator('.arrow').evaluate((e) => getComputedStyle(e).opacity), '1');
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
