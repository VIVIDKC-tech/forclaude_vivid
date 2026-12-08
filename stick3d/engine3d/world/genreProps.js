// GENRE PROP KIT — the set dressing that repeats in the reference shorts (measured 2026-12-08):
// painted western-serif signs, water towers, striped barriers + sentry boxes, waving flags, hanging bulbs,
// sacks/rags/clotheslines, barbed wire, ticket booths, plank storefronts, telegraph poles.
// Every prop is a THREE.Group, ground at y=0, front facing +z, sizes in metres (a character is ~1.5 m).
// Animated props expose g.userData.update(t) — deterministic in t so renderFrame stays frame-exact.
// Locations are still built fresh per video (user rule); this is the dressing you place in them.
import { THREE, box, sph, rcyl, at, grp, mk, ctex, plankTex, glow } from "../lib.js";

const css = (c) => "#" + new THREE.Color(c).getHexString();

// painted sign texture: western slab-serif lettering, worn edge, optional sub line ("TICKETS", "PAID BY THE TON")
export function signTex(text, { bg = "#2f6a3a", fg = "#f4ecd2", border = "#d9b45a", sub = "", w = 1024, h = 384, font = "Rockwell, 'Roboto Slab', Georgia, serif" } = {}) {
  return ctex(w, h, (g, W, H) => {
    g.fillStyle = css(bg); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.04})`; g.fillRect(0, Math.random() * H, W, 2 + Math.random() * 4); } // plank grain
    g.strokeStyle = css(border); g.lineWidth = H * 0.05; g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
    g.fillStyle = css(fg); g.textAlign = "center"; g.textBaseline = "middle";
    const main = sub ? H * 0.42 : H * 0.56; g.font = `900 ${main}px ${font}`;
    let s = main; while (g.measureText(text).width > W * 0.86 && s > 20) { s -= 4; g.font = `900 ${s}px ${font}`; }
    g.shadowColor = "rgba(0,0,0,.35)"; g.shadowOffsetY = H * 0.015; g.fillText(text, W / 2, sub ? H * 0.42 : H / 2);
    if (sub) { g.font = `800 ${H * 0.15}px ${font}`; g.fillText(sub, W / 2, H * 0.74); }
  });
}

// wooden sign on two posts (or wall-mounted with posts:false)
export function signBoard(text, { w = 1.6, h = 0.6, postH = 1.4, posts = true, ...o } = {}) {
  const face = mk(new THREE.PlaneGeometry(w, h), "#ffffff", { map: signTex(text, { w: 1024, h: Math.round(1024 * h / w), ...o }), out: false, rough: 0.8 });
  const back = box(w + 0.06, h + 0.06, 0.05, "#6a4a2e"); face.position.z = 0.03;
  const panel = grp(back, face); const g = grp(panel);
  if (posts) { panel.position.y = postH + h / 2; for (const sx of [-1, 1]) g.add(at(box(0.08, postH + h * 0.9, 0.08, "#6a4a2e"), sx * (w / 2 - 0.12), (postH + h * 0.9) / 2, -0.06)); }
  return g;
}

export function waterTower({ col = "#8a5a3a", h = 5.5, r = 1.3, label = "" } = {}) {
  const g = grp(); const legH = h * 0.58; const tankH = h * 0.32;
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; const leg = rcyl(0.07, 0.09, legH, "#5a4030"); leg.position.set(Math.cos(a) * r * 0.75, legH / 2, Math.sin(a) * r * 0.75); g.add(leg); }
  for (const y of [legH * 0.35, legH * 0.7]) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(r * 0.75 * 1.06, 0.025, 6, 4), new THREE.MeshStandardMaterial({ color: "#5a4030" })), 0, y, 0, 0, Math.PI / 2, Math.PI / 4));
  const tank = rcyl(r, r, tankH, col, { map: label ? null : plankTex("#9a6a44", "#7a5232", "#4a3020", 6, 1) }); tank.position.y = legH + tankH / 2; g.add(tank);
  for (const y of [0.2, 0.5, 0.8]) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(r * 1.01, 0.03, 6, 40), new THREE.MeshStandardMaterial({ color: "#3a3030", metalness: 0.4 })), 0, legH + tankH * y, 0, 0, Math.PI / 2));
  const roof = mk(new THREE.ConeGeometry(r * 1.12, h * 0.16, 32), "#5a3a2a"); roof.position.y = legH + tankH + h * 0.08; g.add(roof);
  for (let y = 0.2; y < legH + tankH; y += 0.3) g.add(at(box(0.03, 0.03, 0.36, "#3a3030", { out: false }), r * 1.02, y, 0));  // ladder on the side, label stays clean
  if (label) { const s = mk(new THREE.PlaneGeometry(r * 1.0, tankH * 0.45), "#fff", { map: signTex(label, { bg: col, fg: "#f4ecd2", border: col }), out: false }); s.position.set(0, legH + tankH / 2, r + 0.01); g.add(s); }
  return g;
}

// striped boom barrier (border/rail crossing). g.userData.setOpen(0..1) lifts the arm.
export function barrier({ len = 3.2, a = "#d7141a", b = "#ffffff" } = {}) {
  const stripes = ctex(512, 32, (c, W, H) => { for (let i = 0; i < 12; i++) { c.fillStyle = css(i % 2 ? a : b); c.fillRect(i * W / 12, 0, W / 12 + 1, H); } });
  const post = grp(at(box(0.22, 1.0, 0.22, "#3a3a3a"), 0, 0.5, 0), at(box(0.3, 0.3, 0.3, "#5a5a5a"), 0, 1.0, 0));
  const arm = mk(new THREE.BoxGeometry(len, 0.1, 0.1), "#fff", { map: stripes }); arm.position.x = len / 2;
  const pivot = grp(arm); pivot.position.y = 1.0; const g = grp(post, pivot);
  const rest = grp(at(box(0.08, 0.9, 0.08, "#3a3a3a"), len - 0.1, 0.45, 0)); g.add(rest);
  g.userData.setOpen = (u) => { pivot.rotation.z = u * Math.PI * 0.45; };
  return g;
}

// sentry box with diagonal stripes (the border-post look)
export function sentryBox({ a = "#d7141a", b = "#ffffff", c = "#11457e" } = {}) {
  const tex = ctex(256, 512, (g, W, H) => { const cols = [a, b, c, b]; for (let i = -10; i < 20; i++) { g.fillStyle = css(cols[((i % 4) + 4) % 4]); g.beginPath(); g.moveTo(0, i * 40); g.lineTo(W, i * 40 - W * 0.6); g.lineTo(W, i * 40 - W * 0.6 + 40); g.lineTo(0, i * 40 + 40); g.fill(); } });
  const g = grp();
  for (const [x, z, w, d] of [[-0.48, 0, 0.06, 1.0], [0.48, 0, 0.06, 1.0], [0, -0.48, 1.0, 0.06]]) g.add(at(box(w, 2.0, d, "#fff", { map: tex }), x, 1.0, z));
  g.add(at(box(1.2, 0.08, 1.2, "#3a3a3a"), 0, 2.04, 0)); g.add(at(mk(new THREE.ConeGeometry(0.85, 0.35, 4), "#4a4a4a"), 0, 2.25, 0, Math.PI / 4));
  return g;
}

// waving cloth flag. colours = horizontal bands top->bottom, or {canvas draw fn} via o.draw
export function flag(colours = ["#ffffff", "#d7141a"], { pole = 4, w = 1.2, h = 0.8, draw } = {}) {
  const tex = ctex(256, 170, draw || ((c, W, H) => colours.forEach((col, i) => { c.fillStyle = css(col); c.fillRect(0, i * H / colours.length, W, H / colours.length + 1); })));
  const geo = new THREE.PlaneGeometry(w, h, 16, 6); const base = geo.attributes.position.array.slice();
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 }));
  cloth.position.set(w / 2 + 0.05, pole - h / 2 - 0.1, 0);
  const g = grp(rcyl(0.04, 0.05, pole, "#cfcfcf", { metal: 0.3 }), cloth, at(sph(0.08, "#e3c25a"), 0, pole + 0.02, 0));
  g.children[0].position.y = pole / 2;
  g.userData.update = (t) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3] + w / 2; const k = x / w; p.array[i * 3 + 2] = Math.sin(x * 5 - t * 6) * 0.09 * k + Math.sin(base[i * 3 + 1] * 4 + t * 3) * 0.03 * k; } p.needsUpdate = true; geo.computeVertexNormals(); };
  g.userData.update(0); return g;
}

// string of hanging bulbs between two points (sag), warm glow. g.userData.update(t) adds a soft flicker
export function bulbString(a, b, { n = 7, sag = 0.35, col = "#ffd890" } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const pts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; const p = A.clone().lerp(B, u); p.y -= Math.sin(u * Math.PI) * sag; pts.push(p); }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.008, 5), new THREE.MeshBasicMaterial({ color: "#221a1a" }));
  const g = grp(wire); const glows = [];
  for (let i = 1; i <= n; i++) { const u = i / (n + 1); const p = A.clone().lerp(B, u); p.y -= Math.sin(u * Math.PI) * sag;
    const bulb = grp(at(rcyl(0.025, 0.025, 0.05, "#3a3a3a", { out: false }), 0, -0.03, 0), at(sph(0.05, "#fff6d8", { emissive: col, ei: 2.0, out: false }), 0, -0.09, 0));
    const gl = glow(col, 0.7, 0.5); gl.position.y = -0.09; bulb.add(gl); glows.push(gl); bulb.position.copy(p); g.add(bulb); }
  g.userData.update = (t) => glows.forEach((gl, i) => { gl.material.opacity = 0.45 + 0.08 * Math.sin(t * 9 + i * 2.1); });
  return g;
}

// burlap sack (sand/coal/grain) with optional stencil label ("SAND", "$")
export function sack({ col = "#c9a46a", label = "", s = 1 } = {}) {
  const body = mk(new THREE.SphereGeometry(0.3 * s, 20, 14), col, { rough: 1 }); body.scale.set(1, 1.25, 0.8); body.position.y = 0.33 * s;
  const neck = rcyl(0.08 * s, 0.14 * s, 0.14 * s, col); neck.position.y = 0.72 * s;
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.085 * s, 0.018 * s, 6, 20), new THREE.MeshStandardMaterial({ color: "#6a4a2a" })); tie.rotation.x = Math.PI / 2; tie.position.y = 0.67 * s;
  const g = grp(body, neck, tie);
  if (label) { const d = mk(new THREE.PlaneGeometry(0.32 * s, 0.22 * s), "#fff", { map: ctex(256, 176, (c, W, H) => { c.fillStyle = "#5a3a1a"; c.font = `900 ${H * 0.5}px Georgia, serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W / 2, H / 2); }), out: false, opacity: 0.85 }); d.position.set(0, 0.36 * s, 0.245 * s); g.add(d); }
  return g;
}

