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
const pageArg = process.argv.indexOf('--page');
const pageName = pageArg > 0 ? process.argv[pageArg + 1] : 'index.html';
const rangeArg = process.argv.indexOf('--range');
const range = rangeArg > 0 ? process.argv[rangeArg + 1].split(',').map(Number) : null;
const outDir = path.join(root, 'out', slug);
fs.mkdirSync(outDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const wArg = process.argv.indexOf('--workers');
const workers = wArg > 0 ? +process.argv[wArg + 1] : 1;
const outName = range ? `range_${range[0]}_${range[1]}.mp4` : nocaps ? 'silent_nocaps.mp4' : 'silent.mp4';

async function openPage() {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.type(), m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/${pageName}?film=${slug}&export=1${nocaps ? '&nocaps=1' : ''}`);
  await page.waitForFunction('window.engineReady === true', null, { timeout: 180000 });
  return { browser, page, stage: await page.$('#stage'), total: await page.evaluate('window.totalFrames') };
}

async function renderRange(a, b, file, tag) {
  const { browser, page, stage } = await openPage();
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'medium', '-r', '30', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = performance.now();
  for (let i = a; i < b; i++) {
    await page.evaluate((f) => window.renderFrame(f), i);
    const buf = await stage.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((i - a) % 60 === 0) console.log(`[w${tag}] frame ${i - a}/${b - a}  ${((performance.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await browser.close();
}

if (stills) {
  const { browser, page, stage } = await openPage();
  for (const f of stills) {
    await page.evaluate((i) => { try { window.renderFrame(i); } catch (e) { throw new Error(e.stack); } }, f);
    await stage.screenshot({ path: path.join(outDir, `still_${String(f).padStart(4, '0')}.png`) });
    console.log('still', f);
  }
  await browser.close();
} else {
  const probe = await openPage(); const total = probe.total; await probe.browser.close();
  const F0 = range ? range[0] : 0, F1 = range ? Math.min(range[1], total) : total;
  const per = Math.ceil((F1 - F0) / workers), segs = [];
  const jobs = [];
  for (let k = 0; k < workers; k++) {
    const a = F0 + k * per, b = Math.min(F1, a + per); if (a >= b) break;
    const f = path.join(outDir, `seg_${k}.mp4`); segs.push(f);
    jobs.push(renderRange(a, b, f, k));
  }
  await Promise.all(jobs);
  const list = path.join(outDir, 'segs.txt');
  fs.writeFileSync(list, segs.map((f) => `file '${f}'`).join('\n'));
  await new Promise((r) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(outDir, outName)], { stdio: 'inherit' }).on('close', r));
  for (const f of segs) fs.unlinkSync(f); fs.unlinkSync(list);
  console.log('wrote', path.join(outDir, outName), total, 'frames');
}
server.close();
