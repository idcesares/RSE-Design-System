#!/usr/bin/env node
// The digital book (templates/digital-book/) in a real browser: paging, summary, resume, reading helpers,
// marks, figures, questions, study cards, the platform adapter, widths, keyboard, axe, student edition.
//
//   node scripts/test-book.mjs
//   node scripts/test-book.mjs --only=marks   # the groups whose name starts with it
//
// Needs `playwright` (with Chromium) and `axe-core`, like test-pages.mjs.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTools, serve } from './lib/browser.mjs';
import { studentEdition } from '../learning/student-edition.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = 'templates/digital-book/index.html';
const STUDENT = 'templates/digital-book/aluno.html';
const { chromium, axeSource } = await loadTools('test-book');
const { server, origin } = await serve(ROOT);
const browser = await chromium.launch();
const problems = [];
let checks = 0;
const ok = (name, pass, detail = '') => { checks++; if (!pass) problems.push(`${name}${detail ? `: ${detail}` : ''}`); };

/** Opens the book and waits for the reader. `init` runs before any page script. */
async function open(query = '', { width = 390, height = 844, init, page = PAGE, context, html } = {}) {
  const ctx = context ?? await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  const tab = await ctx.newPage();
  tab.on('pageerror', (e) => problems.push(`${page}?${query} (${width}px): ${e.message}`));
  tab.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) problems.push(`${page}?${query} console: ${m.text()}`); });
  tab.on('response', (r) => { if (r.status() >= 400) problems.push(`${page}?${query}: ${r.status()} ${r.url().replace(origin, '')}`); });
  // image-slot looks for saved picks next to the page; a book without them is normal.
  await tab.route('**/.image-slots.state.json', (route) => route.fulfill({ contentType: 'application/json', body: '{}' }));
  await tab.route(`**/${STUDENT}*`, (route) => route.fulfill({ contentType: 'text/html', body: studentEdition(readFileSync(join(ROOT, PAGE), 'utf8')) }));
  if (html) await serveEdited(tab, html);
  if (init) await tab.addInitScript(init);
  await tab.goto(`${origin}${page}?${query}`, { waitUntil: 'load' });
  await tab.addStyleTag({ content: '*,*::before,*::after{transition:none!important}' });
  await tab.waitForSelector('.rse-book-bar', { state: 'attached', timeout: 8000 });
  return tab;
}
/** Serves the template with an edit, to test markup the example does not have. */
const serveEdited = (tab, edit) => tab.route(`**/${PAGE}*`, (route) => route.fulfill({ contentType: 'text/html', body: edit(readFileSync(join(ROOT, PAGE), 'utf8')) }));
const PAGES = 7;
const visible = (tab) => tab.evaluate(() => [...document.querySelectorAll('[data-book-page]')].findIndex((p) => !p.hidden));
const events = (tab) => tab.evaluate(() => { window.__ev = []; for (const t of ['page', 'answer', 'mark', 'lesson-end']) document.addEventListener('rse-learning:' + t, (e) => window.__ev.push([t, e.detail])); });
const fired = (tab, type) => tab.evaluate((t) => window.__ev.filter((e) => e[0] === t).map((e) => e[1]), type);
const go = (tab, n) => tab.evaluate((i) => { const b = document.querySelector(`[data-book-go="${i < 0 ? 'prev' : 'next'}"]`); for (let k = 0; k < Math.abs(i); k++) b.click(); }, n);
/** Selects characters [a, b) of the n-th paragraph of the visible page and lets the reader see it. */
const select = (tab, n, a, b) => tab.evaluate(([n, a, b]) => {
  const p = [...document.querySelectorAll('[data-book-page]:not([hidden]) p.rse-learning-child, [data-book-page]:not([hidden]) .rse-book-sheet > p:not(.rse-learning-note)')][n];
  const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
  const at = (k) => { let t; while ((t = walker.nextNode())) { if (k <= t.length) return [t, k]; k -= t.length; } };
  const [s, so] = at(a); walker.currentNode = p; const [e, eo] = at(b);
  const r = document.createRange(); r.setStart(s, so); r.setEnd(e, eo);
  getSelection().removeAllRanges(); getSelection().addRange(r);
  document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  return r.toString();
}, [n, a, b]);

