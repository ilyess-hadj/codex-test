// Toy-block Marseille street: pastel houses with shutters, palm trees, sea glimpse,
// Notre-Dame-de-la-Garde on its hill in the distance. All procedural.
import * as THREE from 'three';
import { rbox } from './blocky.js';

const mat = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function facadeTex(color, seed, floors, cols) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256 * floors / 2;
  const x = c.getContext('2d'); const W = c.width, H = c.height; const r = rng(seed);
  x.fillStyle = color; x.fillRect(0, 0, W, H);
  const shutters = ['#2f7d6d', '#3a6fb0', '#c2552d', '#6b8f3a'][Math.floor(r() * 4)];
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    const cw = W / cols, fh = H / floors;
    const wx = k * cw + cw * 0.3, wy = f * fh + fh * 0.22, ww = cw * 0.4, wh = fh * 0.5;
    if (f === floors - 1 && k === Math.floor(cols / 2)) { x.fillStyle = '#5a3a24'; x.fillRect(wx - 4, wy - 6, ww + 8, fh * 0.78); continue; } // door
    x.fillStyle = '#9fd0ea'; x.fillRect(wx, wy, ww, wh);
    x.fillStyle = shutters; x.fillRect(wx - ww * 0.45, wy, ww * 0.42, wh); x.fillRect(wx + ww * 1.03, wy, ww * 0.42, wh);
    x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(wx - 4, wy + wh, ww + 8, 5);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function buildStreet(scene) {
  // sky gradient
  const sky = document.createElement('canvas'); sky.width = 16; sky.height = 256;
  const sx = sky.getContext('2d'); const g = sx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#3d8fe0'); g.addColorStop(0.6, '#8cc8f2'); g.addColorStop(1, '#ffe7c4');
  sx.fillStyle = g; sx.fillRect(0, 0, 16, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  scene.fog = new THREE.Fog(0xcfe6f5, 90, 420);

  const root = new THREE.Group(); scene.add(root);
  // road + sidewalks
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 400).rotateX(-Math.PI / 2), mat('#5d6470', 0.95)); road.receiveShadow = true; root.add(road);
  for (let z = -190; z < 200; z += 8) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 3.2).rotateX(-Math.PI / 2), mat('#f4f1e6')); l.position.set(0, 0.01, z); root.add(l); }
  for (const s of [-1, 1]) {
    const sw = new THREE.Mesh(rbox(7, 0.3, 400, 0.05), mat('#e6d6b8', 0.9)); sw.position.set(s * 10.5, 0.15, 0); sw.receiveShadow = true; root.add(sw);
  }
  // houses on both sides
  const cols = ['#f4c9a8', '#f7e3a1', '#e9a98c', '#cfe3c4', '#f6d4d8', '#f2e8d5', '#e8c27a'];
  const r = rng(7);
  for (const s of [-1, 1]) {
    let z = -120;
    while (z < 40) {
      const w = 8 + Math.floor(r() * 5), floors = 2 + Math.floor(r() * 3), h = floors * 3.4, d = 8;
      const col = cols[Math.floor(r() * cols.length)];
      const tex = facadeTex(col, Math.floor(r() * 1000), floors, Math.max(2, Math.round(w / 3.4)));
      const m = [mat(col), mat(col), mat('#c9704a'), mat(col), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), mat(col)];
      const hb = new THREE.Mesh(rbox(w, h, d, 0.15), m);
      hb.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      hb.position.set(s * (14 + d / 2), h / 2, z + w / 2);
      hb.castShadow = hb.receiveShadow = true; root.add(hb);
      // terracotta roof slab
      const roof = new THREE.Mesh(rbox(d + 0.6, 0.5, w + 0.4, 0.1), mat('#c45a32', 0.7)); roof.position.set(s * (14 + d / 2), h + 0.25, z + w / 2); roof.castShadow = true; root.add(roof);
      z += w + 0.3;
    }
  }
  // palm trees
  const palm = (x, z, hgt) => {
    const p = new THREE.Group();
    for (let k = 0; k < 7; k++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.32 - k * 0.02, 0.36 - k * 0.02, hgt / 7, 10), mat('#8a6a43')); seg.position.set(Math.sin(k * 0.3) * 0.3, hgt / 14 + k * hgt / 7, 0); p.add(seg); }
    for (let k = 0; k < 7; k++) { const leaf = new THREE.Mesh(rbox(0.5, 0.12, 3.6, 0.05), mat('#3c9a4a', 0.7)); leaf.position.set(0.3, hgt + 0.1, 0); leaf.rotation.set(0.45, (k / 7) * Math.PI * 2, 0); leaf.translateZ(1.5); p.add(leaf); }
    p.position.set(x, 0.3, z); p.traverse((o) => { if (o.isMesh) o.castShadow = true; }); root.add(p);
  };
  for (const z of [-60, -30, 0, 26]) { palm(-8.6, z, 7.5); palm(8.6, z + 14, 7); }
  // sea strip + the hill with Notre-Dame-de-la-Garde at the end of the street
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 60).rotateX(-Math.PI / 2), mat('#2e86c8', 0.3)); sea.position.set(0, -0.2, -170); root.add(sea);
  const hill = new THREE.Mesh(rbox(70, 26, 40, 3), mat('#6f9a4c', 0.95)); hill.position.set(-6, 8, -150); root.add(hill);
  const ndg = new THREE.Group();
  const stone = mat('#e9e1d0', 0.8), stripe = mat('#8f7f6a', 0.8), gold = mat('#e8b923', 0.25, { metalness: 0.9, emissive: '#5a4300', emissiveIntensity: 0.4 });
  const nave = new THREE.Mesh(rbox(10, 6, 16, 0.3), stone); nave.position.y = 3; ndg.add(nave);
  for (let k = 0; k < 4; k++) { const band = new THREE.Mesh(rbox(10.1, 0.35, 16.1, 0.05), stripe); band.position.y = 1.2 + k * 1.4; ndg.add(band); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), stone); dome.position.set(0, 6, -3); ndg.add(dome);
  const tower = new THREE.Mesh(rbox(5, 9, 5, 0.2), stone); tower.position.set(0, 10.5, 6); ndg.add(tower);
  for (let k = 0; k < 5; k++) { const band = new THREE.Mesh(rbox(5.1, 0.45, 5.1, 0.04), stripe); band.position.set(0, 7 + k * 1.7, 6); ndg.add(band); }
  const belfry = new THREE.Mesh(rbox(3.6, 3, 3.6, 0.2), stone); belfry.position.set(0, 16.5, 6); ndg.add(belfry);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 2.2, 12), stone); plinth.position.set(0, 19.1, 6); ndg.add(plinth);
  const statue = new THREE.Group();
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.4, 5.2, 10), gold); robe.position.y = 2.6; statue.add(robe);
  const sh = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), gold); sh.position.y = 5.6; statue.add(sh);
  statue.position.set(0, 20.2, 6); ndg.add(statue);
  ndg.position.set(-6, 21, -150); ndg.rotation.y = 0.5; ndg.scale.setScalar(1.2);
  ndg.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  root.add(ndg);
  // a café table + chairs for the trio
  const table = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.12, 32), mat('#f2f2f2', 0.4)); top.position.y = 2.1; table.add(top);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.1, 12), mat('#444', 0.4)); leg.position.y = 1.05; table.add(leg);
  table.position.set(-8.2, 0.3, 4); table.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  root.add(table);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.42, 16), new THREE.MeshStandardMaterial({ color: '#c86a1a', roughness: 0.1, transparent: true, opacity: 0.85 }));
  glass.position.set(-7.8, 2.4, 4.2); root.add(glass);
  return { root, ndg, table, glass };
}
