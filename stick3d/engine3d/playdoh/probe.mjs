import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright"); const root = process.cwd();
const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".txt": "text/plain" };
const srv = http.createServer((q, r) => { const u = new URL(q.url, "http://x"); const f = path.join(root, u.pathname === "/" ? "playdoh.html" : u.pathname); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8613);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--use-gl=angle"] });
const p = await b.newPage({ viewport: { width: 720, height: 1280 } }); await p.goto("http://localhost:8613/?dpr=0.25"); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
for (const f of process.argv[2].split(",").map(Number)) { await p.evaluate((ff) => window.renderFrame(ff), f); console.log(f, JSON.stringify(await p.evaluate(() => window.__dbg()))); }
await b.close(); srv.close();
