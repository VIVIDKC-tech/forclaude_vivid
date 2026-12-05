// Usage:
//   node export.mjs <slug>                 -> out/<slug>/silent.mp4 (then run audio.py + mux)
//   node export.mjs <slug> --stills 0,60   -> out/<slug>/still_<frame>.png only
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = path.dirname(new URL(import.meta.url).pathname);
const slug = process.argv[2] || 'train-sorry';
const stillsArg = process.argv.indexOf('--stills');
const stills = stillsArg > 0 ? process.argv[stillsArg + 1].split(',').map(Number) : null;
const nocaps = process.argv.includes('--nocaps');
const outDir = path.join(root, 'out', slug);
fs.mkdirSync(outDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.type(), m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${port}/index.html?film=${slug}&export=1${nocaps ? '&nocaps=1' : ''}`);
await page.waitForFunction('window.engineReady === true', null, { timeout: 120000 });
const total = await page.evaluate('window.totalFrames');
const stage = await page.$('#stage');

if (stills) {
  for (const f of stills) {
    await page.evaluate((i) => window.renderFrame(i), f);
    await stage.screenshot({ path: path.join(outDir, `still_${String(f).padStart(4, '0')}.png`) });
    console.log('still', f);
  }
} else {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'medium', '-r', '30', path.join(outDir, nocaps ? 'silent_nocaps.mp4' : 'silent.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = performance.now();
  for (let i = 0; i < total; i++) {
    await page.evaluate((f) => window.renderFrame(f), i);
    const buf = await stage.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 30 === 0) console.log(`frame ${i}/${total}  ${((performance.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('wrote', path.join(outDir, 'silent.mp4'));
}
await browser.close();
server.close();
