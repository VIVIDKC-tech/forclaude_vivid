// usage: node bubble/probe.mjs t1,t2,...  -> prints __dbg() per time
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const ts = process.argv[2].split(",").map(Number); const root = process.cwd();
const srv = http.createServer((q, r) => { const u = new URL(q.url, "http://x"); const f = path.join(root, u.pathname === "/" ? "bubble.html" : u.pathname); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" }[path.extname(f)] || "text/plain" }); fs.createReadStream(f).pipe(r); }).listen(8851);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--use-gl=angle"] }); const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
await p.goto("http://localhost:8851/"); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
for (const t of ts) { const r = await p.evaluate(async (f) => { await window.renderFrame(f); return window.__dbg(); }, Math.round(t * 30)); console.log(t, JSON.stringify(r)); }
await b.close(); srv.close();
