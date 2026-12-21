# Learning Layer Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Any element that declares a teaching context inherits the approved FTD/Sesc identity, from a separate RSE entry that leaves every other page untouched.

**Architecture:** A DTCG file and a context map in `tokens/src/learning/` feed one new builder, which writes a context stylesheet, a combined `dist/learning.css` and resolved values in JSON. Shared CSS parts and an artwork module sit in `learning/`. New checks join `npm run check`.

**Tech Stack:** Node ≥ 18 ES modules, no dependencies; `node --test`; Playwright and axe-core for browser tests (already installed locally).

**Spec:** `docs/superpowers/specs/2026-12-18-learning-layer-design.md`. This plan covers its change 1 only. The digital book and the other formats get their own plans.

**Visual reference (outside the repo):** `C:\Users\idces\IDCODES\rse-material-didatico\learning.css` and `build.mjs`. Port from them; never import them. Do not open or copy `capitulo.html`, `src/capitulo-ftd.html` or `src/area-emblems.svg`: they hold FTD material.

## Global Constraints

- Work on a branch, `feat/learning-layer`. **Commit, push and release only when Isaac asks.** Each task ends in a checkpoint: run its commands, review the diff, stop if anything fails.
- No new dependency. No new React component. No FTD text, photo, illustration, emblem or answer key.
- Names: `--rse-learning-*`, `.rse-learning-*`. The prototype's `rl-` appears nowhere.
- Literal colours only in `tokens/src/learning/learning.tokens.json`.
- One theme. Never add dark or high-contrast variants to the layer.
- Docs, names and script output in English; anything a person reads on a page in pt-BR. No em dash in pt-BR copy.
- Generated files are never edited by hand. `tokens/tokens.css`, `dist/tokens.*`, `dist/components.css`, `dist/rse.js` and `adapters/wordpress/*` must show no diff at the end.
- Contrast floors: 4.5 for text, 3 for large text, control borders, focus ring and feedback marks.

## Review Focus

1. A context with no area, stage or volume: indigo key and volume 1, never an empty colour. (Task 1)
2. An unknown or mismatched value (`ef`, `em4`, an area on `ei`): an unknown segment leaves the element in plain RSE; a mismatched axis is ignored. (Task 1)
3. Two contexts on the same page: each cube keeps its own gradient. (Task 2)
4. A `data-rse-theme` on the page, on the element or inside it: the material does not change. (Task 4)
5. A long Portuguese title or option at 320 px: it wraps, and nothing scrolls sideways. (Task 4)

## File Map

| File | Responsibility |
| --- | --- |
| `tokens/src/learning/learning.tokens.json` | Literal colours, with CMYK and source |
| `tokens/src/learning/contexts.json` | Which token fills each slot in each context |
| `scripts/lib/learning.mjs` | Pure functions: load, list contexts, resolve, CSS, contrast |
| `scripts/build-learning.mjs` | Writes or checks the generated files |
| `learning/parts.css` | Shared parts |
| `learning/artwork.js` | Cube and cover as SVG strings |
| `learning/geometry.js`, `tokens/learning.css`, `dist/learning.css`, `dist/learning.json` | Generated |
| `starters/learning-material.html` | Placeholder page with every part; also the browser fixture |
| `scripts/test-learning-unit.mjs`, `scripts/test-learning.mjs` | Node tests; browser tests |
| `docs/learning.md` | How to use the layer |

---

### Task 1: Tokens and contexts

**Files:** Create `tokens/src/learning/learning.tokens.json`, `tokens/src/learning/contexts.json`, `scripts/lib/learning.mjs`, `scripts/build-learning.mjs`, `scripts/test-learning-unit.mjs`. Generate `tokens/learning.css`, `dist/learning.json`. Modify `package.json` (scripts).

**Interfaces, produced by `scripts/lib/learning.mjs`:**

```js
loadLearning(root)            // → { tokens: Map<path, {value, cmyk, source}>, contexts, brand }
listContexts(contexts)        // → [{ segment, area?, stage?, volume }]   72 entries
resolveContext(learning, ctx) // → { [slot: string]: '#rrggbb' }, plus roles as '--rse-color-*'
contextCss(learning, lightBlock) // → string, the body of tokens/learning.css
contrastProblems(learning)    // → [{ ctx, where, ratio, floor }]   (Task 3)
```

