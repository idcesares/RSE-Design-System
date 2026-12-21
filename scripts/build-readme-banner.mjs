#!/usr/bin/env node
// Captures assets/readme/banner.html into the README banner, light and dark, at 2x.
// GitHub shows README images without web fonts, so a banner with text is a raster image.
//
//   npm run build:banner
//
// Needs `playwright` (with Chromium), like the browser tests. Not part of sync or check.

import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTools, serve } from './lib/browser.mjs';
import { ratio } from './lib/contrast.mjs';

// A Windows path with forward slashes makes the server answer 404 (it compares joined paths).
const ROOT = resolve(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PAGE = 'assets/readme/banner.html';

const indigo = readFileSync(join(ROOT, 'tokens/tokens.css'), 'utf8').match(/--rse-brand-indigo:\s*(#[0-9a-f]{6})/i)?.[1];
if (!indigo) { console.error('build-readme-banner: --rse-brand-indigo not found in tokens/tokens.css'); process.exit(1); }
const onIndigo = ratio('#ffffff', indigo);
if (onIndigo < 4.5) { console.error(`build-readme-banner: white on ${indigo} is ${onIndigo.toFixed(2)}:1, below 4.5:1`); process.exit(1); }

const { chromium } = await loadTools('build-readme-banner');
const { server, origin } = await serve(ROOT);
const browser = await chromium.launch();
const problems = [];
try {
  for (const theme of ['light', 'dark']) {
    const tab = await browser.newPage({ viewport: { width: 1280, height: 400 }, deviceScaleFactor: 2 });
    tab.on('pageerror', (e) => problems.push(`${theme}: ${e.message}`));
    tab.on('response', (r) => { if (r.status() >= 400) problems.push(`${theme}: ${r.status()} ${r.url().replace(origin, '')}`); });
    await tab.goto(`${origin}${PAGE}?theme=${theme}`, { waitUntil: 'load' });
    await tab.evaluate(() => document.fonts.ready);
    await tab.waitForSelector('#net svg.links');
    await tab.screenshot({ path: join(ROOT, `assets/readme/banner-${theme}.png`) });
    await tab.close();
  }
} finally {
  await browser.close();
  server.close();
}
if (problems.length) { for (const p of problems) console.error(`  ${p}`); console.error('build-readme-banner FAILED'); process.exit(1); }
console.log(`wrote assets/readme/banner-light.png and banner-dark.png (2560×800; white on indigo ${onIndigo.toFixed(2)}:1)`);
