#!/usr/bin/env node
// The learning layer in a real browser, on starters/learning-material.html: one look inside any theme,
// no effect outside a context, long text on small screens, axe in every colour, study-card keyboard.
//
//   node scripts/test-learning.mjs
//
// Needs `playwright` (with Chromium) and `axe-core`, like test-pages.mjs.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTools, serve } from './lib/browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = 'starters/learning-material.html';
const INDIGO = 'rgb(76, 84, 158)', PURPLE = 'rgb(108, 98, 196)';
const { chromium, axeSource } = await loadTools('test-learning');
const { server, origin } = await serve(ROOT);
const browser = await chromium.launch();
const problems = [];
let checks = 0;
const ok = (name, pass, detail = '') => { checks++; if (!pass) problems.push(`${name}${detail ? `: ${detail}` : ''}`); };

async function open(query, { width = 1280, height = 900, dark = false, page = PAGE } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' });
  const tab = await context.newPage();
  tab.on('pageerror', (e) => problems.push(`${page}?${query}: ${e.message}`));
  await tab.goto(`${origin}${page}?${query}`, { waitUntil: 'load' });
  // A colour read while it is still changing is the old one.
  await tab.addStyleTag({ content: '*,*::before,*::after{transition:none!important}' });
  return tab;
}
/** Computed colours of an element and everything inside it. */
const colours = (tab, selector) => tab.evaluate((sel) => {
  const root = document.querySelector(sel);
  return [root, ...root.querySelectorAll('*')].map((n) => {
    const s = getComputedStyle(n);
    return `${n.tagName}.${n.getAttribute('class') ?? ''} ${s.color} ${s.backgroundColor} ${s.borderTopColor} ${s.fill} ${s.boxShadow}`;
  });
}, selector);
/** Resolved value of every custom property the context restates, used by the page or not. */
const NAMES = [...new Set([...readFileSync(join(ROOT, 'tokens/learning.css'), 'utf8').replace(/url\([^)]*\)/g, '').matchAll(/(--rse-[a-z0-9-]+):/g)].map((m) => m[1]))];
const values = (tab, selector) => tab.evaluate(([sel, names]) => { const s = getComputedStyle(document.querySelector(sel)); return names.map((n) => `${n} ${s.getPropertyValue(n)}`); }, [selector, NAMES]);
const firstDiff = (a, b) => { const i = a.findIndex((v, n) => v !== b[n]); return i < 0 ? '' : `${a[i]} → ${b[i]}`; };

const theme = async (query) => {
  const tab = await open(query);
  const base = await colours(tab, '[data-rse-segment]');
  const inner = '[data-rse-segment] .rse-learning-box';
  const baseValues = await values(tab, inner);
  for (const where of ['html', '[data-rse-segment]', '[data-rse-segment] .rse-learning-box']) {
    for (const value of ['dark', 'contrast', 'auto']) {
      if (value === 'auto') await tab.emulateMedia({ colorScheme: 'dark' });
      await tab.evaluate(([w, v]) => document.querySelector(w).setAttribute('data-rse-theme', v), [where, value]);
      const now = await colours(tab, '[data-rse-segment]');
      ok(`${query}: theme ${value} on ${where} changes the material`, !firstDiff(base, now), firstDiff(base, now));
      const nowValues = await values(tab, inner);
      ok(`${query}: theme ${value} on ${where} changes a token`, !firstDiff(baseValues, nowValues), firstDiff(baseValues, nowValues));
      await tab.evaluate((w) => document.querySelector(w).removeAttribute('data-rse-theme'), where);
      await tab.emulateMedia({ colorScheme: 'light' });
    }
  }
  await tab.context().close();
};

/** The markup of docs/learning.md with no page CSS of its own, on a dark page. */
const bare = async () => {
  const tab = await open('');
  const bg = await tab.evaluate(() => {
    document.documentElement.setAttribute('data-rse-theme', 'dark');
    document.body.innerHTML = '<main data-rse-segment="em1" data-rse-area="lct"><p>Texto</p></main>';
    return getComputedStyle(document.querySelector('main')).backgroundColor;
  });
  ok('the context paints its own page', bg === 'rgb(255, 255, 255)', bg);
  await tab.context().close();
};