**Token values** (`rse.learning.<name>`):

| Group | Values |
| --- | --- |
| `area-lct`, `-text`, `-plate` | `#da5184` `#b4436d` `#facacc` (CMYK 10 80 20 0) |
| `area-mat` | `#df6708` `#ad5006` `#fee9b7` (10 65 100 0) |
| `area-cnt` | `#007c5e` `#007a5c` `#d1eab3` (100 30 75 0) |
| `area-chs` | `#b14d3d` `#af4c3c` `#fdd1b1` (35 80 80 0) |
| `stage-bebes` | `#00adc2` `#00737f` `#cceff3` (80 0 25 0) |
| `stage-bem-pequenas-1` | `#ef7c00` `#a85400` `#fce5cc` (0 60 100 0) |
| `stage-bem-pequenas-2` | `#1aa537` `#127a27` `#d1edd7` (80 0 100 0) |
| `stage-pequenas-1` | `#a7589e` `#97508f` `#eddeec` (40 75 0 0) |
| `stage-pequenas-2` | `#4464ad` `#4464ad` `#dae0ef` (80 60 0 0) |
| `volume-em-1` to `-4` | `#cdd409` `#f6bed8` `#96d1d3` `#f7b9a1` (25 0 100 0; 0 35 0 0; 45 0 20 0; 0 35 35 0) |
| `volume-ei-1`, `-2` | `#94c01d` `#fecb00` (50 0 100 0; 0 20 100 0) |
| `cream`, `teacher` (0 100 0 0) | `#eef3db` `#e5007e` |
| `right`, `wrong` | `#1d9e75` `#e24b4a` |
| `indigo-hover`, `-active`, `-tint`, `-tint-hover` | `#414887` `#383e75` `#ebecf5` `#dfe1ef` |
| `line`, `line-strong`, `text`, `text-muted`, `white` | `#d3d1c7` `#888780` `#2c2c2a` `#5f5e58` `#ffffff` |

`source` is `"print guide"` for stages, volumes and teacher, `"FTD Figma"` for areas and the rest, `"derived"` for every `-text` and `-plate`. Series, Infantil pink and indigo are aliases of `rse.brand.blue|purple|yellow|pink` (`-light`, base, `-dark`) and `rse.brand.indigo`.

**Context rules:** slots are those of spec section 2. `on-key` is `text` for `bebes` and `bem-pequenas-1`, `white` elsewhere. No area or stage: `key` and `key-text` are indigo, `key-plate` is `indigo-tint-hover`. Volume defaults to 1.

**Roles the context overrides:** `primary` indigo, `primary-hover` and `text-on-primary-tint` `indigo-hover`, `primary-active` `indigo-active`, `surface-page` and `surface-card` `white`, `surface-sunken` `cream`, `surface-primary-tint` `indigo-tint`, `surface-primary-tint-hover` `indigo-tint-hover`, `border-subtle` and `border-default` `line`, `border-strong` `line-strong`, `text-heading` and `text-body` `text`, `text-muted` `text-muted`, `text-link` and `focus-ring` indigo.

- [ ] **Step 1: Write the failing tests** in `scripts/test-learning-unit.mjs`, using `node:test`:

```js
const L = loadLearning(ROOT), css = read('tokens/learning.css');
test('72 contexts', () => assert.equal(listContexts(L.contexts).length, 72)); // 3×5×4 + 6×2
test('print values', () => {
  const c = resolveContext(L, { segment: 'em2', area: 'mat', volume: 2 });
  assert.equal(c.key, '#df6708'); assert.equal(c.volume, '#f6bed8');
  assert.equal(resolveContext(L, { segment: 'ei', stage: 'bebes' })['on-key'], '#2c2c2a');
});
test('defaults', () => {
  const c = resolveContext(L, { segment: 'em1' });
  assert.equal(c.key, '#4c549e'); assert.equal(c.volume, '#cdd409');
  assert.ok(Object.values(c).every(Boolean));
});
test('mismatched axis is ignored', () =>
  assert.deepEqual(resolveContext(L, { segment: 'ei', area: 'mat' }), resolveContext(L, { segment: 'ei' })));
test('unknown segment never activates the layer', () => {
  assert.throws(() => resolveContext(L, { segment: 'ef' }), /unknown segment/);
  assert.doesNotMatch(css, /\[data-rse-segment\]|\[data-rse-segment\^=/);
});
test('restates every themed token', () => {
  const light = read('tokens/tokens.css').match(/\[data-rse-theme="light"\]\{([\s\S]*?)\n\}/)[1];
  for (const [, n] of light.matchAll(/(--rse-[a-z0-9-]+):/g)) assert.ok(css.includes(n + ':'), n);
});
test('never touches :root', () => assert.doesNotMatch(css, /:root/));
```

