import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const root = process.cwd(); const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".png": "image/png", ".txt": "text/plain" };
const srv = http.createServer((req, res) => { const u = new URL(req.url, "http://x"); let f = path.join(root, u.pathname === "/" ? (process.env.PAGE || "heist.html") : u.pathname); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); }).listen(8215);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--use-gl=angle"] });
const p = await b.newPage({ viewport: { width: 720, height: 1280 } }); p.on("pageerror", (e) => console.log("[pageerror]", e.message.slice(0, 300)));
await p.goto("http://localhost:8215/?dpr=1"); await p.waitForFunction(() => window.__ready, null, { timeout: 200000 });
const shots = JSON.parse(process.argv[2]); fs.mkdirSync("out/dbg", { recursive: true });
for (const [name, f, cam] of shots) { await p.evaluate(([ff, c]) => { window.__cam = c; return window.renderFrame(ff); }, [f, cam]); await p.screenshot({ path: `out/dbg/${name}.png` }); console.log("shot", name); }
console.log("bounces", await p.evaluate(() => JSON.stringify(window.__bounces.slice(0, 6)))); fs.writeFileSync("out/bounces.json", await p.evaluate(() => JSON.stringify(window.__bounces))); console.log("n bounces", await p.evaluate(() => window.__bounces.length));
await b.close(); srv.close();
