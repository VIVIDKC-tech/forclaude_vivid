import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const root = process.cwd(); const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".png": "image/png" };
const srv = http.createServer((req, res) => { const u = new URL(req.url, "http://x"); let f = path.join(root, u.pathname === "/" ? "index.html" : u.pathname); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); }).listen(8123);
const jobs = process.argv.slice(2); // scene:cam:dpr:out
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--use-gl=angle"] });
for (const j of jobs) { const [s, c, d, out] = j.split(":"); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: +d }); p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("[page]", m.text().slice(0, 300)); }); p.on("pageerror", (e) => console.log("[pageerror]", e.message.slice(0, 400)));
  const t0 = Date.now(); await p.goto(`http://localhost:8123/?scene=${s}&cam=${c}&dpr=${d}`); try { await p.waitForFunction(() => window.__done, null, { timeout: 170000 }); } catch (e) { console.log("TIMEOUT/ERR", s, c); }
  await p.screenshot({ path: out }); console.log("ok", out, ((Date.now() - t0) / 1000).toFixed(1) + "s"); await p.close(); }
await b.close(); srv.close();