- [ ] **Step 2:** Run `node --test scripts/test-learning-unit.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Write the two source files** from the table and rules above. `contexts.json` holds aliases only; the builder throws if it finds a `#`.
- [ ] **Step 4: Implement the library and `build-learning.mjs`** (`--check` reports drift and exits 1, like `build-tokens.mjs`). The CSS has, in order:
  1. base rule, selector `:is([data-rse-segment="ei"],[data-rse-segment="em1"],[data-rse-segment="em2"],[data-rse-segment="em3"])`, plus the same list followed by ` [data-rse-theme]` so a theme set inside cannot leak in: `color-scheme:light`, every declaration of the light block of `tokens/tokens.css`, then the role overrides, then `color:var(--rse-color-text-body)`;
  2. slots per segment, then area (`em*` only), stage (`ei` only) and volume, with both attributes in the selector. The ` [data-rse-theme]` half of rule 1 carries roles only, never slots;
  3. `--rse-learning-blend`: `linear-gradient(100deg, segment-dark 8%, volume 88%)` in EM, the flat volume colour in EI. `--rse-learning-mesh-line`: `key` in EM, `white` in EI.
- [ ] **Step 5:** Add to `package.json`: `node scripts/build-learning.mjs` in `sync` right after `build-tokens`; `node scripts/build-learning.mjs --check` in `check` right after `build-tokens --check`; `node --test scripts/test-learning-unit.mjs` at the end of `check`.
- [ ] **Step 6:** Run `node scripts/build-learning.mjs && node --test scripts/test-learning-unit.mjs && node scripts/check-ds.mjs`. Expected: all tests pass; `OK — 0 errors`.

### Task 2: Cube, mesh and cover

**Files:** Create `learning/artwork.js`. Generate `learning/geometry.js`. Modify `scripts/build-learning.mjs`, `scripts/test-learning-unit.mjs`.

**Interfaces, produced:**

```js
// learning/geometry.js (generated): export const BAR = { viewBox, shades, shapes }; export const NICHE = { viewBox, faces };
// learning/artwork.js, no imports except geometry.js, works in Node and the browser:
cubeSvg({ segment, id })   // → '<svg …>' ; id is required and prefixes every gradient id
coverSvg({ segment, id, volume, lines, logoHref, label, teacher = false }) // → '<svg …>'
// lines: 2 or 3 strings for EM (subject), 2 for EI (age stage); label: the accessible name, pt-BR
```

- [ ] **Step 1: Write the failing tests:**

```js
test('EM cube is the official bar construction', () => {
  assert.equal(BAR.shapes.length, officialBar.shapes.length); // MOTIFS.bar read from BrandMotif.js
  assert.equal(BAR.viewBox, officialBar.viewBox);
});
test('two cubes never share a gradient id', () => {
  const ids = (s) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  const a = ids(cubeSvg({ segment: 'em1', id: 'a' })), b = ids(cubeSvg({ segment: 'em3', id: 'b' }));
  assert.equal(a.length, 3); assert.equal(new Set([...a, ...b]).size, 6);
});
test('EI uses the niche cube, flat', () => assert.doesNotMatch(cubeSvg({ segment: 'ei', id: 'c' }), /Gradient/));
test('artwork carries no literal colour', () => assert.doesNotMatch(read('learning/artwork.js'), /#[0-9a-f]{3,8}\b/i));
test('cover escapes its text', () => assert.ok(coverSvg({ segment: 'em1', id: 'd', volume: 1, lines: ['A & <b>', 'B'], logoHref: 'x.svg', label: 'Capa' }).includes('A &amp; &lt;b&gt;')));
test('missing id is an error', () => assert.throws(() => cubeSvg({ segment: 'em1' }), /id/));
```

