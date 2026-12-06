import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [, , src, dst, w, h] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
await p.goto("file://" + src); await p.screenshot({ path: dst }); await b.close(); console.log("shot", dst);