/** The DOM React's Radio renders: className on the label, every other prop on the input. */
const answers = async () => {
  const tab = await open('');
  const found = await tab.evaluate(() => {
    const mark = (n) => getComputedStyle(n).boxShadow;
    const [right, wrong] = ['right', 'wrong'].map((r) => document.querySelector(`.rse-learning-option[data-result="${r}"]`));
    const words = [right, wrong].map((n) => [n.querySelector('.rse-learning-option__mark')?.textContent.trim(), !!n.querySelector('.rse-learning-option__mark svg')].join());
    const expected = mark(right);
    right.removeAttribute('data-result');
    right.querySelector('input').setAttribute('data-result', 'right');
    return { words, same: expected !== 'none' && mark(right) === expected };
  });
  ok('a marked option says so in words and with an icon', found.words.join('|') === 'Certa,true|Errada,true', found.words.join('|'));
  ok('a React Radio can carry the result', found.same);
  await tab.context().close();
};

const isolation = async () => {
  const tab = await open('', { page: 'templates/landing-page/LandingPage.dc.html' });
  await tab.waitForTimeout(1200);
  const before = await colours(tab, 'body');
  ok('landing page rendered', before.length > 100, String(before.length));
  await tab.addStyleTag({ content: readFileSync(join(ROOT, 'dist/learning.css'), 'utf8') });
  const after = await colours(tab, 'body');
  ok('the layer changes an institutional page', !firstDiff(before, after), firstDiff(before, after));
  await tab.context().close();
};

const action = async () => {
  const bg = (tab, sel) => tab.$eval(sel, (n) => getComputedStyle(n).backgroundColor);
  const tab = await open('segment=em2&area=mat&volume=2');
  ok('action inside a context is not indigo', await bg(tab, '[data-rse-segment] .rse-button--primary') === INDIGO);
  ok('action outside a context is not purple', await bg(tab, '[data-outside] .rse-button--primary') === PURPLE);
  await tab.evaluate(() => document.querySelector('[data-rse-segment]').setAttribute('data-rse-segment', 'ef'));
  ok('an unknown segment activates the layer', await bg(tab, '[data-rse-segment] .rse-button--primary') === PURPLE);
  await tab.context().close();
};

const width = async (query) => {
  const tab = await open(query);
  await tab.evaluate(() => {
    const long = 'Desenvolvimento socioeconômico, interdisciplinaridade e responsabilidade socioambiental';
    document.querySelectorAll('.rse-learning-title,.rse-learning-tag > span,.rse-learning-result > span,.rse-learning-label,.rse-learning-note,.rse-learning-actions li,[data-long]').forEach((n) => { n.textContent = long; });
  });
  for (const w of [320, 390, 768, 1280]) {
    await tab.setViewportSize({ width: w, height: 800 });
    const over = await tab.evaluate(() => {
      const root = document.querySelector('[data-rse-segment]');
      const cut = [...root.querySelectorAll('.rse-learning-tag > span,.rse-learning-option,.rse-learning-title,.rse-learning-card__face,.rse-learning-object,.rse-learning-result,.rse-learning-box,.rse-learning-label,.rse-learning-note,.rse-learning-actions')].filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.className || n.parentNode.className);
      return [document.documentElement.scrollWidth - innerWidth, cut.join(', ')];
    });
    ok(`${query} at ${w}px`, over[0] <= 0 && !over[1], `page +${over[0]}px; cut: ${over[1]}`);
  }
  await tab.context().close();
};

const axe = async (query) => {
  const tab = await open(query);
  await tab.addScriptTag({ content: axeSource });
  const found = await tab.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.flatMap((v) => v.nodes.map((n) => `${v.id} ${n.target}`)));
  ok(`${query}: axe`, !found.length, found.slice(0, 3).join(' | '));
  await tab.context().close();
};

const keyboard = async () => {
  const tab = await open('segment=em1&area=lct');
  const card = tab.locator('.rse-learning-card').first();
  const hidden = () => card.evaluate((n) => [...n.querySelectorAll('.rse-learning-card__face')].map((f) => f.getAttribute('aria-hidden')).join());
  await tab.locator('.rse-learning-card').first().evaluate((n) => n.scrollIntoView());
  await tab.locator('[data-before-cards]').focus();
  await tab.keyboard.press('Tab');
  ok('Tab reaches the study card', await card.evaluate((n) => n === document.activeElement));
  ok('the card shows its focus ring', await card.evaluate((n) => getComputedStyle(n).outlineStyle !== 'none' && parseFloat(getComputedStyle(n).outlineWidth) >= 2));
  for (const [key, pressed, faces] of [['Enter', 'true', 'true,false'], ['Space', 'false', 'false,true']]) {
    await tab.keyboard.press(key);
    ok(`${key} turns the card`, await card.getAttribute('aria-pressed') === pressed && await hidden() === faces);
  }
  await tab.context().close();
};