- [ ] **Step 2:** Run the unit tests. Expected: the new ones FAIL.
- [ ] **Step 3: Generate `geometry.js`.** `BAR` comes from `components/brand/BrandMotif.js`, read as text as the prototype does (`build.mjs:18-20`). `NICHE` comes from the hexagon function at `build.mjs:29-33`; write "derived, not supplied by Sesc or FTD" in its header.
- [ ] **Step 4: Port `cubeSvg` and `coverSvg`** from `build.mjs:22-28`, `34` and `49-69`, with slots renamed. The cover has no photo or illustration placeholder: EM centres the cube (`x=55 y=98 w=190 h=218`); EI drops the circle labelled `[Ilustração]`. The cover SVG has `role="img"` and `aria-label`; the cube is `aria-hidden`.
- [ ] **Step 5: Add both meshes** to `tokens/learning.css` as `--rse-learning-mesh`, embedded as base64 `data:` URIs. A file URL would fail: browsers refuse a mask from another origin, which includes a book opened from disk. EM: `assets/patterns/cubes-pattern-1.svg` transformed as in `build.mjs:38`. EI: the dotted niche mesh of `build.mjs:39-43`.
- [ ] **Step 6:** Run `node scripts/build-learning.mjs && node --test scripts/test-learning-unit.mjs`. Expected: PASS.

### Task 3: Shared parts and the contrast gate

**Files:** Create `learning/parts.css`. Generate `dist/learning.css`. Modify `scripts/lib/learning.mjs`, `scripts/build-learning.mjs`, `scripts/test-learning-unit.mjs`.

**Interfaces:** Consumes the slots of Task 1 and the mesh of Task 2. Produces the classes below and `contrastProblems(learning)`.

`.rse-learning-` + `label`, `title`, `rule`, `child`, `field`, `cover`, `cube`, `tag` (`--key`), `hex`, `actions`, `plate`, `note`, `object` (`__text`), `box` (`--framed`, `--talk`), `question` (`__head`), `number`, `options`, `option` (`__pic`), `result`, `card` (`__turn`, `__face`, `__face--front`, `__face--back`, `__inner`, `__action`).

- [ ] **Step 1: Write the failing tests:**

```js
test('every context meets its floors', () => assert.deepEqual(contrastProblems(L), []));
test('the gate can fail', () => {
  const bad = structuredClone(L); bad.tokens.get('rse.learning.area-mat-text').value = '#df6708';
  assert.ok(contrastProblems(bad).length > 0);
});
const parts = read('learning/parts.css').replace(/\/\*[\s\S]*?\*\//g, '');
test('parts hold no literal colour', () => assert.doesNotMatch(parts, /#[0-9a-f]{3,8}\b|rgba?\(/i));
test('uppercase only where print has it', () => {
  for (const [, sel] of parts.matchAll(/([^{}]+)\{[^{}]*text-transform/g)) assert.match(sel, /rse-learning-(label|tag|child)\b/);
});
test('every selector belongs to the layer', () => {
  for (const [, list] of parts.matchAll(/([^{}@]+)\{/g)) for (const s of list.split(',')) if (s.trim()) assert.match(s, /rse-learning-|data-rse-segment/);
});
```

- [ ] **Step 2:** Run the unit tests. Expected: the new ones FAIL.
- [ ] **Step 3: Port `parts.css`** from sections 5 onward of the prototype's `learning.css`, renamed, with these changes and no others:
  - `option` border: `--rse-color-border-strong`; hover: `--rse-color-primary`.
  - `number` colour: `key-text`.
  - `note` background: always `white`. `result`: always on `white`, with its mark in `right` or `wrong`.
  - Every `#fff` and `#hex` becomes a slot or role; animation stays under `prefers-reduced-motion: no-preference` and `data-rse-motion` rules, as in the RSE core.
  - Long words: `overflow-wrap: anywhere` on `title`, `tag`, `option` and `card__face`.
  - The teacher layer (`note`, and cover parts for teachers) is hidden unless `data-rse-audience="teacher"`.
