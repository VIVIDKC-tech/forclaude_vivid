// Renders blocky-sheet.html views to PNGs: node sheet.mjs <outdir> view[&params] ...
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.dirname(new URL(import.meta.url).pathname);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const [out, ...views] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const v of views) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', (e) => console.log('[pageerror]', v, e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('[console]', v, m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/blocky-sheet.html?view=${v}`);
  await page.waitForFunction('window.done === true', null, { timeout: 300000 });
  await (await page.$('#stage')).screenshot({ path: path.join(out, v.replace(/[^a-z0-9_-]+/gi, '_') + '.png') });
  await page.close(); console.log('ok', v);
}
await browser.close(); server.close();
