# Cube-Only Generated Motifs — Design

**Date:** 2026-12-17
**Status:** Approved

## Intent & Why

The Rede Sesc de Educação brand already defines six official impossible-cube constructions (`BrandMotif`) and four full-bleed cube patterns (`assets/patterns/cubes-pattern-1..4.svg`). The five additional procedural shapes in `MotifEngine` (`triangle`, `stair`, `loop`, `tower`, `twin`) dilute the brand with generic optical-illusion geometry. Restricting the generated motif library to `cube` keeps animated loaders and procedural cube patterns working while keeping 100% of motifs on the impossible cube.

## Scope

- **Keep untouched:** All 6 official `BrandMotif` constructions, 4 official `assets/patterns/cubes-pattern-*.svg` files, and the `MotifEngine` geometry/tiling primitives (`isoPoint`, `motifBar`, `motifCube`, `makeMotifShape`, `motifFaces`, `motifPieces`, `motifToSvg`, `renderMotifPattern`).
- **Remove everywhere:** The 5 generated shapes `triangle`, `stair`, `loop`, `tower`, `twin` from `MotifEngine`, types, prompts, baked pattern presets, showcase, docs, and tests.
- **Configurable hues:** `hue` and `hues` remain configurable on `BrandMotif`, `MotifLoader`, and `MotifPattern` across all 6 palette families (`purple`, `green`, `blue`, `pink`, `orange`, `yellow`).

## Approaches Considered

1. **Keep `MotifEngine`, cube-only (chosen):** Remove the 5 non-cube shapes and default both `section` and `inline` `MotifLoader` to `'cube'`; replace the 5 non-cube baked pattern presets with cube-only presets. Preserves animated cube loaders and procedural tiling with zero off-brand shapes.
2. **Drop `MotifEngine` and `MotifPattern` entirely (rejected):** Would require replacing `MotifLoader` / `Spinner` and removing procedural cube patterns that remain useful for backgrounds and motion.

## Design Decisions

- **`MotifEngine`:** `motifShapeNames = Object.freeze(['cube'])`; `motifShapes = Object.freeze({ cube: makeMotifShape('cube', motifFrame(4, 4, 4)) })`. `MotifShapeName` narrows to `'cube'`.
- **`MotifLoader` / `Spinner`:** Default `shape` is `'cube'` in both `section` and `inline` modes.
- **Baked presets (`assets/patterns/generated/`):** Seven 1920×1080 static presets, all using `shape: 'cube'`: `cube-brick-purple`, `cube-grid-blue`, `cube-isometric-green`, `cube-grid-pink`, `cube-brick-orange`, `cube-isometric-yellow`, and `spectrum`. Old SVG files are deleted.
- **Versioning:** Narrowing `MotifShapeName` is a breaking change; bundle with the next release bump rather than releasing separately.
