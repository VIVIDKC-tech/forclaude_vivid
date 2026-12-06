import { buildCharacter } from "./char.js";
import { CHARS } from "./defs.js";
import fs from "node:fs";
const moods = [["smile","neutral"],["happy","happy"],["laugh","laugh"],["shock","shock"],["worry","worry + sweat"],["smirk","smirk"]];
const CW=420, CH=520, COLS=6; let defs="", cells="";
CHARS.forEach((C,i)=>moods.forEach(([m,label],j)=>{
  const r=buildCharacter({...C,mood:m,sweat:m==="worry"?1:0},`z${i}${j}`); defs+=r.defs;
  const extraTop=C.name==="Amara"?0.8*C.headW:0.22*C.headW;
  const vbX=r.hx-0.78*C.headW,vbW=1.56*C.headW,vbY=r.top-extraTop,vbH=(r.headBottom-r.top)+extraTop+0.36*C.headW;
  const x=j*CW,y=i*CH;
  cells+=`<rect x="${x+6}" y="${y+6}" width="${CW-12}" height="${CH-12}" rx="18" fill="#e9edf3"/><svg x="${x+6}" y="${y+6}" width="${CW-12}" height="${CH-48}" viewBox="${vbX} ${vbY} ${vbW} ${vbH}"><g>${r.body}</g></svg><text x="${x+CW/2}" y="${y+CH-20}" text-anchor="middle" font-family="Inter,Arial" font-weight="700" font-size="22" fill="#3a3348">${C.name} · ${label}</text>`;
}));
fs.writeFileSync(process.argv[2],`<!doctype html><meta charset="utf-8"><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${CW*COLS}" height="${CH*3}"><defs>${defs}</defs><rect width="100%" height="100%" fill="#cfd8e6"/>${cells}</svg>`);
