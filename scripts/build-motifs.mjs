#!/usr/bin/env node
// Splits the official cube artwork (assets/motifs/cubes-official.svg) into one file per
// construction and generates components/brand/BrandMotif.js from the same geometry.
//
//   node scripts/build-motifs.mjs          # write
//   node scripts/build-motifs.mjs --check  # fail if the generated files are out of date
//
// The geometry is OFFICIAL ARTWORK and is never redrawn — the script only splits the
// supplied sheet and re-emits the same shapes. If Sesc supplies more constructions, drop a
// new sheet in and re-run.
//
// Colour: the sheet ships three hue families (green, blue, pink). hue="original" keeps the
// supplied fills byte for byte; defaults assign all six brand families. `BrandMotif` accepts a `hue`, and
// the ramps emitted below let it restate a construction in any of the six palette families —
// authorised by the design owner, and derived from the manual's published palette rather than
// sampled off the artwork. The remap preserves each shade's luminance rank, which is what
// makes the impossible cube read as a solid; changing that ordering flattens the illusion.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'assets/motifs/cubes-official.svg');
const checkOnly = process.argv.includes('--check');

// Order matches the groups in the supplied sheet. Names are ours (the source file has none);
// bounding boxes were measured from the rendered artwork.
const VARIANTS = [
  { name: 'cube', defaultHue: 'purple', hue: 'green', box: [0, 0, 255.74, 295.51], note: 'solid isometric cube — the base mark' },
  { name: 'interlock', defaultHue: 'blue', hue: 'blue', box: [634.49, 11.17, 294.56, 283.19], note: 'two cubes interlocking through each other' },
  { name: 'bar', defaultHue: 'green', hue: 'green', box: [321.13, 315.74, 257.17, 296.92], note: 'cube pierced by a bar that cannot pass through it' },
  { name: 'frame', defaultHue: 'pink', hue: 'pink', box: [653.65, 321.43, 256.16, 295.5], note: 'open frame with two impossible voids' },
  { name: 'chain', defaultHue: 'orange', hue: 'pink', box: [296.49, 15.03, 306.44, 265.44], note: 'zig-zag chain of bars — the widest construction' },
  { name: 'hollow', defaultHue: 'yellow', hue: 'blue', box: [0.78, 325.7, 254.18, 295.51], note: 'cube opened out around a hollow centre' },
];

