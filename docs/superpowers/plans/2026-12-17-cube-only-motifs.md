# Cube-Only Generated Motifs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restrict the generated motif library (`MotifEngine`, `MotifLoader`, `MotifPattern`, baked presets, showcase, docs, and tests) strictly to `cube`, removing `triangle`, `stair`, `loop`, `tower`, and `twin`.

**Architecture:** `MotifEngine` retains its isometric lattice, crossing, SVG, and pattern-tiling primitives intact, while narrowing `motifShapeNames` and `motifShapes` to `cube` only. `MotifLoader` defaults to `'cube'` for both `section` and `inline` modes, and the seven baked presets in `assets/patterns/generated/` all tile `cube` across the six palette families plus `spectrum`. All generated outputs (`dist/*`, `brand.json`, `site/*`, `docs/*`, `showcase/showcase-data.js`) are regenerated via `npm run sync`.

**Tech Stack:** Zero-dependency ES modules (Node >= 18), React 18 (`createElement`), TypeScript `.d.ts` contracts, `node:test`.

**Spec:** [2026-12-17-cube-only-motifs-design.md](../specs/2026-12-17-cube-only-motifs-design.md)

## Global Constraints

- Tokens only; no raw hex outside `tokens/`.
- pt-BR for all user-facing copy (showcase, prompts, aria labels); English for code, tokens, props, and technical docs.
- Never touch the 6 official `BrandMotif` constructions or the 4 official `assets/patterns/cubes-pattern-*.svg` files.
- Never hand-edit generated files (`dist/*`, `brand.json`, `docs/components.md`, `showcase/showcase-data.js`, `site/**/*.html`); regenerate with `npm run sync`.
- On Windows PowerShell with restricted execution policy, invoke `npm.cmd` (or `node scripts/...` directly).

## Review Focus

- Passing any removed shape name (`'triangle'`, `'stair'`, `'loop'`, `'tower'`, `'twin'`) to `MotifLoader` or `renderMotifPattern` must return `null` / `''` without throwing (tested in Task 1).
- Passing a shape array containing a removed shape (e.g. `['cube', 'triangle']`) to `renderMotifPattern` must return `''` rather than partially rendering (tested in Task 1).
- Calling `MotifLoader` with `variant: 'inline'` or `size < 32` and no `shape` must default to `'cube'`, paint `currentColor`, and emit zero warnings (tested in Task 1).
- Strict TypeScript (`test:types`) must accept `shape="cube"` on `MotifLoader` and `MotifPattern` and reject removed shape names like `shape="triangle"` (tested in Task 3).
- No stale non-cube SVG files may remain in `assets/patterns/generated/` (verified by `build-patterns.mjs --check` and `test-motif-engine.mjs` in Tasks 2 and 4).

---

### Task 1: Restrict `MotifEngine` and `MotifLoader` to `cube` only

**Files:**
- Modify: `components/brand/MotifEngine.js:232-293`
- Modify: `components/brand/MotifEngine.d.ts:113-126`
- Modify: `components/brand/MotifEngine.prompt.md`
- Modify: `components/brand/MotifPattern.d.ts`
- Modify: `components/brand/MotifPattern.prompt.md`
- Modify: `components/feedback/MotifLoader.js:18-24`
- Modify: `components/feedback/MotifLoader.d.ts:5-8`
- Modify: `components/feedback/MotifLoader.prompt.md`
- Test: `scripts/test-motif-engine.mjs`

**Interfaces:**
- Produces:
  - `motifShapeNames: readonly ['cube']`
  - `motifShapes: Readonly<{ cube: Shape }>`
  - `type MotifShapeName = 'cube'`
  - `MotifLoader({ shape = 'cube', ... })` (both `section` and `inline` default to `'cube'`)

- [ ] **Step 1: Update `scripts/test-motif-engine.mjs` shape-library and `MotifLoader` assertions to expect cube-only**