// ─── Paging, summary, resume ────────────────────────────────────────────────
const paging = async () => {
  const tab = await open();
  await events(tab);
  ok('one page at a time, the cover first', await visible(tab) === 0 && await tab.$$eval('[data-book-page]:not([hidden])', (p) => p.length) === 1);
  await tab.click('[data-book-start]');
  ok('Começar a ler opens the next page', await visible(tab) === 1);
  await tab.click('[data-book-go="next"]:visible');
  ok('Próxima moves on', await visible(tab) === 2);
  ok('focus goes to the page heading', await tab.evaluate(() => document.activeElement.matches('[data-book-page]:not([hidden]) h1, [data-book-page]:not([hidden]) h2')));
  ok('the title follows the page', (await tab.title()).startsWith('Aula 1'), await tab.title());
  await tab.click('[data-book-go="prev"]:visible');
  ok('Anterior moves back', await visible(tab) === 1);
  const pages = await fired(tab, 'page');
  ok('rse-learning:page carries index and title', pages.length === 3 && pages[1].index === 2 && pages[1].title.startsWith('Aula 1'), JSON.stringify(pages));
  await tab.click('[data-book-open="summary"]:visible');
  ok('the summary is a modal dialog', await tab.$eval('[data-book-dialog="summary"]', (d) => d.open && d.matches(':modal')));
  ok('the summary lists every page', (await tab.$$eval('[data-book-dialog="summary"] [data-book-to]', (a) => a.length)) === PAGES);
  await tab.keyboard.press('Escape');
  ok('Escape closes the summary and returns focus', await tab.evaluate(() => !document.querySelector('[data-book-dialog="summary"]').open && document.activeElement.matches('[data-book-open="summary"]')));
  await tab.click('[data-book-open="summary"]:visible');
  await tab.click('[data-book-dialog="summary"] [data-book-to="3"]');
  ok('a summary entry opens its page', await visible(tab) === 3);
  await tab.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
  await tab.waitForTimeout(400);
  await tab.reload({ waitUntil: 'load' });
  await tab.waitForSelector('[data-book-resume]', { timeout: 8000 });
  ok('after a reload the cover is shown', await visible(tab) === 0);
  await tab.click('[data-book-resume]');
  const y = await tab.evaluate(() => scrollY / (document.documentElement.scrollHeight - innerHeight));
  ok('Continuar a leitura returns to the page and place', await visible(tab) === 3 && Math.abs(y - 0.5) < 0.1, `page ${await visible(tab)}, at ${y.toFixed(2)}`);
  await tab.context().close();
};

const blocked = async () => {
  const tab = await open('', { init: () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }) });
  await tab.click('[data-book-start]');
  await go(tab, 2);
  ok('with storage blocked the book still pages', await visible(tab) === 3);
  await go(tab, -1);
  await select(tab, 1, 1, 12);
  await tab.click('[data-mark="importante"]');
  await tab.check('[data-question="q1"] input[value="b"]', { force: true });
  ok('with storage blocked marks and answers still work', await tab.evaluate(() => !!document.querySelector('mark.rse-book-mark') && document.querySelector('[data-question="q1"] input[value="b"]').checked));
  await tab.context().close();
};

