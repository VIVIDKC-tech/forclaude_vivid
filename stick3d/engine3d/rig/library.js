// CHARACTER LIBRARY — every character ever built, as (1) a recurring cast you can cast by id and
// (2) a parts pool that `remix()` recombines into brand-new characters (user decision 2026-12-06: "Both").
//
//   import { RECURRING, remix, castFor } from "./rig/library.js";
//   RECURRING["v4.kay"]                        -> exact recurring character
//   remix("my-video-seed", { role: "adult", name: "Vera" })  -> new character (deterministic per seed+name)
//
// A remix takes head proportions from one source, hair from a second, clothing from a third and eyes from a
// fourth (all different), then re-rolls skin/cloth/hair/shoe colours and jitters head size, so it never matches
// a source character. Add each new video's defs file to SOURCES below so the pool keeps growing.
import * as d1 from "./defs.js";
import * as d2 from "./defs2.js";
import * as d3 from "./defs3.js";
import * as d4 from "./defs4.js";
import { dress } from "./wardrobe.js";

const SOURCES = { v1: d1, v2: d2, v3: d3, v4: d4 };
const isChar = (o) => o && typeof o === "object" && typeof o.headW === "number" && typeof o.name === "string";

// every character, keyed "v<video>.<export>"
export const RECURRING = {};
for (const [v, mod] of Object.entries(SOURCES)) for (const [k, o] of Object.entries(mod)) if (isChar(o)) RECURRING[`${v}.${k}`] = o;

export const roleOf = (c) => (c.torsoH < 210 ? "kid" : "adult");
export const POOL = Object.entries(RECURRING).map(([id, c]) => ({ id, c, role: roleOf(c) }));

// deterministic PRNG from a string seed
function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];

const SKIN = ["#fbe0c8", "#f3cfae", "#e9b896", "#d9a67c", "#c98f62", "#b97a54", "#a56b47", "#93603f", "#7a4a30", "#5e3a26"];
const HAIR = ["#1c1214", "#3a2416", "#5a3a22", "#8a3a1e", "#d9631f", "#e9c25a", "#c9c3b8", "#4a4650", "#2a1636", "#7d5a8a"];
const CLOTH = ["#2f6fc0", "#5fae8e", "#b3262f", "#e3a124", "#7a3f9d", "#1f3556", "#e8792a", "#3d7a3a", "#c2496e", "#5b6f8f", "#8a5a2e", "#1fa3a8"];
const SHOE = ["#231b17", "#3a2a4a", "#b8283a", "#2d5a3a", "#f4f1ea", "#1d1a22", "#6a4a2a"];

// swap the dominant fill colour in a hair SVG string for a new one
function recolor(fn, to) {
  if (typeof fn !== "function") return fn;
  return (args) => {
    const s = fn(args); const counts = {};
    for (const m of s.matchAll(/fill="(#[0-9a-fA-F]{6})"/g)) counts[m[1]] = (counts[m[1]] || 0) + 1;
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return top ? s.split(top[0]).join(to) : s;
  };
}

export function remix(seed, { role = "adult", name = "Extra", exclude = [], parts = {}, colors = {}, glasses, wear } = {}) {
  if (wear) return dress(remix(seed, { role, name, exclude, parts, colors, glasses }), wear);
  const r = rng(`${seed}|${name}|${role}`);
  const pool = POOL.filter((p) => p.role === role && !exclude.includes(p.id));
  if (pool.length < 2) throw new Error(`remix: not enough ${role} sources`);
  // choose distinct sources for body / hair / clothing / eyes (reuse only if the pool is too small)
  const order = [...pool].sort(() => r() - 0.5);
  const at = (i) => order[i % order.length].c;
  const src = (k, i) => (parts[k] ? RECURRING[parts[k]] : at(i));
  const body = src("body", 0), hair = src("hair", 1), clothes = src("clothes", 2), face = src("face", 3);
  const hairCol = colors.hair || pick(r, HAIR), j = () => 1 + (r() - 0.5) * 0.16;
  return {
    name, remixOf: [0, 1, 2, 3].map((i) => order[i % order.length].id),
    headW: Math.round(body.headW * j()), headH: Math.round(body.headH * j()),
    chinTaper: body.chinTaper, chinDrop: body.chinDrop, overlap: body.overlap, faceShift: (r() - 0.5) * 0.06,
    torsoProfile: body.torsoProfile, torsoH: body.torsoH, leg: body.leg, stance: body.stance, knee: body.knee,
    skin: colors.skin || pick(r, SKIN), cloth: colors.cloth || pick(r, CLOTH), shoe: colors.shoe || pick(r, SHOE), sole: clothes.sole || "#f1e6d0",
    eyes: { ...face.eyes, browCol: hairCol },
    glasses: glasses !== undefined ? glasses : r() < 0.25 ? { color: pick(r, ["#2a2230", "#c9a24a", "#8a2a2a"]) } : undefined,
    arms: body.arms,
    hairBack: recolor(hair.hairBack, hairCol), hairFront: recolor(hair.hairFront, hairCol),
    faceExtra: face.faceExtra, clothing: clothes.clothing,
  };
}

// cast a video: spec = [{ name, role, wear?: {hat, outfit, face, egg, ...} (rig/wardrobe.js), use?: "v4.kay", parts?: {body,hair,clothes,face: "<id>"}, colors?: {skin,cloth,hair,shoe}, glasses? }].
// Entries with `use` are recurring, the rest are remixed (parts/colors pin a role-appropriate look).
// DEFAULT = PLAY-DOH LOOK again (user decision 2026-12-08, later: the egg-head genre look and the 3D rig were rejected).
// Opt-in genre look ({ genre: true }): every cast member gets the reference-channel look (wardrobe.js GENRE:
// egg head, brown ink, dot eyes) plus the hat/outfit preset for s.job (ROLE_WEAR: engineer, rival, banker, boss,
// soldier, officer, pilot, worker, guard, kid, civilian). Hats/outfits still work in the Play-Doh look via `wear`.
export function castFor(seed, spec, { genre = false } = {}) {
  const out = {};
  for (const s of spec) {
    const wear = genre ? { genre: true, role: s.job || (s.role === "kid" ? "kid" : undefined), ...(s.wear || {}) } : s.wear;
    const base = s.use ? { ...RECURRING[s.use], name: s.name } : remix(seed, { role: s.role || "adult", name: s.name, parts: s.parts, colors: s.colors, glasses: s.glasses });
    out[s.name.toLowerCase()] = wear ? dress(base, wear) : base;
  }
  return out;
}
