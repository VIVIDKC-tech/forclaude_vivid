// usage: node playdoh/shot_page.mjs <page> <out.png> [w] [h]
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const [, , page, out, w = 940, h = 1520] = process.argv; const root = process.cwd();
const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" };
const srv = http.createServer((q, r) => { const f = path.join(root, new URL(q.url, "http://x").pathname); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8611);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }); const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto("http://localhost:8611/" + page); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.screenshot({ path: out }); await b.close(); srv.close(); console.log("ok");