// ─── Reading helpers ────────────────────────────────────────────────────────
const helpers = async () => {
  const tab = await open('', { width: 1280, height: 900 });
  await events(tab);
  await go(tab, 2);
  const stops = await tab.$$eval('[data-book-page]:not([hidden]) .rse-book-stops a', (a) => a.map((x) => x.textContent.trim()));
  ok('Nesta aula: heading, figure, boxes and object, in order', stops.length === 7 && /Subtítulo/.test(stops[0]) && /^Figura: \[Legenda/.test(stops[1]) && /Investigação/.test(stops[2]) && /Segundo/.test(stops[3]) && /Tome nota/.test(stops[4]) && /Pratique/.test(stops[5]) && /Objeto/.test(stops[6]), stops.join(' | '));
  ok('Nesta aula gives the reading time', /\d+ min/.test(await tab.$eval('[data-book-page]:not([hidden]) .rse-book-stops summary', (s) => s.textContent)));
  ok('Nesta aula is open on a desktop', await tab.$eval('[data-book-page]:not([hidden]) .rse-book-stops details', (d) => d.open));
  await tab.evaluate(() => document.querySelector('[data-book-page]:not([hidden]) figure').scrollIntoView({ block: 'start' }));
  await tab.waitForTimeout(300);
  ok('the stop in view is current', /^Figura/.test(await tab.$eval('[data-book-page]:not([hidden]) .rse-book-stops [aria-current="true"]', (a) => a.textContent.trim()).catch(() => '')));
  ok('pages with nothing to list have no Nesta aula', await tab.evaluate(() => [...document.querySelectorAll('[data-book-page]')].filter((p) => !p.hasAttribute('data-lesson')).every((p) => !p.querySelector('.rse-book-stops'))));
  await tab.check('[data-question="q1"] input[value="b"]', { force: true });
  await tab.evaluate(() => { const end = document.querySelector('[data-book-page]:not([hidden]) .rse-book-end'); end.scrollIntoView(); });
  await tab.waitForTimeout(400);
  const end = await tab.$eval('[data-book-page]:not([hidden]) .rse-book-end', (n) => n.textContent.replace(/\s+/g, ' '));
  ok('the end of the lesson counts what was done', /1 de 2 questões/.test(end), end);
  const ev = await fired(tab, 'lesson-end');
  ok('rse-learning:lesson-end is announced', ev.length === 1 && ev[0].answered === 1 && ev[0].total === 2, JSON.stringify(ev));
  await tab.click('[data-book-page]:not([hidden]) .rse-book-end a');
  ok('it links to the first unanswered question', await tab.evaluate(() => document.activeElement.closest('[data-question]')?.dataset.question === 'q2'));
  await tab.click('[data-book-open="notes"]:visible');
  ok('notes with nothing in them say so', /Nada/.test(await tab.$eval('[data-book-dialog="notes"]', (d) => d.textContent)));
  await tab.keyboard.press('Escape');
  await tab.fill('#q2-r', 'Minha resposta escrita');
  await select(tab, 1, 1, 10);
  await tab.click('[data-mark="duvida"]');
  await tab.click('[data-book-open="notes"]:visible');
  const notes = await tab.$$eval('[data-book-dialog="notes"] li', (l) => l.map((x) => x.textContent.replace(/\s+/g, ' ')));
  ok('notes gather marks and written answers', notes.length === 2 && notes.some((n) => /Dúvida/.test(n)) && notes.some((n) => /Minha resposta/.test(n)), notes.join(' | '));
  await tab.keyboard.press('Escape');
  await go(tab, 2);
  await tab.click('[data-book-open="notes"]:visible');
  await tab.click('[data-book-dialog="notes"] li a >> nth=0');
  ok('a note takes you to its place, on another page', await tab.evaluate(() => !document.querySelector('[data-book-dialog="notes"]').open
    && document.activeElement.closest('[data-book-page]:not([hidden])')?.dataset.title?.startsWith('Aula 1') && !!document.activeElement.closest('mark.rse-book-mark, p')));
  await tab.context().close();
};

// ─── Marks and figures ──────────────────────────────────────────────────────
const marks = async () => {
  const tab = await open();
  await events(tab);
  await tab.click('[data-book-start]');
  await go(tab, 1);
  const text = await select(tab, 1, 1, 20);
  ok('a selection offers the three marks', await tab.$$eval('.rse-book-marker:not([hidden]) [data-mark]', (b) => b.map((x) => x.dataset.mark).join()) === 'importante,duvida,revisar');
  await tab.click('[data-mark="importante"]');
  ok('the mark wraps the words', await tab.$$eval('mark.rse-book-mark[data-kind="importante"]', (m) => m.map((x) => x.textContent).join('')) === text);
  ok('rse-learning:mark is announced', (await fired(tab, 'mark'))[0]?.kind === 'importante');
  await select(tab, 0, 90, 125);
  await tab.focus('[data-mark="revisar"]');
  await tab.keyboard.press('Enter');
  ok('a mark across an inline element and by keyboard', (await tab.$$eval('mark.rse-book-mark[data-kind="revisar"]', (m) => m.length)) >= 2);
  const marked = () => tab.$$eval('mark.rse-book-mark', (m) => m.map((x) => `${x.dataset.kind}:${x.textContent}`).join('|'));
  const before = await marked();
  await tab.reload({ waitUntil: 'load' });
  await tab.waitForSelector('.rse-book-bar', { state: 'attached' });
  await tab.click('[data-book-start]');
  await go(tab, 1);
  ok('marks survive a reload on the same words', before.split('|').length >= 3 && await marked() === before, `${before} → ${await marked()}`);
  await tab.click('mark.rse-book-mark[data-kind="importante"]', { force: true });
  ok('Remover only on a mark', await tab.$$eval('.rse-book-marker:not([hidden]) [data-mark]', (b) => b.map((x) => x.dataset.mark).join()) === 'remover');
  await tab.click('[data-mark="remover"]');
  ok('Remover removes it', (await tab.$$eval('mark.rse-book-mark[data-kind="importante"]', (m) => m.length)) === 0);
  await tab.context().close();
  const changed = await open('', { init: () => {
    localStorage.setItem('rse-learning:exemplo-em1-chs-1:marks', JSON.stringify([{ block: 3, start: 1, end: 9, kind: 'duvida', head: 'stale text that is not there' }]));
  } });
  ok('a mark whose text changed is dropped', (await changed.$$eval('mark.rse-book-mark', (m) => m.length)) === 0);
  await changed.context().close();
};

const figures = async () => {
  const tab = await open();
  await tab.click('[data-book-start]');
  await go(tab, 1);
  await tab.click('[data-book-page]:not([hidden]) figure .rse-book-zoom');
  const d = '[data-book-dialog="figure"]';
  ok('a figure opens full screen', await tab.$eval(d, (x) => x.open));
  const scale = () => tab.$eval(`${d} .rse-book-zoomstage`, (s) => Number(s.dataset.scale));
  ok('a wide figure opens enlarged on a portrait phone', await scale() > 1, String(await scale()));
  await tab.click(`${d} [data-zoom="fit"]`);
  ok('Ajustar returns to the full figure', await scale() === 1);
  await tab.click(`${d} [data-zoom="in"]`);
  await tab.keyboard.press('+');
  ok('buttons and keys zoom in', await scale() > 1.4, String(await scale()));
  await tab.keyboard.press('-');
  await tab.keyboard.press('0');
  ok('keys zoom out and reset', await scale() === 1);
  await tab.keyboard.press('Escape');
  ok('Escape closes the figure and returns focus', await tab.evaluate(() => document.activeElement.matches('.rse-book-zoom')));
  await tab.context().close();
};

// ─── Questions and study cards ──────────────────────────────────────────────
const questions = async () => {
  const student = await open('', { page: STUDENT });
  ok('without checkAnswer there is no Conferir', (await student.$$eval('[data-book-check]', (b) => b.length)) === 0);
  await student.context().close();

  // The chapter end on the last page counts every lesson and leads back to the first open question.
  const end = await open('', { width: 390, height: 844 });
  await go(end, 6);
  ok('the last page ends the chapter', /Fim do capítulo/.test(await end.$eval('[data-book-page]:not([hidden]) .rse-book-end', (e) => e.textContent)));
  ok('and counts the questions of every lesson', /0 de 6 questões/.test(await end.$eval('[data-book-page]:not([hidden]) .rse-book-end', (e) => e.textContent)));
  await end.click('[data-book-page]:not([hidden]) .rse-book-end a');
  ok('Responder agora opens Aula 1 with focus in its first question', await end.evaluate(() => {
    const page = document.querySelector('[data-book-page]:not([hidden])');
    return page.getAttribute('data-title').startsWith('Aula 1') && !!document.activeElement.closest('[data-question="q1"]');
  }));
  await end.context().close();

  const tab = await open('', { width: 1280, height: 900 });
  await events(tab);
  await go(tab, 2);
  await tab.check('[data-question="q1"] input[value="c"]', { force: true });
  await tab.click('[data-question="q1"] [data-book-check]');
  await tab.waitForSelector('[data-question="q1"] .rse-learning-result');
  ok('a right answer is marked with icon and word', await tab.$eval('[data-question="q1"] input[value="c"]', (i) => {
    const o = i.closest('.rse-learning-option');
    return o.dataset.result === 'right' && !!o.querySelector('.rse-learning-option__mark svg') && /Certa/.test(o.textContent);
  }));
  ok('the result is announced', await tab.$eval('[data-question="q1"] .rse-learning-result', (r) => !!r.closest('[role="status"]')));
  const answered = await fired(tab, 'answer');
  ok('rse-learning:answer carries the result', answered.some((a) => a.id === 'q1' && a.answer === 'c' && a.result?.right === true), JSON.stringify(answered));
  await tab.fill('#q2-r', 'Texto salvo');
  await tab.waitForTimeout(500);
  await tab.reload({ waitUntil: 'load' });
  await tab.waitForSelector('.rse-book-bar', { state: 'attached' });
  ok('answers are kept', await tab.evaluate(() => document.querySelector('[data-question="q1"] input[value="c"]').checked && document.querySelector('#q2-r').value === 'Texto salvo'));
  await tab.context().close();

  const reject = () => Object.defineProperty(window, 'RSE_BOOK_CHECK', { value: () => Promise.reject(new Error('offline')), writable: false });
  const failing = await open('', { width: 1280, init: reject });
  await go(failing, 2);
  await failing.check('[data-question="q1"] input[value="b"]', { force: true });
  await failing.click('[data-question="q1"] [data-book-check]');
  await failing.waitForTimeout(300);
  ok('a failed check keeps the answer and offers a retry', await failing.evaluate(() => {
    const q = document.querySelector('[data-question="q1"]');
    const b = q.querySelector('[data-book-check]');
    return q.querySelector('input[value="b"]').checked && /Tente de novo/.test(q.textContent) && !b.disabled && b.getAttribute('aria-disabled') !== 'true';
  }));
  await failing.context().close();

  const never = await open('', { width: 1280, init: () => Object.defineProperty(window, 'RSE_BOOK_CHECK', { value: () => new Promise(() => {}), writable: false }) });
  await go(never, 2);
  await never.check('[data-question="q1"] input[value="b"]', { force: true });
  await never.click('[data-question="q1"] [data-book-check]');
  ok('the button waits while the platform checks', await never.$eval('[data-question="q1"] [data-book-check]', (b) => b.disabled || b.getAttribute('aria-disabled') === 'true'));
  await never.waitForTimeout(10500);
  ok('a check with no reply gives up after 10 s', await never.evaluate(() => /Tente de novo/.test(document.querySelector('[data-question="q1"]').textContent)));
  await never.context().close();
};

const cards = async () => {
  const tab = await open('', { width: 1280 });
  await go(tab, 6);
  await tab.click('[data-card="f1"]');
  ok('a card turns', await tab.$eval('[data-card="f1"]', (c) => c.getAttribute('aria-pressed') === 'true'));
  await tab.click('[data-card="f1"] ~ * [data-book-know="sei"], .rse-book-card:has([data-card="f1"]) [data-book-know="sei"]');
  await tab.click('.rse-book-card:has([data-card="f2"]) [data-book-know="rever"]');
  await tab.reload({ waitUntil: 'load' });
  await tab.waitForSelector('.rse-book-bar', { state: 'attached' });
  await go(tab, 6);
  ok('Já sei and Rever are kept', await tab.evaluate(() => ['f1:sei', 'f2:rever'].every((x) => { const [c, k] = x.split(':'); return document.querySelector(`.rse-book-card:has([data-card="${c}"]) [data-book-know="${k}"]`).getAttribute('aria-pressed') === 'true'; })));
  await tab.click('[data-book-only]');
  ok('Só os que faltam hides what I know', await tab.evaluate(() => document.querySelector('.rse-book-card:has([data-card="f1"])').hidden && !document.querySelector('.rse-book-card:has([data-card="f2"])').hidden));
  await tab.context().close();
};

// ─── Widths, keyboard, axe, student edition ─────────────────────────────────
const widths = async (query) => {
  for (const [w, h] of [[320, 568], [390, 844], [768, 1024], [1120, 800], [1440, 900], [844, 390]]) {
    const tab = await open(query, { width: w, height: h });
    const start = await tab.$eval('[data-book-start]', (b) => b.getBoundingClientRect().bottom <= innerHeight - document.querySelector('.rse-book-bar').getBoundingClientRect().height * (innerWidth < 1120 ? 1 : 0));
    ok(`${query} ${w}×${h}: Começar a ler in the first screen`, start);
    for (let p = 0; p < PAGES; p++) {
      const over = await tab.evaluate(() => {
        const cut = [...document.querySelectorAll('[data-book-page]:not([hidden]) *, .rse-book-bar *')].filter((n) => n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).overflowX === 'visible' && n.clientWidth > 0 && !n.closest('svg, image-slot')).map((n) => n.className || n.tagName);
        return [document.documentElement.scrollWidth - innerWidth, [...new Set(cut)].slice(0, 4).join(', ')];
      });
      ok(`${query} ${w}×${h} page ${p}`, over[0] <= 0 && !over[1], `page +${over[0]}px; cut: ${over[1]}`);
      await go(tab, 1);
    }
    await tab.context().close();
  }
};

