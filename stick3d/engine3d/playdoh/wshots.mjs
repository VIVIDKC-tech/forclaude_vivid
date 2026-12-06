import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright"); const root = process.cwd();
const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" };
const srv = http.createServer((q, r) => { const f = path.join(root, new URL(q.url, "http://x").pathname); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8612);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--use-gl=angle"] });
const p = await b.newPage({ viewport: { width: 360, height: 640 } }); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => m.type() === "error" && console.log("cerr", m.text()));
await p.goto("http://localhost:8612/playdoh/wt.html"); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
const shots = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
for (const [n, pos, look, fov, sx] of shots) { await p.evaluate(([a, b2, c, d]) => window.shot(a, b2, c, d), [pos, look, fov, sx]); await p.screenshot({ path: `playdoh/out/${n}.png` }); }
await b.close(); srv.close(); console.log("ok");
