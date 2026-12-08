// CAMERA GRAMMAR — the reference channel's camera language, measured with tools/camtrack.py on 5 shorts
// (110 shots, 2026-12-08). Produces keys in the house format [t, pos, look, fov, roll] (see bubbleCam.js),
// so any *Cam.js can use it, plus true directional motion blur for whips.
//
// MEASURED (sz/camtrack.json _summary):
//   shot length         median 1.43 s (p25 0.48, p75 3.08) -> ~20 shot changes per 60 s video
//   entry whip          48 % of shots START with a whip of ~7 frames (motion-blurred, ~260 %w/s peak) that brakes
//                       hard into the shot; 35 % END with a whip-out. The whip IS the transition (few hard cuts).
//   shot body mix       push-in 32 % (zoom ~6 %/s) · hold/creep 31 % (creep ~0.6 %/s, subject carries the motion)
//                       orbit/dolly 14 % (~15 %w/s with strong parallax) · pull-out 5 % · crane 2 %
//   truly still frames  4 %  -> never a dead hold; roll ~1.4 deg/s max (slight dutch drift, no handheld shake)
//   glint -> white flash ~1 per video (genreFx.glint)
export const GRAMMAR = {
  shotLen: { med: 1.43, p25: 0.48, p75: 3.08 },
  whip: { frames: 7, entryShare: 0.48, exitShare: 0.35, peakPctW: 260 },
  pushZoomPerS: 0.06, creepPerS: 0.006, orbitPctW: 15, pullZoomPerS: -0.05, rollDegMax: 1.4,
  mix: { push: 0.32, creep: 0.31, orbit: 0.14, pull: 0.05, crane: 0.02 },
};

const V = (a) => ({ x: a[0], y: a[1], z: a[2] });
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const rotY = (v, ang) => [v[0] * Math.cos(ang) + v[2] * Math.sin(ang), v[1], -v[0] * Math.sin(ang) + v[2] * Math.cos(ang)];
export const easeOutExpo = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u));
export const easeInExpo = (u) => (u <= 0 ? 0 : Math.pow(2, 10 * u - 10));

// one shot -> keys. spec:
//   t0, t1           seconds
//   subject [x,y,z]  what the shot is about (look target)
//   move             "push" | "creep" | "orbit" | "pull" | "crane" | "eye" (extreme eye macro on the realisation beat)
//   dist, height     camera distance + height offset from subject at shot start (default 4, 0.3)
//   side             start azimuth in radians around the subject (0 = camera on +z side)
//   entry            "whip" | "cut" ; exit: "whip" | "cut" (default: entry whip, cut exit)
//   whipDir          +1 / -1 : direction the whip comes from (pan swing)
//   fov              base fov (default 40; eye macro 22)
export function shot(spec) {
  const { t0, t1, subject: S, move = "push", side = 0, entry = "whip", exit = "cut", whipDir = 1 } = spec;
  const dist = spec.dist ?? (move === "eye" ? 0.55 : 4), h = spec.height ?? (move === "eye" ? 0 : 0.3), fov = spec.fov ?? (move === "eye" ? 22 : 40);
  const D = t1 - t0, keys = [];
  const pose = (u) => {  // u = 0..1 through the shot body
    let d = dist, az = side, hh = h, f = fov, roll = 0;
    const tt = u * D;
    if (move === "push" || move === "eye") d = dist * Math.pow(1 - GRAMMAR.pushZoomPerS * (move === "eye" ? 1.5 : 1), tt);
    if (move === "creep") d = dist * Math.pow(1 - GRAMMAR.creepPerS, tt);
    if (move === "pull") d = dist * Math.pow(1 - GRAMMAR.pullZoomPerS, tt);
    if (move === "orbit") az = side + ((GRAMMAR.orbitPctW / 100) * 2 * Math.tan((fov * Math.PI) / 360) * tt) * (spec.orbitDir ?? 1); // ~15 % of frame width per second
    if (move === "crane") hh = h + 1.2 * (1 - Math.pow(1 - u, 2));
    roll = (spec.roll ?? (move === "push" ? 0.6 : 0)) * u * (Math.PI / 180) * GRAMMAR.rollDegMax;
    const off = rotY([0, hh, d], az); return [add(S, off), [...S], f, roll];
  };
  const W = GRAMMAR.whip.frames / 30;
  if (entry === "whip") {  // WHIP-PAN in: camera holds its spot (no flying through sets), the VIEW swings in from ~70 deg off and brakes (expo ease-out, 7 frames)
    const [p1, l1, f1, r1] = pose(0); const dir = sub(l1, p1);
    for (let i = 0; i <= 3; i++) { const u = i / 3, k = easeOutExpo(u);
      keys.push([t0 + u * W, p1, add(p1, rotY(dir, whipDir * 1.22 * (1 - k))), f1 + 6 * (1 - k), r1 + whipDir * 0.05 * (1 - k)]); }
  }
  const b0 = entry === "whip" ? t0 + W : t0, b1 = exit === "whip" ? t1 - W : t1; const n = Math.max(2, Math.ceil((b1 - b0) / 0.5));
  for (let i = entry === "whip" ? 1 : 0; i <= n; i++) { const u = i / n; const [p, l, f, r] = pose((b0 - t0 + u * (b1 - b0)) / D); keys.push([b0 + u * (b1 - b0), p, l, f, r]); }
  if (exit === "whip") { const [p1, l1, f1, r1] = pose(1); const dir = sub(l1, p1);
    for (let i = 1; i <= 3; i++) { const u = i / 3, k = easeInExpo(u); keys.push([b1 + u * W, p1, add(p1, rotY(dir, -whipDir * 1.22 * k)), f1 + 6 * k, r1]); } }
  return keys;
}

