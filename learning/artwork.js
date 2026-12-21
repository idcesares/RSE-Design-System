// The cube and the cover of teaching material, as SVG text. Colours come from the context the SVG is
// placed in (data-rse-segment and its companions), so the same call serves every volume and area.
// No dependencies: works in Node and in the browser. Usage: docs/learning.md.

import { BAR, NICHE } from './geometry.js';

const SERIES = { em1: 1, em2: 2, em3: 3 };
const slot = (name) => `var(--rse-learning-${name})`;
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attrs = (a) => Object.entries(a).map(([k, v]) => ` ${k}="${v}"`).join('');

function assertInput(segment, id) {
  if (segment !== 'ei' && !Object.hasOwn(SERIES, segment)) throw new Error(`unknown segment "${segment}"`);
  if (!/^[A-Za-z][\w-]*$/.test(id ?? '')) throw new Error('id is required: a letter, then letters, digits, "-" or "_". It must be unique in the page.');
}

function cube(segment, id, place = '') {
  const open = (viewBox) => `<svg viewBox="${viewBox}" aria-hidden="true" focusable="false"${place}>`;
  if (segment === 'ei') {
    return open(NICHE.viewBox) + NICHE.faces.map(([name, white, p]) => `<polygon points="${p}" style="fill:color-mix(in srgb,${slot(name)},${slot('white')} ${white}%)"/>`).join('') + '</svg>';
  }
  const ramp = [['volume', 'segment-dark'], ['key', 'common'], ['common', 'key']];
  return open(BAR.viewBox)
    + ramp.map(([a, b], i) => `<linearGradient id="${id}-${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:${slot(a)}"/><stop offset="1" style="stop-color:${slot(b)}"/></linearGradient>`).join('')
    + BAR.shapes.map(([tag, a, shade]) => `<${tag}${attrs(a)} fill="url(#${id}-${shade})"/>`).join('') + '</svg>';
}

/** The segment's cube, decorative. `id` must be unique in the page: it names the gradients. */
export function cubeSvg({ segment, id }) {
  assertInput(segment, id);
  return cube(segment, id);
}

const text = (x, y, size, weight, content, more = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}"${more}>${content}</text>`;
const middle = ' text-anchor="middle"';
const hexagon = (cx, cy, r) => Array.from({ length: 6 }, (_, n) => [cx + r * Math.sin(n * Math.PI / 3), cy - r * Math.cos(n * Math.PI / 3)].map((v) => +v.toFixed(1)).join()).join(' ');
const fill = (name) => ` style="fill:${name.startsWith('--') ? `var(${name})` : slot(name)}"`;

/**
 * The cover, as in print. Place it inside .rse-learning-cover. It is an image: the page must also say
 * the subject and the volume in text. `lines`: the subject (EM, up to 3) or the age stage (EI, 2). `label` is required.
 */
export function coverSvg({ segment, id, volume = 1, lines = [], logoHref, label, teacher = false }) {
  assertInput(segment, id);
  if (!label) throw new Error('label is required: it is what a screen reader says for the cover');
  if (!Array.isArray(lines)) throw new Error('lines must be an array');
  if (!(Number.isInteger(+volume) && +volume >= 1 && +volume <= (segment === 'ei' ? 2 : 4))) throw new Error(`unknown volume "${volume}" for segment "${segment}"`);
  const l = lines.map((line) => esc(line ?? '')), v = esc(volume);
  const logo = (box) => (logoHref ? `<image href="${esc(logoHref)}" ${box}/>` : '');
  const open = (viewBox) => `<svg viewBox="${viewBox}" role="img" aria-label="${esc(label)}"${fill('white')}>`;

  if (segment === 'ei') {
    const tile = (cx, cy, r, stroke) => `<polygon points="${hexagon(cx, cy, r)}" stroke-width="${stroke}" stroke-linejoin="round" style="fill:${slot('volume')};stroke:${slot('volume')}"/>`;
    return open('0 0 400 300')
      + `<g fill="none" stroke-width="26" stroke-linejoin="round" style="stroke:${slot('volume')}"><path d="M70 70 160 122 222 86V52H300"/><path d="M160 122 78 170 40 192"/><path d="M160 122 250 174 300 203"/></g>`
      + tile(70, 70, 50, 8) + logo('x="35" y="46" width="70" height="48"')
      + tile(165, 122, 70, 10) + cube(segment, id, ' x="112" y="61" width="106" height="122"')
      + `<g${fill('--rse-brand-orange')}><path d="M128 18h10v10h10v10h-10v10h-10V38h-10V28h10z"/><circle cx="262" cy="130" r="9"/></g>`
      + `<g${fill('--rse-brand-blue')}><polygon points="${hexagon(226, 46, 22)}"/><path d="M22 228a20 20 0 0 1 40 0z"/></g>`
      + `<path d="M226 46m-11-11q11 0 11 11q0-11 11-11q0 11-11 11q11 0 11 11q-11 0-11-11q0 11-11 11q0-11 11-11q-11 0-11-11"${fill('--rse-brand-pink')}/>`
      + `<polygon points="${hexagon(44, 190, 18)}"${fill('--rse-brand-yellow')}/><g${fill('--rse-brand-purple')}><rect x="284" y="40" width="22" height="22" rx="2"/><circle cx="96" cy="222" r="8"/></g>`
      + `<g${middle}>${text(340, 92, 12, 700, l[0] ?? '')}${text(340, 107, 12, 700, l[1] ?? '')}`
      + `<path d="M308 118a8 8 0 0 0 16 0zM324 118a8 8 0 0 1 16 0zM340 118a8 8 0 0 0 16 0zM356 118a8 8 0 0 1 16 0z"${fill('volume')}/>`
      + text(340, 144, 15, 900, 'EDUCAÇÃO') + text(340, 160, 15, 900, 'INFANTIL')
      + tile(338, 230, 52, 10) + `<circle cx="338" cy="188" r="5"${fill('segment-dark')}/>${text(338, 258, 76, 900, v)}</g>`
      + `<path d="M250 224h50l8 9-8 9h-50z"${fill('segment-dark')}/>${text(256, 237, 10.5, 800, 'VOLUME')}`
      + (teacher ? `<path d="M262 0H400V62H296z"${fill('segment-dark')}/>${text(342, 28, 11, 800, 'LIVRO DO', middle)}${text(342, 43, 11, 800, 'PROFESSOR', middle)}` : '')
      + '</svg>';
  }

  return open('0 0 300 400')
    + `<polygon points="300,0 300,105 130,203 130,98"${fill('volume')}/>`
    + cube(segment, id, ' x="55" y="98" width="190" height="218"')
    + logo('x="20" y="20" width="82" height="48" preserveAspectRatio="xMinYMin meet"')
    + text(128, 38, 19, 800, `${SERIES[segment]}ª <tspan font-size="14">série</tspan>`)
    + `<rect x="128" y="46" width="72" height="15"${fill('key-text')}/>${text(164, 57, 9, 700, 'ensino médio', middle)}`
    + text(263, 98, 74, 900, v, middle + fill('key')) + text(260, 95, 74, 900, v, middle + fill('common'))
    + (teacher ? `<rect x="128" y="0" width="112" height="17"${fill('common')}/>${text(184, 12, 9, 700, 'LIVRO DO PROFESSOR', middle)}` : '')
    + text(20, 342, 31, 300, l[0] ?? '') + text(20, 371, 31, 300, l[1] ?? '') + (l[2] ? text(20, 388, 12.5, 900, l[2]) : '')
    + '</svg>';
}
