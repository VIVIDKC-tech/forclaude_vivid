// Deterministic film player for blocky story reels. renderFrame(i) is a pure function of film.json and i.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { Avatar, poseAt, makeDog, U } from './avatar.js';
import { buildTown, buildTruck, buildClass } from './town.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k, e) => (e === 'linear' ? k : e === 'out' ? 1 - (1 - k) ** 2 : e === 'in' ? k * k : -(Math.cos(Math.PI * k) - 1) / 2);
function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
function noise(t, seed) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 31.7), hash(i + 1 + seed * 31.7), u) * 2 - 1; }

export function createPlayer(film, gl, ui) {
  const W = film.width, H = film.height, fps = film.fps;
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#8FAFBD', 40, 130);
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 300);
  const T = film.teams;
  const town = buildTown(scene, T); const klass = buildClass(scene, T, 60);
  // lights
  const hemi = new THREE.HemisphereLight('#BFD9EA', '#5E7A4C', 0.9); scene.add(hemi);
  const key = new THREE.DirectionalLight('#FFF4E5', 2.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; scene.add(key, key.target);
  const spot = new THREE.SpotLight('#9FB8FF', 0, 30, 0.35, 0.6, 1.2); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); scene.add(spot, spot.target);
  const LIGHTS = {
    DAY: { sky: 'day', fog: '#8FAFBD', key: '#FFF4E5', keyI: 2.2, hemi: ['#BFD9EA', '#5E7A4C', 0.9], spot: 0 },
    GOLDEN: { sky: 'golden', fog: '#e8b48a', key: '#FFB36B', keyI: 2.0, hemi: ['#ffd2b0', '#3d6a6a', 0.7], spot: 0, keyDir: [12, 5, -10] },
    NIGHT: { sky: 'night', fog: '#141a30', key: '#6a7fb0', keyI: 0.25, hemi: ['#2a3a6a', '#0a0c14', 0.25], spot: 60 },
  };
  // actors
  const actors = {};
  for (const [id, spec] of Object.entries(film.cast)) {
    let a;
    if (spec.kind === 'dog') { const g = makeDog(spec.color, spec.collar); a = { kind: 'dog', root: g }; }
    else if (spec.kind === 'truck') { const tr = buildTruck(spec.color); a = { kind: 'truck', root: tr.g, tr }; }
    else { const av = new Avatar(id, spec); a = { kind: 'avatar', root: av.root, av }; }
    a.root.visible = false; scene.add(a.root); actors[id] = a;
  }
  // post
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
  composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 2.0, aperture: 0.002, maxblur: 0.008 }); composer.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.25, 0.4, 0.9); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uDim: { value: 0.82 }, uSplit: { value: 0 }, uJitter: { value: 0 }, uImpact: { value: 0 }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uRes: { value: new THREE.Vector2(W, H) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uDim, uSplit, uJitter, uImpact; uniform vec4 uFlash; uniform vec2 uRes; varying vec2 vUv;
      void main(){ vec2 uv = vUv; uv.x += uJitter / uRes.x * (fract(sin(floor(uv.y*uRes.y/6.0)*91.7)*437.5) - 0.5) * 2.0;
        vec2 o = vec2(uSplit / uRes.x, 0.0);
        vec3 c = vec3(texture2D(tDiffuse, uv + o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - o).b) * uDim;
        vec2 d = vUv - 0.5; c *= 1.0 - 0.22 * smoothstep(0.3, 0.75, length(d * vec2(0.9, 1.0)));
        if (uImpact > 0.5) { float l = dot(c, vec3(0.299,0.587,0.114)); c = vec3(step(0.33, l)); float a = atan(d.y, d.x); float ray = step(0.82, fract(a * 9.549)) * smoothstep(0.12, 0.5, length(d)); c = mix(c, vec3(1.0), ray); }
        c = mix(c, uFlash.rgb, uFlash.a);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  composer.addPass(grade);

  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const shotAt = (t) => { let s = film.shots[0]; for (const sh of film.shots) if (t >= sh.t0) s = sh; return s; };

  function placeCamera(shot, t) {
    const c = shot.cam, k = ease(clamp((t - shot.t0) / (shot.t1 - shot.t0), 0, 1), c.ease);
    const pos = v3(c.from).lerp(v3(c.to || c.from), k), look = v3(c.lookAt).lerp(v3(c.lookTo || c.lookAt), k);
    const sh = c.shake || 0, hz = c.shakeHz || 6;
    if (sh) { pos.x += noise(t * hz, 1) * sh; pos.y += noise(t * hz, 2) * sh; look.x += noise(t * hz, 3) * sh * 0.5; }
    camera.position.copy(pos); camera.fov = c.fov || 40; camera.updateProjectionMatrix(); camera.lookAt(look);
    if (c.roll) camera.rotateZ(c.roll * Math.PI / 180);
    return { pos, look };
  }

  function stateAt(a, t) {
    // keys: [{at, face, pose, p:{...}}] cumulative
    const st = { face: 'neutral', pose: 'idle', p: {}, phase: 0 };
    for (const k of a.keys || []) { if (k.at > t + 1e-6) break; if (k.face) st.face = k.face; if (k.pose) { st.pose = k.pose; st.poseAt = k.at; } if (k.p) st.p = { ...st.p, ...k.p }; if (k.window !== undefined) st.window = k.window; if (k.lights !== undefined) st.lights = k.lights; }
    return st;
  }
  function placeActor(a, spec, t, shotT0) {
    const A = actors[a.id]; A.root.visible = true;
    let pos = v3(a.pos), ry = a.ry || 0;
    for (const m of a.move || []) {
      if (t < m.t0) break;
      const k = ease(clamp((t - m.t0) / (m.t1 - m.t0), 0, 1), m.ease || 'linear');
      pos = v3(m.from).lerp(v3(m.to), k); if (m.ry !== undefined) ry = m.ry;
    }
    A.root.position.copy(pos); A.root.rotation.y = ry;
    const st = stateAt(a, t);
    if (A.kind === 'avatar') {
      let face = st.face;
      const blinkable = ['neutral', 'smile', 'stern', 'worried', 'smug'].includes(face);
      if (blinkable) { const seed = a.id.length * 7 + a.id.charCodeAt(0); let bt = 0.6 + hash(seed) * 2; while (bt < t) { if (t < bt + 3 / fps) { face = 'blink'; break; } bt += 2.5 + hash(seed + bt) * 1.5; } }
      A.av.setFace(face);
      const pose = { ...poseAt(st.pose, t - (st.poseAt || 0), { phase: a.phase || 0, rate: a.rate }), ...st.p };
      A.av.setPose(pose); A.av.setProp(a.prop || null);
    } else if (A.kind === 'truck') { A.tr.setWindow(st.window || 0); A.tr.setLights(!!st.lights); }
  }

  function aimKey(shot, L) {
    const tgt = v3(shot.keyTarget || [shot.cam.lookAt[0], 0, shot.cam.lookAt[2]]);
    const dir = L.keyDir || [-14, 18, 12];
    key.target.position.copy(tgt); key.position.copy(tgt).add(v3(dir));
    const span = shot.shadowSpan || 14;
    Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 90 }); key.shadow.camera.updateProjectionMatrix();
  }

  // captions
  function drawCaption(t) {
    const ch = film.captions.find((c) => t >= c.t0 && t < c.t1); if (!ch) return;
    ui.font = '700 52px "Open Sans"'; ui.textBaseline = 'middle'; ui.textAlign = 'left';
    const sp = ui.measureText(' ').width, ws = ch.words.map((w) => ui.measureText(w.w).width);
    const tw = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1), bw = tw + 36, bh = 76, x = (W - bw) / 2, y = H * 0.69 - bh / 2;
    ui.fillStyle = 'rgba(20,22,25,0.92)'; ui.beginPath(); ui.roundRect(x, y, bw, bh, 12); ui.fill();
    let cur = -1; ch.words.forEach((w, i) => { if (t >= w.t0) cur = i; });
    let cx = x + 18;
    ch.words.forEach((w, i) => { ui.fillStyle = ch.color || (i === cur ? (w.color || '#F8F30C') : '#FCFFFF'); ui.fillText(w.w, cx, y + bh / 2 + 2); cx += ws[i] + sp; });
  }
  function outlined(text, x, y, size, color, weight = 900) { ui.font = `${weight} ${size}px Nunito`; ui.textAlign = 'center'; ui.textBaseline = 'middle'; ui.lineJoin = 'round'; ui.lineWidth = size * 0.16; ui.strokeStyle = '#141619'; ui.strokeText(text, x, y); ui.fillStyle = color; ui.fillText(text, x, y); }
  function drawOverlays(t) {
    for (const o of film.overlays || []) {
      if (t < o.t0 || t >= o.t1) continue;
      if (o.type === 'cta') {
        const k = clamp((t - o.t0) / 0.25, 0, 1), y0 = lerp(-120, 0, ease(k, 'out'));
        ui.save(); ui.translate(0, y0);
        outlined('COMMENT', W / 2, 110, 44, '#ffffff');
        const parts = o.parts; ui.font = '900 76px Nunito'; const sp = 22;
        const widths = parts.map((p) => { ui.font = `900 ${p.size || 76}px Nunito`; return ui.measureText(p.text).width; });
        let x = W / 2 - (widths.reduce((a, b) => a + b, 0) + sp * (parts.length - 1)) / 2;
        parts.forEach((p, i) => { outlined(p.text, x + widths[i] / 2, 195, p.size || 76, p.color); x += widths[i] + sp; });
        outlined(o.sub, W / 2, 275, 38, '#F2B33C'); ui.restore();
      } else if (o.type === 'num') {
        outlined(o.text, W - 170, 300, 150, '#F8F30C');
      }
    }
  }

  function renderFrame(i) {
    const t = i / fps, shot = shotAt(t), L = LIGHTS[shot.light || 'DAY'];
    // scene state
    scene.background = town.skies[L.sky]; scene.fog.color.set(L.fog); scene.fog.near = shot.fogNear || 40; scene.fog.far = shot.fogFar || 130;
    key.color.set(L.key); key.intensity = L.keyI; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
    spot.intensity = shot.spot ? L.spot || 40 : 0;
    if (shot.spot) { spot.position.copy(v3(shot.spot.from)); spot.target.position.copy(v3(shot.spot.to)); }
    aimKey(shot, L);
    town.update(t);
    // one-way sign flips (each flip turns it 180 degrees over 0.3 s)
    let flips = 0; for (const f of film.events?.flips || []) flips += clamp((t - f) / 0.3, 0, 1);
    town.oneWay.rotation.y = flips * Math.PI;
    if (film.events?.sign) { const s = [...film.events.sign].reverse().find((e) => t >= e.at); if (s && s !== town._sign) { town._sign = s; town.setSign(s.lines); } }
    // actors
    for (const A of Object.values(actors)) A.root.visible = false;
    for (const a of shot.actors || []) placeActor(a, film.cast[a.id], t, shot.t0);
    placeCamera(shot, t);
    // post fx
    bokeh.enabled = !!shot.dof; if (shot.dof) { bokeh.uniforms.focus.value = shot.dof.focus; bokeh.uniforms.aperture.value = shot.dof.aperture ?? 0.002; }
    const u = grade.uniforms, fi = i - Math.round(shot.t0 * fps);
    u.uDim.value = shot.dim ?? 0.82;
    const glitch = shot.glitchIn && fi >= 0 && fi < 3;
    u.uSplit.value = glitch ? 8 : 0; u.uJitter.value = glitch ? 2 : 0;
    u.uImpact.value = (film.events?.impacts || []).some((e) => i >= Math.round(e * fps) && i < Math.round(e * fps) + 2) ? 1 : 0;
    u.uFlash.value.w = 0;
    for (const f of film.events?.flashes || []) { const s = Math.round(f.t * fps); if (i >= s && i < s + (f.frames || 2)) { u.uFlash.value.set(...new THREE.Color(f.color).toArray(), f.alpha ?? 1); } }
    bloom.strength = shot.bloom ?? 0.25;
    composer.render();
    ui.clearRect(0, 0, W, H);
    if (!film.nocaps) drawCaption(t);
    drawOverlays(t);
    return { t, shot: shot.id };
  }
  return { renderFrame, totalFrames: Math.round(film.duration * fps), fps };
}
