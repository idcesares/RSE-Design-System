# Digital Book Template Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A digital-book template on the learning layer, an example of applying the system to a
book: reader, reading helpers, platform adapter and a student-edition helper.

**Architecture:** Plain HTML template (`templates/digital-book/`) with placeholder content in the
layer's context, a reader script with no dependencies (`learning/book.js`) that only reads markup and
the student's own actions, and a Node helper (`learning/student-edition.mjs`) that removes teacher
nodes. The FTD e-book prototype is the model for structure and behaviour; nothing is copied from it.

**Tech Stack:** HTML, CSS on RSE and learning tokens, plain JavaScript (classic script for static
pages), Node `node:test`, Playwright + axe-core (already used by the repo's browser tests).

**Spec:** `docs/superpowers/specs/2026-12-18-learning-layer-design.md`, section 5 and Acceptance.
Builds on delivery 1 (`docs/superpowers/plans/2026-12-18-learning-layer-foundation.md`), uncommitted on
`feat/learning-layer`.

## Global Constraints

- An example of application, not the final book: say so in the template README and `docs/learning.md`.
- No FTD text, photos, illustrations, emblems or answers. Content is `[bracketed]` placeholders and
  `<image-slot>` with a shot brief. Never open `capitulo.html`, `src/capitulo-ftd.html` or
  `src/area-emblems.svg` to copy from them; read `capitulo-ftd.html` only for structure (class and
  id names, behaviour).
- No feature asks FTD for more content: every list is derived from existing markup or the student's
  actions; an empty list hides its interface.
- Names `rse-learning-*` / `--rse-learning-*`; the prototype's Portuguese class names do not enter.
- Zero dependencies. No raw colour in template CSS (`audit` baseline 0): colours through tokens and
  `--rse-learning-*` slots, and the template loads `dist/learning.css` through its `ds-base.js`.
- Breakpoints on the scale: xs 480, sm 640, md 834, lg 1120, xl 1440 (max-width: value − 1).
- One theme inside the context. pt-BR for what people read, English for code. No em dash in pt-BR copy.
- Hit targets ≥ 44 px, focus visible, every action by keyboard, dialogs trap and return focus,
  motion honours `data-rse-motion`.
- Do not commit; Isaac decides. Do not change the version or the changelog.

## Review Focus

1. Storage blocked (private mode, `localStorage` throwing): reading works, nothing saved, no error.
2. A mark whose text changed after a reload (content updated by FTD): it is dropped, never placed on
   the wrong words.
3. `checkAnswer` rejects or never resolves: the answer stays, a retry message appears, the button is
   usable again.
4. A teacher answer hidden in an attribute or a `<script>` inside a student file: the helper fails.
5. A lesson with no figures, boxes or questions: no empty "Nesta aula" list, no empty end-of-lesson panel.

---

### Task 1: Student edition helper

**Files:** Create `learning/student-edition.mjs`; test in `scripts/test-learning-unit.mjs`.

**Interfaces:** Produces `studentEdition(html: string) → string` and `teacherLeaks(html: string) →
string[]` (descriptions of what remains, empty when clean).

- [ ] **Step 1: Failing tests.** `studentEdition` removes every element with `data-rse-teacher-only`
  with all its descendants, nested and void elements included; removes `data-rse-answer` attributes;
  leaves the rest byte-identical. It throws `student edition: <n> teacher node(s) remain` when
  `teacherLeaks` of its output is not empty. `teacherLeaks` reports `data-rse-teacher-only`,
  `data-rse-answer`, and the strings `rse-learning-note` and `data-rse-audience="teacher"`, including
  inside `<script>` text. Case: `<p data-rse-teacher-only>a<b>b</b></p><p>c</p>` → `<p>c</p>`.
- [ ] **Step 2:** Run `node --test scripts/test-learning-unit.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** with a small tag scanner (no DOM, no regex over nested HTML): walk tags,
  track depth from the marked start tag to its matching end tag; void elements close at once.
- [ ] **Step 4:** Run the unit tests. Expected: PASS.

### Task 2: Template markup and layout

**Files:** Create `templates/digital-book/index.html`, `book.css`, `ds-base.js`, `README.md`.

- [ ] **Step 1: Markup.** One chapter in the context `data-rse-segment="em1" data-rse-area="chs"
  data-rse-volume="1"`, changeable by `?segment=&area=&stage=&volume=&audience=` as in the starter.
  Pages are `<section class="rse-learning-page" data-title="…">`: cover (`coverSvg`, "Começar a ler"),
  opening, two lessons (`data-lesson`), each with headings, paragraphs, a figure (`image-slot` with a
  shot brief and a caption), a box, a multiple-choice and a written question, a study-card set, an
  object card; and a closing page. Teacher notes and answers carry `data-rse-teacher-only`; the right
  option carries `data-rse-answer` on a teacher-only node, never on the option.
- [ ] **Step 2: Layout** in `book.css`, template-only classes `book-*` (not `rse-learning-*`, which
  is for shared parts): reading column ≤ 42rem; phone and tablet (max-width 1119px) fixed bottom bar
  (Anterior, Sumário, Anotações, Próxima) with safe-area padding; desktop (min-width 1120px) top bar
  and side list. Cover keeps "Começar a ler" in the first screen at 320 × 568 and 844 × 390.
- [ ] **Step 3: `ds-base.js`** as in `templates/landing-page/`, adding `dist/learning.css`,
  `dist/learning.js` and `learning/book.js` (the last two only after `styles.css`). Add `book` to the
  runtime files `audit` skips, if `audit` reads it.
- [ ] **Step 4:** `node scripts/check-ds.mjs` and `node scripts/audit.mjs --strict`. Expected: OK.

### Task 3: Reader core: paging, summary, resume, adapter

**Files:** Create `learning/book.js`; test `scripts/test-book.mjs` (`npm run test:book`, joins CI next
to `test:learning`).

**Interfaces:** Produces, on `window.RSE.learning`, `initBook(root: Element, { storage, checkAnswer,
id }) → { go(pageIndex), destroy() }`. `storage`: `{ get(key) → string|null, set(key, value) }`,
default `localStorage` under `rse-learning:<id>:`, wrapped so a throw is ignored. Events on `root`
(`CustomEvent`, `bubbles: true`): `rse-learning:page {index, title}`, `rse-learning:answer {id,
answer, result?}`, `rse-learning:mark {kind, text}`, `rse-learning:lesson-end {lesson, answered,
total, marks}`.

- [ ] **Step 1: Failing browser tests** in `scripts/test-book.mjs` (reuse `scripts/lib/browser.mjs`,
  transitions off as in `test-learning.mjs`): one page visible at a time; Próxima/Anterior and the
  bottom bar move pages and emit `rse-learning:page`; the summary is a dialog listing page titles,
  traps focus, closes on Escape and returns focus; after reading to page 3 and reloading, the cover
  offers "Continuar a leitura" and opens page 3 at the same scroll fraction; with `localStorage`
  throwing (init script that replaces it), the book opens and pages without console errors.
- [ ] **Step 2:** Run `node scripts/test-book.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** paging, summary, bars, resume and the storage wrapper. Page changes move
  focus to the page heading and update `document.title`.
- [ ] **Step 4:** Run it. Expected: PASS.

### Task 4: Reading helpers: stops, end of lesson, notes

**Files:** Modify `learning/book.js`, `templates/digital-book/book.css`, `scripts/test-book.mjs`.

- [ ] **Step 1: Failing tests:** each lesson shows "Nesta aula" with one stop per heading, figure,
  box and question set in page order, and "<n> min" from its words at 200 a minute; the stop of the
  section in view has `aria-current="true"`; a lesson page with those removed shows no "Nesta aula";
  at the end of a lesson, a panel counts answered questions and marks and links to the first
  unanswered one, and emits `rse-learning:lesson-end`; "Anotações" opens a dialog with marks and
  written answers, each a link that goes to its page and place, and hides the empty kinds.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** The stop list is a `<details>` open on desktop, closed on phones.
- [ ] **Step 4:** Run. Expected: PASS.

### Task 5: Marks and figures

**Files:** Modify `learning/book.js`, `book.css`, `scripts/test-book.mjs`.

- [ ] **Step 1: Failing tests:** selecting text in a paragraph (mouse, and keyboard with
  Shift+arrows) shows a toolbar with Importante, Dúvida, Revisar; choosing one wraps the text in
  `<mark class="book-mark" data-kind>` and emits `rse-learning:mark`; marks survive a reload; a mark
  whose paragraph text changed is dropped; "Remover" appears only on a selected mark. Tapping a
  figure opens it full screen in a dialog with zoom in, zoom out and reset buttons, `+`/`-`/`0`
  keys and two-finger pinch; on a 390 × 844 viewport a figure wider than 1.2 × its height opens
  enlarged.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** Store a mark as block index, start, end, kind and the first 24
  characters of the block; restore only when those characters match. Touch selection settles on
  `selectionchange` after 400 ms, since it fires no `mouseup`.
- [ ] **Step 4:** Run. Expected: PASS.

### Task 6: Questions and study cards

**Files:** Modify `learning/book.js`, `book.css`, `scripts/test-book.mjs`.

- [ ] **Step 1: Failing tests:** without `checkAnswer`, no "Conferir" button exists; answers are
  saved and restored; with a `checkAnswer` that resolves `{ right: true }`, the option gets
  `data-result`, a mark with icon and word, and a `.rse-learning-result` in a live region; with one
  that rejects, the answer stays, a retry message appears and the button works again; with one that
  never resolves, the button is re-enabled after 10 s with the retry message. Study cards: "Já sei"
  and "Rever" are toggle buttons per card, kept across reloads, and "Só os que faltam" hides the
  cards marked "Já sei" (and is absent when there are no cards).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run. Expected: PASS.

### Task 7: Widths, editions, docs and shipping

**Files:** Modify `scripts/test-book.mjs`, `docs/learning.md`, `templates/digital-book/README.md`,
`AGENTS.md` (routing row), `docs/repo-map.md`, `templates/` listing in `README`s, `package.json`
(`exports` `./learning/book`, `./learning/student-edition`; `sideEffects` `learning/book.js`),
`.github/workflows/ci.yml`, `release.yml`.

- [ ] **Step 1: Tests:** no horizontal overflow and no clipped part at 320, 390, 768, 1120 and 1440 px
  and 844 × 390, in `em1/chs` and `ei/bebes`; axe with no violations in student and teacher view;
  every bar and dialog action reachable and operable by keyboard; `studentEdition` applied to the
  template's HTML leaves no leak and the result still opens and pages.
- [ ] **Step 2: Docs.** README: what the template is (an example, recommendations from applying the
  system), how to replace the placeholders, the adapter and events, the student edition. Add the
  template to `docs/learning.md`.
- [ ] **Step 3: Full verification**, in parallel groups:

| Command | Expected |
| --- | --- |
| `npm run sync && npm run check` | exit 0 |
| `npm run test:learning` and `npm run test:book` | all pass |
| `node scripts/test-pages.mjs --themes=all --only=templates` | no violations, no overflow |
| `npm run test:consumer` (PowerShell) | every export resolves |
| `git diff --stat -- tokens/tokens.css dist/tokens.* dist/components.css dist/rse.js adapters` | empty |

- [ ] **Step 4: Review and hand over.** One independent review of the whole delivery, one fix pass,
  then screenshots (phone and desktop, EM and EI, student and teacher) and the list of rulings. Ask
  before any commit.