Update `SHAPE_NAMES` in `scripts/test-motif-engine.mjs` to `['cube']`. Update the shape-library tests so:
- `motifShapeNames` equals `['cube']` and `cube` renders in all 6 hues.
- Replace the `triangle, stair and loop declare at least one crossing` test with a test verifying that removed shape names (`'triangle'`, `'stair'`, `'loop'`, `'tower'`, `'twin'`) are absent from `motifShapes`, return `null` in `MotifLoader({ shape })`, and return `''` in `renderMotifPattern({ shape, width: 400, height: 300 })` and `renderMotifPattern({ shape: ['cube', shape], width: 400, height: 300 })`.
- Update the inline `MotifLoader` test (`small sizes select compact generated geometry without warning`) so `size: 24` expects `engine.motifPieces(engine.motifShapes.cube, 'purple').length` pieces and `currentColor` fills.
- Update remaining `renderMotifPattern` tests in `scripts/test-motif-engine.mjs` that pass `'triangle'`, `'stair'`, `'loop'`, `'tower'`, or `'twin'` to pass `'cube'` (and `['cube']` where testing array input).

- [ ] **Step 2: Run `node --test scripts/test-motif-engine.mjs` to verify the new cube-only assertions fail**

Run: `node --test scripts/test-motif-engine.mjs`
Expected: FAIL because `motifShapeNames` still has 6 entries and inline `MotifLoader` still defaults to `triangle`.

- [ ] **Step 3: Restrict `MotifEngine.js`, `MotifLoader.js`, `.d.ts`, and `.prompt.md` files**

- In `components/brand/MotifEngine.js`: set `motifShapeNames = Object.freeze(['cube'])` and keep only `cube: makeMotifShape('cube', motifFrame(4, 4, 4))` in `motifShapes`. Keep all engine primitives (`isoPoint`, `motifBar`, `motifCube`, `makeMotifShape`, `motifFaces`, `motifPieces`, `motifToSvg`, `renderMotifPattern`, `MAX_PATTERN_CELLS`) unchanged.
- In `components/feedback/MotifLoader.js`: change `shape = shape === undefined ? (inline ? 'triangle' : 'cube') : shape;` to `shape = shape === undefined ? 'cube' : shape;`.
- In `components/brand/MotifEngine.d.ts`: narrow `export type MotifShapeName = 'cube';` and update the JSDoc on `motifShapes`.
- In `components/feedback/MotifLoader.d.ts`: update `shape` JSDoc (`Defaults to 'cube' for both sections and inline. Invalid names render nothing`).
- In `components/brand/MotifPattern.d.ts`: update summary wording from "impossible shapes" to "impossible cubes" if referencing multiple shapes.
- In `components/brand/MotifEngine.prompt.md`, `components/brand/MotifPattern.prompt.md`, and `components/feedback/MotifLoader.prompt.md`: remove the 5 deleted shapes from tables and examples (preserving all `Evite: <hue> sobre <surface>` lines in `MotifLoader.prompt.md` required by `check-motif-contrast.mjs`).

- [ ] **Step 4: Run `node --test scripts/test-motif-engine.mjs` and `node scripts/check-motif-contrast.mjs`**

Run: `node --test scripts/test-motif-engine.mjs; node scripts/check-motif-contrast.mjs`
Expected: All `MotifEngine` and `MotifLoader` tests pass (preset tests will pass after Task 2); `check-motif-contrast: ok`.

- [ ] **Step 5: Commit**

```bash
git add components/brand/MotifEngine.js components/brand/MotifEngine.d.ts components/brand/MotifEngine.prompt.md components/brand/MotifPattern.d.ts components/brand/MotifPattern.prompt.md components/feedback/MotifLoader.js components/feedback/MotifLoader.d.ts components/feedback/MotifLoader.prompt.md scripts/test-motif-engine.mjs
git commit -m "refactor(motif): restrict MotifEngine and MotifLoader to cube only"
```

---

### Task 2: Replace baked pattern presets with cube-only presets

