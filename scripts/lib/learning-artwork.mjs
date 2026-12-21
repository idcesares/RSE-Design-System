// Geometry behind the teaching cubes and meshes. Read by build-learning.mjs only.

const round = (v) => +v.toFixed(1);
/** A pointy-top hexagon's six corners, from the top, clockwise. */
const hexagon = (cx, cy, r) => Array.from({ length: 6 }, (_, n) => [round(cx + r * Math.sin(n * Math.PI / 3)), round(cy - r * Math.cos(n * Math.PI / 3))]);
const points = (...p) => p.map((x) => x.join()).join(' ');

/** The official bar construction, from the source of BrandMotif.js (which imports React). */
export function bar(source) {
  const { MOTIFS } = new Function(source.slice(source.indexOf('const MOTIFS'), source.indexOf('// light → base')) + 'return {MOTIFS}')();
  const { viewBox, shades, shapes } = MOTIFS.bar;
  return { viewBox, shapes: shapes.map(([tag, { fill, ...attrs }]) => [tag, attrs, shades.indexOf(fill)]) };
}

/** Cube with a niche: the Educação Infantil cube of the print guide, redrawn on the isometric grid. */
export function niche() {
  const o = hexagon(100, 100, 100), n = hexagon(100, 100, 52), c = [100, 100];
  return {
    viewBox: '13 0 174 200',
    faces: [
      ['segment-light', 14, points(o[0], o[1], n[1], n[0], n[5], o[5])],
      ['segment', 0, points(o[5], n[5], n[4], n[3], o[3], o[4])],
      ['segment-dark', 18, points(o[1], o[2], o[3], n[3], n[2], n[1])],
      ['segment-dark', 0, points(n[0], n[1], n[2], c)],
      ['segment', 0, points(n[5], n[0], c, n[4])],
      ['segment-light', 0, points(n[4], c, n[2], n[3])],
    ],
  };
}

/** The official line pattern without its background, cropped to a 16:9 field. */
export function meshEm(pattern) {
  const out = pattern.replace(/<rect class="cls-3"[^>]*\/>/, '').replace('viewBox="0 0 2341.01 1801.23"', 'viewBox="210 345 1920 1080" width="1920" height="1080"').replace(/>\s+</g, '><');
  if (!out.includes('width="1920"') || out.includes('class="cls-3"')) throw new Error('cubes-pattern-1.svg changed: review meshEm');
  return out;
}

/** The niche cube repeated, in dotted line. */
export function meshEi() {
  const w = 40 * Math.sqrt(3), width = w.toFixed(2);
  const line = (...p) => `<polyline points="${points(...p)}"/>`;
  const mark = (cx, cy) => {
    const a = hexagon(cx, cy, 40), e = hexagon(cx, cy, 20), c = [round(cx), round(cy)];
    return line(...a, a[0]) + line(...e, e[0]) + line(e[0], c, e[2]) + line(c, e[4]);
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 120" width="${width}" height="120"><g fill="none" stroke="black" stroke-width="1.3" stroke-dasharray="1.6 1.6">${mark(w / 2, 40)}${mark(0, 100)}${mark(w, 100)}${mark(0, -20)}${mark(w, -20)}</g></svg>`;
}