// ─── The showcase chapter 05 (showcase/learning.js) ─────────────────────────
const SHOWCASE = 'showcase/index.html';
const ctxOf = (tab) => tab.evaluate(() => { const n = document.querySelector('[data-md-preview]'); return n ? ['segment', 'area', 'stage', 'volume'].map((k) => n.getAttribute(`data-rse-${k}`) ?? '-').join('/') : 'no preview'; });
/** Runs a showcase check; a missing element is a failed check, not a crash. */
const onShowcase = (name, fn) => async () => {
  const tab = await open('', { page: SHOWCASE });
  try { await fn(tab); } catch (e) { ok(`${name}: ${e.message.split('\n')[0]}`, false); }
  await tab.context().close();
};
const matrix = onShowcase('showcase matrix', async (tab) => {
  ok('showcase matrix: default context', await ctxOf(tab) === 'em1/chs/-/1', await ctxOf(tab));
  ok('showcase matrix: a cover and a cube', await tab.$$eval('[data-md-preview] svg', (n) => n.length) >= 2);
  const segments = await tab.$$eval('#md-segment option', (o) => o.map((n) => n.value).join());
  ok('showcase matrix: only the segments that have books', segments === 'em1,em2,em3,ei', segments);
  await tab.selectOption('#md-segment', 'ei');
  ok('showcase matrix: Infantil takes a stage', await ctxOf(tab) === 'ei/-/bebes/1', await ctxOf(tab));
  ok('showcase matrix: five stages', await tab.$$eval('#md-key option', (o) => o.length) === 5);
  await tab.selectOption('#md-segment', 'em1');
  await tab.selectOption('#md-volume', '4');
  await tab.selectOption('#md-segment', 'ei');
  const volume = await tab.$eval('[data-md-preview]', (n) => n.getAttribute('data-rse-volume'));
  ok('showcase matrix: volume clamps to Infantil', ['1', '2'].includes(volume), volume);
  for (const [s, v] of [['em2', '3'], ['em3', '2'], ['ei', '2'], ['em1', '1'], ['em2', '4']]) {
    await tab.selectOption('#md-segment', s);
    await tab.selectOption('#md-volume', v);
  }
  // Ids drawn in chapter 05 must not collide with any id on the page.
  const clash = await tab.evaluate(() => {
    const all = [...document.querySelectorAll('[id]')].map((x) => x.id);
    return [...document.querySelectorAll('[id^="md-"] [id], #mount-md-matrix [id], #mount-md-parts [id]')].map((x) => x.id).filter((id) => all.filter((y) => y === id).length > 1);
  });
  ok('showcase matrix: gradient ids stay unique', !clash.length, [...new Set(clash)].join());
  await tab.selectOption('#md-segment', 'em1');
  await tab.selectOption('#md-key', 'chs');
  await tab.selectOption('#md-volume', '1');
  const swatch = await tab.$eval('[data-md-swatch="key"]', (n) => n.textContent);
  ok('showcase matrix: the key swatch shows the context value', swatch.toLowerCase().includes('#b14d3d'), swatch);
});

