// WARDROBE: period hats, faces and outfits in the "sounds fake, actually happened" genre look (studied 2026-12-08).
// Pale egg heads, potato bodies filled by the costume, thin stick limbs, ONE strong costume read per character.
// Use through remix()/castFor(): { hat: "kepi", hatCol: "#4a5a3a", outfit: "tunic", patch: "flag-cz", face: ["handlebar"], egg: true }
// Every piece is an SVG string builder that takes the rig's head ctx (hx, hy, a, b, ph, rad, f, lwHead, INK) or
// torso ctx (W, torsoTop, torsoBottom, torsoH, widthAt, lwBody, INK, f, darken, lighten, P).
const F = (n) => (Math.round(n * 10) / 10).toString();

// ---------------------------------------------------------------- hats (drawn over the head outline: `hairOver`)
const brim = (c, x0, x1, y, th, col) => `<path d="M${F(x0)},${F(y)} Q${F((x0 + x1) / 2)},${F(y + th * 1.6)} ${F(x1)},${F(y)} L${F(x1)},${F(y + th)} Q${F((x0 + x1) / 2)},${F(y + th * 2.6)} ${F(x0)},${F(y + th)}Z" fill="${col}" stroke="${c.INK}" stroke-width="${F(c.lwHead * 0.8)}" stroke-linejoin="round"/>`;
const goggles = (c, y, col = "#c9a24a") => { const { hx, a, lwHead, INK } = c; let s = ""; for (const sd of [-1, 1]) s += `<circle cx="${F(hx + sd * a * 0.3)}" cy="${F(y)}" r="${F(a * 0.2)}" fill="#bfe3ea" stroke="${col}" stroke-width="${F(lwHead * 1.3)}"/><circle cx="${F(hx + sd * a * 0.3)}" cy="${F(y)}" r="${F(a * 0.2)}" fill="none" stroke="${INK}" stroke-width="${F(lwHead * 0.5)}"/><path d="M${F(hx + sd * a * 0.24)},${F(y - a * 0.08)} l${F(a * 0.06)},${F(-a * 0.04)}" stroke="#fff" stroke-width="${F(lwHead * 0.5)}" stroke-linecap="round"/>`; return s + `<path d="M${F(hx - a * 0.1)},${F(y)} h${F(a * 0.2)}" stroke="${col}" stroke-width="${F(lwHead)}"/>`; };
export const HATS = {
  // pirate tricorn: three upturned brim points, gold trim, white skull dot
  tricorn: (c, o = {}) => { const { hx, hy, a, b, INK, lwHead } = c; const col = o.col || "#2a2024", y = hy - b * 0.52;
    return `<path d="M${F(hx - a * 1.42)},${F(y + b * 0.02)} Q${F(hx - a * 1.2)},${F(hy - b * 1.3)} ${F(hx - a * 0.35)},${F(hy - b * 1.12)} Q${F(hx)},${F(hy - b * 1.42)} ${F(hx + a * 0.35)},${F(hy - b * 1.12)} Q${F(hx + a * 1.2)},${F(hy - b * 1.3)} ${F(hx + a * 1.42)},${F(y + b * 0.02)} Q${F(hx + a * 0.6)},${F(y - b * 0.22)} ${F(hx)},${F(y - b * 0.08)} Q${F(hx - a * 0.6)},${F(y - b * 0.22)} ${F(hx - a * 1.42)},${F(y + b * 0.02)}Z" fill="${col}" stroke="${INK}" stroke-width="${F(lwHead)}" stroke-linejoin="round"/>` +
      `<path d="M${F(hx - a * 1.3)},${F(y - b * 0.04)} Q${F(hx - a * 0.6)},${F(y - b * 0.26)} ${F(hx)},${F(y - b * 0.13)} Q${F(hx + a * 0.6)},${F(y - b * 0.26)} ${F(hx + a * 1.3)},${F(y - b * 0.04)}" fill="none" stroke="#d9b45a" stroke-width="${F(lwHead * 0.7)}" stroke-linecap="round"/>` +
      `<circle cx="${F(hx)}" cy="${F(hy - b * 0.86)}" r="${F(a * 0.13)}" fill="#f4efe6" stroke="${INK}" stroke-width="${F(lwHead * 0.45)}"/><circle cx="${F(hx - a * 0.045)}" cy="${F(hy - b * 0.87)}" r="${F(a * 0.03)}" fill="${INK}"/><circle cx="${F(hx + a * 0.045)}" cy="${F(hy - b * 0.87)}" r="${F(a * 0.03)}" fill="${INK}"/>`; },
  // sailor bandana: red with white dots, knot + tails on one side
  bandana: (c, o = {}) => { const { hx, hy, a, b, INK, lwHead } = c; const col = o.col || "#c8283a", y = hy - b * 0.32; let s = "";
    s += `<path d="M${F(hx - a * 1.04)},${F(y)} C${F(hx - a * 1.08)},${F(hy - b * 1.2)} ${F(hx + a * 1.08)},${F(hy - b * 1.2)} ${F(hx + a * 1.04)},${F(y)} Q${F(hx)},${F(y - b * 0.14)} ${F(hx - a * 1.04)},${F(y)}Z" fill="${col}" stroke="${INK}" stroke-width="${F(lwHead)}" stroke-linejoin="round"/>`;
    for (let i = 0; i < 9; i++) { const u = (i % 3) - 1, v = Math.floor(i / 3); s += `<circle cx="${F(hx + u * a * 0.55 + (v % 2) * a * 0.27)}" cy="${F(hy - b * (0.55 + v * 0.18))}" r="${F(a * 0.055)}" fill="#fff"/>`; }
    s += `<path d="M${F(hx + a * 0.98)},${F(y - b * 0.06)} l${F(a * 0.36)},${F(b * 0.1)} l${F(-a * 0.08)},${F(b * 0.24)}Z M${F(hx + a * 0.98)},${F(y - b * 0.06)} l${F(a * 0.3)},${F(-b * 0.18)} l${F(a * 0.1)},${F(b * 0.12)}Z" fill="${col}" stroke="${INK}" stroke-width="${F(lwHead * 0.8)}" stroke-linejoin="round"/>`;
    return s; },
  // railway engineer / driver cap: soft crown, short peak, optional goggles on the crown
  engineer: (c, o = {}) => { const { hx, hy, a, b, INK, lwHead } = c; const col = o.col || "#2c3e5c", y = hy - b * 0.55;
    return `<path d="M${F(hx - a * 1.02)},${F(y)} C${F(hx - a * 1.05)},${F(hy - b * 1.25)} ${F(hx + a * 1.05)},${F(hy - b * 1.25)} ${F(hx + a * 1.02)},${F(y)}Z" fill="${col}" stroke="${INK}" stroke-width="${F(lwHead)}" stroke-linejoin="round"/>` +
      brim(c, hx - a * 0.2, hx + a * 1.05, y - b * 0.02, b * 0.08, "#1b1b22") + (o.goggles ? goggles(c, hy - b * 0.86) : "") + `<path d="M${F(hx - a)},${F(y - b * 0.06)} H${F(hx + a)}" stroke="${o.band || "#c9a24a"}" stroke-width="${F(lwHead * 0.9)}"/>`; },
  // military peaked cap (kepi / officer cap): tall front, coloured band, shiny peak
  kepi: (c, o = {}) => { const { hx, hy, a, b, INK, lwHead } = c; const col = o.col || "#4a5a3a", y = hy - b * 0.5;
    return `<path d="M${F(hx - a * 0.96)},${F(y)} L${F(hx - a * 1.12)},${F(hy - b * 1.1)} Q${F(hx)},${F(hy - b * 1.42)} ${F(hx + a * 1.12)},${F(hy - b * 1.1)} L${F(hx + a * 0.96)},${F(y)}Z" fill="${col}" stroke="${INK}" stroke-width="${F(lwHead)}" stroke-linejoin="round"/>` +
      `<rect x="${F(hx - a * 0.97)}" y="${F(y - b * 0.2)}" width="${F(a * 1.94)}" height="${F(b * 0.16)}" fill="${o.band || "#b8283a"}" stroke="${INK}" stroke-width="${F(lwHead * 0.6)}"/>` +
      `<circle cx="${F(hx)}" cy="${F(y - b * 0.12)}" r="${F(a * 0.08)}" fill="#e2b84a" stroke="${INK}" stroke-width="${F(lwHead * 0.4)}"/>` + brim(c, hx - a * 0.75, hx + a * 0.75, y - b * 0.02, b * 0.07, "#15151a"); },
  // steel helmet (round dome with a flared lip)
  helmet: (c, o = {}) => { const { hx, hy, a, b, INK, lwHead } = c; const col = o.col || "#5a6248";
    return `<path d="M${F(hx - a * 1.14)},${F(hy - b * 0.32)} C${F(hx - a * 1.1)},${F(hy - b * 1.5)} ${F(hx + a * 1.1)},${F(hy - b * 1.5)} ${F(hx + a * 1.14)},${F(hy - b * 0.32)} Q${F(hx)},${F(hy - b * 0.46)} ${F(hx - a * 1.14)},${F(hy - b * 0.32)}Z" fill="${col}" stroke="${INK}" stroke-width="${F(lwHead)}" stroke-linejoin="round"/>` +
      `<path d="M${F(hx - a * 0.5)},${F(hy - b * 1.02)} q${F(a * 0.3)},${F(-b * 0.18)} ${F(a * 0.62)},${F(-b * 0.05)}" stroke="#ffffff" stroke-opacity="0.35" stroke-width="${F(lwHead * 0.9)}" fill="none" stroke-linecap="round"/>` + (o.patch ? `<rect x="${F(hx + a * 0.3)}" y="${F(hy - b * 0.9)}" width="${F(a * 0.32)}" height="${F(b * 0.22)}" fill="${o.patch}" stroke="${INK}" stroke-width="${F(lwHead * 0.4)}"/>` : ""); },
  // straw boater: flat crown, wide brim, ribbon band
  boater: (c, o = {}) => { const { hx, hy, a, b, INK, lwHead } = c; const y = hy - b * 0.78;
    return brim(c, hx - a * 1.45, hx + a * 1.45, y, b * 0.1, "#e9cf7a") + `<path d="M${F(hx - a * 0.82)},${F(y + b * 0.06)} L${F(hx - a * 0.78)},${F(y - b * 0.46)} Q${F(hx)},${F(y - b * 0.56)} ${F(hx + a * 0.78)},${F(y - b * 0.46)} L${F(hx + a * 0.82)},${F(y + b * 0.06)}Z" fill="#efd98a" stroke="${INK}" stroke-width="${F(lwHead)}"/>` +
      `<rect x="${F(hx - a * 0.81)}" y="${F(y - b * 0.14)}" width="${F(a * 1.62)}" height="${F(b * 0.14)}" fill="${o.band || "#2c3e70"}"/><rect x="${F(hx - a * 0.81)}" y="${F(y - b * 0.1)}" width="${F(a * 1.62)}" height="${F(b * 0.04)}" fill="${o.band2 || "#b8283a"}"/>`; },
  // top hat (the rich rival / banker)
  tophat: (c, o = {}) => { const { hx, hy, a, b, INK, lwHead } = c; const y = hy - b * 0.82, col = o.col || "#1e1b24";
    return `<path d="M${F(hx - a * 0.62)},${F(y)} L${F(hx - a * 0.68)},${F(y - b * 1.05)} Q${F(hx)},${F(y - b * 1.16)} ${F(hx + a * 0.68)},${F(y - b * 1.05)} L${F(hx + a * 0.62)},${F(y)}Z" fill="${col}" stroke="${INK}" stroke-width="${F(lwHead)}"/>` +
      `<rect x="${F(hx - a * 0.63)}" y="${F(y - b * 0.26)}" width="${F(a * 1.26)}" height="${F(b * 0.16)}" fill="${o.band || "#6a2a3a"}"/>` + brim(c, hx - a * 1.08, hx + a * 1.08, y - b * 0.02, b * 0.08, col) +
      `<path d="M${F(hx - a * 0.45)},${F(y - b * 0.9)} v${F(b * 0.5)}" stroke="#fff" stroke-opacity="0.25" stroke-width="${F(lwHead * 1.2)}" stroke-linecap="round"/>`; },
  // leather aviator cap with ear flaps + goggles on the brow
  aviator: (c, o = {}) => { const { hx, hy, a, b, INK, lwHead } = c; const col = o.col || "#8a5530";
    return `<path d="M${F(hx - a * 1.08)},${F(hy + b * 0.35)} L${F(hx - a * 1.1)},${F(hy - b * 0.3)} C${F(hx - a * 1.08)},${F(hy - b * 1.38)} ${F(hx + a * 1.08)},${F(hy - b * 1.38)} ${F(hx + a * 1.1)},${F(hy - b * 0.3)} L${F(hx + a * 1.08)},${F(hy + b * 0.35)} L${F(hx + a * 0.84)},${F(hy + b * 0.3)} L${F(hx + a * 0.86)},${F(hy - b * 0.45)} Q${F(hx)},${F(hy - b * 0.62)} ${F(hx - a * 0.86)},${F(hy - b * 0.45)} L${F(hx - a * 0.84)},${F(hy + b * 0.3)}Z" fill="${col}" stroke="${INK}" stroke-width="${F(lwHead)}" stroke-linejoin="round"/>` +
      `<path d="M${F(hx)},${F(hy - b * 1.15)} V${F(hy - b * 0.6)}" stroke="${INK}" stroke-width="${F(lwHead * 0.5)}" stroke-dasharray="${F(lwHead)} ${F(lwHead)}"/>` + goggles(c, hy - b * 0.62); },
  // flat cap (worker, farmer, prisoner)
  flatcap: (c, o = {}) => { const { hx, hy, a, b, INK, lwHead } = c; const col = o.col || "#6a6258", y = hy - b * 0.58;
    return `<path d="M${F(hx - a * 1.02)},${F(y)} C${F(hx - a * 1.1)},${F(hy - b * 1.2)} ${F(hx + a * 1.2)},${F(hy - b * 1.15)} ${F(hx + a * 1.15)},${F(y - b * 0.05)}Z" fill="${col}" stroke="${INK}" stroke-width="${F(lwHead)}"/>` + brim(c, hx - a * 0.1, hx + a * 1.12, y - b * 0.04, b * 0.07, (o.peak || "#4a443c")); },
};

