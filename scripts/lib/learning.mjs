// The learning layer's model: which colour fills each slot in each teaching context.
// Pure functions shared by build-learning.mjs and its tests. Sources: tokens/src/learning/.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ratio } from './contrast.mjs';

const ALIAS = /^\{([a-z0-9.-]+)\}$/;
const family = (segment) => (segment === 'ei' ? 'ei' : 'em');

function flatten(json, out = new Map()) {
  const visit = (node, path) => {
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$') || typeof child !== 'object') continue;
      const p = [...path, key];
      if ('$value' in child) out.set(p.join('.'), { value: child.$value, ...(child.$extensions?.rse ?? {}) });
      else visit(child, p);
    }
  };
  visit(json, []);
  return out;
}

/** Reads the sources: { tokens: Map<path, {value, source, cmyk}>, brand: Map, contexts }. */
export function loadLearning(root) {
  const json = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
  return {
    tokens: flatten(json('tokens/src/learning/learning.tokens.json')),
    brand: flatten(json('tokens/src/brand.tokens.json')),
    contexts: json('tokens/src/learning/contexts.json'),
  };
}

/** Every valid context, with and without an area or stage. */
export function listContexts(contexts) {
  const out = [];
  for (const segment of Object.keys(contexts.segments)) {
    const [axis, values] = segment === 'ei' ? ['stage', contexts.stages] : ['area', contexts.areas];
    for (const value of [undefined, ...Object.keys(values)]) {
      for (const volume of Object.keys(contexts.volumes[family(segment)])) {
        out.push({ segment, ...(value && { [axis]: value }), volume: Number(volume) });
      }
    }
  }
  return out;
}

function literal({ tokens, brand }, alias) {
  const path = alias.match(ALIAS)?.[1];
  if (!path) throw new Error(`contexts.json: "${alias}" is not an alias`);
  const token = tokens.get(path) ?? brand.get(path);
  if (!token) throw new Error(`contexts.json: unknown token {${path}}`);
  return token.value.toLowerCase();
}

/** A context's slots, plus the RSE roles it overrides (as --rse-color-*), all as hex. */
export function resolveContext(learning, { segment, area, stage, volume = 1 }) {
  const c = learning.contexts;
  if (!c.segments[segment]) throw new Error(`unknown segment "${segment}"`);
  const volumes = c.volumes[family(segment)];
  const slots = {
    ...c.common,
    ...c.segments[segment],
    ...(segment === 'ei' ? c.stages[stage] : c.areas[area]),
    volume: volumes[volume] ?? volumes[1],
    ...Object.fromEntries(Object.entries(c.roles).map(([k, v]) => [`--rse-color-${k}`, v])),
  };
  return Object.fromEntries(Object.entries(slots).map(([k, v]) => [k, literal(learning, v)]));
}

/**
 * tokens/learning.css without its header. `lightBlock` is the body of [data-rse-theme="light"] in
 * tokens.css; `componentTheme`, the [name, value] pairs component CSS sets for the light theme.
 */