const svg = readFileSync(SRC, 'utf8');
const styles = Object.fromEntries([...svg.matchAll(/\.(cls-\d+)\s*\{\s*fill:\s*(#[0-9a-f]{3,6});/gi)].map((m) => [m[1], m[2]]));

/* ── Hue ramps, read from the palette so they cannot drift from the manual ───────── */

const HUE_FAMILIES = ['green', 'blue', 'pink', 'purple', 'orange', 'yellow'];
const brandTokens = JSON.parse(readFileSync(join(ROOT, 'tokens/src/brand.tokens.json'), 'utf8')).rse.brand;

const paletteHex = (name) => {
  const v = brandTokens[name]?.$value;
  if (!/^#[0-9a-f]{6}$/i.test(v ?? '')) { console.error(`build-motifs: rse.brand.${name} not found in tokens/src/brand.tokens.json`); process.exit(1); }
  return v;
};

// light → base → dark, the three anchors every accent family publishes.
const HUE_ANCHORS = Object.fromEntries(
  HUE_FAMILIES.map((h) => [h, [paletteHex(`${h}-light`), paletteHex(h), paletteHex(`${h}-dark`)]])
);

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luma = (hex) => { const [r, g, b] = toRgb(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

// pull the six top-level constructions out of the sheet
function topLevelGroups(source) {
  const outer = source.indexOf('<g id="Camada_1-2"');
  const wrapper = source.indexOf('<g>', outer);
  let i = source.indexOf('<g', wrapper + 3);
  const groups = [];
  while (i !== -1 && groups.length < VARIANTS.length) {
    let depth = 0, j = i;
    while (j < source.length) {
      const open = source.indexOf('<g', j);
      const close = source.indexOf('</g>', j);
      if (close === -1) break;
      if (open !== -1 && open < close) { depth++; j = open + 2; }
      else { depth--; j = close + 4; if (depth === 0) break; }
    }
    groups.push(source.slice(i, j));
    i = source.indexOf('<g', j);
  }
  return groups;
}

const groups = topLevelGroups(svg);
if (groups.length !== VARIANTS.length) {
  console.error(`expected ${VARIANTS.length} constructions in the sheet, found ${groups.length}`);
  process.exit(1);
}

const ATTR = { 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin' };
const parseShapes = (group) =>
  [...group.matchAll(/<(path|polygon|polyline|rect|circle)\b([^>]*?)\/?>/g)].map((el) => {
    const attrs = {};
    for (const a of el[2].matchAll(/([\w-]+)="([^"]*)"/g)) {
      if (a[1] === 'class') { attrs.fill = styles[a[2]] ?? 'currentColor'; continue; }
      attrs[ATTR[a[1]] ?? a[1]] = a[2];
    }
    // NB: a <polyline> with a fill and no stroke renders as a filled, implicitly closed
    // shape — that is how the source sheet uses them. Do not "helpfully" convert the fill
    // to a stroke here; it changes the artwork.
    return [el[1], attrs];
  });

const files = {};
const built = [];
for (let i = 0; i < VARIANTS.length; i++) {
  const v = VARIANTS[i];
  const shapes = parseShapes(groups[i]);
  const [x, y, w, h] = v.box;
  const pad = Math.max(w, h) * 0.03;
  const viewBox = `${(x - pad).toFixed(2)} ${(y - pad).toFixed(2)} ${(w + 2 * pad).toFixed(2)} ${(h + 2 * pad).toFixed(2)}`;
  // The construction's own palette, lightest first. Position in this list is the shade's
  // luminance rank, and that rank is what a recolour has to preserve.
  const shades = [...new Set(shapes.map(([, a]) => a.fill).filter((f) => /^#[0-9a-f]{6}$/i.test(f)))]
    .sort((a, b) => luma(b) - luma(a));
  built.push({ ...v, shapes, viewBox, shades });
  const body = shapes
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, val]) => `${k}="${val}"`).join(' ')}/>`)
    .join('\n  ');
  files[`assets/motifs/cube-${v.name}.svg`] =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">\n  <title>Cubo impossível — ${v.name}</title>\n  ${body}\n</svg>\n`;
}

const jsBody = built
  .map((v) => {
    const shapes = v.shapes
      .map(([tag, attrs]) => `['${tag}',{${Object.entries(attrs).map(([k, val]) => `${/^[a-z][\w]*$/i.test(k) ? k : `'${k}'`}:'${val}'`).join(',')}}]`)
      .join(',');
    const shades = v.shades.map((s) => `'${s}'`).join(',');
    return `  '${v.name}': { viewBox: '${v.viewBox}', hue: '${v.hue}', defaultHue: '${v.defaultHue}', shades: [${shades}], shapes: [${shapes}] },`;
  })
  .join('\n');

const huesBody = HUE_FAMILIES
  .map((hue) => `  ${hue}: [${HUE_ANCHORS[hue].map((c) => `'${c}'`).join(', ')}],`)
  .join('\n');

files['components/brand/BrandMotif.js'] = `import React from 'react';
// GENERATED by scripts/build-motifs.mjs from assets/motifs/cubes-official.svg — do not edit.
// This is the OFFICIAL "cubo impossível" artwork supplied by Sesc, split into its six
// constructions. Geometry is never redrawn, rotated or distorted.
//
// Colour: each construction defaults to a distinct brand family. These defaults are derived
// palette remaps, never changes to the supplied geometry. Use hue="original" for the exact
// supplied fills. Every remap preserves luminance rank and never follows the UI theme.
const MOTIFS = {
${jsBody}
};

// light → base → dark for each accent family, from tokens/src/brand.tokens.json.
const HUES = {
${huesBody}
};

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => '#' + rgb.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => toRgb(a).map((v, i) => v + (toRgb(b)[i] - v) * t);

/** N shades of \`hue\`, lightest first, walking light → base → dark. Null for an unknown hue. */
export function motifRamp(hue, steps) {
  if (!Object.prototype.hasOwnProperty.call(HUES, hue)) return null;
  const [light, base, dark] = HUES[hue];
  if (steps === 1) return [base];
  return Array.from({ length: steps }, (_, i) => {
    const t = i / (steps - 1);
    return toHex(t < 0.5 ? mix(light, base, t * 2) : mix(base, dark, (t - 0.5) * 2));
  });
}

export function BrandMotif({ variant = 'cube', size = 240, title, opacity = 1, hue }) {
  if (!Object.prototype.hasOwnProperty.call(MOTIFS, variant)) return null;
  const motif = MOTIFS[variant];

  const family = hue || motif.defaultHue;
  let recolour = null;
  if (family !== 'original') {
    const target = motifRamp(family, motif.shades.length);
    if (!target) return null;
    recolour = Object.fromEntries(motif.shades.map((from, i) => [from, target[i]]));
  }

  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': 'true', focusable: 'false' };
  return React.createElement('svg', {
    viewBox: motif.viewBox, width: size, height: size,
    style: { display: 'block', overflow: 'visible', opacity }, ...a11y
  }, motif.shapes.map(([tag, attrs], i) => React.createElement(tag, {
    key: i, ...attrs, ...(recolour && recolour[attrs.fill] ? { fill: recolour[attrs.fill] } : null)
  })));
}

export const motifVariants = Object.keys(MOTIFS);
export const motifHues = Object.keys(HUES);
export const motifDefaultHues = Object.freeze(Object.fromEntries(Object.entries(MOTIFS).map(([name, motif]) => [name, motif.defaultHue])));

/** Official construction geometry centred on (0,0) as a <g> def for MotifPattern; null if unknown. */
export function motifPatternDef(variant, hue) {
  if (!Object.prototype.hasOwnProperty.call(MOTIFS, variant)) return null;
  const motif = MOTIFS[variant];
  const target = motifRamp(hue, motif.shades.length);
  if (!target) return null;
  const recolour = Object.fromEntries(motif.shades.map((from, i) => [from, target[i]]));
  const [vx, vy, vw, vh] = motif.viewBox.split(/\\s+/).map(Number);
  const r2 = (v) => Math.round(v * 100) / 100 + 0;
  const cx = r2(vx + vw / 2);
  const cy = r2(vy + vh / 2);
  const body = motif.shapes.map(([tag, attrs]) => {
    const out = Object.entries(attrs).map(([k, val]) => {
      const v = k === 'fill' && recolour[val] ? recolour[val] : val;
      return \`\${k}="\${v}"\`;
    }).join(' ');
    return \`<\${tag} \${out}/>\`;
  }).join('');
  return {
    def: \`<g id="rse-motif-pattern-\${variant}-\${hue}" transform="translate(\${r2(-cx)} \${r2(-cy)})">\${body}</g>\`,
    w: r2(vw),
    h: r2(vh),
    hex: r2(Math.max(vw / Math.sqrt(3), vh / 2)),
  };
}
`;

files['components/brand/BrandMotif.d.ts'] = `import React from 'react';

// GENERATED list — see scripts/build-motifs.mjs.
export type MotifVariant =
${built.map((v) => `  /** ${v.defaultHue} default; ${v.hue} supplied — ${v.note} */\n  | '${v.name}'`).join('\n')};

export type MotifHue = ${HUE_FAMILIES.map((h) => `'${h}'`).join(' | ')};

export interface BrandMotifProps {
  /** Which official construction to render (default 'cube') */
  variant?: MotifVariant;
  /** Rendered square size in px (default 240) */
  size?: number;
  /** Accessible label. Omit when decorative (rendered aria-hidden) */
  title?: string;
  /** Fade the motif when it sits behind content (default 1) */
  opacity?: number;
  /** Omit for the assigned brand family; "original" preserves supplied fills; a palette family selects a derived remap. */
  hue?: MotifHue | 'original';
}

/**
 * The official "cubo impossível" motif — the brand's central visual idea, supplied by Sesc
 * as vector artwork and split into six constructions. Defaults to one brand family per shape;
 * hue="original" retains supplied colours. Never re-maps per theme. Invalid variants/hues return null.
 */
export function BrandMotif(props: BrandMotifProps): JSX.Element | null;

/** All available construction names */
export const motifVariants: MotifVariant[];

/** All palette families a construction can be restated in */
export const motifHues: MotifHue[];

/** Assigned default brand family for each construction (derived remaps). */
export const motifDefaultHues: Readonly<Record<MotifVariant, MotifHue>>;

/** N palette shades of a hue, lightest first; null for an unknown hue. */
export function motifRamp(hue: MotifHue, steps: number): string[] | null;

/** Official construction geometry centred on (0,0) for pattern tiling; null for an unknown variant or hue. */
export function motifPatternDef(variant: MotifVariant, hue: MotifHue): { def: string; w: number; h: number; hex: number } | null;
`;

let stale = false;
for (const [rel, content] of Object.entries(files)) {
  const p = join(ROOT, rel);
  if (existsSync(p) && readFileSync(p, 'utf8') === content) continue;
  stale = true;
  if (checkOnly) { console.log(`out of date: ${rel}`); continue; }
  writeFileSync(p, content);
  console.log(`wrote ${rel}`);
}
if (!stale) console.log(`motifs up to date (${built.length} constructions)`);
process.exit(checkOnly && stale ? 1 : 0);
