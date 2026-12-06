import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
const q = new URLSearchParams(location.search); const sceneId = q.get("scene") || "A", camIdx = +(q.get("cam") || 0), dpr = +(q.get("dpr") || 1);
const W = 720, H = 1280;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(dpr); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(70, W / H, 0.1, 140);
const meta = await (await fetch("/chars/meta.json")).json(); const chars = {}; const tl = new THREE.TextureLoader();
for (const n of Object.keys(meta)) { const t = await tl.loadAsync(`/chars/${n}.png`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; chars[n] = { tex: t, meta: meta[n] }; }
const K = 0.0023; // world metres per character unit
const mod = await import(`/scene${sceneId}.js`); const info = mod.build({ scene, camera, chars, K });
const C = info.cams[camIdx]; camera.fov = C.fov; camera.position.set(...C.pos); camera.lookAt(...C.look); if (C.roll) camera.rotation.z += C.roll; camera.updateProjectionMatrix(); info.persons.forEach((p) => p.userData.face());
const composer = new EffectComposer(renderer); composer.setPixelRatio(dpr); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
if (C.focus) composer.addPass(new BokehPass(scene, camera, { focus: C.focus, aperture: C.aperture ?? 0.0001, maxblur: C.maxblur ?? 0.012 }));
composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sat: { value: C.sat ?? 1.14 }, vig: { value: C.vig ?? 0.32 }, warm: { value: C.warm ?? 0.0 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D tDiffuse;uniform float sat,vig,warm;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.299,.587,.114));vec3 col=mix(vec3(l),c.rgb,sat);col=(col-.5)*1.05+.5;col+=vec3(warm,0.,-warm)*.04;vec2 d=vUv-.5;col*=1.-vig*dot(d,d)*1.8;gl_FragColor=vec4(col,1.);}" });
composer.addPass(grade);
composer.render(); window.__done = true;
