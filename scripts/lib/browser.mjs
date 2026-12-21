// What the browser tests share: finding playwright and axe-core, and a static server for the repo.
// The repo keeps zero dependencies, so both tools are looked up locally, then in the global install.

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(import.meta.url);
const resolveTool = (name) => {
  try { return require.resolve(name, { paths: [ROOT, process.cwd()] }); } catch {}
  try { return require.resolve(name, { paths: [execSync('npm root -g').toString().trim()] }); } catch {}
  return null;
};

/** { chromium, axeSource }. Exits 2 with the install command when a tool is missing. */
export async function loadTools(script) {
  const pwPath = resolveTool('playwright');
  const axePath = process.env.AXE_CORE_PATH || resolveTool('axe-core/axe.min.js');
  if (!pwPath || !axePath) {
    console.error(`${script}: needs playwright and axe-core — npm i --no-save playwright axe-core && npx playwright install chromium`);
    process.exit(2);
  }
  const pw = await import(pathToFileURL(pwPath).href);
  return { chromium: pw.chromium ?? pw.default.chromium, axeSource: readFileSync(axePath, 'utf8') };
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };

/** Serves the repo on a free port (templates fetch themselves, which file:// forbids). */
export async function serve(root) {
  const server = createServer((req, res) => {
    const p = join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(root) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' });
    createReadStream(p).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  return { server, origin: `http://localhost:${server.address().port}/` };
}
