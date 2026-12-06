// Post chain: Render -> Bloom -> Output (ACES + sRGB) -> grade/vignette/grain.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uLift: { value: new THREE.Vector3(0, 0, 0) },
    uGain: { value: new THREE.Vector3(1, 1, 1) },
    uSat: { value: 1.08 },
    uShadowTint: { value: new THREE.Vector3(0.0, 0.0, 0.02) },
    uHighTint: { value: new THREE.Vector3(0.02, 0.01, 0.0) },
    uVignette: { value: 0.32 },
    uGrain: { value: 0.025 },
    uSeed: { value: 0 },
    uAspect: { value: 1080 / 1920 },
    uSharpen: { value: 0 },
    uContrast: { value: 1.0 },
    uTexel: { value: new THREE.Vector2(1 / 1080, 1 / 1920) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec3 uLift, uGain, uShadowTint, uHighTint; uniform float uSat, uVignette, uGrain, uSeed, uAspect, uSharpen, uContrast; uniform vec2 uTexel;
    varying vec2 vUv;
    float rand(vec2 c){ return fract(sin(dot(c, vec2(12.9898,78.233)) + uSeed) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (uSharpen > 0.0) {  // unsharp mask (crisp surface detail, as in the references)
        vec3 nb = texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(uTexel.x, 0.0)).rgb
                + texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y)).rgb;
        c = max(c + uSharpen * (4.0 * c - nb), 0.0);
      }
      float l = dot(c, vec3(0.299,0.587,0.114));
      c = mix(vec3(l), c, uSat);
      c += uShadowTint * (1.0 - l) + uHighTint * l;
      c = uLift + c * (uGain - uLift);
      c = max((c - 0.42) * uContrast + 0.42, 0.0);  // S-free contrast around a low-mid pivot (Rick's Clips contrast 165-201)
      vec2 d = (vUv - 0.5) * vec2(uAspect * 1.6, 1.0);
      c *= 1.0 - uVignette * smoothstep(0.25, 0.95, length(d) * 1.25);
      c += (rand(vUv * 1000.0) - 0.5) * uGrain;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

