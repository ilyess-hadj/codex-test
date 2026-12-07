// "LANTERNE" look: cel-shaded toys + ink outlines + painterly light (shafts, dust, bloom, anamorphic streaks)
// + risograph halftone in the shadows + split-tone grade, grain, vignette. One switch for the dream/flashback mode.
import * as THREE from 'three';
import { EffectComposer } from '../node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../node_modules/three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../node_modules/three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../node_modules/three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from '../node_modules/three/examples/jsm/postprocessing/OutputPass.js';

// 4-band toon ramp with a soft-ish terminator
function ramp() {
  const d = new Uint8Array([70, 70, 70, 255, 140, 140, 140, 255, 205, 205, 205, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
const RAMP = ramp();
const cache = new Map();
function toonOf(m) {
  if (!m || !m.isMeshStandardMaterial || m.transparent) return m;
  if (cache.has(m)) return cache.get(m);
  const t = new THREE.MeshToonMaterial({ color: m.color, map: m.map, gradientMap: RAMP, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, side: m.side });
  cache.set(m, t); return t;
}
export function toonify(root) {
  root.traverse((o) => { if (!o.isMesh || o.userData.keepPBR) return; o.material = Array.isArray(o.material) ? o.material.map(toonOf) : toonOf(o.material); });
}

// inverted-hull ink outline (warm dark brown, not pure black)
export function outline(root, width = 0.028, color = '#24130b') {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${width.toFixed(4)};`); };
  const list = []; root.traverse((o) => { if (o.isMesh && !o.userData.noOutline && o.geometry.attributes.normal && !(Array.isArray(o.material) ? o.material[0] : o.material).transparent) list.push(o); });
  for (const o of list) {
    const g = o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'CircleGeometry';
    if (g) continue;
    const h = new THREE.Mesh(o.geometry, mat); h.userData.noOutline = true; h.castShadow = false; h.receiveShadow = false; o.add(h);
  }
}

// volumetric-looking light shaft: additive soft cone, brightest at the source
export function shaft(from, to, r0, r1, color, strength = 0.35) {
  const dir = to.clone().sub(from), len = dir.length();
  const geo = new THREE.CylinderGeometry(r0, r1, len, 32, 1, true); geo.translate(0, -len / 2, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { c: { value: new THREE.Color(color) }, s: { value: strength } },
    vertexShader: `varying float v; varying vec3 n; varying vec3 vp; void main(){ v = -position.y; n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vp = mv.xyz; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 c; uniform float s; varying float v; varying vec3 n; varying vec3 vp; void main(){ float len = ${len.toFixed(3)}; float u = clamp(v/len,0.,1.); float a = smoothstep(0.0, 0.25, u) * pow(1.0 - u, 1.6); float rim = pow(abs(dot(normalize(-vp), n)), 3.0); gl_FragColor = vec4(c * a * rim * s, 1.0); }`,
  });
  const m = new THREE.Mesh(geo, mat); m.position.copy(from);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize()); m.userData.noOutline = true; m.renderOrder = 10;
  return m;
}
// floating dust motes that catch the light
export function dust(center, size, n = 260, color = '#ffe2b0') {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), ph = new Float32Array(n);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { p[i * 3] = center.x + (r() - 0.5) * size.x; p[i * 3 + 1] = center.y + (r() - 0.5) * size.y; p[i * 3 + 2] = center.z + (r() - 0.5) * size.z; ph[i] = r() * 6.28; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(color) } },
    vertexShader: `attribute float ph; uniform float t; varying float a; void main(){ vec3 q = position + vec3(sin(t*0.4+ph)*0.15, sin(t*0.3+ph*2.)*0.2, cos(t*0.35+ph)*0.15); vec4 mv = modelViewMatrix*vec4(q,1.); gl_PointSize = (3.0 + 3.0*fract(ph*7.)) * (14.0 / -mv.z); a = 0.4 + 0.6*abs(sin(t*0.8+ph*3.)); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 c; varying float a; void main(){ float d = length(gl_PointCoord-0.5); gl_FragColor = vec4(c * a * smoothstep(0.5,0.0,d), 1.0); }`,
  });
  const pts = new THREE.Points(g, mat); pts.userData.noOutline = true; pts.renderOrder = 11; return pts;
}

const GRADE = {
  uniforms: {
    tDiffuse: { value: null }, res: { value: new THREE.Vector2(1080, 1920) }, time: { value: 0 }, dream: { value: 0 }, flash: { value: 0 },
    shadowTint: { value: new THREE.Color('#1f4a5c') }, highTint: { value: new THREE.Color('#ffb36b') }, ink: { value: new THREE.Color('#16243a') },
    halftone: { value: 0.55 }, streak: { value: 0.35 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 res; uniform float time, dream, flash, halftone, streak; uniform vec3 shadowTint, highTint, ink; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    float lum(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
    void main(){
      vec2 uv = vUv, px = 1.0/res;
      // dream: wavy refraction toward the edges
      float ed = length((uv-0.5)*vec2(1.0,1.6));
      uv += dream * vec2(sin(uv.y*30.0+time*2.0), cos(uv.x*24.0+time*1.6)) * 0.004 * smoothstep(0.25,0.8,ed);
      // chromatic aberration grows to the edges
      vec2 dir = (uv-0.5); float ca = (0.0015 + flash*0.006 + dream*0.003) * ed;
      vec3 c = vec3(texture2D(tDiffuse, uv - dir*ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv + dir*ca).b);
      // anamorphic streak: horizontal smear of the brightest pixels, cool tint
      vec3 st = vec3(0.0);
      for (int k = 1; k <= 14; k++) { float o = float(k)*7.0*px.x; float w = exp(-float(k)*0.22);
        vec3 a = texture2D(tDiffuse, uv+vec2(o,0.)).rgb, b = texture2D(tDiffuse, uv-vec2(o,0.)).rgb;
        st += (max(a-0.82,0.0)+max(b-0.82,0.0))*w; }
      c += st * streak * vec3(0.55,0.75,1.0);
      // split-tone grade: teal shadows, amber highlights
      float L = lum(c);
      c = mix(c, c*shadowTint*2.2, (1.0-smoothstep(0.0,0.45,L))*0.35);
      c = mix(c, c*highTint*1.35, smoothstep(0.55,1.0,L)*0.35);
      // risograph halftone in the shadows (45deg screen, 7px cells)
      vec2 q = gl_FragCoord.xy * mat2(0.7071,-0.7071,0.7071,0.7071) / 7.0;
      float d = length(fract(q)-0.5);
      float amt = clamp((0.32 - L)/0.32, 0.0, 1.0);
      float dotm = 1.0 - smoothstep(amt*0.62-0.06, amt*0.62+0.06, d);
      c = mix(c, ink, dotm*halftone*amt*0.7);
      // dream: sepia, milky highlights, cloudy vignette
      vec3 sep = vec3(L*1.08, L*0.92, L*0.7) + vec3(0.06,0.04,0.0);
      c = mix(c, sep, dream*0.85);
      float cloud = smoothstep(0.35, 0.95, ed + sin(uv.x*11.0+time)*0.035 + sin(uv.y*7.0-time*0.7)*0.045 + sin((uv.x+uv.y)*17.0)*0.02);
      c = mix(c, vec3(1.0,0.96,0.88), dream*cloud*0.6);
      // flash, vignette, paper grain
      c += flash*0.5;
      c *= mix(1.0, smoothstep(1.05, 0.35, ed), 0.55*(1.0-dream));
      float g = h(gl_FragCoord.xy + fract(time*7.13)*100.0) - 0.5;
      c += g * 0.045;
      gl_FragColor = vec4(clamp(c,0.0,1.0), 1.0);
    }`,
};

export function makeLook(renderer, scene, camera, W, H) {
  const comp = new EffectComposer(renderer); comp.setSize(W, H); comp.setPixelRatio(1);
  comp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.55, 0.65, 0.82); comp.addPass(bloom);
  comp.addPass(new OutputPass());
  const grade = new ShaderPass(GRADE); grade.uniforms.res.value.set(W, H); comp.addPass(grade);
  return { comp, bloom, grade, render(t, opt = {}) { grade.uniforms.time.value = t; grade.uniforms.dream.value = opt.dream || 0; grade.uniforms.flash.value = opt.flash || 0; grade.uniforms.highTint.value.set(opt.highTint || '#ffb36b'); comp.render(); } };
}
