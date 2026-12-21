# Showcase teaching chapter and README banner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the learning layer its own showcase chapter (05 Material didático) and open the README with a banner of the Rede.

**Architecture:** `scripts/build-showcase.mjs` carries the 72 teaching contexts from `dist/learning.json` into `showcase-data.js` (the showcase opens from disk, so it cannot fetch JSON). A new `showcase/learning.js` renders the chapter in plain DOM with the real layer (`dist/learning.css`, `RSE.learning.coverSvg` / `cubeSvg`); the book frame reuses the `Artefact` component inside `showcase.js`. The banner is an HTML page in `assets/readme/` captured to PNG by a Playwright script outside `sync`/`check`.

**Tech Stack:** static HTML/CSS/JS, React 18 (vendored, already in the showcase), Node scripts, `node:test`, Playwright + axe (optional tools, `scripts/lib/browser.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-21-showcase-learning-chapter-and-readme-banner-design.md`

## Global Constraints

- pt-BR copy, sentence case, no em dash (—), no emoji; no lesson content: `[placeholder]` or the layer's generic labels only.
- Teaching pieces stay light under every page theme; chapter chrome follows the theme.
- Only `ei`, `em1`, `em2`, `em3` contexts; one line says Fundamental and EJA come with their books (2027).
- No invented Sesc figures anywhere.
- No change to `learning/`, `tokens/`, `dist/learning.*`, `templates/digital-book/`.
- No new dependency. Banner build is manual (`npm run build:banner`), not in `sync` or `check`.
- Generated files (`showcase/showcase-data.js`, `brand.json`) are rebuilt with `npm run sync`, never hand-edited.
- `check-ds` 8h forbids the string `--rse-learning-` in showcase files: swatch colours come from the context values in `showcase-data.js`, not from computed custom properties. *(Deviation from the spec's "computed style": same result, keeps 8h intact.)*
- Gradient ids passed to the artwork start with `md-` and are unique on the page.
- Banner: RSE palette only (`--rse-brand-*`), segment hues Infantil pink, Fundamental green, Médio blue, EJA orange; one signature (`wordmark-purple.svg` light, `wordmark-white.svg` dark); labels "Plataforma Sesc Sab.IA", "Material didático autoral", slogan "Aprender para a vida acontecer"; dark field `--rse-brand-indigo` `#4c549e`, white text ≥ 4.5:1.

## Review Focus

1. Page theme set to Escuro or Alto contraste: teaching pieces in the chapter keep their light colours (test in Task 4).
2. Switching from Médio volume 3 or 4 to Educação Infantil: the volume clamps to 1 or 2 and the area select becomes the stage select (test in Task 3).
3. Phone width 360 px: matrix, parts gallery and book frame do not scroll sideways (covered by `test:pages`, asserted in Task 5).
4. Keyboard: selects, teacher toggle and study cards reachable and operable, focus visible (test in Task 4).
5. Redrawing the cover and cube many times never leaves two SVG gradients with the same id on the page (test in Task 3).

---

### Task 1: Teaching contexts in the showcase data

**Files:**
- Modify: `scripts/build-showcase.mjs`
- Modify (generated): `showcase/showcase-data.js`
- Test: `scripts/test-learning-unit.mjs`

**Interfaces:**
- Produces: `window.SHOWCASE_DATA.learning.contexts`: array of `{ segment: 'ei'|'em1'|'em2'|'em3', area?: 'lct'|'mat'|'cnt'|'chs', stage?: string, volume: number, values: { key, segment, volume, cream } }` (hex strings, copied from `dist/learning.json` `contexts[i].values`; check the exact value names there, `volume` may be named differently). `SHOWCASE_DATA.counts.learningContexts: number`.

- [ ] **Step 1: Write the failing test** in `scripts/test-learning-unit.mjs`:
  `test('the showcase carries every teaching context', …)`: load `showcase/showcase-data.js` text, `JSON.parse` the object after `window.SHOWCASE_DATA = ` (strip the trailing `;`), assert `data.learning.contexts.length === 72`, `data.counts.learningContexts === 72`, and that the set of `segment+area+stage+volume` keys equals the one from `dist/learning.json`.
- [ ] **Step 2: Run** `node --test scripts/test-learning-unit.mjs`. Expected: the new test FAILS (`learning` undefined).
- [ ] **Step 3: Implement** in `build-showcase.mjs`: read `dist/learning.json`, add `learning: { contexts }` (only the four value fields above) and `counts.learningContexts`.
- [ ] **Step 4: Run** `node scripts/build-showcase.mjs && node --test scripts/test-learning-unit.mjs`. Expected: all PASS.
- [ ] **Step 5: Commit** `feat(showcase): carry the teaching contexts into the showcase data`.

### Task 2: Chapter 05 shell, renumbering, cover

**Files:**
- Modify: `showcase/index.html`, `showcase/showcase.css`, `showcase/showcase.js`

**Interfaces:**
- Produces mount points in `index.html`: `#mount-md-matrix`, `#mount-md-parts`, `#mount-md-book`; section ids `#material-didatico` (band), `#md-linha`, `#md-contextos`, `#md-partes`, `#md-livro`. CSS class `sc-chapter--indigo`.

- [ ] **Step 1:** `index.html` head: after `creative.css`, add `<link rel="stylesheet" href="../dist/learning.css">`; after `dist/rse.js`, `<script src="../dist/learning.js"></script>`; at the end, `<script src="learning.js"></script>` after `creative.js`.
- [ ] **Step 2:** Nav: insert `<li><a href="#material-didatico" data-spy="material-didatico"><span>05</span> Material didático</a></li>` after Aplicações; Uso → 06, Criatividade → 07 in nav, `sc-chapter-num` and the `═══` comments.
- [ ] **Step 3:** Band after the Sab.IA section, same markup as the others: `sc-chapter sc-chapter--indigo`, art `data-motif="bar" data-hue="purple"` (or the closest that the motif script accepts), num `05`, title "Material didático", lede "A mesma marca, da escola ao livro: a linha gráfica impressa aprovada com a FTD, levada para o livro digital, os objetos de aprendizagem e os cards de estudo.", toc to the four sections.
- [ ] **Step 4:** Section `#md-linha` (static): eyebrow "Linha gráfica", h2 "Uma linha gráfica, do impresso à tela", lede on when the layer switches on, a three-item list of who does what (FTD: conteúdo; Plataforma Sesc Sab.IA: contraste, tamanho do texto e incorporação; design system: a forma), and the line "O material didático tem um só tema, claro: as peças deste capítulo não mudam quando a página troca de tema." Sections `#md-contextos`, `#md-partes`, `#md-livro` with `sc-head` and their mounts (titles: "Os contextos", "As partes", "O livro digital").
- [ ] **Step 5:** `showcase.css`: `.sc-chapter--indigo { background: var(--rse-brand-indigo); color: var(--rse-color-text-on-brand or the token the purple chapter uses for white text) }` matching how `--purple` handles light text in each theme.
- [ ] **Step 6:** Cover: lede adds "o material didático" to the list of what the system reaches; meta description mentions "material didático"; `Figures` in `showcase.js` gains `[D.counts.learningContexts, 'contextos de material didático']`.
- [ ] **Step 7: Run** `node scripts/test-pages.mjs --only=showcase`. Expected: `✓ showcase/index.html`, 0 axe violation nodes, 0 overflow.
- [ ] **Step 8: Commit** `feat(showcase): open chapter 05 Material didático`.

### Task 3: Context matrix with live cover and cube

**Files:**
- Create: `showcase/learning.js`
- Modify: `scripts/test-learning.mjs`

**Interfaces:**
- Consumes: `SHOWCASE_DATA.learning.contexts` (Task 1), `#mount-md-matrix` (Task 2), `RSE.learning.coverSvg({ segment, id, volume, lines, logoHref, label })`, `RSE.learning.cubeSvg({ segment, id })`.
- Produces: an IIFE in `learning.js` holding `const MD = { segment, key, volume }` state and `onContext(fn)` (callbacks run on every change, used by Task 4). The preview element carries `data-md-preview` and the context attributes.

- [ ] **Step 1: Write the failing test** in `test-learning.mjs`, a block on `showcase/index.html`:
  - default: `[data-md-preview]` has `data-rse-segment="em1"`, `data-rse-area="chs"`, `data-rse-volume="1"`; contains one `svg` cover and one cube.
  - select segment `ei`: the key select lists the 5 stages; `data-rse-area` is gone, `data-rse-stage="bebes"`.
  - select `em1`, volume `4`, then `ei`: `data-rse-volume` is `1` or `2` (clamped).
  - the segment select offers exactly `em1, em2, em3, ei`.
  - after 10 context changes, every `[id]` inside `svg` elements on the page is unique.
  - the swatch labelled "Chave" shows the hex of the matching context's `values.key`.
- [ ] **Step 2: Run** `node scripts/test-learning.mjs`. Expected: the new checks FAIL.
- [ ] **Step 3: Implement** `learning.js`: three RSE selects (`rse-field`, `rse-select`, `rse-input`, as in `starters/learning-material.html`) for segment, area or stage, volume; options and volume bounds from `SHOWCASE_DATA.learning.contexts`; area and stage names (the `AREAS` / `STAGES` maps of `starters/learning-material.html`, copied); preview with the cover (`id: 'md-capa'`, `logoHref: '../assets/logos/wordmark-white.svg'`, `label` naming segment, area or stage and volume) and the cube (`id: 'md-cubo'`) replacing their previous SVG; four swatches (Chave, Segmento, Volume, Creme) with name and hex from the context values; the line "Ensino Fundamental e EJA ganham seus contextos com os livros, em 2027."
- [ ] **Step 4: Run** `node scripts/test-learning.mjs && node scripts/check-ds.mjs`. Expected: PASS, no 8h error.
- [ ] **Step 5: Commit** `feat(showcase): add the teaching context matrix`.

### Task 4: Parts gallery, teacher view, study cards

**Files:**
- Modify: `showcase/learning.js`, `showcase/showcase.css`, `scripts/check-ds.mjs`, `scripts/test-learning.mjs`

**Interfaces:**
- Consumes: `onContext(fn)` and `MD` (Task 3), `#mount-md-parts`.

- [ ] **Step 1: Write the failing tests** in `test-learning.mjs` (showcase block):
  - `#md-partes [data-rse-segment]` computed colours (reuse `colours()`) are identical with `data-rse-theme` on `html` absent, `dark`, `contrast`, and with dark `colorScheme`.
  - the toggle "Ver como professor" (`aria-pressed`) sets `data-rse-audience="teacher"` and makes `.rse-learning-note` visible; pressing again hides it.
  - Tab reaches a study card; Enter flips it (`aria-pressed="true"`, back face `aria-hidden="false"`).
  - changing the matrix context updates the gallery's `data-rse-segment`.
- [ ] **Step 2: Run** `node scripts/test-learning.mjs`. Expected: new checks FAIL.
- [ ] **Step 3: Implement** the gallery in `learning.js`, markup copied from `starters/learning-material.html`: label, title with volume rule, two section tags (plain and `--key`), a box, an object card, one question with a right and a wrong option marked (`data-result`, mark and result text), two study cards with the flip script from `docs/learning.md`, a teacher note. All copy `[placeholder]` or the layer's labels. Toggle button (RSE secondary button) above the gallery. Grid layout in `showcase.css`, one column under 720 px.
- [ ] **Step 4:** `check-ds.mjs` 8g: add `showcase` to the file pattern (`^(starters|templates|showcase)\/…`) so misspelled teaching classes there are caught.
- [ ] **Step 5: Run** `node scripts/test-learning.mjs && npm run check`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(showcase): show the teaching parts and the teacher view`.

### Task 5: The book in the chapter

**Files:**
- Modify: `showcase/showcase.js`, `scripts/test-learning.mjs`

**Interfaces:**
- Consumes: `Artefact` and `ARTEFACTS` inside `showcase.js` (04 Modelos prontos), `#mount-md-book`.

- [ ] **Step 1: Write the failing test** (showcase block): `#md-livro iframe[src$="templates/digital-book/index.html"]` exists; its `title` differs from the 04 frame's title; `#md-livro` has the three width buttons; at a 360 px viewport `document.documentElement.scrollWidth <= 360`.
- [ ] **Step 2: Run** `node scripts/test-learning.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement**: after the `mount-artefacts` call, `mount('mount-md-book', h(Artefact, { item: { ...book, key: 'md-book', title: 'Livro digital em uso' } }))` where `book` is the `ARTEFACTS` entry whose `src` ends in `digital-book/index.html`; short text above it on what the reader does (barra de leitura, sumário, continuar a leitura, marcações, questões, cards) and a link to `../templates/digital-book/README.md`, in `index.html`.
- [ ] **Step 4: Run** `node scripts/test-learning.mjs && node scripts/test-pages.mjs --only=showcase --themes=all`. Expected: PASS, 0 axe nodes, 0 overflow.
- [ ] **Step 5: Commit** `feat(showcase): run the digital book inside chapter 05`.

### Task 6: README banner of the Rede

**Files:**
- Create: `assets/readme/banner.html`, `scripts/build-readme-banner.mjs`, `assets/readme/banner-light.png`, `assets/readme/banner-dark.png`
- Modify: `package.json` (`"build:banner": "node scripts/build-readme-banner.mjs"`), `readme.md`

**Interfaces:**
- `banner.html?theme=light|dark`: 1280×400 CSS px, loads `../../styles.css`; uses only `--rse-brand-*` and `--rse-color-*` tokens.
- `build-readme-banner.mjs`: asserts `ratio('#ffffff', indigo) >= 4.5` with `scripts/lib/contrast.mjs` (indigo read from `tokens/tokens.css` `--rse-brand-indigo`), exits 1 if not; serves the repo with `serve(resolve(ROOT))`; captures each theme at `deviceScaleFactor: 2` after `document.fonts.ready`; fails if any response is ≥ 400 or a page error occurs.

- [ ] **Step 1:** Write `banner.html`: wordmark at left, slogan "Aprender para a vida acontecer", the four segment cubes (official `assets/motifs/cube-*.svg` recoloured through the existing motif approach, or `RSE.BrandMotif` markup) labelled Educação Infantil, Ensino Fundamental, Ensino Médio, EJA in pink, green, blue, orange, joined by thin lines to two labelled nodes "Plataforma Sesc Sab.IA" and "Material didático autoral". Light: `--rse-color-surface-page` cream; dark: `--rse-brand-indigo` field, white text, white wordmark.
- [ ] **Step 2:** Write the script; run `npm run build:banner`. Expected: two PNGs 2560×800, exit 0.
- [ ] **Step 3:** Look at both PNGs (Read tool): Montserrat rendered, no clipped text, no figure or invented number.
- [ ] **Step 4:** `readme.md`: before the title, `<picture>` with `<source media="(prefers-color-scheme: dark)" srcset="assets/readme/banner-dark.png">`, `<img src="assets/readme/banner-light.png" alt="Rede Sesc de Educação: Educação Infantil, Ensino Fundamental, Ensino Médio e EJA, ligados à Plataforma Sesc Sab.IA e ao material didático autoral. Aprender para a vida acontecer." width="100%">`.
- [ ] **Step 5: Run** `npm run check`. Expected: PASS (`check-ds` 10 resolves the new asset references).
- [ ] **Step 6: Commit** `feat(readme): open with a banner of the Rede`.

### Task 7: Docs and final checks

**Files:**
- Modify: `CHANGELOG.md`, `docs/learning.md`, `docs/repo-map.md`

- [ ] **Step 1:** CHANGELOG Unreleased: chapter 05 Material didático (matrix, parts, teacher view, book), renumbered chapters, cover figure; README banner and `npm run build:banner`.
- [ ] **Step 2:** `docs/learning.md`: one line pointing to the showcase chapter `showcase/index.html#material-didatico`. `docs/repo-map.md`: `assets/readme/` (banner source and PNGs) and `showcase/learning.js`.
- [ ] **Step 3: Run** `npm run check && npm run test:learning && npm run test:book && node scripts/test-pages.mjs --only=showcase --themes=all`. Expected: all pass.
- [ ] **Step 4: Commit** `docs: record the teaching chapter and the README banner`.