**Files:**
- Modify: `scripts/lib/pattern-presets.mjs`
- Modify: `assets/patterns/generated/README.md`
- Delete: `assets/patterns/generated/triangle-brick-purple.svg`
- Delete: `assets/patterns/generated/stair-grid-blue.svg`
- Delete: `assets/patterns/generated/loop-isometric-green.svg`
- Delete: `assets/patterns/generated/tower-grid-pink.svg`
- Delete: `assets/patterns/generated/twin-brick-orange.svg`
- Create (generated): `assets/patterns/generated/cube-brick-purple.svg`
- Create (generated): `assets/patterns/generated/cube-grid-blue.svg`
- Create (generated): `assets/patterns/generated/cube-isometric-green.svg`
- Create (generated): `assets/patterns/generated/cube-grid-pink.svg`
- Create (generated): `assets/patterns/generated/cube-brick-orange.svg`
- Test: `scripts/test-motif-engine.mjs`

**Interfaces:**
- Consumes: `MotifEngine.renderMotifPattern` with `shape: 'cube'` from Task 1.
- Produces: Seven 1920×1080 static preset SVGs in `assets/patterns/generated/`:
  `cube-brick-purple`, `cube-grid-blue`, `cube-isometric-green`, `cube-grid-pink`, `cube-brick-orange`, `cube-isometric-yellow`, `spectrum`.

- [ ] **Step 1: Update `PRESET_NAMES` in `scripts/test-motif-engine.mjs`**

Set `PRESET_NAMES` to:
```js
const PRESET_NAMES = [
  'cube-brick-purple',
  'cube-grid-blue',
  'cube-isometric-green',
  'cube-grid-pink',
  'cube-brick-orange',
  'cube-isometric-yellow',
  'spectrum',
];
```

- [ ] **Step 2: Run `node --test scripts/test-motif-engine.mjs` to confirm preset tests fail**

Run: `node --test scripts/test-motif-engine.mjs`
Expected: FAIL on preset list and files on disk.

- [ ] **Step 3: Update `scripts/lib/pattern-presets.mjs`, remove old SVGs, regenerate presets, and update `assets/patterns/generated/README.md`**

- Update `PRESETS` in `scripts/lib/pattern-presets.mjs` so all 7 entries use `shape: 'cube'`:
  - `cube-brick-purple`: `{ ...SIZE, shape: 'cube', hue: 'purple', layout: 'brick', cell: 144, gap: 18, fill: 0.8, seed: 3 }`
  - `cube-grid-blue`: `{ ...SIZE, shape: 'cube', hue: 'blue', layout: 'grid', cell: 144, gap: 22, fill: 1, seed: 5 }`
  - `cube-isometric-green`: `{ ...SIZE, shape: 'cube', hue: 'green', layout: 'isometric', cell: 150, gap: 12, fill: 0.7, seed: 11 }`
  - `cube-grid-pink`: `{ ...SIZE, shape: 'cube', hue: 'pink', layout: 'grid', cell: 168, gap: 24, fill: 0.85, seed: 7 }`
  - `cube-brick-orange`: `{ ...SIZE, shape: 'cube', hue: 'orange', layout: 'brick', cell: 168, gap: 24, fill: 1, seed: 9 }`
  - `cube-isometric-yellow`: `{ ...SIZE, shape: 'cube', hue: 'yellow', layout: 'isometric', cell: 144, gap: 12, fill: 0.75, seed: 4 }`
  - `spectrum`: unchanged (`shape: 'cube'`, all 6 hues, diagonal, isometric)
- Delete the 5 old `.svg` files (`triangle-brick-purple.svg`, `stair-grid-blue.svg`, `loop-isometric-green.svg`, `tower-grid-pink.svg`, `twin-brick-orange.svg`).
- Run `node scripts/build-patterns.mjs`.
- Update the preset table and notes in `assets/patterns/generated/README.md`.

- [ ] **Step 4: Verify presets and unit tests pass**

Run: `node scripts/build-patterns.mjs --check; node --test scripts/test-motif-engine.mjs`
Expected: `patterns up to date (7 presets)` and all `test-motif-engine.mjs` tests pass.

- [ ] **Step 5: Commit**

```bash
git add scripts/lib/pattern-presets.mjs assets/patterns/generated/ scripts/test-motif-engine.mjs
git commit -m "refactor(patterns): bake cube-only generated pattern presets"
```