// Ink pass: inked edges on the 3D set from the depth buffer (silhouettes + creases), as in the
// references where every prop carries a dark hand-drawn outline. Runs on the linear HDR image.
const InkShader = {
  uniforms: {
    tDiffuse: { value: null }, tDepth: { value: null }, uTexel: { value: new THREE.Vector2(1 / 1080, 1 / 1920) },
    uNear: { value: 0.05 }, uFar: { value: 200 }, uInk: { value: 0 }, uWidth: { value: 1.6 },
    uJump: { value: 0.035 }, uCrease: { value: 0.006 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse, tDepth; uniform vec2 uTexel; uniform float uNear, uFar, uInk, uWidth, uJump, uCrease;
    varying vec2 vUv;
    float ld(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
    float edgeAt(vec2 uv, float c, float w){
      vec2 o = uTexel * w;
      float l = ld(uv - vec2(o.x, 0.0)), r = ld(uv + vec2(o.x, 0.0)), u = ld(uv + vec2(0.0, o.y)), d = ld(uv - vec2(0.0, o.y));
      // line on the NEAR object's rim: a neighbour clearly farther than this pixel (also catches the sky)
      float jump = max(max(l - c, r - c), max(u - c, d - c)) / c;
      float crease = (abs(l + r - 2.0 * c) + abs(u + d - 2.0 * c)) / c;
      return max(smoothstep(uJump * 0.6, uJump * 2.2, jump), smoothstep(uCrease * 0.6, uCrease * 3.0, crease));
    }
    void main(){
      vec4 col = texture2D(tDiffuse, vUv);
      if (uInk <= 0.0) { gl_FragColor = col; return; }
      // hand-drawn wobble: line width breathes slowly along the screen
      vec2 px = vUv / uTexel;
      float wob = 0.75 + 0.25 * sin(px.x * 0.021 + px.y * 0.013) * sin(px.y * 0.017 - px.x * 0.008 + 1.7);
      float w = uWidth * wob;
      float c = ld(vUv);
      // soft, anti-aliased line: average the edge over three radii (thick core, feathered rim)
      float e = 0.45 * edgeAt(vUv, c, w) + 0.35 * edgeAt(vUv, c, w * 0.55) + 0.20 * edgeAt(vUv, c, w * 1.45);
      e = smoothstep(0.08, 0.75, e);
      e *= smoothstep(uFar * 0.6, uFar * 0.3, c);
      col.rgb = mix(col.rgb, vec3(0.032, 0.018, 0.012), e * uInk * 0.92);
      gl_FragColor = col;
    }`,
};
class InkPass extends ShaderPass {
  constructor() { super(InkShader); }
  render(renderer, writeBuffer, readBuffer, deltaTime, maskActive) {
    this.uniforms.tDepth.value = readBuffer.depthTexture;
    super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
  }
}

export function makePost(renderer, scene, camera, W, H) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  rt.depthTexture = new THREE.DepthTexture(W, H); rt.depthTexture.type = THREE.UnsignedIntType;
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  composer.setSize(W, H);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const ink = new InkPass();
  ink.uniforms.uTexel.value.set(1 / W, 1 / H); ink.uniforms.uNear.value = camera.near; ink.uniforms.uFar.value = camera.far;
  composer.addPass(ink);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.45, 0.5, 0.85);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  return { composer, bloom, grade, renderPass, ink };
}

export const GRADES = {
  'morning-platform': { lift: [0.01, 0.01, 0.03], gain: [1.02, 1.0, 0.97], sat: 1.1, shadowTint: [0, 0.005, 0.03], highTint: [0.03, 0.015, 0], vignette: 0.3, bloom: 0.3 },
  'evening-platform': { lift: [0.02, 0.0, 0.03], gain: [1.04, 0.97, 0.92], sat: 1.12, shadowTint: [0.02, 0, 0.04], highTint: [0.05, 0.02, 0], vignette: 0.34, bloom: 0.35 },
  'office': { lift: [0.01, 0.01, 0.02], gain: [1.0, 1.0, 0.98], sat: 1.05, shadowTint: [0, 0.01, 0.03], highTint: [0.02, 0.015, 0], vignette: 0.28, bloom: 0.25 },
  'cab': { lift: [0.0, 0.01, 0.02], gain: [1.0, 1.01, 0.99], sat: 1.12, shadowTint: [0, 0.01, 0.03], highTint: [0.02, 0.02, 0], vignette: 0.3, bloom: 0.3 },
  'snow': { lift: [0.02, 0.025, 0.04], gain: [0.98, 1.0, 1.03], sat: 1.02, shadowTint: [0, 0.01, 0.045], highTint: [0.0, 0.01, 0.02], vignette: 0.26, bloom: 0.28 },
  'snow-warm': { lift: [0.02, 0.015, 0.04], gain: [1.03, 0.99, 0.96], sat: 1.1, shadowTint: [0.01, 0.0, 0.05], highTint: [0.04, 0.02, 0], vignette: 0.32, bloom: 0.36 },
  'board-alarm': { lift: [0.01, 0.0, 0.02], gain: [1.02, 0.98, 0.97], sat: 1.1, shadowTint: [0.01, 0, 0.03], highTint: [0.03, 0.0, 0], vignette: 0.36, bloom: 0.35 },
  'sub': { lift: [0.01, 0.01, 0.02], gain: [1.03, 1.0, 0.95], sat: 1.12, shadowTint: [0.0, 0.01, 0.04], highTint: [0.04, 0.02, 0], vignette: 0.36, bloom: 0.3 },
  'sub-red': { lift: [0.02, 0.0, 0.0], gain: [1.05, 0.96, 0.95], sat: 1.15, shadowTint: [0.03, 0, 0.02], highTint: [0.04, 0.0, 0], vignette: 0.42, bloom: 0.4 },
  'sub-gas': { lift: [0.0, 0.02, 0.0], gain: [0.98, 1.04, 0.95], sat: 1.12, shadowTint: [0, 0.03, 0.02], highTint: [0.02, 0.04, 0], vignette: 0.42, bloom: 0.38 },
  'ocean': { lift: [0.0, 0.015, 0.04], gain: [0.95, 1.0, 1.05], sat: 1.12, shadowTint: [0, 0.01, 0.05], highTint: [0.0, 0.02, 0.03], vignette: 0.38, bloom: 0.35 },
  'surface': { lift: [0.01, 0.015, 0.03], gain: [1.0, 1.0, 1.02], sat: 1.05, shadowTint: [0, 0.01, 0.04], highTint: [0.02, 0.02, 0.01], vignette: 0.3, bloom: 0.28 },
  'lab': { lift: [0.035, 0.045, 0.07], gain: [0.97, 0.93, 0.84], sat: 1.08, shadowTint: [-0.02, 0.0, 0.05], highTint: [0.05, 0.03, 0.0], vignette: 0.4, bloom: 0.32 },
  'warm-cabin': { lift: [0.012, 0.014, 0.03], gain: [1.0, 0.96, 0.88], sat: 1.12, shadowTint: [-0.015, 0.0, 0.04], highTint: [0.05, 0.03, 0.0], vignette: 0, bloom: 0.3 },
  'air': { lift: [0.0, 0.005, 0.02], gain: [1.02, 0.99, 0.95], sat: 1.0, shadowTint: [0.0, 0.0, 0.03], highTint: [0.07, 0.04, 0.0], vignette: 0, bloom: 0.28 },
  'void': { lift: [0.0, 0.01, 0.03], gain: [0.98, 1.02, 1.08], sat: 1.15, shadowTint: [0.0, 0.01, 0.05], highTint: [0.0, 0.02, 0.04], vignette: 0.45, bloom: 0.5 },
  'dusk': { lift: [0.02, 0.0, 0.03], gain: [1.05, 0.97, 0.92], sat: 1.15, shadowTint: [0.02, 0, 0.05], highTint: [0.06, 0.02, 0], vignette: 0.38, bloom: 0.38 },
};