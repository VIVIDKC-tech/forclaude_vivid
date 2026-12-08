// GENRE LOOK — what makes the reference frames read "real" instead of blocky (lookdev 2026-12-08):
//   1. image-based sky light (CC0 HDRI, Poly Haven) instead of flat hemisphere light -> soft fill, coloured bounce
//   2. dense instanced grass blades (tens of thousands) + poppies/daisies on rolling terrain, not a flat green plane
//   3. soft sun shadows + ambient occlusion (GTAO) in every corner and under every prop
//   4. bloom on highlights, background depth-of-field, warm filmic grade + vignette
// usage:
//   const L = await genreLook(renderer, scene, camera, { hdr: "/assets/hdri/sky_partly_cloudy_2k.hdr" });
//   scene.add(terrain(...)); scene.add(grass(...)); scene.add(flowers(...));
//   per frame: L.focus(distanceToSubject); L.composer.render();
import * as THREE from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export async function genreLook(renderer, scene, camera, { hdr, sun = [18, 22, 10], sunCol = "#fff1d6", sunI = 2.6, envI = 0.9, bg = true, W = 720, H = 1280 } = {}) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (hdr) {
    const tex = await new RGBELoader().loadAsync(hdr); tex.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(tex).texture; scene.environmentIntensity = envI;
    if (bg) { scene.background = tex; scene.backgroundIntensity = 0.95; scene.backgroundBlurriness = 0.02; }
  }
  const s = new THREE.DirectionalLight(sunCol, sunI); s.position.set(...sun); s.castShadow = true;
  s.shadow.mapSize.set(4096, 4096); s.shadow.radius = 4; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.02;
  Object.assign(s.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 90 }); scene.add(s, s.target);
  const composer = new EffectComposer(renderer); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.0, scale: 1.2 }); ao.blendIntensity = 0.9; composer.addPass(ao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.18, 0.5, 1.05); composer.addPass(bloom);
  const bokeh = new BokehPass(scene, camera, { focus: 6, aperture: 0.0006, maxblur: 0.009 }); composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sat: { value: 1.12 }, warm: { value: 0.035 }, vig: { value: 0.38 }, flash: { value: 0 } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "uniform sampler2D tDiffuse;uniform float sat,warm,vig,flash;varying vec2 v;void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);c+=vec3(warm,warm*.45,-warm*.5);vec2 d=v-.5;c*=1.-vig*dot(d,d)*1.6;c=mix(c,vec3(1.),flash);gl_FragColor=vec4(c,1.);}" });
  composer.addPass(grade);
  return { composer, sun: s, ao, bloom, bokeh, grade,
    focus(dist, { aperture } = {}) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = aperture ?? Math.min(0.0011, 0.0024 / Math.max(1.2, dist)); } };
}

