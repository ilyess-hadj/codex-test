import * as THREE from '../node_modules/three/build/three.module.js';
import {
  drawMainPage, drawOtherPage, OTHER_COUNT, drawHighlight, unionRect, drawCircle, circlePoint,
  drawCard, drawFolder, drawDesk, STAMP_POS, rng, drawMontagePage, MONTAGE_COUNT,
} from './pages.js';
import { drawOverlay } from './overlay.js';

const W = 1080, H = 1920;
const EV = await (await fetch('./events.json')).json();

// ---------------- helpers ----------------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));

// ---------------- renderer & targets ----------------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);

const depthTex = new THREE.DepthTexture(W, H);
depthTex.type = THREE.UnsignedIntType;
const sceneRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthTexture: depthTex });
const accumRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
const dofRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });

const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsGeo = new THREE.PlaneGeometry(2, 2);
const vtx = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`;
function fsPass(frag, uniforms, extra = {}) {
  const m = new THREE.ShaderMaterial({ vertexShader: vtx, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra });
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(fsGeo, m));
  return { m, s };
}
const accPass = fsPass(
  `uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t,vUv).rgb*w, w); }`,
  { t: { value: null }, w: { value: 1 } },
  { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true },
);
const dofPass = fsPass(
  `uniform sampler2D tCol; uniform sampler2D tDep; uniform float near; uniform float far; uniform float focus; uniform float aperture; uniform float maxBlur; uniform vec2 res;
   varying vec2 vUv;
   float lin(float d){ return near*far/(far - d*(far-near)); }
   float coc(vec2 uv){ float z = lin(texture2D(tDep,uv).x); return clamp(aperture*abs(z-focus)/max(z,0.001), 0., maxBlur); }
   void main(){
     float c0 = coc(vUv);
     vec3 acc = texture2D(tCol,vUv).rgb; float wsum = 1.;
     if (c0 > 0.6) {
       for (int i=0;i<36;i++){
         float fi = float(i)+0.5;
         float r = c0*sqrt(fi/36.);
         float a = fi*2.39996;
         vec2 uv = vUv + vec2(cos(a),sin(a))*r/res;
         float cs = coc(uv);
         float w = smoothstep(r-1.5, r+0.5, cs) + 0.15;
         acc += texture2D(tCol,uv).rgb*w; wsum += w;
       }
     }
     gl_FragColor = vec4(acc/wsum,1.);
   }`,
  { tCol: { value: accumRT.texture }, tDep: { value: depthTex }, near: { value: 0.5 }, far: { value: 2000 }, focus: { value: 30 }, aperture: { value: 0 }, maxBlur: { value: 22 }, res: { value: new THREE.Vector2(W, H) } },
);
const finalPass = fsPass(
  `uniform sampler2D t; uniform float exposure; uniform float frame; uniform float vig; uniform float fade; uniform vec2 res; uniform float warm; uniform float flash;
   varying vec2 vUv;
   vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
   float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
   void main(){
     vec2 d = vUv-0.5;
     float r2 = dot(d,d);
     vec2 off = d*r2*(0.012 + flash*0.09);
     vec3 c = vec3(texture2D(t,vUv+off).r, texture2D(t,vUv).g, texture2D(t,vUv-off).b);
     c *= exposure*(1.0 + flash*1.6);
     c += flash*0.025;
     c = aces(c);
     c = mix(c, c*vec3(1.04,1.0,0.93), warm);
     c = pow(c, vec3(1.0/2.2));
     c *= 1.0 - vig*smoothstep(0.08,0.55,r2*1.6);
     float g = hash(vUv*res + frame*17.13) - 0.5;
     c += g*0.035;
     c *= fade;
     gl_FragColor = vec4(c,1.);
   }`,
  { t: { value: dofRT.texture }, exposure: { value: 1 }, frame: { value: 0 }, vig: { value: 0.45 }, fade: { value: 1 }, res: { value: new THREE.Vector2(W, H) }, warm: { value: 0.6 }, flash: { value: 0 } },
);

// ---------------- scene ----------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120b07);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.5, 2000);

const hemi = new THREE.HemisphereLight(0xfff1dc, 0x2a1a10, 1.0);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe6c4, 2.2);
key.position.set(-60, 120, 40);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 400 });
key.shadow.bias = -0.0004;
key.shadow.radius = 4;
scene.add(key, key.target);
const lamp = new THREE.SpotLight(0xffd29a, 0, 0, 0.42, 0.75, 0);
lamp.castShadow = true;
lamp.shadow.mapSize.set(1024, 1024);
lamp.shadow.bias = -0.0005;
scene.add(lamp, lamp.target);

const texOf = (canvas) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};

// desk
const deskTex = texOf(drawDesk(2048, 2048));
deskTex.wrapS = deskTex.wrapT = THREE.RepeatWrapping;
deskTex.repeat.set(4.67, 4.67);
const desk = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: deskTex, roughness: 0.55, metalness: 0 }));
desk.position.x = 150;
desk.receiveShadow = true;
scene.add(desk);

// paper sheet with bendable geometry
const PW = 40, PH = 56;
function makeSheet(tex) {
  const g = new THREE.PlaneGeometry(PW, PH, 16, 22).rotateX(-Math.PI / 2);
  g.userData.base = g.attributes.position.array.slice();
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
function bendSheet(mesh, bend, flutter, ph) {
  const g = mesh.geometry, b = g.userData.base, p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    const x = b[i] / (PW / 2), z = b[i + 2] / (PH / 2);
    p[i + 1] = bend * (x * x * 2.2 + z * z * 1.4) + flutter * Math.sin(x * 2.4 + ph) * (0.5 + 0.5 * z) * 2.0
      + 0.18 * Math.max(0, x * z) * Math.max(0, x * z); // permanent small corner curl
  }
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
}

// main page
const MAIN_W = 2048, MAIN_H = Math.round(2048 * PH / PW);
const main = drawMainPage(MAIN_W, MAIN_H);
const mainComp = document.createElement('canvas');
mainComp.width = MAIN_W; mainComp.height = MAIN_H;
const mainTex = texOf(mainComp);
const mainSheet = makeSheet(mainTex);
mainSheet.position.set(0, 0.25, 0);
scene.add(mainSheet);
bendSheet(mainSheet, 0, 0, 0);
const px2w = (x, y) => new THREE.Vector3(-PW / 2 + (x / MAIN_W) * PW, 0.3, -PH / 2 + (y / MAIN_H) * PH);
const T1 = unionRect(main.rects.target), T2 = unionRect(main.rects.target2);
const tgt = px2w(T1.x + T1.w / 2, T1.y + T1.h / 2);
const tgt2 = px2w(T2.x + T2.w / 2, T2.y + T2.h / 2);
const lhw = (tgt2.z - tgt.z) / 3; // headline line height in world units
const wordAt = (k) => { const u = unionRect(main.rects[k]); const c = px2w(u.x + u.w / 2, u.y + u.h / 2); c.y = 0.3; c.w = (u.w / MAIN_W) * PW; return c; };
const ATT = wordAt('attrib'); const ATT_L = px2w(unionRect(main.rects.attrib).x, unionRect(main.rects.attrib).y); const ATT_R = px2w(unionRect(main.rects.attrib).x + unionRect(main.rects.attrib).w, unionRect(main.rects.attrib).y);
const W_QUO = wordAt('quo'), W_MAL = wordAt('mal'), W_NOM = wordAt('nommer'), W_L3 = wordAt('l3'), W_L4 = wordAt('l4'), W_END = wordAt('quoEnd');

// other pages
const OW = 1024, OH = Math.round(1024 * PH / PW);
const others = [];
const LAND = EV.pages; // landing times
const FINAL = [
  [-42, -14, 0.22], [43, -26, -0.17], [-40, 40, -0.3], [44, 34, 0.27], [-3, -66, 0.09], [6, 70, -0.12],
];
for (let i = 0; i < OTHER_COUNT; i++) {
  const d = drawOtherPage(i, OW, OH);
  const comp = document.createElement('canvas');
  comp.width = OW; comp.height = OH;
  const tex = texOf(comp);
  const mesh = makeSheet(tex);
  const r = rng(100 + i);
  others.push({ ...d, comp, tex, mesh, final: FINAL[i], t: LAND[i], drift: [(r() - 0.5) * 30, (r() - 0.5) * 24], spin: (r() - 0.5) * 2.4, lastP: -1 });
  scene.add(mesh);
}

// ---------------- montage set (x < -250): ten more pages, same sentence, every format ----------------
const montage = [];
for (let i = 0; i < MONTAGE_COUNT; i++) {
  const d = drawMontagePage(i, OW, OH);
  const comp = document.createElement('canvas');
  comp.width = OW; comp.height = OH;
  comp.getContext('2d').drawImage(d.canvas, 0, 0);
  const tex = texOf(comp);
  const mesh = makeSheet(tex);
  const r = rng(300 + i);
  const yaw = (r() - 0.5) * 0.3;
  mesh.position.set(-260 - (i % 5) * 58, 0.3, Math.floor(i / 5) * 78 - 39);
  mesh.rotation.set(0, yaw, 0);
  scene.add(mesh);
  bendSheet(mesh, 0.35, 0, 0);
  // target centre in world space (page is yawed)
  const R = unionRect(d.rects.target);
  const lx = -PW / 2 + ((R.x + R.w / 2) / OW) * PW, lz = -PH / 2 + ((R.y + R.h / 2) / OH) * PH;
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  const world = V0(mesh.position.x + lx * c + lz * sn, 0.3, mesh.position.z - lx * sn + lz * c);
  montage.push({ ...d, comp, tex, mesh, yaw, world, tw: (R.w / OW) * PW, lastP: -1 });
}
function V0(x, y, z) { return new THREE.Vector3(x, y, z); }
const MCUTS = EV.montage, MEND = EV.montageEnd;
const montageCut = (t) => { for (let k = MCUTS.length - 1; k >= 0; k--) if (t >= MCUTS[k]) return k; return -1; };
function updateMontage(t) {
  const k = (t >= MCUTS[0] && t < MEND) ? montageCut(t) : -1;
  montage.forEach((m, i) => {
    const a = MCUTS[i], b = i + 1 < MCUTS.length ? MCUTS[i + 1] : MEND;
    const hp = smooth(prog(t, a + 0.03, a + Math.min(0.24, (b - a) * 0.7)));
    if (hp !== m.lastP) {
      m.lastP = hp;
      const ctx = m.comp.getContext('2d');
      ctx.drawImage(m.canvas, 0, 0);
      drawHighlight(ctx, m.rects.target, hp, 50 + i, 1);
      m.tex.needsUpdate = true;
    }
  });
  return k;
}
// per-cut framing: distance factor, elevation, azimuth, roll, push-in
const MSHOT = [
  [1.15, 1.05, -0.25, 0.12, 0.22], [1.0, 0.8, 0.35, -0.18, 0.2], [0.95, 1.35, 0.0, 0.42, 0.28], [1.1, 0.9, -0.4, 0.08, 0.2], [0.9, 0.62, 0.3, -0.24, 0.15],
  [1.0, 1.2, 0.2, -0.34, 0.3], [1.0, 1.0, -0.2, 0.2, 0.3], [1.2, 1.45, 0.0, 0.0, 0.35], [0.9, 0.85, 0.4, 0.15, 0.3], [0.85, 1.2, -0.3, -0.3, 0.4],
];
function montageCam(t) {
  const k = montageCut(t);
  const m = montage[k];
  const a = MCUTS[k], b = k + 1 < MCUTS.length ? MCUTS[k + 1] : MEND;
  const [df, el, az, roll, push] = MSHOT[k];
  const u = (b - a) < 0.2 ? prog(t, a, b) : expoOutM(prog(t, a, b));
  const d = Math.max(16, m.tw * 2.5) * df * (1 + push * 0.6 - push * u);
  const azw = az - m.yaw;
  const p = m.world.clone().add(V0(Math.sin(azw) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(azw) * Math.cos(el) * d));
  const l = m.world.clone();
  // drift sideways a touch so even the 1/8-note cuts move
  p.x += (k % 2 ? 1 : -1) * u * 1.5;
  return { p, l, fov: 46, ap: el < 1.0 ? 30 : 16, roll: roll + (k % 2 ? 1 : -1) * u * 0.05, focus: p.distanceTo(l) };
}
function expoOutM(u) { return u >= 1 ? 1 : 1 - Math.pow(2, -8 * u); }

// props: mug + pencil for parallax
const mug = new THREE.Group();
const mugMat = new THREE.MeshStandardMaterial({ color: 0xe9e2d4, roughness: 0.35 });
const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.9, 9.5, 48, 1, true), mugMat);
mugBody.position.y = 4.75;
const mugBottom = new THREE.Mesh(new THREE.CircleGeometry(3.9, 48).rotateX(-Math.PI / 2), mugMat);
mugBottom.position.y = 0.4;
const coffee = new THREE.Mesh(new THREE.CircleGeometry(3.95, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1b0d05, roughness: 0.15 }));
coffee.position.y = 8.2;
const handle = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.55, 16, 32, Math.PI * 1.3), mugMat);
handle.position.set(4.6, 5, 0); handle.rotation.z = -Math.PI * 0.65;
mug.add(mugBody, mugBottom, coffee, handle);
mug.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
mug.position.set(30, 0, 8);
scene.add(mug);

// magnifier
const LENS_R = 5.2;
const lensCanvas = document.createElement('canvas');
lensCanvas.width = lensCanvas.height = 640;
const lensTex = texOf(lensCanvas);
const lens = new THREE.Group();
const glass = new THREE.Mesh(new THREE.CircleGeometry(LENS_R, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: lensTex, transparent: true }));
const brass = new THREE.MeshStandardMaterial({ color: 0xc8963c, metalness: 1, roughness: 0.28 });
const rim = new THREE.Mesh(new THREE.TorusGeometry(LENS_R, 0.42, 20, 96).rotateX(Math.PI / 2), brass);
const wood = new THREE.MeshStandardMaterial({ color: 0x2a140a, roughness: 0.45 });
const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 11, 24).rotateZ(Math.PI / 2), wood);
stick.position.set(LENS_R + 6.4, 0, 0);
const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.4, 24).rotateZ(Math.PI / 2), brass);
ferrule.position.set(LENS_R + 0.9, 0, 0);
lens.add(glass, rim, stick, ferrule);
rim.castShadow = stick.castShadow = ferrule.castShadow = true;
scene.add(lens);

// red pen
const pen = new THREE.Group();
const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 13, 24), new THREE.MeshStandardMaterial({ color: 0xc0121b, roughness: 0.3 }));
penBody.position.y = 7.6;
const penTip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.2, 24), new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 0.8, roughness: 0.3 }));
penTip.rotation.x = Math.PI; penTip.position.y = 0.6;
const penCap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 3, 24), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4 }));
penCap.position.y = 13.2;
pen.add(penBody, penTip, penCap);
pen.traverse((o) => (o.castShadow = true));
scene.add(pen);

// dust in lamp light
const dustN = 500;
const dustGeo = new THREE.BufferGeometry();
const dustBase = new Float32Array(dustN * 4);
{ const r = rng(55); for (let i = 0; i < dustN; i++) { dustBase[i * 4] = (r() - 0.5) * 50; dustBase[i * 4 + 1] = r() * 34 + 1; dustBase[i * 4 + 2] = (r() - 0.5) * 40; dustBase[i * 4 + 3] = r() * 100; } }
dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dustN * 3), 3));
const dustSprite = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,210,1)'); g.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const dustMat = new THREE.PointsMaterial({ size: 0.35, map: dustSprite, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, color: 0xffe2b0 });
const dust = new THREE.Points(dustGeo, dustMat);
scene.add(dust);

// ---------------- verdict set (far away, x = 300) ----------------
const VX = 300;
const folder = new THREE.Mesh(new THREE.PlaneGeometry(46, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texOf(drawFolder(1024, 1336)), roughness: 0.85 }));
folder.position.set(VX, 0.15, -1);
folder.rotation.y = 0.04;
folder.receiveShadow = true;
scene.add(folder);
const CW = 36, CH = 48;
const CARD_W = 1024, CARD_H = Math.round(1024 * CH / CW);
const cardCanvas = document.createElement('canvas');
const cardTex = texOf(cardCanvas);
const card = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.9 }));
card.position.set(VX, 0.35, 0);
card.castShadow = card.receiveShadow = true;
scene.add(card);
let cardKey = '';
const stampPos = new THREE.Vector3(VX + (STAMP_POS.u - 0.5) * CW, 0.4, (STAMP_POS.v - 0.5) * CH);
const stamp = new THREE.Group();
const rubberW = (760 / 1024) * CW + 1.2, rubberD = (230 / 1024) * CW + 1.2;
const stBase = new THREE.Mesh(new THREE.BoxGeometry(rubberW, 1.6, rubberD), new THREE.MeshStandardMaterial({ color: 0x5a2a14, roughness: 0.5 }));
stBase.position.y = 1.5;
const stRub = new THREE.Mesh(new THREE.BoxGeometry(rubberW - 0.6, 0.7, rubberD - 0.6), new THREE.MeshStandardMaterial({ color: 0x8e0f14, roughness: 0.8 }));
stRub.position.y = 0.35;
const stNeck = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 5, 32), new THREE.MeshStandardMaterial({ color: 0x3a1a0c, roughness: 0.35 }));
stNeck.position.y = 4.8;
const stKnob = new THREE.Mesh(new THREE.SphereGeometry(3.1, 32, 24), new THREE.MeshStandardMaterial({ color: 0x2a1208, roughness: 0.3 }));
stKnob.position.y = 9.4;
stamp.add(stBase, stRub, stNeck, stKnob);
stamp.traverse((o) => (o.castShadow = true));
stamp.rotation.y = -STAMP_POS.rot;
scene.add(stamp);

// ---------------- camera keys ----------------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const KEYS_A = [
  { t: 3.1, p: V(-1.5, 54, tgt.z + 50), l: V(-1, 0, tgt.z + lhw * 1.1), fov: 50, ap: 14, roll: -0.02 },
  { t: 5.0, p: V(-14, 86, 66), l: V(0, 0, 4), fov: 50, ap: 10, roll: -0.05 },
  { t: 6.7, p: V(-26, 104, 54), l: V(-2, 0, -2), fov: 50, ap: 9, roll: -0.08 },
  { t: 7.7, p: V(ATT.x + 4, 34, ATT.z + 24), l: V(ATT.x, 0, ATT.z - 1), fov: 48, ap: 24, roll: -0.04 },
  { t: 8.85, p: V(ATT.x - 2, 20, ATT.z + 14), l: V(ATT.x - 1, 0, ATT.z - 0.5), fov: 46, ap: 34, roll: 0.03 },
  { t: 9.35, p: V(-1, 38, tgt.z + 27), l: V(tgt.x, 0, tgt.z + 0.5), fov: 46, ap: 24, roll: 0.03 },
  { t: 10.3, p: V(0, 42, tgt.z + 29), l: V(tgt.x, 0, tgt.z + 0.5), fov: 46, ap: 22, roll: 0.06 },
  { t: 11.6, p: V(1, 30, tgt.z + 14), l: V(0, 0, tgt.z + 3), fov: 48, ap: 60, roll: -0.05, focus: 9 },
  { t: 13.0, p: V(0, 40, tgt.z + 10), l: V(0, 0, tgt.z + 4), fov: 48, ap: 70, roll: -0.1, focus: 8 },
];
const KEYS_B = [
  { t: 14.0, p: V(VX + 10, 50, 44), l: V(VX + 1, 0, 0), fov: 50, ap: 12, roll: 0.04 },
  { t: 16.0, p: V(VX + 3, 64, 31), l: V(VX, 0, -1.5), fov: 50, ap: 10, roll: 0.0 },
  { t: 19.0, p: V(VX - 3, 68, 26), l: V(VX - 0.5, 0, -2.5), fov: 50, ap: 10, roll: -0.03 },
];

// Hermite through keys with finite-difference tangents (non-zero velocity at keys)
function sampleKeys(keys, t, field) {
  const n = keys.length;
  if (t <= keys[0].t) return keys[0][field];
  if (t >= keys[n - 1].t) return keys[n - 1][field];
  let i = 0;
  while (keys[i + 1].t < t) i++;
  const k0 = keys[i], k1 = keys[i + 1];
  const dt = k1.t - k0.t;
  const u = (t - k0.t) / dt;
  const tan = (j) => {
    const a = keys[Math.max(0, j - 1)], b = keys[Math.min(n - 1, j + 1)];
    const isV = a[field] instanceof THREE.Vector3;
    const span = b.t - a.t || 1;
    return isV ? b[field].clone().sub(a[field]).multiplyScalar(dt / span) : ((b[field] - a[field]) * dt) / span;
  };
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const m0 = tan(i), m1 = tan(i + 1);
  if (k0[field] instanceof THREE.Vector3) {
    return k0[field].clone().multiplyScalar(h00).add(m0.multiplyScalar(h10)).add(k1[field].clone().multiplyScalar(h01)).add(m1.multiplyScalar(h11));
  }
  return k0[field] * h00 + m0 * h10 + k1[field] * h01 + m1 * h11;
}
// smooth value noise for handheld feel
function noise1(x, seed) { const i = Math.floor(x), f = x - i; const h = (n) => { const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); }; return lerp(h(i), h(i + 1), smooth(f)) * 2 - 1; }

// ---------------- hook (0 → 3.1 s): five hard-cut shots on the 120 BPM grid ----------------
const expoOut = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -9 * u));
const A = (v, x, y, z) => v.clone().add(V(x, y, z));
const HOOK_END = KEYS_A[0].t; // 3.1
const HOOK = [
  // S1 macro « MAL — violent push-in that crawls (speed ramp)
  { t0: 0.0, t1: 0.5, ease: expoOut,
    a: { p: A(W_QUO, -2.2, 9.5, 9.0), l: A(W_QUO, 1.6, 0, -0.2), fov: 44, ap: 46, roll: 0.16 },
    b: { p: A(W_QUO, 0.4, 4.6, 4.4), l: A(W_QUO, 2.4, 0, -0.3), fov: 40, ap: 52, roll: 0.1 } },
  // S2 low dutch track along NOMMER, rack focus, light sweep
  { t0: 0.5, t1: 1.0, ease: (u) => u * (1.25 - 0.25 * u),
    a: { p: A(W_NOM, -W_NOM.w * 0.45, 6.5, 10.5), l: A(W_NOM, -W_NOM.w * 0.05, 0, -0.4), fov: 44, ap: 44, roll: -0.22, fk: 0.6 },
    b: { p: A(W_NOM, W_NOM.w * 0.05, 6.0, 10.0), l: A(W_NOM, W_NOM.w * 0.45, 0, -0.4), fov: 42, ap: 44, roll: -0.26, fk: 1.0 } },
  // S3 overhead diagonal punch on LES CHOSES (highlighter swipe)
  { t0: 1.0, t1: 1.5, ease: expoOut,
    a: { p: A(tgt, 0.5, 40, 1.5), l: A(tgt, 0, 0, 0), fov: 46, ap: 16, roll: -0.5 },
    b: { p: A(tgt, 0.2, 27, 0.6), l: A(tgt, 0, 0, 0), fov: 46, ap: 22, roll: -0.42 } },
  // S4 low drift up the page on C'EST AJOUTER / AU MALHEUR, then whip pan right
  { t0: 1.5, t1: 2.0, ease: (u) => u,
    a: { p: A(W_L4, -6, 7, 15), l: A(W_L3, -2, 0, 0), fov: 48, ap: 34, roll: 0.12 },
    b: { p: A(W_L4, -4.5, 7, 14), l: A(W_L3, 0, 0, 0), fov: 48, ap: 34, roll: 0.1 },
    whip: { t0: 1.76, dl: V(46, 0, 18), roll: 0.35 } },
  // S5 slam on DU MONDE » then crash zoom out to the whole page
  { t0: 2.0, t1: HOOK_END, crash: true,
    a: { p: A(tgt2.clone().lerp(W_END, 0.72), 0, 21, 12), l: A(tgt2.clone().lerp(W_END, 0.72), 0, 0, 0.2), fov: 42, ap: 26, roll: 0.3 },
    b: { p: KEYS_A[0].p, l: KEYS_A[0].l, fov: KEYS_A[0].fov, ap: KEYS_A[0].ap, roll: KEYS_A[0].roll } },
];
const HOOK_CUTS = [[0.0, 1.0], [0.5, 0.35], [1.0, 0.55], [1.5, 0.3], [2.0, 0.6]];
function hookCam(t) {
  const s = HOOK.find((h) => t >= h.t0 && t < h.t1) || HOOK[HOOK.length - 1];
  const u = prog(t, s.t0, s.t1);
  let p, l, fov, ap, roll, fk;
  if (s.crash) {
    // hold the slam 0.1 s, then pull out hard and hand over at KEYS_A velocity
    const hold = 0.1, d = s.t1 - s.t0 - hold;
    const v = clamp((t - s.t0 - hold) / d);
    const vEnd = KEYS_A[1].p.clone().sub(KEYS_A[0].p).multiplyScalar(d / (KEYS_A[1].t - KEYS_A[0].t));
    const P0 = s.a.p, P1 = s.b.p, m0 = P1.clone().sub(P0).multiplyScalar(2.6);
    const h00 = 2 * v ** 3 - 3 * v ** 2 + 1, h10 = v ** 3 - 2 * v ** 2 + v, h01 = -2 * v ** 3 + 3 * v ** 2, h11 = v ** 3 - v ** 2;
    p = P0.clone().multiplyScalar(h00).add(m0.multiplyScalar(h10)).add(P1.clone().multiplyScalar(h01)).add(vEnd.multiplyScalar(h11));
    const w = expoOut(v);
    l = s.a.l.clone().lerp(s.b.l, smooth(Math.min(1, v * 1.4)));
    fov = lerp(s.a.fov, s.b.fov, w); ap = lerp(s.a.ap, s.b.ap, w); roll = lerp(s.a.roll, s.b.roll, w);
  } else {
    const e = s.ease(u);
    p = s.a.p.clone().lerp(s.b.p, e); l = s.a.l.clone().lerp(s.b.l, e);
    fov = lerp(s.a.fov, s.b.fov, e); ap = lerp(s.a.ap, s.b.ap, e); roll = lerp(s.a.roll, s.b.roll, e);
    if (s.a.fk !== undefined) fk = lerp(s.a.fk, s.b.fk, smooth(prog(t, s.t0 + 0.05, s.t0 + 0.32)));
    if (s.whip && t > s.whip.t0) {
      const w = easeIn(prog(t, s.whip.t0, s.t1));
      l.add(s.whip.dl.clone().multiplyScalar(w));
      roll += s.whip.roll * w;
    }
  }
  let focus = p.distanceTo(l) * (fk ?? 1);
  // impact kick on each cut
  for (const [c, amp] of HOOK_CUTS) {
    if (t >= c && t < c + 0.3) {
      const k = Math.exp(-(t - c) * 16) * amp * 0.5;
      p.x += Math.sin((t - c) * 90) * k; p.z += Math.cos((t - c) * 75) * k * 0.7; roll += Math.sin((t - c) * 80) * k * 0.02;
    }
  }
  return { p, l, fov, ap, roll, focus };
}
// flash on hook cuts (and the verdict / stamp hits)
function flashAt(t) {
  let f = 0;
  for (const [c, amp] of [...HOOK_CUTS, ...MCUTS.slice(1).map((m) => [m, 0.22]), [MEND, 0.6], [EV.question, 0.5], [EV.verdict, 0.6], [EV.stamp, 0.7]]) if (t >= c && t < c + 0.25) f += amp * Math.exp(-(t - c) * 26);
  return f;
}

function cameraAt(t) {
  if (t < HOOK_END) return hookCam(t);
  if (t >= MCUTS[0] && t < MEND) return montageCam(t);
  const keys = t < 13.0 ? KEYS_A : KEYS_B;
  const p = sampleKeys(keys, t, 'p');
  const l = sampleKeys(keys, t, 'l');
  const fov = sampleKeys(keys, t, 'fov');
  const ap = sampleKeys(keys, t, 'ap');
  let roll = sampleKeys(keys, t, 'roll');
  // focus: explicit override where defined, else distance to look target
  const fk = keys.filter((k) => k.focus !== undefined);
  let focus = p.distanceTo(l);
  if (t > 10.5 && t < 13.0) focus = lerp(focus, 9, smooth(prog(t, 10.6, 11.4)));
  // handheld
  const hh = 0.12;
  p.x += noise1(t * 0.9, 1) * hh * 2; p.y += noise1(t * 0.8, 2) * hh; p.z += noise1(t * 0.7, 3) * hh * 2;
  // impact shakes
  for (const [ti, amp] of [[EV.question, 0.55], [EV.stamp, 1.1]]) {
    if (t >= ti && t < ti + 0.6) {
      const k = Math.exp(-(t - ti) * 9) * amp;
      p.x += Math.sin((t - ti) * 70) * k; p.z += Math.cos((t - ti) * 55) * k * 0.8; roll += Math.sin((t - ti) * 60) * k * 0.01;
    }
  }
  return { p, l, fov, ap, roll, focus };
}

// ---------------- dynamic state ----------------
const highlightTimes = others.map((o) => [o.t + 0.2, o.t + 0.55]);
const MAIN_HL = [EV.mainHighlight, EV.mainHighlight + 0.42];
const HOOK_HL = EV.hookHighlight;
const CIRCLE = [EV.circle[0], EV.circle[1]];
let mainKey = '';

function updateMain(t) {
  const hh = prog(t, HOOK_HL[0], HOOK_HL[1]);
  const hp = smooth(prog(t, MAIN_HL[0], MAIN_HL[1]));
  const cp = prog(t, CIRCLE[0], CIRCLE[1]);
  const k = hh.toFixed(3) + '|' + hp.toFixed(3) + '|' + cp.toFixed(3);
  if (k === mainKey) return;
  mainKey = k;
  const ctx = mainComp.getContext('2d');
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(main.canvas, 0, 0);
  drawHighlight(ctx, main.rects.target, hh, 1, 2);
  drawHighlight(ctx, main.rects.target2, hp, 3, 2);
  drawCircle(ctx, { x: T1.x, y: T1.y, w: T1.w, h: T1.h }, smooth(cp), 2);
  mainTex.needsUpdate = true;
}

function updateOthers(t) {
  others.forEach((o, i) => {
    // texture
    const hp = smooth(prog(t, highlightTimes[i][0], highlightTimes[i][1]));
    if (hp !== o.lastP) {
      o.lastP = hp;
      const ctx = o.comp.getContext('2d');
      ctx.drawImage(o.canvas, 0, 0);
      drawHighlight(ctx, o.rects.target, hp, 10 + i, 1);
      o.tex.needsUpdate = true;
    }
    // fall physics (analytic)
    const FALL = 0.62;
    const [fx, fz, fyaw] = o.final;
    const baseY = 0.32 + i * 0.07;
    const m = o.mesh;
    if (t < o.t - FALL) { m.visible = false; return; }
    m.visible = true;
    if (t < o.t) {
      const u = (t - (o.t - FALL)) / FALL; // 0..1
      const fallH = 42;
      const y = baseY + fallH * (1 - u * u); // gravity-like acceleration
      const rem = 1 - u;
      m.position.set(fx + o.drift[0] * rem * rem + Math.sin(u * 7 + i) * 2.2 * rem, y, fz + o.drift[1] * rem * rem);
      m.rotation.set(Math.sin(u * 6.3 + i) * 0.35 * rem, fyaw + o.spin * rem * rem, Math.cos(u * 5.1 + i) * 0.3 * rem);
      bendSheet(m, 2.4 * rem + 0.6, 1.2 * rem, u * 9 + i);
    } else {
      const v = t - o.t;
      const slide = Math.exp(-v * 9) * (1 - Math.exp(-v * 40));
      m.position.set(fx - o.drift[0] * 0.035 * slide, baseY, fz - o.drift[1] * 0.035 * slide);
      m.rotation.set(0, fyaw - o.spin * 0.01 * slide, 0);
      const settle = Math.exp(-v * 7) * Math.cos(v * 26) * 0.7; // air cushion pushes out after contact
      bendSheet(m, Math.max(-0.15, settle * 0.6), 0, 0);
    }
  });
}

const tmpV = new THREE.Vector3();
function updateLensAndPen(t, cam) {
  // lens path
  const [l0, l1, l2, l3] = EV.lens; // enter start, arrive, leave start, gone
  if (t < l0 || t > l3) lens.visible = false;
  else {
    lens.visible = true;
    let x, z, y = 1.7;
    const ax0 = ATT_R.x - 2.6, ax1 = ATT_L.x + 2.8, az = ATT.z + 0.15;
    if (t < l1) { const u = easeOut(prog(t, l0, l1)); x = lerp(ax0 + 30, ax0, u); z = lerp(az + 14, az, u); y += (1 - u) * 6; }
    else if (t < l2) { const u = smooth(prog(t, l1, l2)); x = lerp(ax0, ax1, u); z = az + Math.sin(u * 4) * 0.25; }
    else { const u = easeIn(prog(t, l2, l3)); x = lerp(ax1, ax1 + 34, u); z = lerp(az, az + 18, u); y += u * 8; }
    lens.position.set(x, y, z);
    lens.rotation.set(0.12, -0.55, 0.06);
    // magnified view: where camera ray through lens center hits the page
    tmpV.copy(lens.position).sub(cam.position).normalize();
    const k = (0.3 - cam.position.y) / tmpV.y;
    const hit = cam.position.clone().add(tmpV.multiplyScalar(k));
    const cx = ((hit.x + PW / 2) / PW) * MAIN_W, cy = ((hit.z + PH / 2) / PH) * MAIN_H;
    const MAG = 1.75;
    const rpx = (LENS_R / PW) * MAIN_W / MAG;
    const ctx = lensCanvas.getContext('2d');
    const S = lensCanvas.width;
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(mainComp, cx - rpx, cy - rpx, rpx * 2, rpx * 2, 0, 0, S, S);
    // clean optical magnification: a slightly stronger zoom toward the rim (barrel feel) + thin colour fringe
    ctx.globalAlpha = 0.35;
    ctx.globalCompositeOperation = 'multiply';
    const r2 = rpx * 0.93;
    ctx.drawImage(mainComp, cx - r2, cy - r2, r2 * 2, r2 * 2, -S * 0.01, -S * 0.01, S * 1.02, S * 1.02);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const fr = ctx.createRadialGradient(S / 2, S / 2, S * 0.42, S / 2, S / 2, S / 2);
    fr.addColorStop(0, 'rgba(255,90,40,0)'); fr.addColorStop(0.8, 'rgba(255,90,40,0.10)'); fr.addColorStop(1, 'rgba(40,120,255,0.18)');
    ctx.fillStyle = fr; ctx.fillRect(0, 0, S, S);
    // match the dim lamp-lit room (the glass is unlit)
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgb(176,150,112)';
    ctx.fillRect(0, 0, S, S);
    ctx.globalCompositeOperation = 'source-over';
    // glass: edge darkening + highlight
    const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,10,0,0.45)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(S * 0.33, S * 0.27, S * 0.2, S * 0.06, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    lensTex.needsUpdate = true;
  }
  // pen draws the circle
  const [p0, p1] = CIRCLE;
  const pin = p0 - 0.35, pout = p1 + 0.55;
  if (t < pin || t > pout) pen.visible = false;
  else {
    pen.visible = true;
    const cp = smooth(prog(t, p0, p1));
    const pt = circlePoint({ x: T1.x, y: T1.y, w: T1.w, h: T1.h }, cp);
    const w = px2w(pt.x, pt.y);
    let lift = 0;
    if (t < p0) lift = easeOut(1 - prog(t, pin, p0)) * 18;
    if (t > p1) lift = easeIn(prog(t, p1, pout)) * 22;
    pen.position.set(w.x + lift * 0.8, 0.3 + lift, w.z + lift * 0.5);
    pen.rotation.set(-0.35, 0, -0.42);
  }
}

function hookLight(t) {
  // 0 → 2 s: dark room, one hard spot hunting the words; lights slam on at the 2.0 hit
  key.intensity = 0.35; hemi.intensity = 0.3; lamp.intensity = 7.5; lamp.angle = 0.3;
  dustMat.opacity = 0;
  if (t < 0.5) { lamp.position.copy(A(W_QUO, -14, 30, -10)); lamp.target.position.copy(A(W_QUO, 2, 0, 0)); }
  else if (t < 1.0) {
    const u = lerp(0.3, 1, smooth(prog(t, 0.5, 1.0)));
    lamp.position.copy(A(W_NOM, lerp(-34, 18, u), 30, -6));
    lamp.target.position.copy(A(W_NOM, lerp(-W_NOM.w * 1.0, W_NOM.w * 1.0, u), 0, 0));
    lamp.angle = 0.34;
  } else if (t < 1.5) { lamp.position.copy(A(tgt, -10, 40, -6)); lamp.target.position.copy(tgt); lamp.angle = 0.38; }
  else { lamp.position.copy(A(W_L3, -16, 30, 4)); lamp.target.position.copy(A(W_L3, 4, 0, 4)); lamp.angle = 0.45; }
}
function updateLights(t) {
  lamp.angle = 0.42;
  if (t < 2.0) return hookLight(t);
  const night = t >= EV.lamp && t < 13.0;
  const fadeK = night ? Math.max(0.06, 1 - prog(t, EV.lamp, EV.lamp + 0.09)) : 1;
  key.intensity = 3.0 * fadeK;
  hemi.intensity = 1.25 * (night ? Math.max(0.05, fadeK) : 1);
  lamp.intensity = night ? 3.6 * prog(t, EV.lamp + 0.03, EV.lamp + 0.08) : 0;
  lamp.position.set(tgt.x - 12, 46, tgt.z - 4);
  lamp.target.position.set(lerp(tgt.x, ATT.x, 0.45), 0, lerp(tgt.z, ATT.z, 0.45));
  lamp.angle = 0.5;
  // dust
  dustMat.opacity = night ? 0.55 * prog(t, EV.lamp + 0.1, EV.lamp + 0.8) : 0;
  if (night) {
    const a = dustGeo.attributes.position.array;
    for (let i = 0; i < dustN; i++) {
      const s = dustBase[i * 4 + 3];
      a[i * 3] = tgt.x + dustBase[i * 4] * 0.6 + Math.sin(t * 0.4 + s) * 0.8;
      a[i * 3 + 1] = dustBase[i * 4 + 1] + Math.sin(t * 0.3 + s * 2) * 0.6;
      a[i * 3 + 2] = tgt.z + dustBase[i * 4 + 2] * 0.5 + Math.cos(t * 0.35 + s) * 0.8;
    }
    dustGeo.attributes.position.needsUpdate = true;
  }
}

function updateVerdict(t) {
  const st = {
    canvas: cardCanvas,
    strike: smooth(prog(t, EV.strike[0], EV.strike[1])),
    typed: prog(t, EV.typed[0], EV.typed[1]),
    source: prog(t, EV.source[0], EV.source[1]),
    stamp: t >= EV.stamp ? 1 : 0,
  };
  const k = [st.strike, st.typed, st.source, st.stamp].map((v) => v.toFixed(3)).join('|');
  if (k !== cardKey) { cardKey = k; drawCard(CARD_W, CARD_H, st); cardTex.needsUpdate = true; }
  // stamp motion
  const s = EV.stamp;
  let y;
  if (t < s - 0.5) y = 80;
  else if (t < s) y = lerp(70, 0.35, easeIn(prog(t, s - 0.5, s)));
  else if (t < s + 0.14) y = 0.35 - 0.12 * Math.sin(prog(t, s, s + 0.14) * Math.PI);
  else y = lerp(0.35, 60, easeIn(prog(t, s + 0.14, s + 0.5)));
  const away = t > s + 0.14 ? easeIn(prog(t, s + 0.14, s + 0.5)) : 0;
  stamp.position.set(stampPos.x + away * 34, y, stampPos.z - away * 30);
  stamp.visible = t > s - 0.6 && t < s + 0.5;
  const sq = t >= s && t < s + 0.14 ? Math.sin(prog(t, s, s + 0.14) * Math.PI) * 0.12 : 0;
  stamp.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
}

function setScene(t) {
  updateMontage(t);
  updateMain(t);
  updateOthers(t);
  updateLights(t);
  updateVerdict(t);
  const c = cameraAt(t);
  camera.position.copy(c.p);
  camera.up.set(0, 1, 0);
  camera.lookAt(c.l);
  camera.rotateZ(c.roll);
  camera.fov = c.fov;
  camera.updateProjectionMatrix();
  updateLensAndPen(t, camera);
  return c;
}

// ---------------- frame render ----------------
const FPS = 60, SHUTTER = 0.5; // 180° shutter
let prevCam = null;
// never blur across a hard cut: keep shutter samples inside the shot that owns t
const HARD_CUTS = [0.5, 1.0, 1.5, 2.0, ...EV.montage, EV.montageEnd, 13.0, 14.0];
function inShot(t, ts) {
  for (const c of HARD_CUTS) { if (t >= c && ts < c) ts = c; else if (t < c && ts >= c) ts = c - 1e-4; }
  return ts;
}
function subSamplesFor(t) {
  // estimate on-screen speed from camera motion over one frame
  const a = cameraAt(inShot(t, t - 0.5 / FPS)), b = cameraAt(inShot(t, t + 0.5 / FPS));
  const dPos = a.p.distanceTo(b.p) / Math.max(5, a.p.distanceTo(a.l));
  const da = new THREE.Vector3().subVectors(a.l, a.p).normalize().angleTo(new THREE.Vector3().subVectors(b.l, b.p).normalize());
  const px = (dPos + da) * H / (2 * Math.tan((a.fov * Math.PI) / 360));
  let n = Math.ceil(px * SHUTTER / 2.0);
  const fastObj = others.some((o) => t > o.t - 0.65 && t < o.t + 0.05) || (t > EV.stamp - 0.55 && t < EV.stamp + 0.5) || (t > EV.lens[0] && t < EV.lens[3]) || (t > EV.circle[0] - 0.4 && t < EV.circle[1] + 0.6);
  if (fastObj) n = Math.max(n, 6);
  if (t < HOOK_END) return clamp(n, 4, 16);
  if (t >= MCUTS[0] && t < MEND) return clamp(n, 4, 12);
  return clamp(n, 3, 10);
}

// sub-pixel jitter offsets (Halton 2,3)
function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }

window.renderAt = function renderAt(t, frameIndex = 0) {
  const n = subSamplesFor(t);
  renderer.setRenderTarget(accumRT);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  let c;
  for (let k = 0; k < n; k++) {
    // center sample last so depth matches center time
    const order = k === n - 1 ? 0 : (k < (n - 1) / 2 ? -(k + 1) : k - Math.floor((n - 1) / 2) + 1);
    const ts = inShot(t, t + (order / n) * (SHUTTER / FPS));
    c = setScene(ts);
    const jx = k === n - 1 ? 0 : halton(k + 1, 2) - 0.5, jy = k === n - 1 ? 0 : halton(k + 1, 3) - 0.5;
    camera.setViewOffset(W, H, jx, jy, W, H);
    renderer.setRenderTarget(sceneRT);
    renderer.setClearColor(0x120b07, 1);
    renderer.clear();
    renderer.render(scene, camera);
    accPass.m.uniforms.t.value = sceneRT.texture;
    accPass.m.uniforms.w.value = 1 / n;
    renderer.setRenderTarget(accumRT);
    renderer.render(accPass.s, fsCam);
  }
  camera.clearViewOffset();
  // DOF
  Object.assign(dofPass.m.uniforms, {});
  dofPass.m.uniforms.focus.value = c.focus;
  dofPass.m.uniforms.aperture.value = c.ap;
  dofPass.m.uniforms.near.value = camera.near;
  dofPass.m.uniforms.far.value = camera.far;
  renderer.setRenderTarget(dofRT);
  renderer.render(dofPass.s, fsCam);
  // final grade
  const night = t >= EV.lamp && t < 13.0;
  const hookDark = t < 2.0;
  finalPass.m.uniforms.exposure.value = hookDark ? 1.35 : night ? 1.3 : 1.2;
  finalPass.m.uniforms.vig.value = hookDark ? 0.95 : night ? 0.85 : 0.5;
  finalPass.m.uniforms.flash.value = flashAt(t);
  finalPass.m.uniforms.frame.value = frameIndex;
  finalPass.m.uniforms.fade.value = (t >= 13.0 && t < 14.0 ? 0 : (t >= 14.0 && t < 14.12 ? smooth((t - 14) / 0.12) : 1));
  renderer.setRenderTarget(null);
  renderer.render(finalPass.s, fsCam);
  drawOverlay(document.getElementById('ov').getContext('2d'), t, W, H, EV);
  return n;
};

window.READY = true;