- [ ] **Step 4: Implement `contrastProblems`** over all 72 contexts with the pairs of spec section 7, reusing the luminance formula of `audit.mjs` (move `lum` and `ratio` to `scripts/lib/contrast.mjs` and import them in both). `build-learning.mjs` prints each failure as `ei/bebes/1  key-text on cream  4.20 < 4.5` and exits 1.
- [ ] **Step 5: Write `dist/learning.css`**: `tokens/learning.css`, then `parts.css` inside `@layer rse.components{}`.
- [ ] **Step 6:** Run `node scripts/build-learning.mjs && node --test scripts/test-learning-unit.mjs && node scripts/audit.mjs --strict`. Expected: PASS; `audit OK`.

### Task 4: Example page and browser tests

**Files:** Create `starters/learning-material.html`, `scripts/test-learning.mjs`. Modify `package.json` (`"test:learning": "node scripts/test-learning.mjs"`), `starters/README.md`.

**Interfaces:** Consumes `dist/learning.css` and `cubeSvg`, `coverSvg`. Produces the page, whose context follows the query string: `?segment=ei&stage=bebes&volume=2`.

- [ ] **Step 1: Write the failing browser test**, with the static server and tool lookup of `test-pages.mjs` (move both to `scripts/lib/browser.mjs` and import them in both scripts). It asserts:
  - **Theme:** for EM and EI, computed `color`, `background-color` and `border-color` of every element inside the context are equal under no theme, `dark`, `contrast` and `auto` with a dark OS, set on `<html>`, on the context element and on a child.
  - **Isolation:** `templates/landing-page` with `dist/learning.css` injected has the same computed colours on every element as without it.
  - **Action colour:** `.rse-button` is `rgb(76, 84, 158)` inside a context and `rgb(108, 98, 196)` in a sibling outside it.
  - **Unknown segment:** with `?segment=ef` the button stays `rgb(108, 98, 196)`.
  - **Width:** no horizontal scroll at 320, 390, 768 and 1280 px, with the title set to `Desenvolvimento socioeconômico, interdisciplinaridade e responsabilidade socioambiental`.
  - **axe** (the tags `test-pages.mjs` uses): zero violations in one context per area, per stage and per volume.
  - **Keyboard:** Enter and Space turn a study card; the hidden face is `aria-hidden` and the focus ring is visible.
- [ ] **Step 2:** Run `npm run test:learning`. Expected: FAIL, page not found.
- [ ] **Step 3: Build the page.** pt-BR, `lang="pt-BR"`, every part once, inside the context; a plain RSE button outside it. Copy is bracketed (`[Título da aula]`, `[Alternativa]`), pictures are `<image-slot>`. The page text names the volume, since the cover cannot be its only source. Icons come from `assets/icons/lucide/`.
- [ ] **Step 4:** Run `npm run test:learning` and `node scripts/test-pages.mjs --only=learning-material --themes=all`. Expected: both pass with no baseline change.
- [ ] **Step 5: Look at it** at 390 and 1280 px in `em1/lct/1`, `em2/mat/2`, `em3/chs/1` and `ei/pequenas-1/1`, beside the prototype's `proposta.html`. Only the corrections of Task 3 and the missing placeholders may differ.

### Task 5: Integrity checks

**Files:** Modify `scripts/check-ds.mjs`.

- [ ] **Step 1: Breakpoints.** Add `learning` to the folders of section 8d.
- [ ] **Step 2: New section 8g, learning classes.** Every `rse-learning-*` class in `starters/`, `templates/`, `learning/*.js` and `docs/learning.md` must be defined in `learning/parts.css`. Error: `<file>: uses .<class>, which learning/parts.css does not define`.
- [ ] **Step 3: New section 8h, learning boundary.** `--rse-learning-*` may appear only in `learning/`, `tokens/`, `dist/`, `scripts/`, `docs/`, and in pages under `starters/` or `templates/` that contain `data-rse-segment`. Error: `<file>: uses --rse-learning-* without a data-rse-segment context`.
- [ ] **Step 4: Prove each one fails, then passes.** Temporarily add, one at a time: a `max-width: 700px` query to `parts.css`; `class="rse-learning-nope"` to the starter; `var(--rse-learning-key)` to `templates/landing-page/reference.css`. Run `node scripts/check-ds.mjs` each time. Expected: one matching ERROR, then `OK — 0 errors` after undoing it.

### Task 6: Studio colours and JSON contract

