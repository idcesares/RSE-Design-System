#!/usr/bin/env node
/**
 * build-showcase.mjs — generates showcase/showcase-data.js
 *
 * The showcase must open by double-clicking index.html, with no server. Browsers block
 * fetch() from file:// URLs, so brand.json and rse.manifest.json cannot be read at runtime.
 * This script folds the parts the showcase needs into one plain <script src> file that
 * assigns window.SHOWCASE_DATA.
 *
 * Nothing here is authored by hand: brand.json and rse.manifest.json are themselves generated
 * from tokens/src/*.tokens.json and the component sources, so the showcase inherits their freshness.
 * Run via `npm run sync`; `npm run check` verifies the output is current with --check.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTRAST_PAIRS } from './contrast-pairs.mjs';
import { cssContractPath } from './lib/css-contract.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'showcase', 'showcase-data.js');
const CHECK = process.argv.includes('--check');

const read = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const brand = read('brand.json');
const manifest = read('rse.manifest.json');
const pkg = read('package.json');

/* ── Components, grouped by the folder they live in ─────────────────────────── */
const GROUP_LABELS = {
  core: 'Essenciais',
  forms: 'Formulários',
  navigation: 'Navegação',
  feedback: 'Retorno ao usuário',
  data: 'Dados',
  disclosure: 'Divulgação progressiva',
  overlay: 'Sobreposição',
  brand: 'Marca',
};

/* docs/components.md is itself generated (gen-docs.mjs) from the .d.ts files, so parsing it
   keeps the summary and the prop table in one place instead of re-deriving them here. */
const parseComponentDocs = () => {
  const md = readFileSync(join(ROOT, 'docs', 'components.md'), 'utf8');
  const out = {};
  for (const block of md.split(/^### /m).slice(1)) {
    const name = block.split('\n')[0].trim();
    const rest = block.slice(block.indexOf('\n') + 1);
    const summary = rest.split(/\n\s*\n/).find((p) => p.trim() && !p.startsWith('|'))?.trim().replace(/\s+/g, ' ') ?? '';
    const props = [];
    for (const row of rest.split('\n')) {
      const m = row.match(/^\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|\s*([^|]*)\|\s*([^|]*)\|/);
      if (m) props.push({ name: m[1], type: m[2].replace(/\\\|/g, '|'), required: m[3].trim() === 'yes', notes: m[4].trim() });
    }
    out[name] = { summary, props };
  }
  return out;
};

const docs = parseComponentDocs();

const components = manifest.components
  .map((c) => {
    const group = c.sourcePath.split('/')[1];
    return {
      name: c.name,
      group,
      groupLabel: GROUP_LABELS[group] ?? group,
      sourcePath: c.sourcePath,
      summary: docs[c.name]?.summary ?? '',
      props: docs[c.name]?.props ?? [],
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

/* ── Palette: only the official manual values carry CMYK ────────────────────── */
const palette = brand.palette.map((c) => ({
  token: c.token,
  hex: c.hex,
  cmyk: c.cmyk,
  family: c.family,
  tone: c.tone,
  source: c.source,
}));

/* ── Components on the CSS contract, including shared stylesheets ──────────── */
const contractComponents = manifest.components
  .filter((c) => cssContractPath(ROOT, c.sourcePath))
  .map((c) => c.name);

/* ── Tokens per theme with the alias each one points at, for the explorer ───── */
const dist = read('dist/tokens.json');
const raw = {};
for (const t of manifest.tokens) {
  const mode = t.scope ? (t.scope.match(/data-rse-theme="(\w+)"/) || [])[1] : 'light';
  if (!mode || mode === 'auto') continue;
  (raw[t.name] ??= {})[mode] = t.value;
}
const tokenTable = {};
for (const [name, meta] of Object.entries(dist.tokens)) {
  if (!meta.css || meta.type !== 'color') continue;
  const row = { description: meta.description ?? null, derived: !!meta.derived, modes: {} };
  for (const mode of ['light', 'dark', 'contrast']) {
    row.modes[mode] = { value: dist.modes[mode][name], raw: raw[name]?.[mode] ?? raw[name]?.light ?? null };
  }
  tokenTable[name] = row;
}

/* ── Quality, from the same baselines the gates read ──────────────────────────── */
const readJson = (p) => (existsSync(join(ROOT, p)) ? read(p) : null);
const auditBaseline = readJson('scripts/audit-baseline.json') ?? {};
const pagesBaseline = readJson('scripts/test-pages-baseline.json') ?? {};
const pageRows = Object.values(pagesBaseline);
const quality = {
  pagesTested: pageRows.length,
  axeViolations: pageRows.reduce((n, r) => n + (r.axe ?? 0), 0),
  pagesOverflowingOnPhone: pageRows.filter((r) => r.overflow).length,
  componentsOnCssContract: contractComponents.length,
  componentsTotal: manifest.components.length,
  componentGlyphIcons: auditBaseline.componentGlyphIcons ?? null,
  componentPxLiterals: auditBaseline.componentPxLiterals ?? null,
  componentsWithJsHover: auditBaseline.componentsWithJsHover ?? null,
};

/* ── Teaching contexts: the showcase opens from disk and cannot fetch dist/learning.json ── */
const learning = {
  contexts: read('dist/learning.json').contexts.map(({ segment, area, stage, volume, values: v }) => ({
    segment, ...(area ? { area } : {}), ...(stage ? { stage } : {}), volume,
    values: { key: v.key, segment: v.segment, volume: v.volume, cream: v.cream },
  })),
};

const data = {
  generatedFrom: 'brand.json + rse.manifest.json — run `npm run sync` to refresh',
  version: pkg.version,
  namespace: manifest.namespace,
  slogan: 'Aprender para a vida acontecer',
  components,
  palette,
  tokens: brand.tokens,
  scales: brand.scales,
  themes: brand.themes,
  assets: brand.assets,
  rules: brand.rules,
  templates: brand.templates,
  learning,
  contractComponents,
  tokenTable,
  quality,
  package: pkg.name,
  contrastPairs: CONTRAST_PAIRS.map(({ label, fg, bg, floor }) => ({ label, fg, bg, floor })),
  counts: {
    components: components.length,
    tokens: Object.keys(brand.tokens).length,
    palette: palette.length,
    themes: Object.keys(brand.themes).length + 1, // + the light default
    templates: brand.templates.length,
    learningContexts: learning.contexts.length,
    contrastPairs: CONTRAST_PAIRS.length,
    icons: brand.assets.icons?.count ?? 0,
  },
};

const body = `/* GENERATED by scripts/build-showcase.mjs — do not edit. Run \`npm run sync\`. */\nwindow.SHOWCASE_DATA = ${JSON.stringify(data, null, 2)};\n`;

if (CHECK) {
  const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  if (current !== body) {
    console.error('showcase-data.js is stale — run `npm run sync`');
    process.exit(1);
  }
  console.log('showcase-data.js is current');
} else {
  writeFileSync(OUT, body);
  console.log(`showcase-data.js: ${components.length} components, ${palette.length} palette values, ${data.counts.tokens} tokens`);
}
