import { buildCharacter } from "./char.js";
import { CHARS } from "./defs.js";
import fs from "node:fs";

const out = process.argv[2] || "sheet.html";
const bg = `<linearGradient id="bgg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd8e6"/><stop offset="0.72" stop-color="#e9edf3"/><stop offset="1" stop-color="#d4dbe6"/></linearGradient>`;

// ---- row 1: full bodies on a shared ground line (height comparison) ----
const GROUND = 1150, SC = 1.0, XS = [430, 1180, 1930];
let defsAll = bg, fullBodies = "";
CHARS.forEach((C, i) => {
  const r = buildCharacter({ ...C, mood: "smile" }, "full" + i);
  defsAll += r.defs;
  fullBodies += `<g transform="translate(${XS[i]},${GROUND}) scale(${SC})">${r.body}</g>`;
  fullBodies += `<text x="${XS[i]}" y="${GROUND + 70}" text-anchor="middle" font-family="Inter,Arial" font-weight="800" font-size="46" fill="#1d1418">${C.name}</text><text x="${XS[i]}" y="${GROUND + 108}" text-anchor="middle" font-family="Inter,Arial" font-size="26" fill="#4a4358">${C.note}</text>`;
});

// ---- row 2: expression heads ----
const moods = [["smile", "neutral"], ["happy", "happy"], ["shock", "shock"], ["worry", "worry"]];
let heads = "";
const ROW_Y = 1290, CW = 176, CH = 228;
CHARS.forEach((C, i) => {
  moods.forEach(([m, label], j) => {
    const P = { ...C, mood: m, sweat: m === "worry" ? 1 : 0 };
    const r = buildCharacter(P, `h${i}${j}`);
    defsAll += r.defs;
    const extraTop = C.name === "Amara" ? 0.78 * C.headW : 0.2 * C.headW;
    const vbX = r.hx - 0.82 * C.headW, vbW = 1.64 * C.headW, vbY = r.top - extraTop, vbH = (r.headBottom - r.top) + extraTop + 0.42 * C.headW;
    const x = XS[i] - 2 * 184 + 4 + j * 184;
    heads += `<rect x="${x}" y="${ROW_Y}" width="${CW}" height="${CH}" rx="16" fill="#f4f6fa" stroke="#c3ccda" stroke-width="2"/><svg x="${x}" y="${ROW_Y}" width="${CW}" height="${CH - 22}" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" preserveAspectRatio="xMidYMid meet"><g>${r.body}</g></svg><text x="${x + CW / 2}" y="${ROW_Y + CH - 7}" text-anchor="middle" font-family="Inter,Arial" font-size="17" fill="#4a4358">${label}</text>`;
  });
});
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1560" viewBox="0 0 2400 1560"><defs>${defsAll}</defs>
<rect width="2400" height="1560" fill="url(#bgg)"/>
<rect x="0" y="${GROUND}" width="2400" height="12" fill="#b8c1d0"/>
${fullBodies}
${heads}
</svg>`;
fs.writeFileSync(out, html);
console.log("wrote", out, html.length);
