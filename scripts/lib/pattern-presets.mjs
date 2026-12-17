// The baked pattern presets: one table, shared by scripts/build-patterns.mjs (which writes them)
// and scripts/test-motif-engine.mjs (which checks the files against a fresh render).
//
// Every preset is 1920x1080 and static. Single-hue presets are named <variant>-<layout>-<hue>,
// one per official BrandMotif construction in its assigned brand family. `spectrum` is the one
// multi-hue piece: artwork only (rule R4), never a page background behind content.

const SIZE = { width: 1920, height: 1080, animate: 'none' };

export const PRESETS = [
  { name: 'bar-brick-green', options: { ...SIZE, shape: 'bar', hue: 'green', layout: 'brick', cell: 144, gap: 18, fill: 0.8, seed: 3 } },
  { name: 'chain-grid-orange', options: { ...SIZE, shape: 'chain', hue: 'orange', layout: 'grid', cell: 168, gap: 22, fill: 1, seed: 5 } },
  { name: 'cube-isometric-purple', options: { ...SIZE, shape: 'cube', hue: 'purple', layout: 'isometric', cell: 150, gap: 12, fill: 0.8, seed: 11 } },
  { name: 'frame-grid-pink', options: { ...SIZE, shape: 'frame', hue: 'pink', layout: 'grid', cell: 156, gap: 20, fill: 0.85, seed: 7 } },
  { name: 'hollow-isometric-yellow', options: { ...SIZE, shape: 'hollow', hue: 'yellow', layout: 'isometric', cell: 144, gap: 12, fill: 0.75, seed: 4 } },
  { name: 'interlock-brick-blue', options: { ...SIZE, shape: 'interlock', hue: 'blue', layout: 'brick', cell: 168, gap: 22, fill: 1, seed: 9 } },
  { name: 'spectrum', options: { ...SIZE, shape: ['cube', 'interlock', 'bar', 'frame', 'chain', 'hollow'], hues: ['purple', 'blue', 'green', 'yellow', 'orange', 'pink'], sequence: 'diagonal', layout: 'isometric', cell: 132, gap: 8, fill: 1, seed: 1 } },
];

export const presetFileName = (preset) => `${preset.name}.svg`;

const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>\n';

/** The complete standalone file: XML declaration, then the renderer's SVG, then a newline. */
export function presetSvgFile(engine, preset) {
  const svg = engine.renderMotifPattern(preset.options);
  if (!svg) throw new Error(`preset ${preset.name} rendered nothing`);
  return `${XML_DECLARATION}${svg}\n`;
}