// clothesline with rags/shirts that sway. g.userData.update(t)
export function clothesline(len = 3, { cols = ["#e9e2d2", "#c94a3a", "#3a6a9a", "#e3c25a"], h = 1.9 } = {}) {
  const g = grp(); for (const x of [-len / 2, len / 2]) g.add(at(rcyl(0.04, 0.05, h, "#6a4a2e"), x, h / 2, 0));
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 4), new THREE.MeshBasicMaterial({ color: "#d9d2c2" })), 0, h - 0.08, 0, 0, 0, Math.PI / 2));
  const rags = cols.map((c, i) => { const w = 0.35 + (i % 2) * 0.12; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.45, 4, 4), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 1 }));
    m.geometry.translate(0, -0.225, 0); const p = grp(m); p.position.set(-len / 2 + (i + 0.7) * len / (cols.length + 0.4), h - 0.08, 0); g.add(p); return p; });
  g.userData.update = (t) => rags.forEach((p, i) => { p.rotation.x = 0.12 * Math.sin(t * 2.2 + i * 1.3); p.rotation.y = 0.15 * Math.sin(t * 1.4 + i); });
  return g;
}

// barbed-wire fence run along +x
export function barbedWire(len = 6, { h = 1.2, sp = 2 } = {}) {
  const g = grp(); const n = Math.max(1, Math.round(len / sp));
  for (let i = 0; i <= n; i++) g.add(at(box(0.08, h, 0.08, "#6a5a4a"), -len / 2 + i * len / n, h / 2, 0, 0, 0, (i % 2 ? 0.04 : -0.04)));
  const wireMat = new THREE.MeshStandardMaterial({ color: "#8a8a8a", metalness: 0.6, roughness: 0.4 });
  for (const y of [0.35, 0.7, 1.05].map((k) => k * h)) {
    const pts = []; for (let i = 0; i <= 40; i++) { const x = -len / 2 + (i / 40) * len; pts.push(new THREE.Vector3(x, y - Math.sin((i % (40 / n)) / (40 / n) * Math.PI) * 0.06, 0.05)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.008, 4), wireMat));
    for (let x = -len / 2 + 0.15; x < len / 2; x += 0.25) { const k = grp(); for (const r of [0, Math.PI / 2]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 3), wireMat); s.rotation.z = Math.PI / 4 + r; k.add(s); } k.position.set(x, y - 0.03, 0.05); g.add(k); }
  }
  return g;
}