const keyboard = async () => {
  const tab = await open('', { width: 1280 });
  await tab.focus('[data-book-start]');
  await tab.keyboard.press('Enter');
  ok('Enter on Começar a ler', await visible(tab) === 1);
  await tab.focus('[data-book-go="next"]:visible');
  await tab.keyboard.press('Space');
  ok('Space on Próxima', await visible(tab) === 2);
  await tab.focus('[data-book-open="notes"]:visible');
  await tab.keyboard.press('Enter');
  ok('Notes opens by keyboard with focus inside', await tab.evaluate(() => !!document.activeElement.closest('[data-book-dialog="notes"]')));
  await tab.keyboard.press('Escape');
  ok('and returns focus', await tab.evaluate(() => document.activeElement.matches('[data-book-open="notes"]')));
  ok('the desktop shows the side tab and the bar on top, not the thumb bar', await tab.evaluate(() => getComputedStyle(document.querySelector('.rse-book-tab')).display !== 'none'
    && getComputedStyle(document.querySelector('.rse-book-bar')).display === 'none' && !!document.querySelector('.rse-book-top [data-book-open="summary"]').offsetWidth));
  await tab.click('[data-book-open="summary"]:visible');
  ok('the summary drawer lists every page', (await tab.$$eval('[data-book-dialog="summary"] [data-book-to]', (a) => a.length)) === PAGES);
  await tab.keyboard.press('Escape');
  await tab.context().close();
};