---

### Task 3: Update showcase, docs, motion test, and TypeScript smoke tests

**Files:**
- Modify: `showcase/showcase.js:370-420`
- Modify: `showcase/demos.js:365-395`
- Modify: `docs/known-gaps.md:42-48`
- Modify: `scripts/test-motion.mjs:95-105`
- Modify: `scripts/fixtures/types/smoke.tsx`
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: `MotifShapeName = 'cube'`, `MotifLoader`, `MotifPattern`, `motifShapeNames = ['cube']` from Task 1.

- [ ] **Step 1: Add cube-only type assertions to `scripts/fixtures/types/smoke.tsx`**

Import `MotifLoader` and `MotifPattern` from `../../../index`. Add valid `<MotifLoader shape="cube" hue="purple" />` and `<MotifPattern shape="cube" hue="green" />` to `ok`, and add `@ts-expect-error` cases for `<MotifLoader shape="triangle" />` and `<MotifPattern shape="stair" />` to `rejected`.

- [ ] **Step 2: Update `showcase/showcase.js`, `showcase/demos.js`, `scripts/test-motion.mjs`, `docs/known-gaps.md`, and `CHANGELOG.md`**

- `showcase/showcase.js`: remove `triangle`, `stair`, `loop`, `tower`, `twin` captions from the *Motivo gerado* section; keep `cube` rendered across all 6 palette hues.
- `showcase/demos.js`: update `MotifLoader` and `MotifPattern` demos to use `shape: 'cube'` (varying `hue`/`hues`, `layout`, `animate`, and `variant` instead of removed shapes) with updated pt-BR labels (no reference to "triângulos").
- `scripts/test-motion.mjs`: update line 98 (`const shapes = ['cube', 'triangle', 'twin'];`) to test `'cube'` (e.g. `['cube']`).
- `docs/known-gaps.md`: update item #10 to refer to the generated cube (`cube`), `MotifPattern`, `MotifLoader`, and baked presets rather than "The six generated shapes (cube frame, triangle, stair, loop, tower, twin)".
- `CHANGELOG.md`: add an entry under `## Unreleased` noting the cube-only restriction (breaking change to `MotifShapeName`).

- [ ] **Step 3: Run `npm.cmd run test:types` to verify strict TypeScript passes**

Run: `npm.cmd run test:types`
Expected: Exits 0 (accepts `'cube'`, rejects `'triangle'` and `'stair'`).

- [ ] **Step 4: Commit**

```bash
git add showcase/showcase.js showcase/demos.js docs/known-gaps.md scripts/test-motion.mjs scripts/fixtures/types/smoke.tsx CHANGELOG.md
git commit -m "docs(motif): update showcase, docs, motion and type tests for cube-only motifs"
```

---

### Task 4: Sync generated artifacts and run full verification

**Files:**
- Generated by `npm run sync`: `dist/*`, `brand.json`, `docs/components.md`, `showcase/showcase-data.js`, `site/**/*.html`

- [ ] **Step 1: Regenerate all derived artifacts**

Run: `npm.cmd run sync`
Expected: Exits 0 with all generators completing cleanly.

- [ ] **Step 2: Run full verification suite**

Run: `npm.cmd run check; if ($LASTEXITCODE -eq 0) { npm.cmd run test:types }; if ($LASTEXITCODE -eq 0) { npm.cmd run test:consumer }`
Expected: `npm run check` passes with 0 errors and 0 warnings, `test:types` exits 0, `test:consumer` passes.

- [ ] **Step 3: Verify no stale references to removed shapes remain in active code or docs**

Run: `git grep -n "triangle\|stair\|tower\|twin" -- components/ showcase/ assets/patterns/generated/ scripts/lib/pattern-presets.mjs docs/known-gaps.md`
Expected: Only Lucide icon `triangle-alert` references remain (zero removed motif shape names).

- [ ] **Step 4: Commit regenerated artifacts**

```bash
git add dist/ brand.json docs/components.md showcase/showcase-data.js site/
git commit -m "chore: sync generated artifacts for cube-only motifs"
```