**Files:** Modify `showcase/creative.js`, `docs/composition/generative-ui.schema.json`, `docs/composition/generative-ui.md`, `scripts/test-learning-unit.mjs`.

- [ ] **Step 1: Write the failing test:** the schema's `properties` hold `series` (`enum: [1, 2, 3]`), `area` (4 values), `stage` (5 values) and `volume` (`enum: [1, 2, 3, 4]`), none of them in `required`; `segment` keeps its 4 values; the source of `creative.js` gives `infantil` `pink`, `fundamental` `green`, `medio` `blue`, `eja` `orange`.
- [ ] **Step 2:** Run the unit tests. Expected: FAIL.
- [ ] **Step 3: Implement.** In `creative.js`, set those `defaultHue` values and add `const segmentHue = (spec) => …`, which returns `blue`, `purple` or `yellow` for `medio` with series 1, 2 or 3, and the segment default otherwise. Use it in `renderObject` (an explicit `hue` still wins) and in the segment buttons. Move the presets to the matrix: line 124 `blue`, 161 `green`, 196 `orange`, 238 `yellow` with `series: 3`, 253 `green`.
- [ ] **Step 4: Update `generative-ui.md`:** new default hues, the four optional fields, and the mapping table of spec section 8.
- [ ] **Step 5:** Run the unit tests and `node scripts/test-pages.mjs --only=showcase --themes=all`. Expected: PASS, no baseline change.

### Task 7: Rules, documentation and shipping

**Files:** Create `docs/learning.md`. Modify `docs/non-negotiables.md`, `AGENTS.md`, `RULES.md`, `scripts/build-brand.mjs`, `docs/known-gaps.md`, `docs/repo-map.md`, `docs/integration.md`, `package.json`, `scripts/pack-static.mjs`.

- [ ] **Step 1: Write the exceptions.** In `non-negotiables.md`, a section "Teaching material" with the table of spec section 6, opening with: "These exceptions apply only inside a `data-rse-segment` context. They follow the print identity approved with FTD; do not correct them back to the palette." `AGENTS.md` gets a two-line summary and a routing row ("Build teaching material" → `docs/learning.md`); `RULES.md` gets rule 13 in the same words.
- [ ] **Step 2: Machine-readable rules.** In `build-brand.mjs`, add `rules.learning` with `scope: 'data-rse-segment'`, `stylesheet: 'dist/learning.css'`, `values: 'dist/learning.json'`, `primary: 'indigo'`, `themes: 'one, light; never add others'` and `exceptions` (`palette`, `gradients`, `uppercase`, `motif`, `themes`).
- [ ] **Step 3: Known gaps.** The Infantil cube and mesh are derived by us until FTD sends a vector; FTD emblems and action icons are absent; Fundamental and EJA come in 2027; Montserrat replaces Filson and Cabrito.
- [ ] **Step 4: `docs/learning.md`:** when to use the layer, load order (`styles.css`, then `dist/learning.css`), the attribute table, one example per part, `cubeSvg` and `coverSvg`, and who owns content and contrast (FTD; the platform).
- [ ] **Step 5: Ship it.** `package.json`: `files` gains `learning`; `exports` gains `"./learning.css": "./dist/learning.css"`, `"./learning.json": "./dist/learning.json"` and `"./learning/artwork": "./learning/artwork.js"`. `pack-static.mjs` `INCLUDE` gains `dist/learning.css`, `dist/learning.json` and `learning`. Do not change the version or the changelog.
- [ ] **Step 6: Full verification**, in parallel where independent:

| Command | Expected |
| --- | --- |
| `npm run sync && npm run check` | exit 0 |
| `npm run test:learning` | all pass |
| `node scripts/test-pages.mjs --themes=all` | no regression |
| `npm run test:consumer` | every export resolves |
| `git diff --stat -- tokens/tokens.css dist/tokens.json dist/tokens.js dist/tokens.d.ts dist/components.css dist/rse.js adapters` | empty |
| `git grep -nE "\brl-" -- learning tokens scripts starters docs/learning.md` | empty |

- [ ] **Step 7: Hand over.** Send Isaac `starters/learning-material.html` as screenshots in four contexts, phone and desktop, with the list of looks that changed from the prototype. Ask before any commit.
