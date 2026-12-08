// usage: node rshot.mjs <outDir> <dpr> <frame list or a-b[:step]> ...
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const [, , outDir, dpr, spec, portArg] = process.argv; const port = +(portArg || 8130); const root = process.cwd(); fs.mkdirSync(outDir, { recursive: true });
const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".png": "image/png", ".txt": "text/plain" };
const srv = http.createServer((req, res) => { const u = new URL(req.url, "http://x"); let f = path.join(root, u.pathname === "/" ? (process.env.PAGE || "heist.html") : u.pathname); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); }).listen(port);
let frames = []; for (const part of spec.split(",")) { const m = part.match(/^(\d+)(?:-(\d+))?(?::(\d+))?$/); const a = +m[1], b = m[2] ? +m[2] : a, st = m[3] ? +m[3] : 1; for (let f = a; f <= b; f += st) frames.push(f); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--use-gl=angle"] });
const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: +dpr }); p.on("console", (m) => { if (m.type() === "error") console.log("[err]", m.text().slice(0, 300)); }); p.on("pageerror", (e) => console.log("[pageerror]", e.message.slice(0, 500), (e.stack || "").split("\n").slice(0, 4).join(" | ")));
const t0 = Date.now(); await p.goto(`http://localhost:${port}/?dpr=${dpr}${process.env.NOCAP ? "&nocap=1" : ""}`); await p.waitForFunction(() => window.__ready, null, { timeout: 240000 }); console.log("ready in", ((Date.now() - t0) / 1000).toFixed(1) + "s");
for (const f of frames) { const t1 = Date.now(); await p.evaluate((ff) => window.renderFrame(ff), f); await p.screenshot({ path: path.join(outDir, `f${String(f).padStart(4, "0")}.png`) }); if (frames.length < 40) console.log("frame", f, ((Date.now() - t1) / 1000).toFixed(2) + "s"); }
await b.close(); srv.close(); console.log("done", frames.length);
