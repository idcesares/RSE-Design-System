// The digital-book reader: pages, summary, resume, "Nesta aula", end of lesson, notes, marks, figures,
// questions and study cards. Everything it shows is derived from the book's own markup or from what the
// student does: it never asks the book for extra content. Markup and options: docs/learning.md.
//
//   initBook(document.getElementById('livro'), { id: 'cap-1', storage, checkAnswer });
//
// Static pages: RSE.learning.initBook from dist/learning.js. Styles: learning/book.css.

import { ICONS } from './icons.js';
import { cubeSvg } from './artwork.js';

const KINDS = { importante: 'Importante', duvida: 'Dúvida', revisar: 'Revisar' };
const BLOCKS = 'p, li, blockquote, figcaption, h3';
const WORDS_PER_MINUTE = 200;

const html = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plainText = (n) => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const isUi = (n) => !!n.closest('[data-book-ui]');
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** The id an in-page link points to, as written: a.hash is percent-encoded, so accents would not match. */
const targetOf = (a) => document.getElementById(a.getAttribute('href').slice(1));

/** Storage that never throws: blocked storage means nothing is saved, not a broken book. */
function safeStorage(custom, prefix) {
  let backend = custom;
  if (!backend) {
    try { const s = window.localStorage; backend = { get: (k) => s.getItem(k), set: (k, v) => s.setItem(k, v) }; } catch { backend = null; }
  }
  return {
    /** Saved value, or fallback when there is none, it does not parse or valid(value) says it has the wrong shape. */
    get(key, fallback, valid) {
      try {
        const raw = backend && backend.get(prefix + key);
        const v = raw == null ? fallback : JSON.parse(raw);
        return valid && !valid(v) ? fallback : v;
      } catch { return fallback; }
    },
    set(key, value) { try { if (backend) backend.set(prefix + key, JSON.stringify(value)); } catch { /* not saved */ } },
  };
}

/** Text offsets of a DOM point inside a block. */
function offsetIn(block, node, offset) {
  const r = document.createRange();
  r.selectNodeContents(block);
  r.setEnd(node, offset);
  return r.toString().length;
}

/** Wraps characters [start, end) of a block, across inline elements, in <mark> elements. */
function wrap(block, start, end, kind, id) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const parts = [];
  for (let at = 0, t; (t = walker.nextNode());) {
    const a = Math.max(start, at), b = Math.min(end, at + t.length);
    if (a < b && !isUi(t.parentNode)) parts.push([t, a - at, b - at]);
    at += t.length;
  }
  for (const [t, a, b] of parts) {
    let node = t;
    if (a > 0) node = node.splitText(a);
    if (b - a < node.length) node.splitText(b - a);
    const mark = document.createElement('mark');
    mark.className = 'rse-book-mark';
    mark.dataset.kind = kind;
    mark.dataset.id = id;
    mark.title = KINDS[kind];
    node.parentNode.replaceChild(mark, node);
    mark.appendChild(node);
  }
  return parts.length > 0;
}

function unwrap(root, id) {
  root.querySelectorAll(`mark.rse-book-mark[data-id="${id}"]`).forEach((m) => {
    const parent = m.parentNode;
    while (m.firstChild) parent.insertBefore(m.firstChild, m);
    parent.removeChild(m);
    parent.normalize();
  });
}

/**
 * Starts the reader on a book element: the one with data-rse-segment, holding [data-book-page] sections.
 * options.id names the saved state (default data-book-id). options.storage: { get(key), set(key, value) },
 * default localStorage. options.checkAnswer: (questionId, answer) => Promise<{ right, feedback? } | null>;
 * without it, "Conferir" is not shown.
 */