export function contextCss(learning, lightBlock, componentTheme = []) {
  const c = learning.contexts;
  // Brand values are read from the page; the layer's own values are written out, since :root has no copy.
  const css = (alias) => (alias.startsWith('{rse.brand.') ? (literal(learning, alias), `var(--${alias.slice(1, -1).replace(/\./g, '-')})`) : literal(learning, alias));
  const slots = (map) => Object.entries(map).map(([k, v]) => `--rse-learning-${k}:${css(v)};`).join('');
  const seg = (names, after = '') => names.map((s) => `[data-rse-segment="${s}"]${after}`).join(',');
  const all = Object.keys(c.segments);
  const em = all.filter((s) => s !== 'ei');
  const EM = `:is(${seg(em)})`;
  const EI = seg(['ei']);

  const roles = new Map([...lightBlock.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--rse-[a-z0-9-]+):([^;]+);/g)].map((m) => [m[1], m[2]]));
  for (const [k, v] of Object.entries(c.roles)) {
    if (!roles.has(`--rse-color-${k}`)) throw new Error(`contexts.json: --rse-color-${k} is not a themed role`);
    roles.set(`--rse-color-${k}`, css(v));
  }

  // A translucent copy of the page surface, for sticky bars.
  roles.set('--rse-color-surface-page-translucent', 'color-mix(in srgb,var(--rse-color-surface-page) 92%,transparent)');
  for (const [k, v] of componentTheme) roles.set(k, v);

  return [
    '/* Roles. The whole themed set is restated so the material keeps one look inside any theme,\n   including a data-rse-theme set on a child. */',
    `${seg(all)},\n${seg(all, ' [data-rse-theme]')}{\ncolor-scheme:light;\n${[...roles].map(([k, v]) => `${k}:${v};`).join('\n')}\ncolor:var(--rse-color-text-body);\n}`,
    '/* The material brings its own page: the one around it may be dark. */',
    `${seg(all)}{background-color:var(--rse-color-surface-page);}`,
    '/* Slots: shared, then who it is for. */',
    `${seg(all)}{${slots(c.common)}}`,
    ...all.map((s) => `${seg([s])}{${slots(c.segments[s])}}`),
    '/* Key: subject area (EM) or age stage (EI). */',
    ...Object.entries(c.areas).map(([k, v]) => `${EM}[data-rse-area="${k}"]{${slots(v)}}`),
    ...Object.entries(c.stages).map(([k, v]) => `${EI}[data-rse-stage="${k}"]{${slots(v)}}`),
    '/* Volume. Decorative: never under white text, never the only sign of anything. */',
    ...[[EM, c.volumes.em], [EI, c.volumes.ei]].flatMap(([sel, volumes]) => Object.entries(volumes).map(([n, v]) => `${sel}${n === '1' ? '' : `[data-rse-volume="${n}"]`}{${slots({ volume: v })}}`)),
    '/* Field: series-to-volume blend (EM), flat volume colour (EI). */',
    `${EM}{--rse-learning-blend:linear-gradient(100deg,var(--rse-learning-segment-dark) 8%,var(--rse-learning-volume) 88%);--rse-learning-mesh-line:var(--rse-learning-key);}`,
    `${EI}{--rse-learning-blend:linear-gradient(var(--rse-learning-volume),var(--rse-learning-volume));--rse-learning-mesh-line:var(--rse-learning-white);}`,
  ].join('\n') + '\n';
}

// Foreground, background and WCAG floor of everything the parts put on screen. Adding a part that sets
// text on a new surface? Add its pair here. The cover is an image and is not measured (docs/learning.md).
const role = (n) => `--rse-color-${n}`;
const PAIRS = [
  ...['white', 'cream'].flatMap((bg) => [
    ['key-text', bg, 4.5], [role('text-body'), bg, 4.5], [role('text-heading'), bg, 4.5], [role('text-muted'), bg, 4.5],
    [role('text-link'), bg, 4.5], [role('focus-ring'), bg, 3], [role('border-strong'), bg, 3],
  ]),
  ['on-key', 'key', 3], // large text only
  ['white', 'key-text', 4.5], ['white', 'common', 4.5],
  ['white', role('primary'), 4.5], ['white', role('primary-hover'), 4.5], ['white', role('primary-active'), 4.5],
  [role('text-on-primary-tint'), role('surface-primary-tint'), 4.5], [role('text-on-primary-tint'), role('surface-primary-tint-hover'), 4.5],
  ['teacher', 'white', 4.5], ['right', 'white', 3], ['wrong', 'white', 3],
];

/** Pairs below their floor, over every context: [{ ctx, where, ratio, floor }]. Empty when all pass. */
export function contrastProblems(learning) {
  return listContexts(learning.contexts).flatMap((ctx) => {
    const values = resolveContext(learning, ctx);
    return PAIRS.map(([fg, bg, floor]) => ({ ctx, where: `${fg} on ${bg}`, ratio: Math.round(ratio(values[fg], values[bg]) * 100) / 100, floor }))
      .filter((p) => p.ratio < p.floor);
  });
}