const parts = onShowcase('showcase parts', async (tab) => {
  const root = '#mount-md-parts [data-rse-segment]';
  const base = await colours(tab, root);
  ok('showcase parts: rendered', base.length > 20, String(base.length));
  for (const value of ['dark', 'contrast', 'auto']) {
    if (value === 'auto') await tab.emulateMedia({ colorScheme: 'dark' });
    else await tab.evaluate((v) => document.documentElement.setAttribute('data-rse-theme', v), value);
    const now = await colours(tab, root);
    ok(`showcase parts: page theme ${value} changes the material`, !firstDiff(base, now), firstDiff(base, now));
    await tab.evaluate(() => document.documentElement.removeAttribute('data-rse-theme'));
    await tab.emulateMedia({ colorScheme: 'light' });
  }
  const shown = (seg) => tab.$$eval(`#mount-md-parts [data-md-only="${seg}"]`, (ns) => ns.filter((x) => getComputedStyle(x).display !== 'none').length);
  ok('showcase parts: Médio hides what only Infantil has', await shown('ei') === 0, String(await shown('ei')));
  const note = () => tab.$eval('#mount-md-parts .rse-learning-note', (n) => getComputedStyle(n).display !== 'none');
  ok('showcase parts: teacher note hidden for the student', !(await note()));
  await tab.click('[data-md-teacher]');
  ok('showcase parts: teacher view shows the note', await note() && await tab.$eval(root, (n) => n.getAttribute('data-rse-audience')) === 'teacher' && await tab.getAttribute('[data-md-teacher]', 'aria-pressed') === 'true');
  await tab.click('[data-md-teacher]');
  ok('showcase parts: teacher view goes away again', !(await note()));
  const card = tab.locator('#mount-md-parts .rse-learning-card').first();
  await card.focus();
  await tab.keyboard.press('Enter');
  ok('showcase parts: Enter turns a study card', await card.getAttribute('aria-pressed') === 'true' && await card.evaluate((n) => n.querySelectorAll('.rse-learning-card__face')[1].getAttribute('aria-hidden')) === 'false');
  ok('showcase parts: the card shows its focus ring', await card.evaluate((n) => getComputedStyle(n).outlineStyle !== 'none'));
  await tab.selectOption('#md-segment', 'ei');
  ok('showcase parts: follows the chosen context', await tab.$eval(root, (n) => n.getAttribute('data-rse-segment')) === 'ei');
  ok('showcase parts: Infantil hides what only Médio has', await shown('em') === 0, String(await shown('em')));
});

const book = onShowcase('showcase book', async (tab) => {
  // React paints each mount after load: wait for the chapter's own frame before reading the page.
  await tab.waitForSelector('#md-livro iframe', { timeout: 10000 }).catch(() => {});
  const frames = await tab.$$eval('iframe[src$="templates/digital-book/index.html"]', (f) => f.map((x) => [x.closest('section')?.id, x.title]));
  const inChapter = frames.find(([id]) => id === 'md-livro');
  ok('showcase book: runs inside chapter 05', !!inChapter, JSON.stringify(frames));
  ok('showcase book: its frame title is its own', new Set(frames.map(([, t]) => t)).size === frames.length, JSON.stringify(frames));
  ok('showcase book: phone, tablet and desktop widths', await tab.$$eval('#md-livro .sc-device button', (b) => b.length) === 3);
  await tab.setViewportSize({ width: 360, height: 800 });
  const over = await tab.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok('showcase book: no sideways scroll at 360 px', over <= 0, `+${over}px`);
});

const spy = onShowcase('showcase nav', async (tab) => {
  await tab.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.getElementById('md-contextos').scrollIntoView(); });
  await tab.waitForTimeout(300);
  const current = await tab.$$eval('[data-spy][aria-current="true"]', (a) => a.map((x) => x.dataset.spy).join());
  ok('showcase nav: chapter 05 is the current chapter inside it', current === 'material-didatico', current);
});

const AXE = [
  ...['lct', 'mat', 'cnt', 'chs'].map((a, i) => `segment=em${(i % 3) + 1}&area=${a}&volume=${i + 1}`),
  ...['bebes', 'bem-pequenas-1', 'bem-pequenas-2', 'pequenas-1', 'pequenas-2'].map((s, i) => `segment=ei&stage=${s}&volume=${(i % 2) + 1}`),
  'segment=em1&audience=teacher', 'segment=ei&audience=teacher',
];
await Promise.all([
  theme('segment=em3&area=chs'), theme('segment=ei&stage=bebes'), bare(), answers(), isolation(), action(), keyboard(),
  width('segment=em1&area=lct&audience=teacher'), width('segment=ei&stage=pequenas-1'), matrix(), parts(), book(), spy(),
]);
await Promise.all(AXE.map(axe));
await browser.close();
server.close();

for (const p of problems) console.error(`  ${p}`);
if (problems.length) { console.error(`test-learning FAILED — ${problems.length} problem(s)`); process.exit(1); }
console.log(`test-learning OK — ${checks} checks`);