// small ticket booth / kiosk with a painted sign on top ("HILL LINE / TICKETS")
export function ticketBooth(text = "TICKETS", { col = "#2f6a3a", trim = "#d9b45a", sub = "TICKETS" } = {}) {
  const g = grp(at(box(1.4, 2.0, 1.2, col), 0, 1.0, 0), at(box(1.56, 0.12, 1.36, trim), 0, 2.06, 0));
  g.add(at(box(0.9, 0.6, 0.04, "#cfe6ee", { opacity: 0.6, out: false }), 0, 1.25, 0.61)); g.add(at(box(1.0, 0.08, 0.3, trim), 0, 0.92, 0.7));
  const s = signBoard(text, { w: 1.5, h: 0.55, posts: false, bg: col, border: trim, sub }); s.position.set(0, 2.45, 0.1); g.add(s);
  return g;
}

// plank storefront / shed with a painted name board ("SAND CO", "PAID BY THE TON")
export function storefront(name = "SAND CO", { w = 4, h = 3, d = 3, col = "#a8744a", roof = "#5a3a2a", sub = "" } = {}) {
  const walls = box(w, h, d, "#fff", { map: plankTex(col, "#8a5a34", "#4a3020", 8, 3) }); walls.position.y = h / 2;
  const pitch = 0.42, half = d / 2 + 0.25, slab = half / Math.cos(pitch);  // gable roof: two tilted slabs meeting on a ridge along x
  const roofM = grp(...[-1, 1].map((sd) => at(box(w + 0.35, 0.1, slab, roof), 0, h + Math.sin(pitch) * slab / 2, sd * Math.cos(pitch) * slab / 2, 0, sd * pitch)));
  const door = at(box(0.9, 1.7, 0.06, "#5a3a22"), -w * 0.25, 0.85, d / 2 + 0.02);
  const win = at(box(1.0, 0.8, 0.05, "#bfe0ea", { opacity: 0.7 }), w * 0.22, 1.5, d / 2 + 0.02);
  const sign = signBoard(name, { w: w * 0.8, h: 0.7, posts: false, sub, bg: "#f1e4c2", fg: "#5a2a1a", border: "#5a2a1a" }); sign.position.set(0, h + 0.05, d / 2 + 0.08);
  const g = grp(walls, roofM, door, win, sign);
  const lamp = bulbString([-w / 2 + 0.2, h - 0.1, d / 2 + 0.25], [w / 2 - 0.2, h - 0.1, d / 2 + 0.25], { n: 5, sag: 0.18 }); g.add(lamp); g.userData.update = lamp.userData.update;
  return g;
}

// telegraph poles with sagging wires along +x (the background line in nearly every wide)
export function telegraphLine(len = 30, { sp = 7.5, h = 5 } = {}) {
  const g = grp(); const n = Math.round(len / sp); const tops = [];
  for (let i = 0; i <= n; i++) { const x = -len / 2 + i * sp; g.add(at(rcyl(0.07, 0.1, h, "#5a4030"), x, h / 2, 0)); g.add(at(box(0.9, 0.07, 0.07, "#5a4030"), x, h - 0.3, 0)); tops.push(x); }
  const mat = new THREE.MeshBasicMaterial({ color: "#2a2222" });
  for (const dx of [-0.35, 0, 0.35]) for (let i = 0; i < n; i++) { const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(new THREE.Vector3(tops[i] + u * sp, h - 0.26 - Math.sin(u * Math.PI) * 0.35, dx)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.01, 3), mat)); }
  return g;
}

// convenience: collect every update() under a root and call them
export const updateAll = (root, t) => root.traverse((o) => o.userData?.update && o.userData.update(t));