export function initBook(root, { id = root.dataset.bookId || 'livro', storage, checkAnswer, checkTimeout = 10000 } = {}) {
  // The reader rewrites the book (bars, wrappers, marks): a second one would double every control.
  if (root.hasAttribute('data-book-ready')) throw new Error('initBook: this book already has a reader');
  root.setAttribute('data-book-ready', '');
  const store = safeStorage(storage, `rse-learning:${id}:`);
  const pages = [...root.querySelectorAll('[data-book-page]')];
  const baseTitle = document.title;
  const desktop = matchMedia('(min-width: 1120px)');
  const emit = (type, detail) => root.dispatchEvent(new CustomEvent('rse-learning:' + type, { bubbles: true, detail }));
  const titleOf = (p) => p.dataset.title || plainText(p.querySelector('h1, h2')) || `Página ${pages.indexOf(p) + 1}`;
  const headingOf = (p) => p.querySelector('h1, h2');
  const blocks = [...root.querySelectorAll(`[data-book-page] :is(${BLOCKS})`)].filter((b) => !isUi(b));
  let current = 0;
  let resting = true;
  const on = (target, type, fn, opts) => target.addEventListener(type, fn, opts);

  // ─── Frame: reading bar, side tab, thumb bar, page footers ────────────────
  // What it shows comes from the book: data-book-name, data-book-label, each page's data-title and
  // data-book-section. The first page is the cover; the count starts after it.
  const bookName = root.dataset.bookName || baseTitle.split(' · ')[0];
  const bookLabel = root.dataset.bookLabel || '';
  const sectionOf = (p) => p.dataset.bookSection || titleOf(p);
  const last = pages.length - 1;
  const entries = () => pages.map((p, i) => `<li><button type="button" class="rse-book-entry" data-book-to="${i}"><span class="rse-book-entry__dot" aria-hidden="true"></span><span>${escapeText(titleOf(p))}</span></button></li>`).join('');
  const top = html(`<header class="rse-book-top" data-book-ui><div class="rse-book-top__in">
      <span class="rse-book-top__book">${escapeText(bookName)}</span>
      <span class="rse-book-top__now" data-book-now></span>
      <span class="rse-book-top__actions">
        <span class="rse-book-top__count" data-book-count></span>
        <button type="button" class="rse-book-top__btn" data-book-open="notes">${ICONS.bookmark}<span>Anotações</span></button>
        <button type="button" class="rse-book-top__btn" data-book-open="summary">${ICONS.list}<span class="rse-book-hidden">Sumário, página </span><span data-book-count-short></span></button>
      </span></div>
    <div class="rse-book-progress" aria-hidden="true"><span></span></div></header>`);
  const sideTab = html(`<div class="rse-book-tab" aria-hidden="true" data-book-ui><span class="rse-book-tab__cube">${cubeSvg({ segment: root.dataset.rseSegment || 'em1', id: 'rse-book-tab-cube' })}</span><span class="rse-book-tab__text"></span></div>`);
  const bar = html(`<nav class="rse-book-bar" aria-label="Navegação do livro" data-book-ui>
    <button type="button" data-book-go="prev">${ICONS['chevron-left']}<span>Anterior</span></button>
    <button type="button" data-book-open="summary">${ICONS.list}<span>Sumário</span></button>
    <button type="button" data-book-open="notes">${ICONS.bookmark}<span>Anotações</span></button>
    <button type="button" data-book-go="next">${ICONS['chevron-right']}<span>Próxima</span></button>
  </nav>`);
  root.prepend(top, sideTab);
  root.append(bar);
  const pagers = pages.map((page, i) => {
    if (i === 0) return null;
    const next = pages[i + 1];
    const pager = html(`<nav class="rse-book-pager" aria-label="Outras páginas" data-book-ui><div class="rse-book-pager__in">
      ${next ? `<button type="button" class="rse-book-pager__next" data-book-go="next"><span class="rse-book-pager__label">Próxima</span><span class="rse-book-pager__title">${escapeText(titleOf(next))}</span></button>` : ''}
      <p class="rse-book-pager__at">${i} de ${last}</p>
      <button type="button" class="rse-book-pager__prev" data-book-go="prev"><span class="rse-book-pager__label">Anterior</span><span class="rse-book-pager__title">${escapeText(titleOf(pages[i - 1]))}</span></button></div></nav>`);
    return pager;
  });
  const progress = () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    top.querySelector('.rse-book-progress>span').style.width = `${room > 0 ? Math.min(100, (scrollY / room) * 100) : 100}%`;
  };

  const dialogs = {};
  let returnFocus = null;
  let keepFocus = false;
  function dialog(name, title) {
    const d = html(`<dialog class="rse-book-dialog" data-book-dialog="${name}" aria-labelledby="rse-book-${name}-t" data-book-ui>
      <div class="rse-book-dialog__head"><h2 id="rse-book-${name}-t">${title}</h2><button type="button" class="rse-book-close" aria-label="Fechar">${ICONS.x}</button></div>
      <div class="rse-book-dialog__body"></div></dialog>`);
    d.querySelector('.rse-book-close').addEventListener('click', () => d.close());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => { if (!keepFocus && returnFocus) returnFocus.focus(); keepFocus = false; returnFocus = null; });
    root.append(d);
    dialogs[name] = d;
    return d;
  }
  function openDialog(name, opener) {
    returnFocus = opener || document.activeElement;
    dialogs[name].showModal();
    dialogs[name].querySelector('.rse-book-close').focus();
  }
  const summary = dialog('summary', 'Sumário');
  summary.classList.add('rse-book-dialog--drawer');
  summary.querySelector('.rse-book-dialog__body').innerHTML = `<p class="rse-book-drawer__book"><span class="rse-learning-label">${escapeText(bookLabel)}</span><b>${escapeText(bookName)}</b></p><ol class="rse-book-list">${entries()}</ol>`;

  function go(index, { focus = true, y = 0, announce = true } = {}) {
    current = Math.max(0, Math.min(pages.length - 1, index));
    pages.forEach((p, i) => { p.hidden = i !== current; });
    root.querySelectorAll('[data-book-to]').forEach((b) => {
      if (Number(b.dataset.bookTo) === current) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    bar.querySelector('[data-book-go="prev"]').disabled = current === 0;
    bar.querySelector('[data-book-go="next"]').disabled = current === pages.length - 1;
    const page = pages[current];
    root.toggleAttribute('data-book-cover', current === 0);
    top.querySelector('[data-book-now]').textContent = current ? sectionOf(page) : '';
    top.querySelector('[data-book-count]').textContent = current ? `${current} de ${last}` : '';
    top.querySelector('[data-book-count-short]').textContent = `${current || 1}/${last}`;
    sideTab.querySelector('.rse-book-tab__text').textContent = [bookLabel, bookName, page.hasAttribute('data-lesson') ? '' : sectionOf(page)].filter(Boolean).join(' · ');
    document.title = current === 0 ? baseTitle : `${titleOf(page)} · ${baseTitle}`;
    endSeen = false;
    scrollTo(0, y * Math.max(0, document.documentElement.scrollHeight - innerHeight));
    if (focus) { const h = headingOf(page); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    if (announce) emit('page', { index: current, title: titleOf(page) });
    remember();
    spy();
    hideMarker();
    progress();
    if (current === 0) showResume();
  }

  on(root, 'click', (e) => {
    const b = e.target.closest('[data-book-go], [data-book-to], [data-book-open], [data-book-start]');
    if (!b || !root.contains(b)) return;
    if (b.matches('[data-book-start]')) go(1);
    else if (b.dataset.bookGo) go(current + (b.dataset.bookGo === 'next' ? 1 : -1));
    else if (b.dataset.bookTo) { if (summary.open) { keepFocus = true; summary.close(); } go(Number(b.dataset.bookTo)); }
    else if (b.dataset.bookOpen === 'notes') { fillNotes(); openDialog('notes', b); }
    else openDialog(b.dataset.bookOpen, b);
  });

  // ─── Resume ────────────────────────────────────────────────────────────────
  // The place read last: this visit's, else the saved one. Kept in memory too, for blocked storage.
  let lastRead = null;
  function remember() {
    if (resting || current === 0) return;
    const room = document.documentElement.scrollHeight - innerHeight;
    lastRead = { page: current, y: room > 0 ? Math.round((scrollY / room) * 1000) / 1000 : 0 };
    store.set('position', lastRead);
  }
  let tick;
  on(window, 'scroll', () => { spy(); progress(); clearTimeout(tick); tick = setTimeout(remember, 200); }, { passive: true });

  // ─── Nesta aula ────────────────────────────────────────────────────────────
  const spies = [];
  pages.forEach((page, p) => {
    if (!page.hasAttribute('data-lesson')) return;
    const targets = [...page.querySelectorAll('h3, figure, .rse-learning-box, .rse-learning-object')]
      .filter((n) => !isUi(n) && (n.matches('.rse-learning-box') || !n.closest('.rse-learning-box')));
    if (!targets.length) return;
    const label = (n) => {
      if (n.matches('figure')) {
        // The caption without its number and credit.
        const c = n.querySelector('figcaption')?.cloneNode(true);
        c?.querySelectorAll('.rse-book-fignum, small').forEach((x) => x.remove());
        return 'Figura: ' + cut(plainText(c), 48);
      }
      if (n.matches('.rse-learning-box')) return plainText(n.querySelector('.rse-learning-tag')) || 'Box';
      if (n.matches('.rse-learning-object')) return 'Objeto digital: ' + cut(plainText(n.querySelector('b')), 40);
      return cut(plainText(n), 60);
    };
    targets.forEach((n, i) => { if (!n.id) n.id = `rse-book-p${p}-s${i}`; });
    const words = plainText(page).split(' ').filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
    const nav = html(`<nav class="rse-book-stops" aria-label="Nesta aula" data-book-ui><details><summary><span><b>Nesta aula</b>${plural(targets.length, 'parada', 'paradas')}, cerca de ${minutes} min de leitura</span>${ICONS['chevron-down']}</summary>
      <ol>${targets.map((n) => `<li><a href="#${escapeText(n.id)}">${escapeText(label(n))}</a></li>`).join('')}</ol></details></nav>`);
    const after = page.querySelector('.rse-book-head') || page.querySelector('.rse-learning-rule') || headingOf(page);
    if (after) after.after(nav); else page.prepend(nav);
    nav.querySelector('details').open = desktop.matches;
    on(nav, 'click', (e) => {
      const a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      const target = targetOf(a);
      target.tabIndex = -1;
      target.scrollIntoView({ block: 'start' });
      target.focus({ preventScroll: true });
      if (!desktop.matches) nav.querySelector('details').open = false;
    });
    spies.push([page, targets, [...nav.querySelectorAll('a')]]);
  });
  function spy() {
    for (const [page, targets, links] of spies) {
      if (page.hidden) continue;
      let at = -1;
      targets.forEach((n, i) => { if (n.getBoundingClientRect().top < innerHeight * 0.4) at = i; });
      links.forEach((a, i) => { if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
  }
  on(desktop, 'change', () => root.querySelectorAll('.rse-book-stops details').forEach((d) => { d.open = desktop.matches; }));

  // ─── Questions ─────────────────────────────────────────────────────────────
  const questions = [...root.querySelectorAll('[data-question]')];
  const answers = store.get('answers', {}, isObject);
  const answerOf = (q) => {
    const checked = [...q.querySelectorAll('fieldset input:checked')].map((i) => i.value);
    if (q.querySelector('fieldset input[type="checkbox"]')) return checked;
    if (q.querySelector('fieldset')) return checked[0] ?? null;
    const t = q.querySelector('textarea');
    return t && t.value.trim() ? t.value : null;
  };
  const answered = (q) => { const a = answerOf(q); return Array.isArray(a) ? a.length > 0 : a != null; };
  const ICON_RESULT = { right: ICONS['circle-check'], wrong: ICONS['circle-x'] };
  function clearResult(q) {
    q.querySelectorAll('.rse-learning-option[data-result]').forEach((o) => { delete o.dataset.result; });
    q.querySelectorAll('.rse-learning-option__mark').forEach((m) => m.remove());
    const status = q.querySelector('.rse-book-status');
    if (status) status.innerHTML = '';
  }
  questions.forEach((q) => {
    const qid = q.dataset.question;
    const saved = answers[qid];
    if (saved != null) {
      q.querySelectorAll('fieldset input').forEach((i) => { i.checked = Array.isArray(saved) ? saved.includes(i.value) : i.value === saved; });
      const t = q.querySelector('textarea');
      if (t && typeof saved === 'string') t.value = saved;
    }
    let typing;
    const save = () => {
      const a = answerOf(q);
      if (a == null || (Array.isArray(a) && !a.length)) delete answers[qid]; else answers[qid] = a;
      store.set('answers', answers);
      emit('answer', { id: qid, answer: a });
      updateEnds();
    };
    q.addEventListener('change', () => { clearResult(q); save(); });
    q.addEventListener('input', (e) => { if (e.target.matches('textarea')) { clearTimeout(typing); typing = setTimeout(save, 300); } });
    if (!checkAnswer || !q.querySelector('fieldset')) return;
    const box = html(`<div class="rse-book-check" data-book-ui><button class="rse-button rse-button--secondary" type="button" data-book-check>Conferir</button><div class="rse-book-status" role="status"></div></div>`);
    q.querySelector('fieldset').after(box);
    const button = box.querySelector('button'), status = box.querySelector('.rse-book-status');
    button.addEventListener('click', async () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      const a = answerOf(q);
      clearResult(q);
      if (!answered(q)) { status.innerHTML = '<p>Escolha uma resposta antes de conferir.</p>'; return; }
      button.setAttribute('aria-disabled', 'true');
      status.innerHTML = '<p>Conferindo…</p>';
      let timer;
      try {
        const result = await Promise.race([
          Promise.resolve().then(() => checkAnswer(qid, a)),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), checkTimeout); }),
        ]);
        // The student changed the answer while it was checked: this reply is for the old one.
        if (JSON.stringify(answerOf(q)) !== JSON.stringify(a)) { status.innerHTML = ''; return; }
        if (!result) { status.innerHTML = '<p>Resposta registrada.</p>'; emit('answer', { id: qid, answer: a, result: null }); return; }
        const kind = result.right ? 'right' : 'wrong';
        q.querySelectorAll('fieldset input:checked').forEach((i) => {
          const o = i.closest('.rse-learning-option');
          if (!o) return;
          o.dataset.result = kind;
          o.append(html(`<span class="rse-learning-option__mark" data-book-ui>${ICON_RESULT[kind]} ${result.right ? 'Certa' : 'Errada'}</span>`));
        });
        status.innerHTML = `<p class="rse-learning-result" data-result="${kind}">${ICON_RESULT[kind]}<span><b>${result.right ? 'Resposta certa.' : 'Ainda não.'}</b>${result.feedback ? ' ' + escapeText(result.feedback) : ''}</span></p>`;
        emit('answer', { id: qid, answer: a, result });
      } catch {
        status.innerHTML = '<p>Não foi possível conferir agora. Sua resposta está guardada. Tente de novo.</p>';
      } finally {
        clearTimeout(timer);
        button.removeAttribute('aria-disabled');
      }
    });
  });

  // ─── End of lesson ─────────────────────────────────────────────────────────
  let endSeen = false;
  // Each lesson ends with what was done in it; the last page, with the whole chapter.
  const sheetOf = (page) => [...page.querySelectorAll('.rse-book-sheet')].pop() || page;
  const lastPage = pages[last];
  const endPlaces = pages.filter((p) => p.hasAttribute('data-lesson')).map((p) => [p, false]);
  if (pages.length > 1) endPlaces.push([lastPage, true]);
  const ends = endPlaces.map(([page, chapter]) => {
    const title = chapter ? 'Fim do capítulo' : 'Fim da aula';
    const aside = html(`<aside class="rse-book-end" aria-label="${title}" data-book-ui><p class="rse-book-end__title">${title}</p><p class="rse-book-end__line">${ICONS.target}<span data-book-end-text></span></p><p data-book-end-link hidden><a class="rse-button rse-button--secondary" href="#">Responder agora</a></p></aside>`);
    sheetOf(page).append(aside);
    const scope = chapter ? root : page;
    aside.querySelector('a').addEventListener('click', (e) => {
      e.preventDefault();
      const q = questions.find((x) => scope.contains(x) && !answered(x));
      if (!q) return;
      const at = pages.indexOf(q.closest('[data-book-page]'));
      if (at !== current) go(at, { focus: false });
      const field = q.querySelector('input, textarea');
      if (field) { field.scrollIntoView({ block: 'center' }); field.focus({ preventScroll: true }); }
    });
    return [page, aside, scope, chapter];
  });
  const countsOf = (scope) => {
    const qs = questions.filter((q) => scope.contains(q));
    return { lesson: scope === root ? bookName : titleOf(scope), answered: qs.filter(answered).length, total: qs.length, marks: new Set([...scope.querySelectorAll('mark.rse-book-mark')].map((m) => m.dataset.id)).size };
  };
  function updateEnds() {
    for (const [, aside, scope] of ends) {
      const c = countsOf(scope);
      aside.hidden = c.total === 0 && c.marks === 0;
      const parts = [];
      if (c.total) parts.push(`${c.answered} de ${plural(c.total, 'questão respondida', 'questões respondidas')}`);
      if (c.marks) parts.push(plural(c.marks, 'trecho marcado', 'trechos marcados'));
      aside.querySelector('[data-book-end-text]').textContent = parts.join(' · ');
      aside.querySelector('[data-book-end-link]').hidden = c.answered === c.total;
    }
  }
  pagers.forEach((pager, i) => { if (pager) pages[i].append(pager); });
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver((list) => {
      for (const entry of list) {
        if (!entry.isIntersecting || endSeen) continue;
        const page = entry.target.closest('[data-book-page]');
        if (page.hidden || !page.hasAttribute('data-lesson')) continue;
        endSeen = true;
        emit('lesson-end', countsOf(page));
      }
    });
    // The end panel may be hidden (nothing to count): watch a mark that is always there.
    ends.forEach(([page, aside, , chapter]) => {
      if (chapter) return;
      const foot = html('<span class="rse-book-foot" aria-hidden="true" data-book-ui></span>');
      aside.after(foot);
      seen.observe(foot);
    });
  }

  // ─── Marks ─────────────────────────────────────────────────────────────────
  let marks = [];
  const marker = html('<div class="rse-book-marker" role="toolbar" aria-label="Marcar trecho" hidden data-book-ui></div>');
  root.append(marker);
  let pending = null;
  function showMarker(kinds, target) {
    pending = target;
    marker.innerHTML = kinds.map((k) => `<button type="button" data-mark="${k}">${k === 'remover' ? ICONS.x : `<span class="rse-book-swatch" data-kind="${k}"></span>`}${k === 'remover' ? 'Remover' : KINDS[k]}</button>`).join('');
    marker.hidden = false;
  }
  const hideMarker = () => { marker.hidden = true; pending = null; };
  function readSelection() {
    const sel = getSelection();
    if (!sel.rangeCount || sel.isCollapsed) return null;
    const r = sel.getRangeAt(0);
    const el = (n) => (n.nodeType === 1 ? n : n.parentElement);
    const block = el(r.startContainer).closest(BLOCKS);
    if (!block || !blocks.includes(block) || el(r.endContainer).closest(BLOCKS) !== block) return null;
    const start = offsetIn(block, r.startContainer, r.startOffset), end = offsetIn(block, r.endContainer, r.endOffset);
    return end > start && r.toString().trim() ? { block, start, end, text: r.toString() } : null;
  }
  function settle() {
    if (marker.contains(document.activeElement)) return;
    const s = readSelection();
    if (s) showMarker(Object.keys(KINDS), s); else if (pending && !pending.id) hideMarker();
  }
  const saveMarks = () => store.set('marks', marks.map(({ block, start, end, kind, head, text, id: mid }) => ({ block, start, end, kind, head, text, id: mid })));
  function addMark(s, kind, mid = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)) {
    const index = blocks.indexOf(s.block);
    const text = s.block.textContent.slice(s.start, s.end);
    if (!wrap(s.block, s.start, s.end, kind, mid)) return;
    marks.push({ block: index, start: s.start, end: s.end, kind, head: s.block.textContent.slice(0, 24), text, id: mid });
  }
  for (const m of store.get('marks', [], Array.isArray)) {
    if (!isObject(m)) continue;
    const block = blocks[m.block];
    // The text changed since: drop the mark rather than put it on other words.
    if (!block || !KINDS[m.kind] || typeof m.text !== 'string' || typeof m.id !== 'string' || !/^m[a-z0-9]+$/.test(m.id) || block.textContent.slice(0, 24) !== m.head || block.textContent.slice(m.start, m.end) !== m.text) continue;
    addMark({ block, start: m.start, end: m.end }, m.kind, m.id);
  }
  on(document, 'mouseup', () => setTimeout(settle, 0));
  on(document, 'keyup', (e) => { if (e.shiftKey || e.key === 'Shift') settle(); });
  let settling;
  on(document, 'selectionchange', () => { clearTimeout(settling); settling = setTimeout(settle, 400); });
  function removeMark(mid) {
    unwrap(root, mid);
    marks = marks.filter((m) => m.id !== mid);
    saveMarks();
    updateEnds();
  }
  // The toolbar goes with its moment: Escape, a tap elsewhere, another page.
  on(document, 'keydown', (e) => { if (e.key === 'Escape' && !marker.hidden) hideMarker(); });
  on(document, 'pointerdown', (e) => { if (pending && pending.id && !marker.contains(e.target) && !e.target.closest('mark.rse-book-mark')) hideMarker(); });
  on(marker, 'mousedown', (e) => e.preventDefault());
  on(marker, 'click', (e) => {
    const b = e.target.closest('[data-mark]');
    if (!b || !pending) return;
    if (b.dataset.mark === 'remover') removeMark(pending.id);
    else {
      const s = pending;
      addMark(s, b.dataset.mark);
      emit('mark', { kind: b.dataset.mark, text: s.text });
      getSelection().removeAllRanges();
    }
    saveMarks();
    updateEnds();
    hideMarker();
  });
  on(root, 'click', (e) => {
    const m = e.target.closest('mark.rse-book-mark');
    if (m && getSelection().isCollapsed) showMarker(['remover'], { id: m.dataset.id });
  });

  // ─── Notes ─────────────────────────────────────────────────────────────────
  const notes = dialog('notes', 'Minhas anotações');
  function fillNotes() {
    const body = notes.querySelector('.rse-book-dialog__body');
    const pageOf = (n) => pages.indexOf(n.closest('[data-book-page]'));
    const item = (target, kind, text, remove = '') => `<li><a href="#${escapeText(target)}"><span class="rse-book-note__kind">${escapeText(kind)} · ${escapeText(titleOf(pages[pageOf(document.getElementById(target))]))}</span>${escapeText(cut(text, 140))}</a>${remove}</li>`;
    const markItems = marks.map((m) => {
      const first = root.querySelector(`mark.rse-book-mark[data-id="${m.id}"]`);
      if (!first) return '';
      first.id = first.id || 'rse-book-' + m.id;
      const text = [...root.querySelectorAll(`mark.rse-book-mark[data-id="${m.id}"]`)].map((x) => x.textContent).join('');
      return item(first.id, KINDS[m.kind], text, `<button type="button" class="rse-book-note__remove" data-note-remove="${escapeText(m.id)}" aria-label="Remover a marcação: ${escapeText(cut(text, 60))}">${ICONS.x}<span>Remover</span></button>`);
    }).join('');
    const written = questions.filter((q) => q.querySelector('textarea') && answered(q)).map((q) => {
      const t = q.querySelector('textarea');
      return item(t.id || (t.id = 'rse-book-r-' + q.dataset.question), 'Resposta', t.value);
    }).join('');
    body.innerHTML = (markItems ? `<h3>Trechos marcados</h3><ul class="rse-book-list">${markItems}</ul>` : '')
      + (written ? `<h3>Respostas escritas</h3><ul class="rse-book-list">${written}</ul>` : '')
      || '<p>Nada por aqui ainda. Marque trechos do texto ou escreva respostas: eles aparecem aqui.</p>';
  }
  on(notes, 'click', (e) => {
    const rm = e.target.closest('[data-note-remove]');
    if (rm) {
      removeMark(rm.dataset.noteRemove);
      fillNotes();
      (notes.querySelector('[data-note-remove]') || notes.querySelector('.rse-book-close')).focus();
      return;
    }
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    const target = targetOf(a);
    keepFocus = true;
    notes.close();
    go(pages.indexOf(target.closest('[data-book-page]')), { focus: false });
    if (!target.matches('textarea')) target.tabIndex = -1;
    target.scrollIntoView({ block: 'center' });
    target.focus({ preventScroll: true });
  });

  // ─── Figures ───────────────────────────────────────────────────────────────
  const viewer = dialog('figure', 'Imagem');
  viewer.classList.add('rse-book-dialog--figure');
  const vbody = viewer.querySelector('.rse-book-dialog__body');
  let scale = 1, stage = null;
  const setScale = (s) => {
    scale = Math.round(Math.min(4, Math.max(1, s)) * 1000) / 1000;
    if (!stage) return;
    stage.dataset.scale = String(scale);
    stage.firstElementChild.style.width = scale * 100 + '%';
  };
  root.querySelectorAll('[data-book-page] figure').forEach((fig) => {
    const media = fig.querySelector('img, image-slot, svg');
    if (!media || isUi(fig)) return;
    fig.classList.add('rse-book-figure');
    const button = html(`<button type="button" class="rse-book-zoom" data-book-ui>${ICONS.search}<span class="rse-book-hidden">Ampliar imagem</span></button>`);
    fig.append(button);
    const show = (e) => {
      const box = media.getBoundingClientRect();
      vbody.innerHTML = '';
      stage = html('<div class="rse-book-zoomstage" data-scale="1"><div class="rse-book-zoommedia"></div></div>');
      const copy = media.cloneNode(true);
      stage.firstElementChild.style.aspectRatio = `${box.width} / ${box.height}`;
      stage.firstElementChild.append(copy);
      const caption = fig.querySelector('figcaption');
      vbody.append(stage, html(`<div class="rse-book-zoombar" role="group" aria-label="Tamanho da imagem">
        <button type="button" class="rse-button rse-button--secondary" data-zoom="out">Reduzir</button>
        <button type="button" class="rse-button rse-button--secondary" data-zoom="fit">Ajustar</button>
        <button type="button" class="rse-button rse-button--secondary" data-zoom="in">Ampliar</button></div>`));
      if (caption) vbody.append(html(`<p class="rse-book-zoomcaption">${escapeText(plainText(caption))}</p>`));
      // A wide figure on a portrait phone opens enlarged: fit to width, it would be too small to read.
      const wide = innerWidth < 640 && innerHeight > innerWidth && box.width > box.height * 1.2;
      setScale(wide ? Math.min(2.5, (box.width / box.height) * 1.4) : 1);
      openDialog('figure', e.currentTarget);
    };
    button.addEventListener('click', show);
    // A placeholder (image-slot) is the author's picker, not a picture to enlarge.
    if (!media.matches('image-slot')) media.addEventListener('click', () => button.click());
  });
  on(viewer, 'click', (e) => {
    const z = e.target.closest('[data-zoom]');
    if (z) setScale(z.dataset.zoom === 'fit' ? 1 : scale * (z.dataset.zoom === 'in' ? 1.25 : 0.8));
  });
  on(viewer, 'keydown', (e) => {
    if (e.key === '+' || e.key === '=') setScale(scale * 1.25);
    else if (e.key === '-') setScale(scale * 0.8);
    else if (e.key === '0') setScale(1);
    else return;
    e.preventDefault();
  });
  const fingers = new Map();
  let pinch = null;
  on(viewer, 'pointerdown', (e) => { if (stage && stage.contains(e.target)) fingers.set(e.pointerId, [e.clientX, e.clientY]); });
  on(viewer, 'pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size !== 2) return;
    const [a, b] = [...fingers.values()];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (!pinch) pinch = [d, scale]; else setScale(pinch[1] * (d / pinch[0]));
  });
  for (const t of ['pointerup', 'pointercancel']) on(viewer, t, (e) => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null; });

  // ─── Study cards ───────────────────────────────────────────────────────────
  const known = store.get('cards', {}, isObject);
  root.querySelectorAll('[data-cards]').forEach((set) => {
    const cards = [...set.querySelectorAll('.rse-learning-card')];
    if (!cards.length) return;
    const wraps = cards.map((card, i) => {
      const cid = card.dataset.card || `${pages.indexOf(set.closest('[data-book-page]'))}-${i}`;
      const w = html(`<div class="rse-book-card"></div>`);
      card.before(w);
      w.append(card, html(`<div class="rse-book-know" role="group" aria-label="Como está esta ficha" data-book-ui>
        <button type="button" class="rse-button rse-button--secondary" data-book-know="sei" aria-pressed="false">Já sei</button>
        <button type="button" class="rse-button rse-button--secondary" data-book-know="rever" aria-pressed="false">Rever</button></div>`));
      card.addEventListener('click', () => {
        const back = card.getAttribute('aria-pressed') !== 'true';
        const [front, verso] = card.querySelectorAll('.rse-learning-card__face');
        card.setAttribute('aria-pressed', String(back));
        front.setAttribute('aria-hidden', String(back));
        verso.setAttribute('aria-hidden', String(!back));
      });
      w.querySelectorAll('[data-book-know]').forEach((b) => b.addEventListener('click', () => {
        known[cid] = known[cid] === b.dataset.bookKnow ? undefined : b.dataset.bookKnow;
        if (!known[cid]) delete known[cid];
        store.set('cards', known);
        paint();
        // The filter hid this card: keep the keyboard in the deck.
        if (w.hidden) (wraps.map(([x]) => x).find((x) => !x.hidden && x.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_PRECEDING)?.querySelector('.rse-learning-card') || only).focus();
      }));
      return [w, cid];
    });
    const head = html(`<div class="rse-book-cards-top" data-book-ui><p data-book-known aria-live="polite"></p><button type="button" class="rse-button rse-button--secondary rse-book-only" data-book-only aria-pressed="false">Só as que faltam</button></div>`);
    set.before(head);
    const only = head.querySelector('[data-book-only]');
    only.addEventListener('click', () => { only.setAttribute('aria-pressed', String(only.getAttribute('aria-pressed') !== 'true')); paint(); });
    function paint() {
      const filter = only.getAttribute('aria-pressed') === 'true';
      for (const [w, cid] of wraps) {
        w.querySelectorAll('[data-book-know]').forEach((b) => b.setAttribute('aria-pressed', String(known[cid] === b.dataset.bookKnow)));
        w.hidden = filter && known[cid] === 'sei';
      }
      const sure = wraps.filter(([, cid]) => known[cid] === 'sei').length;
      head.querySelector('[data-book-known]').textContent = sure === wraps.length ? 'Você já sabe todas as fichas.' : `${sure} de ${wraps.length} que você já sabe`;
    }
    paint();
  });

  // ─── Start ─────────────────────────────────────────────────────────────────
  const actions = root.querySelector('[data-book-actions]');
  const validPlace = (p) => isObject(p) && Number.isInteger(p.page) && p.page > 0 && p.page < pages.length;
  let resume = null;
  let resumeNote = null;
  function showResume() {
    const place = lastRead || store.get('position', null, validPlace);
    if (!actions || !place) return;
    if (!resume) {
      resume = html(`<button type="button" class="rse-button rse-button--primary" data-book-resume>Continuar a leitura</button>`);
      actions.prepend(resume);
      const start = actions.querySelector('[data-book-start]');
      if (start) start.className = start.className.replace('rse-button--primary', 'rse-button--secondary');
      resume.addEventListener('click', () => {
        const at = lastRead || store.get('position', null, validPlace);
        if (at) go(at.page, { y: Number(at.y) || 0 });
      });
      resumeNote = html('<p class="rse-book-resume-note">Você parou em: <b></b></p>');
      actions.append(resumeNote);
    }
    resumeNote.querySelector('b').textContent = titleOf(pages[place.page]);
  }
  go(0, { focus: false, announce: false });
  resting = false;
  updateEnds();

  return { go: (index) => go(index) };
}
