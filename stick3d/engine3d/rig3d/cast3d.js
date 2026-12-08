// CAST3D — the reusable 3D cast. RECURRING3D characters keep their exact look across videos (user rule: reuse
// characters, build locations fresh). JOBS3D are presets for new faces. makeCast(specs) -> { name: Egg3D }.
//   import { makeCast } from "./rig3d/cast3d.js";
//   const C = makeCast([{ use: "pip" }, { name: "Clerk", job: "banker" }]);
import { Egg3D } from "./egg3d.js";

export const JOBS3D = {
  pirate:   { hat: "tricorn", outfit: { kind: "pirateCoat", col: "#8a1e24", col2: "#f1ece0", trim: "#d9b45a", cuff: "#d9b45a" }, shoe: "#2a1c14" },
  sailor:   { hat: "bandana", hatOpts: { col: "#c8283a" }, outfit: { kind: "stripesH", col: "#f1ece0", col2: "#2c4a8c", sleeve: "#f1ece0" } },
  engineer: { hat: "engineer", outfit: { kind: "overalls", col: "#3a5a8a", col2: "#e9e2d2", sleeve: "#e9e2d2" } },
  rival:    { hat: "boater", outfit: { kind: "stripesV", col: "#c8283a", col2: "#ffffff", sleeve: "#c8283a" }, face: ["handlebar"] },
  banker:   { hat: "tophat", outfit: { kind: "coat", col: "#2a2230", col2: "#ffffff" }, face: ["monocle", "handlebar"] },
  soldier:  { hat: "helmet", outfit: { kind: "tunic", col: "#5a6248" } },
  officer:  { hat: "kepi", outfit: { kind: "tunic", col: "#4a5a3a" }, face: ["handlebar"] },
  pilot:    { hat: "aviator", outfit: { kind: "coat", col: "#7a5a3a", col2: "#e9e2d2" } },
  worker:   { hat: "flatcap", outfit: { kind: "overalls", col: "#6a4a2a", col2: "#d9d2c2", sleeve: "#d9d2c2" }, face: ["stubble"] },
  guard:    { hat: "kepi", hatOpts: { col: "#2c3e5c", band: "#2c3e5c" }, outfit: { kind: "coat", col: "#2c3e5c", col2: "#e9e2d2" } },
  civilian: { hair: "#5a3a22", outfit: { kind: "plain", col: "#e3a124" } },
};

// recurring cast (first appearance noted). Add every new hero here so later videos can `use` them.
export const RECURRING3D = {
  pip:     { name: "Pip", job: "pirate", patch: "down", seed: 1, face: [] },                          // pirate demo 2026-12-08
  barnaby: { name: "Barnaby", job: "sailor", seed: 2, face: ["stubble"] },           // pirate demo 2026-12-08
};

export function spec3d(s) { const base = s.use ? RECURRING3D[s.use] : s; const job = JOBS3D[base.job] || {}; return { ...job, ...base, ...(s.use ? s : {}), name: s.name || base.name, outfit: { ...(job.outfit || {}), ...(base.outfit || {}) } }; }
export function makeCast(specs) { const out = {}; for (const s of specs) { const sp = spec3d(s); out[(sp.name || "x").toLowerCase()] = new Egg3D(sp); } return out; }