// ---------------------------------------------------------------- face extras (`faceExtra`)
export const FACE = {
  handlebar: ({ W, hx, hy, INK }) => { const y = hy + 0.16 * W; let s = ""; for (const sd of [-1, 1]) s += `<path d="M${F(hx)},${F(y)} C${F(hx + sd * 0.08 * W)},${F(y - 0.05 * W)} ${F(hx + sd * 0.2 * W)},${F(y + 0.02 * W)} ${F(hx + sd * 0.24 * W)},${F(y - 0.06 * W)} C${F(hx + sd * 0.22 * W)},${F(y + 0.05 * W)} ${F(hx + sd * 0.08 * W)},${F(y + 0.05 * W)} ${F(hx)},${F(y + 0.02 * W)}Z" fill="${INK}"/>`; return s; },
  monocle: ({ W, hx, hy, INK }) => `<circle cx="${F(hx + 0.16 * W)}" cy="${F(hy + 0.0 * W)}" r="${F(0.1 * W)}" fill="#ffffff" fill-opacity="0.2" stroke="#c9a24a" stroke-width="${F(0.018 * W)}"/><path d="M${F(hx + 0.24 * W)},${F(hy + 0.06 * W)} q${F(0.05 * W)},${F(0.2 * W)} ${F(-0.02 * W)},${F(0.34 * W)}" fill="none" stroke="#c9a24a" stroke-width="${F(0.008 * W)}"/>`,
  stubble: ({ W, hx, hy }) => `<path d="M${F(hx - 0.2 * W)},${F(hy + 0.2 * W)} Q${F(hx)},${F(hy + 0.36 * W)} ${F(hx + 0.2 * W)},${F(hy + 0.2 * W)}" fill="none" stroke="#7a7068" stroke-opacity="0.35" stroke-width="${F(0.06 * W)}" stroke-dasharray="1 4"/>`,
};