// plan a whole video from beats: [{t0, t1, subject, emphasis?:"realise"|"number"|"place"}] -> shots with the measured mix.
// deterministic: rotates through the mix, forces the eye macro on "realise", an orbit on "place" (new location reveal),
// a push on "number", and gives ~48 % of shots a whip entry (always when the subject changes place).
export function planShots(beats, { seed = 1 } = {}) {
  const order = ["push", "creep", "push", "orbit", "creep", "push", "creep", "pull", "push", "creep", "orbit", "crane"];
  let s = seed, prevS = null; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  return beats.map((b, i) => {
    const move = b.emphasis === "realise" ? "eye" : b.emphasis === "place" ? "orbit" : b.emphasis === "number" ? "push" : order[(i + seed) % order.length];
    const moved = !prevS || len(sub(b.subject, prevS)) > 2; prevS = b.subject;
    const entry = moved || rnd() < 0.4 ? "whip" : "cut";
    return { ...b, move, entry, exit: "cut", side: (rnd() - 0.5) * 1.2, whipDir: rnd() < 0.5 ? -1 : 1, keys: null };
  }).map((p) => ({ ...p, keys: shot(p) }));
}

// sample keys at time t (Catmull-Rom on pos/look, linear fov/roll) -> {pos, look, fov, roll}
export function sample(keys, t) {
  if (t <= keys[0][0]) return { pos: keys[0][1], look: keys[0][2], fov: keys[0][3], roll: keys[0][4] };
  let i = keys.findIndex((k) => k[0] > t) - 1; if (i < 0) i = keys.length - 2;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
  const u = (t - k1[0]) / Math.max(1e-6, k2[0] - k1[0]);
  const cr = (a, b, c, d) => a.map((_, j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * u * u * u));
  return { pos: cr(k0[1], k1[1], k2[1], k3[1]), look: cr(k0[2], k1[2], k2[2], k3[2]), fov: k1[3] + (k2[3] - k1[3]) * u, roll: k1[4] + (k2[4] - k1[4]) * u };
}

// how fast the image moves between t-dt and t (rough %w per frame) -> decide whether to motion-blur this frame
export function imageSpeed(keys, t, dt = 1 / 30) {
  const a = sample(keys, t - dt), b = sample(keys, t);
  const dirA = sub(a.look, a.pos), dirB = sub(b.look, b.pos);
  const ang = Math.acos(Math.min(1, (dirA[0] * dirB[0] + dirA[1] * dirB[1] + dirA[2] * dirB[2]) / (len(dirA) * len(dirB) + 1e-9)));
  return (ang / ((b.fov * Math.PI) / 180)) * 100 + (len(sub(b.pos, a.pos)) / Math.max(0.3, len(dirB))) * 60;
}

// TRUE directional motion blur by sub-frame accumulation (what his whips look like: streaks along the motion, not a
// uniform CSS blur). Usage inside renderFrame:
//   const mb = motionBlur(renderer, composer);           // once
//   if (imageSpeed(keys, t) > 6) mb.render((ts) => { setCameraAt(ts); updateWorld(ts); }, t, { n: 8, shutter: 0.5 });
//   else composer.render();
export function motionBlur(renderer, composer, THREE = globalThis.THREE) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = () => new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
  const acc = rt();
  const quad = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)); return s; };
  const ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const addMat = new THREE.ShaderMaterial({ uniforms: { tex: { value: null }, w: { value: 1 } }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "uniform sampler2D tex;uniform float w;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(tex,v).rgb*w,w);}" });
  const outMat = new THREE.ShaderMaterial({ uniforms: { tex: { value: acc.texture } }, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "uniform sampler2D tex;varying vec2 v;void main(){vec4 c=texture2D(tex,v);gl_FragColor=vec4(c.rgb,1.);}" });
  const addScene = quad(addMat), outScene = quad(outMat);
  return {
    render(setAt, t, { n = 8, shutter = 0.5, fps = 30 } = {}) {
      const prevRTS = composer.renderToScreen; composer.renderToScreen = false;
      renderer.setRenderTarget(acc); renderer.setClearColor(0x000000, 0); renderer.clear();
      for (let i = 0; i < n; i++) {
        setAt(t + ((i + 0.5) / n - 0.5) * shutter / fps); composer.render();
        addMat.uniforms.tex.value = composer.readBuffer.texture; addMat.uniforms.w.value = 1 / n;
        renderer.setRenderTarget(acc); renderer.autoClear = false; renderer.render(addScene, ocam); renderer.autoClear = true;
      }
      renderer.setRenderTarget(null); renderer.render(outScene, ocam); composer.renderToScreen = prevRTS; setAt(t);
    },
  };
}