const axe = async (query, page = PAGE) => {
  const tab = await open(query, { width: 390, page });
  await tab.addScriptTag({ content: axeSource });
  for (let p = 0; p < PAGES; p++) {
    const found = await tab.evaluate(async () => (await window.axe.run(document, { preload: false, runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.flatMap((v) => v.nodes.map((n) => `${v.id} ${n.target}`)));
    ok(`${page.split('/').pop()}?${query} page ${p}: axe`, !found.length, found.slice(0, 3).join(' | '));
    await go(tab, 1);
  }
  await tab.context().close();
};

// ─── What the review found ──────────────────────────────────────────────────
const robust = async () => {
  // A mark whose words moved is not put on other words.
  const tab = await open();
  await go(tab, 2);
  const text = await select(tab, 1, 40, 60);
  await tab.click('[data-mark="importante"]');
  await serveEdited(tab, (h) => h.replaceAll('O texto é da FTD', 'NOVO. O texto é da FTD'));
  await tab.reload({ waitUntil: 'load' });
  await tab.waitForSelector('.rse-book-bar', { state: 'attached' });
  const after = await tab.$$eval('mark.rse-book-mark', (m) => m.map((x) => x.textContent).join(''));
  ok('a mark whose words moved is dropped, not moved', after === '' || after === text, `${text} → ${after}`);
  // The Remover toolbar does not outlive its mark.
  await go(tab, 2);
  await select(tab, 1, 1, 12);
  await tab.click('[data-mark="duvida"]');
  await tab.click('mark.rse-book-mark', { force: true });
  await tab.keyboard.press('Escape');
  ok('Escape hides the mark toolbar', await tab.$eval('.rse-book-marker', (m) => m.hidden));
  await tab.click('mark.rse-book-mark', { force: true });
  await go(tab, 1);
  ok('changing page hides the mark toolbar', await tab.$eval('.rse-book-marker', (m) => m.hidden));
  // Removing a mark by keyboard, from the notes.
  await tab.focus('[data-book-open="notes"]:visible');
  await tab.keyboard.press('Enter');
  await tab.focus('[data-book-dialog="notes"] [data-note-remove]');
  await tab.keyboard.press('Enter');
  ok('a mark is removed from the notes by keyboard', await tab.evaluate(() => !document.querySelector('mark.rse-book-mark') && !!document.activeElement.closest('[data-book-dialog="notes"]')));
  await tab.keyboard.press('Escape');
  // One reader per book.
  ok('a second initBook on the same book is refused', await tab.evaluate(() => { try { RSE.learning.initBook(document.getElementById('livro')); return false; } catch (e) { return /already/.test(e.message); } }));
  await tab.context().close();

  // A slow check answers the answer that was sent, not the one chosen since.
  const slow = await open('', { width: 1280, init: () => Object.defineProperty(window, 'RSE_BOOK_CHECK', { value: (id, a) => new Promise((r) => setTimeout(() => r({ right: a === 'c' }), 600)), writable: false }) });
  await go(slow, 2);
  await slow.check('[data-question="q1"] input[value="c"]', { force: true });
  await slow.click('[data-question="q1"] [data-book-check]');
  await slow.check('[data-question="q1"] input[value="b"]', { force: true });
  await slow.waitForTimeout(900);
  ok('a reply for an answer since changed is not shown', await slow.evaluate(() => {
    const q = document.querySelector('[data-question="q1"]');
    return !q.querySelector('.rse-learning-option[data-result]') && !/Resposta certa/.test(q.textContent);
  }));
  await slow.context().close();

  // Saved state of the wrong shape is ignored.
  const corrupt = await open('', { init: () => { const k = 'rse-learning:exemplo-em1-chs-1:'; localStorage.setItem(k + 'answers', 'null'); localStorage.setItem(k + 'marks', '{}'); localStorage.setItem(k + 'cards', '[1]'); localStorage.setItem(k + 'position', '"x"'); } });
  await corrupt.click('[data-book-start]');
  ok('saved state of the wrong shape is ignored', await visible(corrupt) === 1);
  await corrupt.context().close();

  // Ids with accents, and a lesson with nothing to list.
  const accents = await open('', { width: 1280, html: (h) => h.replace('<h3>[Subtítulo da aula 1]</h3>', '<h3 id="introdução">[Subtítulo da aula 1]</h3>').replaceAll('q2-r', 'resposta-ação')
    .replace('<section data-book-page data-title="É hora de retomar"', '<section data-book-page data-lesson data-title="Aula vazia"><h2>[Aula vazia]</h2><p>[Só texto.]</p></section>\n    <section data-book-page data-title="É hora de retomar"') });
  await go(accents, 2);
  await accents.click('[data-book-page]:not([hidden]) .rse-book-stops a >> nth=0');
  ok('a stop whose id has accents is reached', await accents.evaluate(() => document.activeElement.id === 'introdução'));
  await accents.fill('#resposta-ação', 'Resposta');
  await accents.click('[data-book-open="notes"]:visible');
  await accents.click('[data-book-dialog="notes"] li a >> nth=0');
  ok('a note whose id has accents is reached', await accents.evaluate(() => document.activeElement.id === 'resposta-ação'));
  ok('a lesson with nothing to list has no Nesta aula and no end panel', await accents.evaluate(() => {
    const p = document.querySelector('[data-title="Aula vazia"]');
    return !p.querySelector('.rse-book-stops') && p.querySelector('.rse-book-end')?.hidden !== false;
  }));
  // A placeholder picture is the author's: tapping it does not open the viewer.
  await accents.click('[data-book-page]:not([hidden]) figure image-slot');
  ok('a placeholder picture does not open the viewer', await accents.$eval('[data-book-dialog="figure"]', (d) => !d.open));
  await accents.context().close();

  // The mark toolbar fits a 320 px phone.
  const small = await open('', { width: 320, height: 568 });
  await go(small, 2);
  await select(small, 1, 1, 12);
  ok('the mark toolbar fits 320 px', await small.$$eval('.rse-book-marker, .rse-book-marker button', (n) => n.every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })));
  await small.context().close();
};

// A copied folder needs only the base line in ds-base.js changed: no other path to the system.
const copyable = async () => {
  for (const f of ['index.html', 'book.css']) {
    const src = readFileSync(join(ROOT, 'templates/digital-book', f), 'utf8');
    ok(`${f} reaches the system only through ds-base.js`, !src.includes('../../'), (src.match(/.{0,40}\.\.\/\.\.\/.{0,20}/) || [''])[0]);
  }
};

const edition = async () => {
  const tab = await open('', { page: STUDENT });
  ok('the student edition has no teacher node', await tab.$$eval('[data-rse-teacher-only], [data-rse-answer], .rse-learning-note', (n) => n.length) === 0);
  await tab.click('[data-book-start]');
  await go(tab, 3);
  ok('the student edition opens and pages', await visible(tab) === 4);
  await tab.context().close();
};

// A group that throws reports it and lets the others finish.
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const run = (name, fn) => (only && !name.startsWith(only) ? Promise.resolve() : fn()).catch((e) => problems.push(`${name}: ${e.message.split('\n')[0]}`));
// ─── Findings of the review of the chapter layout ──────────────────────────
const review = async () => {
  // A book whose last page is a lesson still ends the chapter.
  const lessonLast = await open('', { html: (h) => h.replace('data-title="É hora de retomar" data-book-section="É hora de retomar"', 'data-lesson data-title="É hora de retomar"') });
  await go(lessonLast, 6);
  ok('a last page that is a lesson still ends the chapter', await lessonLast.evaluate(() => [...document.querySelectorAll('[data-book-page]:not([hidden]) .rse-book-end')].some((e) => !e.hidden && /Fim do capítulo/.test(e.textContent) && /de 6 questões/.test(e.textContent))));
  await lessonLast.context().close();

  // Continuar a leitura follows the reading of this visit, not only the saved one.
  const fresh = await open();
  await fresh.click('[data-book-start]');
  await go(fresh, 2);
  await fresh.click('[data-book-open="summary"]:visible');
  await fresh.click('[data-book-dialog="summary"] [data-book-to="0"]');
  ok('back on the cover, Continuar a leitura appears for this visit', await fresh.evaluate(() => !!document.querySelector('[data-book-resume]') && /Aula 2/.test(document.querySelector('.rse-book-resume-note')?.textContent || '')));
  await fresh.click('[data-book-resume]');
  ok('and it opens the page read last', await visible(fresh) === 3);
  await fresh.context().close();

  // A jump from Nesta aula is not hidden under the reading bar.
  const jump = await open('', { width: 390, height: 844 });
  await go(jump, 2);
  await jump.click('[data-book-page]:not([hidden]) .rse-book-stops summary');
  await jump.click('[data-book-page]:not([hidden]) .rse-book-stops a >> nth=2');
  await jump.waitForTimeout(100);
  ok('a stop lands below the reading bar', await jump.evaluate(() => document.activeElement.getBoundingClientRect().top >= document.querySelector('.rse-book-top').getBoundingClientRect().bottom - 1),
    await jump.evaluate(() => `${document.activeElement.getBoundingClientRect().top} vs ${document.querySelector('.rse-book-top').getBoundingClientRect().bottom}`));
  await jump.context().close();

  // A stored mark with a broken id, or a broken page, is dropped; the notes still open.
  const broken = await open('', { init: () => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) { return /:marks$/.test(k) ? JSON.stringify([{ block: 0, start: 0, end: 3, kind: 'importante', head: 'x', text: 'x', id: 'm"1' }]) : /:position$/.test(k) ? '{"page":1.5}' : get.call(this, k); };
  } });
  await broken.click('[data-book-start]');
  await broken.click('[data-book-open="notes"]:visible');
  ok('a broken stored mark or page does not stop the notes', await broken.$eval('[data-book-dialog="notes"]', (d) => d.open));
  await broken.context().close();

  // With Só as que faltam on, Já sei keeps the keyboard in the cards.
  const deck = await open('', { width: 1280, height: 900 });
  await go(deck, 6);
  await deck.click('[data-book-only]');
  await deck.click('[data-card="f1"]');
  await deck.focus('[data-book-know="sei"] >> nth=0');
  await deck.keyboard.press('Enter');
  ok('Já sei under the filter keeps focus in the deck', await deck.evaluate(() => document.activeElement !== document.body && !!document.activeElement.closest('.rse-book-cards, .rse-book-cards-top') && !document.activeElement.closest('[hidden]')));
  await deck.context().close();

  // A lesson to read only still reports its end.
  const reading = await open('', { width: 1280, height: 900, html: (h) => h.replace('<section data-book-page data-title="É hora de retomar"', '<section data-book-page data-lesson data-title="Aula de leitura"><h2>[Aula de leitura]</h2><p>[Só texto.]</p></section>\n    <section data-book-page data-title="É hora de retomar"') });
  await events(reading);
  await go(reading, 6);
  await reading.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await reading.waitForTimeout(300);
  ok('a lesson with nothing to answer still announces its end', (await fired(reading, 'lesson-end')).some((e) => e.lesson === 'Aula de leitura'), JSON.stringify(await fired(reading, 'lesson-end')));
  await reading.context().close();
};

await Promise.all([run('paging', paging), run('blocked', blocked), run('helpers', helpers), run('marks', marks), run('figures', figures), run('questions', questions), run('cards', cards), run('keyboard', keyboard), run('edition', edition), run('robust', robust), run('copyable', copyable), run('review', review)]);
await Promise.all([run('widths em', () => widths('segment=em1&area=chs')), run('widths ei', () => widths('segment=ei&stage=bebes')), run('axe', () => axe('')), run('axe teacher', () => axe('audience=teacher')), run('axe ei', () => axe('segment=ei&stage=pequenas-2')), run('axe student', () => axe('', STUDENT))]);
await browser.close();
server.close();

for (const p of new Set(problems)) console.error(`  ${p}`);
if (problems.length) { console.error(`test-book FAILED — ${problems.length} problem(s)`); process.exit(1); }
console.log(`test-book OK — ${checks} checks`);