// ---------------------------------------------------------------- outfits (`clothing`, clipped to the torso)
const band = (c, y0, y1, col) => `<rect x="${F(-c.W)}" y="${F(y0)}" width="${F(2 * c.W)}" height="${F(y1 - y0)}" fill="${col}"/>`;
export const OUTFITS = {
  // horizontal sailor stripes (navy on white)
  sailor: (c, o = {}) => { let s = band(c, c.torsoTop - 20, c.torsoBottom + 10, o.base || "#f4efe6"); for (let i = 0; i < 9; i++) s += `<rect x="${F(-c.W)}" y="${F(c.torsoTop + i * 0.13 * c.torsoH)}" width="${F(2 * c.W)}" height="${F(0.065 * c.torsoH)}" fill="${o.col || "#26386a"}"/>`; return s; },
  // vertical red/white stripes (the showman / rival in a blazer)
  stripes: (c, o = {}) => { let s = band(c, c.torsoTop - 20, c.torsoBottom + 10, o.base || "#f4efe6"); for (let i = -6; i <= 6; i++) s += `<rect x="${F(i * 0.12 * c.W - 0.03 * c.W)}" y="${F(c.torsoTop - 20)}" width="${F(0.06 * c.W)}" height="${F(c.torsoH + 40)}" fill="${o.col || "#c8283a"}"/>`; return s + `<path d="M${F(-0.1 * c.W)},${F(c.torsoTop + 2)} l${F(0.1 * c.W)},${F(0.12 * c.torsoH)} l${F(0.1 * c.W)},${F(-0.12 * c.torsoH)}" fill="#1e1b24"/>`; },
  // military tunic: belt, 2 chest pockets, buttons, optional flag patch on the chest
  tunic: (c, o = {}) => { const { W, torsoTop: t, torsoH: h, lwBody, INK } = c; const col = o.col || c.P.cloth; let s = band(c, t - 20, c.torsoBottom + 10, col);
    s += `<rect x="${F(-W)}" y="${F(t + 0.62 * h)}" width="${F(2 * W)}" height="${F(0.07 * h)}" fill="#3a2a1a"/><rect x="${F(-0.05 * W)}" y="${F(t + 0.61 * h)}" width="${F(0.1 * W)}" height="${F(0.09 * h)}" fill="#c9a24a" stroke="${INK}" stroke-width="${F(lwBody * 0.3)}"/>`;
    for (const sd of [-1, 1]) s += `<rect x="${F(sd * 0.2 * W - 0.09 * W)}" y="${F(t + 0.2 * h)}" width="${F(0.18 * W)}" height="${F(0.16 * h)}" rx="${F(0.02 * W)}" fill="none" stroke="${INK}" stroke-opacity="0.55" stroke-width="${F(lwBody * 0.35)}"/>`;
    for (const k of [0.15, 0.32, 0.48, 0.8]) s += `<circle cx="0" cy="${F(t + k * h)}" r="${F(0.018 * W)}" fill="#c9a24a"/>`;
    if (o.patch) s += o.patch(c, 0.18 * W, t + 0.38 * h, 0.16 * W); return s; },
  // bib overalls over a shirt (worker / farmer / prisoner)
  overalls: (c, o = {}) => { const { W, torsoTop: t, torsoH: h, lwBody, INK } = c; let s = band(c, t - 20, c.torsoBottom + 10, o.shirt || "#e9e2d2");
    s += `<path d="M${F(-0.24 * W)},${F(t + 0.3 * h)} H${F(0.24 * W)} L${F(0.4 * W)},${F(c.torsoBottom + 10)} H${F(-0.4 * W)}Z" fill="${o.col || "#3a5a8a"}" stroke="${INK}" stroke-width="${F(lwBody * 0.4)}"/>`;
    for (const sd of [-1, 1]) s += `<path d="M${F(sd * 0.2 * W)},${F(t - 10)} L${F(sd * 0.18 * W)},${F(t + 0.32 * h)}" stroke="${o.col || "#3a5a8a"}" stroke-width="${F(0.07 * W)}"/><circle cx="${F(sd * 0.18 * W)}" cy="${F(t + 0.33 * h)}" r="${F(0.022 * W)}" fill="#c9a24a"/>`;
    return s + `<rect x="${F(-0.1 * W)}" y="${F(t + 0.4 * h)}" width="${F(0.2 * W)}" height="${F(0.14 * h)}" fill="none" stroke="${INK}" stroke-opacity="0.5" stroke-width="${F(lwBody * 0.3)}"/>`; },
  // long coat with lapels and double buttons (officer, banker, engineer)
  coat: (c, o = {}) => { const { W, torsoTop: t, torsoH: h, lwBody, INK } = c; const col = o.col || c.P.cloth; let s = band(c, t - 20, c.torsoBottom + 10, col);
    s += `<path d="M${F(-0.16 * W)},${F(t - 10)} L0,${F(t + 0.35 * h)} L${F(0.16 * W)},${F(t - 10)}Z" fill="${o.shirt || "#f4efe6"}"/><path d="M${F(-0.04 * W)},${F(t + 0.02 * h)} h${F(0.08 * W)} l${F(-0.04 * W)},${F(0.1 * h)}Z" fill="${o.tie || "#b8283a"}"/>`;
    for (const sd of [-1, 1]) { s += `<path d="M${F(sd * 0.16 * W)},${F(t - 10)} L${F(sd * 0.3 * W)},${F(t + 0.2 * h)} L${F(sd * 0.02 * W)},${F(t + 0.45 * h)}" fill="none" stroke="${INK}" stroke-opacity="0.6" stroke-width="${F(lwBody * 0.4)}"/>`; for (const k of [0.55, 0.72]) s += `<circle cx="${F(sd * 0.09 * W)}" cy="${F(t + k * h)}" r="${F(0.02 * W)}" fill="#c9a24a"/>`; }
    return s; },
};
// chest patches for the tunic
export const PATCH = {
  flag: (cols) => (c, x, y, w) => { const hh = w * 0.66; return `<g><rect x="${F(x - w / 2)}" y="${F(y)}" width="${F(w)}" height="${F(hh)}" fill="${cols[0]}"/><rect x="${F(x - w / 2)}" y="${F(y + hh / 2)}" width="${F(w)}" height="${F(hh / 2)}" fill="${cols[1]}"/>${cols[2] ? `<path d="M${F(x - w / 2)},${F(y)} L${F(x)},${F(y + hh / 2)} L${F(x - w / 2)},${F(y + hh)}Z" fill="${cols[2]}"/>` : ""}<rect x="${F(x - w / 2)}" y="${F(y)}" width="${F(w)}" height="${F(hh)}" fill="none" stroke="${c.INK}" stroke-width="${F(c.lwBody * 0.3)}"/></g>`; },
};
export const GENRE = { eggSkin: "#f4eee2", ink: "#3b2a22", headTall: 1.22, browCol: "#3b2a22", mouthCol: "#3b2a22" };

