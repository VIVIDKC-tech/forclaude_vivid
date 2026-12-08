// usage: node pirender.mjs <outdir> <frames: "all" | comma list>
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const require = createRequire("/home/user/forclaude_vivid/stick3d/engine3d/x.js"); const { chromium } = require("playwright");
const root = "/home/user/forclaude_vivid/stick3d/engine3d"; const [O, which] = process.argv.slice(2); fs.mkdirSync(O, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" }[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8865);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 720, height: 1280 } }); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => (m.type() === "error" || m.type() === "warning") && !/404/.test(m.text()) && console.log("C", m.text().slice(0, 200)));
await p.goto("http://localhost:8865/" + (process.env.PAGE || "pirate/pirate.html")); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
console.log(JSON.stringify(await p.evaluate(() => ({ T: window.__T, shots: window.__shots, NF: window.NF }))));
const NF = await p.evaluate(() => window.NF); const list = which === "all" ? [...Array(NF).keys()] : which.split(",").map(Number); const t0 = Date.now();
for (const f of list) { const r = await p.evaluate((f) => window.renderFrame(f), f); await p.screenshot({ path: `${O}/${String(f).padStart(4, "0")}.png` }); if (f % 60 === 0 || list.length < 40) console.log(f, JSON.stringify(r)); }
console.log("s/frame", ((Date.now() - t0) / 1000 / list.length).toFixed(2)); await b.close(); srv.close();
