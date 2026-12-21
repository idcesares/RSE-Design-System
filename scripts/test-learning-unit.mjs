#!/usr/bin/env node
// Unit tests of the learning layer (docs/learning.md): sources, contexts, artwork, parts, contrast.
//   node --test scripts/test-learning-unit.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLearning, listContexts, resolveContext, contrastProblems } from './lib/learning.mjs';
import { BAR, NICHE } from '../learning/geometry.js';
import { cubeSvg, coverSvg } from '../learning/artwork.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const L = loadLearning(ROOT);
const css = read('tokens/learning.css');

// ─── Contexts ───────────────────────────────────────────────────────────────
test('72 contexts: 3 series × 5 × 4 volumes, 6 stages × 2 volumes', () => assert.equal(listContexts(L.contexts).length, 72));
test('print values', () => {
  const c = resolveContext(L, { segment: 'em2', area: 'mat', volume: 2 });
  assert.equal(c.key, '#df6708');
  assert.equal(c.volume, '#f6bed8');
  assert.equal(resolveContext(L, { segment: 'ei', stage: 'bebes' })['on-key'], '#2c2c2a');
});
test('defaults: indigo key and volume 1, never an empty colour', () => {
  const c = resolveContext(L, { segment: 'em1' });
  assert.equal(c.key, '#4c549e');
  assert.equal(c.volume, '#cdd409');
  for (const ctx of listContexts(L.contexts)) for (const [k, v] of Object.entries(resolveContext(L, ctx))) assert.match(v, /^#[0-9a-f]{6}$/, k);
});
test('a mismatched axis is ignored', () => {
  assert.deepEqual(resolveContext(L, { segment: 'ei', area: 'mat' }), resolveContext(L, { segment: 'ei' }));
  assert.deepEqual(resolveContext(L, { segment: 'ei', volume: 4 }), resolveContext(L, { segment: 'ei' }));
});
test('an unknown segment never activates the layer', () => {
  assert.throws(() => resolveContext(L, { segment: 'ef' }), /unknown segment/);
  assert.doesNotMatch(css, /\[data-rse-segment\]|\[data-rse-segment\^=/);
});
test('the context restates every themed token', () => {
  const light = read('tokens/tokens.css').match(/\[data-rse-theme="light"\]\{([\s\S]*?)\n\}/)[1];
  const names = [...light.matchAll(/(--rse-[a-z0-9-]+):/g)].map((m) => m[1]);
  assert.ok(names.length > 50);
  for (const n of names) assert.ok(css.includes(n + ':'), n);
});
test('the context restates what component CSS sets per theme', () => {
  const sheets = readdirSync(join(ROOT, 'components'), { recursive: true }).filter((f) => f.endsWith('.css')).map((f) => read(join('components', f)));
  const names = new Set(sheets.flatMap((s) => [...s.matchAll(/\[data-rse-theme[^{]*\{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/(--rse-[a-z0-9-]+):/g)].map((n) => n[1]))));
  assert.ok(names.size >= 2);
  for (const n of names) assert.ok(css.includes(n + ':'), n);
});
test('the context never touches :root', () => assert.doesNotMatch(css, /:root/));
test('literal colours live only in learning.tokens.json', () => assert.doesNotMatch(read('tokens/src/learning/contexts.json'), /#[0-9a-f]{3,8}/i));

// ─── Artwork ────────────────────────────────────────────────────────────────
const cover = (o) => coverSvg({ segment: 'em1', id: 'x', volume: 1, lines: ['CIÊNCIAS', 'HUMANAS'], label: 'Capa', ...o });
test('the EM cube is the official bar construction', () => {
  const src = read('components/brand/BrandMotif.js');
  const { MOTIFS } = new Function(src.slice(src.indexOf('const MOTIFS'), src.indexOf('// light → base')) + 'return {MOTIFS}')();
  assert.equal(BAR.viewBox, MOTIFS.bar.viewBox);
  assert.deepEqual(BAR.shapes.map(([tag, a]) => [tag, a]), MOTIFS.bar.shapes.map(([tag, { fill, ...a }]) => [tag, a]));
});
test('two cubes never share a gradient id', () => {
  const ids = (s) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  const a = ids(cubeSvg({ segment: 'em1', id: 'a' })), b = ids(cubeSvg({ segment: 'em3', id: 'b' }));
  assert.equal(a.length, 3);
  assert.equal(new Set([...a, ...b]).size, 6);
});
test('EI uses the niche cube, flat', () => {
  assert.equal(NICHE.faces.length, 6);
  assert.doesNotMatch(cubeSvg({ segment: 'ei', id: 'c' }), /Gradient/);
});
test('artwork carries no literal colour', () => {
  for (const f of ['learning/artwork.js', 'learning/geometry.js']) assert.doesNotMatch(read(f), /#[0-9a-f]{3,8}\b/i, f);
});
test('a cover escapes its text and carries its name', () => {
  const s = cover({ lines: ['A & <b>', 'B'], label: 'Capa "1"' });
  assert.ok(s.includes('A &amp; &lt;b&gt;'));
  assert.ok(s.includes('role="img" aria-label="Capa &quot;1&quot;"'));
});
test('the teacher edition is drawn only when asked for', () => {
  for (const segment of ['em1', 'ei']) {
    assert.doesNotMatch(cover({ segment }), /PROFESSOR/);
    assert.match(cover({ segment, teacher: true }), /PROFESSOR/);
  }
});
test('bad input is an error', () => {
  assert.throws(() => cover({ label: undefined }), /label/);
  assert.throws(() => cover({ segment: 'toString' }), /unknown segment/);
  assert.throws(() => cover({ lines: 'CIÊNCIAS' }), /lines/);
  assert.throws(() => cover({ segment: 'ei', volume: 9 }), /volume/);
  assert.doesNotMatch(cover({ lines: [undefined, 'B'] }), /undefined/);
  assert.throws(() => cubeSvg({ segment: 'em1' }), /id/);
  assert.throws(() => cubeSvg({ segment: 'ef', id: 'a' }), /unknown segment/);
});
test('the meshes are embedded, so a book opened from disk shows them', () => assert.equal((css.match(/--rse-learning-mesh:url\("data:image\/svg\+xml;base64,/g) || []).length, 2));

// ─── Parts and contrast ─────────────────────────────────────────────────────
const parts = read('learning/parts.css').replace(/\/\*[\s\S]*?\*\//g, '');
test('every context meets its contrast floors', () => assert.deepEqual(contrastProblems(L), []));
test('the contrast gate can fail', () => {
  const bad = structuredClone(L);
  bad.tokens.get('rse.learning.area-mat-text').value = '#df6708';
  const found = contrastProblems(bad);
  assert.ok(found.length > 0);
  assert.ok(found.every((p) => p.ctx.area === 'mat' && p.ratio < p.floor));
});
test('parts hold no literal colour', () => assert.doesNotMatch(parts, /#[0-9a-f]{3,8}\b|rgba?\(|:\s*(white|black)\b/i));
test('uppercase only where print has it', () => {
  const found = [...parts.matchAll(/([^{}]+)\{[^{}]*text-transform/g)].map((m) => m[1].trim());
  assert.ok(found.length >= 3);
  for (const sel of found) assert.match(sel, /rse-learning-(label|tag|child)$/);
});
test('every selector belongs to the layer', () => {
  for (const [, list] of parts.matchAll(/([^{}@]+)\{/g)) for (const s of list.split(',')) assert.match(s, /rse-learning-/);
});
test('every slot the parts read exists', () => {
  for (const [, n] of parts.matchAll(/var\((--rse-learning-[a-z-]+)/g)) assert.ok(css.includes(n + ':'), n);
});
test('dist/learning.css carries the context and the parts, the parts in the component layer', () => {
  const dist = read('dist/learning.css');
  assert.ok(dist.includes('--rse-learning-key:#df6708'));
  assert.ok(dist.indexOf('@layer rse.components{') < dist.indexOf('.rse-learning-tag'));
});

// ─── Studio and JSON contract ───────────────────────────────────────────────
const studio = read('showcase/creative.js');
test('the JSON contract takes the context as optional fields', () => {
  const { properties: p, required } = JSON.parse(read('docs/composition/generative-ui.schema.json'));
  assert.deepEqual(p.segment.enum, ['infantil', 'fundamental', 'medio', 'eja']);
  assert.deepEqual(p.series.enum, [1, 2, 3]);
  assert.deepEqual(p.area.enum, Object.keys(L.contexts.areas));
  assert.deepEqual(p.stage.enum, Object.keys(L.contexts.stages));
  assert.deepEqual(p.volume.enum, [1, 2, 3, 4]);
  assert.deepEqual(required, ['kind', 'title']);
});
test('the studio follows the print matrix', () => {
  const from = studio.indexOf('const SEGMENTS'), to = studio.indexOf('const PRESETS');
  const { SEGMENTS, segmentHue } = new Function(studio.slice(from, to) + 'return {SEGMENTS, segmentHue}')();
  assert.deepEqual(SEGMENTS.map((s) => [s.id, s.defaultHue]), [['infantil', 'pink'], ['fundamental', 'green'], ['medio', 'blue'], ['eja', 'orange']]);
  assert.deepEqual([1, 2, 3, undefined].map((series) => segmentHue({ segment: 'medio', series })), ['blue', 'purple', 'yellow', 'blue']);
  assert.equal(segmentHue({ segment: 'eja', series: 2 }), 'orange');
  const presets = [...studio.slice(to).matchAll(/segment: '(\w+)',\s*(?:series: (\d),\s*)?hue: '(\w+)'/g)];
  assert.equal(presets.length, 5);
  for (const [, segment, series, hue] of presets) assert.equal(hue, segmentHue({ segment, series: Number(series) || undefined }));
});

test('the showcase carries every teaching context', () => {
  const text = read('showcase/showcase-data.js');
  const data = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  const dist = JSON.parse(read('dist/learning.json')).contexts;
  const id = (c) => [c.segment, c.area ?? '', c.stage ?? '', c.volume].join('/');
  assert.equal(data.learning.contexts.length, 72);
  assert.equal(data.counts.learningContexts, 72);
  assert.deepEqual(data.learning.contexts.map(id).sort(), dist.map(id).sort());
  for (const c of data.learning.contexts) {
    const d = dist.find((x) => id(x) === id(c));
    assert.deepEqual(c.values, { key: d.values.key, segment: d.values.segment, volume: d.values.volume, cream: d.values.cream });
  }
});

// ─── Student edition ────────────────────────────────────────────────────────
import { studentEdition, teacherLeaks } from '../learning/student-edition.mjs';
test('the student edition drops teacher nodes and keeps the rest', () => {
  assert.equal(studentEdition('<p data-rse-teacher-only>a<b>b</b></p><p>c</p>'), '<p>c</p>');
  assert.equal(studentEdition('<div><section data-rse-teacher-only class="x"><div><img src=a><br/><div>x</div></div></section><p>k</p></div>'), '<div><p>k</p></div>');
  assert.equal(studentEdition('<li data-rse-teacher-only="">a</li><li>b</li>'), '<li>b</li>');
  const page = '<!DOCTYPE html><html lang="pt-BR"><body><p class="a">Ação &amp; <i>x</i></p><input type="radio" value="b"></body></html>';
  assert.equal(studentEdition(page), page);
});
test('the student edition removes answer attributes', () => {
  assert.equal(studentEdition('<label><input type="radio" data-rse-answer value="c">c</label>'), '<label><input type="radio" value="c">c</label>');
  assert.equal(studentEdition('<p data-rse-answer="b">x</p>'), '<p>x</p>');
});
test('teacher leaks are found anywhere, scripts included', () => {
  assert.deepEqual(teacherLeaks('<p>ok</p>'), []);
  assert.equal(teacherLeaks('<script>const a = "data-rse-answer";</script>').length, 1);
  assert.equal(teacherLeaks('<p class="rse-learning-note">x</p>').length, 1);
  assert.equal(teacherLeaks('<main data-rse-audience="teacher">').length, 1);
  assert.equal(teacherLeaks('<script>"<p data-rse-teacher-only>"</script>').length, 1);
});
test('the student edition fails when something remains', () => {
  assert.throws(() => studentEdition('<script>const key = "data-rse-answer";</script>'), /student edition: 1 teacher node\(s\) remain/);
  assert.throws(() => studentEdition('<p data-rse-teacher-only>a'), /not closed/);
});
test('the student edition ignores letter case, like HTML', () => {
  assert.equal(studentEdition('<P DATA-RSE-TEACHER-ONLY>Resposta: B</P><p>ok</p>'), '<p>ok</p>');
  assert.equal(studentEdition('<li Data-Rse-Answer="b">x</li>'), '<li>x</li>');
  assert.equal(teacherLeaks('<p DATA-RSE-ANSWER>').length, 1);
});
test('a slash only closes void and svg elements, like HTML', () => {
  assert.equal(studentEdition('<div data-rse-teacher-only/>Resposta: B</div><p>ok</p>'), '<p>ok</p>');
  assert.equal(studentEdition('<a data-rse-teacher-only href=/gabarito/>Resposta: B</a><p>ok</p>'), '<p>ok</p>');
  assert.equal(studentEdition('<div data-rse-teacher-only><div/>x</div>SEGREDO</div><p>ok</p>'), '<p>ok</p>');
  assert.equal(studentEdition('<svg data-rse-teacher-only><svg/><path d="M0"/></svg><p>ok</p>'), '<p>ok</p>');
  assert.equal(studentEdition('<p>a<img data-rse-teacher-only src=x/>b</p>'), '<p>ab</p>');
});