// Role presets measured from the reference channel: one readable hat + outfit (+ face prop) per job.
export const ROLE_WEAR = {
  engineer: { hat: "engineer", hatCol: "#2c3e5c", goggles: true, outfit: "overalls", outfitCol: "#3a5a8a" },
  rival:    { hat: "boater", outfit: "stripes", outfitCol: "#c8283a", face: ["handlebar"] },
  banker:   { hat: "tophat", outfit: "coat", outfitCol: "#2a2230", face: ["monocle", "handlebar"] },
  boss:     { hat: "tophat", outfit: "coat", outfitCol: "#3a2a1a", face: ["handlebar"] },
  soldier:  { hat: "helmet", outfit: "tunic", outfitCol: "#5a6248" },
  officer:  { hat: "kepi", hatCol: "#4a5a3a", outfit: "tunic", outfitCol: "#4a5a3a", face: ["handlebar"] },
  pilot:    { hat: "aviator", goggles: true, outfit: "coat", outfitCol: "#7a5a3a", shirt: "#e9e2d2", tie: "#3a2a1a" },
  worker:   { hat: "flatcap", outfit: "overalls", outfitCol: "#6a4a2a", face: ["stubble"] },
  guard:    { hat: "kepi", hatCol: "#2c3e5c", hatBand: "#2c3e5c", outfit: "coat", outfitCol: "#2c3e5c" },
  kid:      { hat: "flatcap", hatCol: "#8a5a2e", outfit: "stripes", outfitCol: "#2f6fc0" },
  civilian: {},
};