// smooth rolling terrain; height(x,z) is exported so grass/flowers/props sit ON it
export function terrain({ w = 80, d = 80, seg = 160, col = "#5f9e3c", height = (x, z) => 0 } = {}) {
  const g = new THREE.PlaneGeometry(w, d, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), base = new THREE.Color(col), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, height(x, z));
    const n = 0.5 + 0.5 * Math.sin(x * 0.7 + Math.sin(z * 0.5) * 2) * Math.cos(z * 0.6); tmp.copy(base).offsetHSL(0.015 * (n - 0.5), 0.05 * (n - 0.5), 0.07 * (n - 0.5)); c.set([tmp.r, tmp.g, tmp.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = true; m.userData.height = height; return m;
}

// instanced grass blades (curved 2-segment blade), wind sway in the vertex shader (uniform uT). keep n <= ~120k on CPU renders.
export function grass({ n = 60000, area = [30, 30], center = [0, 0], height = () => 0, col = "#6fb33f", tip = "#c9e27a", bladeH = 0.32, seed = 3, avoid = () => false } = {}) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const geo = new THREE.BufferGeometry(); const w = 0.035;
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.6, 0.5, 0.02, w * 0.6, 0.5, 0.02, 0, 1, 0.08], 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 0.5, 1, 0.5, 0.5, 1], 2)); geo.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, side: THREE.DoubleSide });
  const uT = { value: 0 }; const cTip = new THREE.Color(tip);
  mat.onBeforeCompile = (sh) => { sh.uniforms.uT = uT; sh.uniforms.cTip = { value: cTip };
    sh.vertexShader = "uniform float uT;varying float vH;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvH=uv.y;vec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);float sw=sin(uT*1.8+wp.x*0.6+wp.z*0.4)*0.12+sin(uT*3.1+wp.x*1.7)*0.04;transformed.x+=sw*uv.y*uv.y;transformed.z+=sw*0.5*uv.y*uv.y;");
    sh.fragmentShader = "uniform vec3 cTip;varying float vH;\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb*0.55,mix(diffuseColor.rgb,cTip,0.55),vH);"); };
  const im = new THREE.InstancedMesh(geo, mat, n); im.receiveShadow = true; im.castShadow = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), base = new THREE.Color(col), tc = new THREE.Color();
  let k = 0; for (let i = 0; i < n * 1.3 && k < n; i++) { const x = center[0] + (r() - 0.5) * area[0], z = center[1] + (r() - 0.5) * area[1]; if (avoid(x, z)) continue;
    const hh = bladeH * (0.6 + r() * 0.8); e.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); q.setFromEuler(e); v.set(x, height(x, z), z); sc.set(1, hh, 1); m4.compose(v, q, sc); im.setMatrixAt(k, m4);
    tc.copy(base).offsetHSL((r() - 0.5) * 0.04, (r() - 0.5) * 0.12, (r() - 0.5) * 0.12); im.setColorAt(k, tc); k++; }
  im.count = k; im.userData.update = (t) => (uT.value = t); return im;
}

// poppies (red) / daisies (white+yellow) as tiny instanced flower heads on stems
export function flowers({ n = 1500, area = [30, 30], center = [0, 0], height = () => 0, kinds = ["poppy", "daisy"], seed = 9, avoid = () => false } = {}) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const g = new THREE.Group(); const per = Math.floor(n / kinds.length);
  for (const kind of kinds) {
    const col = kind === "poppy" ? "#e0262b" : "#ffffff"; const head = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.03, 0.03, 7), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7, emissive: col, emissiveIntensity: 0.05 }), per);
    const eye = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshStandardMaterial({ color: kind === "poppy" ? "#1a1416" : "#f2c230" }), per);
    const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 3), new THREE.MeshStandardMaterial({ color: "#4a8a2a" }), per);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    let k = 0; for (let i = 0; i < per * 2 && k < per; i++) { const x = center[0] + (r() - 0.5) * area[0], z = center[1] + (r() - 0.5) * area[1]; if (avoid(x, z)) continue;
      const y0 = height(x, z), hh = 0.25 + r() * 0.25; e.set((r() - 0.5) * 0.6, r() * 6, (r() - 0.5) * 0.6); q.setFromEuler(e);
      v.set(x, y0 + hh, z); m4.compose(v, q, one); head.setMatrixAt(k, m4); v.y += 0.02; eye.setMatrixAt(k, m4.compose(v, q, one));
      m4.compose(new THREE.Vector3(x, y0 + hh / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, hh, 1)); stem.setMatrixAt(k, m4); k++; }
    for (const im of [head, eye, stem]) { im.count = k; im.castShadow = im === head; im.receiveShadow = true; g.add(im); }
  }
  return g;
}

// character card from the SVG rig (rig/char.js buildCharacter) -> upright plane that faces the camera on Y only.
export async function characterCard(buildCharacter, P, { h = 1.55, mood = "smile", px = 900 } = {}) {
  const r = buildCharacter({ ...P, mood }, "card" + Math.random().toString(36).slice(2, 7)); const B = 900;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${-B / 2} ${-B * 0.98} ${B} ${B}"><defs>${r.defs}</defs>${r.body}</svg>`;
  const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await img.decode();
  const c = document.createElement("canvas"); c.width = c.height = px; c.getContext("2d").drawImage(img, 0, 0, px, px);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 1.02, h * 1.02), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide }));
  m.geometry.translate(0, h * 1.02 * 0.48, 0); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  m.userData.face = (cam) => { m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z); }; return m;
}