// apply wardrobe options to a character def (used by remix)
export function dress(P, o = {}) {
  if (o.role && ROLE_WEAR[o.role]) o = { ...ROLE_WEAR[o.role], ...o };
  const out = { ...P };
  if (o.egg || o.genre) out.skin = GENRE.eggSkin;
  if (o.genre) {  // the reference look: tall egg head, warm-brown ink, small dot eyes, brown brows/mouth
    // one body plan for the whole cast (his characters all share it): tall egg head, short potato torso, short legs.
    // a tiny per-name jitter keeps people from being clones; kids are ~75 % scale.
    let h = 7; for (const ch of String(P.name || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const j = (k) => 1 + (((h >>> k) & 255) / 255 - 0.5) * 0.12;
    const kid = (P.torsoH ?? 220) < 210 || o.role === "kid"; const W = (kid ? 200 : 238) * j(0);
    Object.assign(out, { ink: GENRE.ink, headW: W, headH: W * GENRE.headTall * j(3), chinTaper: -0.03, chinDrop: 0.02, overlap: 0.16, faceShift: 0,
      torsoProfile: [0.72, 0.94, 1.04, 1.06, 1.0, 0.8], torsoH: W * (kid ? 0.82 : 0.96) * j(6), leg: W * (kid ? 0.56 : 0.7) * j(9), stance: 0.19, knee: 0.01 });
    if (!o.keepGlasses) out.glasses = undefined;
    out.eyes = { ...P.eyes, style: "solid", rx: 0.1, pr: 0.032, sp: 0.155, y: 0.5, browY: 0.39, line: GENRE.ink, browCol: GENRE.browCol, mouthCol: GENRE.mouthCol, lash: false };
  }
  if (o.hat && HATS[o.hat]) { const opt = { col: o.hatCol, band: o.hatBand, goggles: o.goggles, patch: o.hatPatch }; out.hairOver = (c) => HATS[o.hat](c, opt); if (o.hat !== "boater") out.hairFront = undefined; if (!o.keepHair) out.hairBack = undefined; }
  if (o.outfit && OUTFITS[o.outfit]) { const opt = { col: o.outfitCol, base: o.outfitBase, shirt: o.shirt, tie: o.tie, patch: o.patch ? PATCH.flag(o.patch) : undefined }; out.clothing = (c) => OUTFITS[o.outfit](c, opt); }
  if (o.face?.length) { const prev = P.faceExtra; out.faceExtra = (c) => (prev && !o.replaceFace ? prev(c) : "") + o.face.map((k) => FACE[k]?.(c) ?? "").join(""); }
  return out;
}
