// Nanna's living room, Marseille, at night: arched window on Notre-Dame-de-la-Garde, paper lantern, banquette, tea tray.
// + the 1944 flashback corner (built away from the salon, at x = 60).
import * as THREE from 'three';
import { M, TM, mesh, rbox } from './cast.js';
import { shaft, dust } from './look.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function nightView(x, W, H) {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1633'); g.addColorStop(0.55, '#1d3f6e'); g.addColorStop(0.8, '#3d6c8f'); g.addColorStop(1, '#1a2a3a');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = rng(4);
  for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; x.fillRect(r() * W, r() * H * 0.5, 2, 2); }
  x.fillStyle = '#fff6dc'; x.beginPath(); x.arc(W * 0.78, H * 0.16, 26, 0, Math.PI * 2); x.fill(); // moon
  // hill + basilica, lit gold
  x.fillStyle = '#0f1d2e'; x.beginPath(); x.moveTo(0, H * 0.78); x.quadraticCurveTo(W * 0.35, H * 0.5, W * 0.62, H * 0.6); x.quadraticCurveTo(W * 0.85, H * 0.68, W, H * 0.72); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  const bx = W * 0.4, by = H * 0.6;
  x.fillStyle = '#e8b055'; x.fillRect(bx - 60, by - 30, 120, 34); x.fillRect(bx - 16, by - 120, 32, 92);
  x.fillStyle = '#c98a3a'; for (let k = 0; k < 6; k++) x.fillRect(bx - 16, by - 112 + k * 15, 32, 5);
  x.fillStyle = '#ffd45a'; x.fillRect(bx - 6, by - 160, 12, 40); x.beginPath(); x.arc(bx, by - 164, 8, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#e8b055'; x.beginPath(); x.arc(bx + 34, by - 32, 22, Math.PI, 0); x.fill();
  // city lights
  for (let i = 0; i < 260; i++) { const px = r() * W, py = H * (0.68 + r() * 0.3); x.fillStyle = r() > 0.3 ? '#ffc46b' : '#9fd3ff'; x.fillRect(px, py, 3, 3); }
}
function rugTex(x, W, H) {
  x.fillStyle = '#7a1e22'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#e0b060'; x.lineWidth = 10; x.strokeRect(24, 24, W - 48, H - 48);
  x.strokeStyle = '#1f4a5c'; x.lineWidth = 16; x.strokeRect(56, 56, W - 112, H - 112);
  x.fillStyle = '#e0b060'; for (let k = 0; k < 5; k++) { const cx = W / 2, cy = H / 2, s = 160 - k * 30; x.globalAlpha = 0.25 + k * 0.15; x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx + s, cy); x.lineTo(cx, cy + s); x.lineTo(cx - s, cy); x.fill(); }
  x.globalAlpha = 1;
}
function cushion(x, W, H) { x.fillStyle = '#2b6f6a'; x.fillRect(0, 0, W, H); x.fillStyle = '#e0b060'; for (let i = 0; i < W; i += 32) { x.beginPath(); x.moveTo(i, H * 0.5); x.lineTo(i + 16, H * 0.3); x.lineTo(i + 32, H * 0.5); x.lineTo(i + 16, H * 0.7); x.fill(); } }
function wallTex(x, W, H) {
  x.fillStyle = '#c9805a'; x.fillRect(0, 0, W, H);
  const r = rng(12); for (let i = 0; i < 1600; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,220,180,0.06)' : 'rgba(80,30,10,0.06)'; x.fillRect(r() * W, r() * H, 6, 6); }
  x.fillStyle = '#2b6f6a'; x.fillRect(0, H * 0.82, W, H * 0.18); x.fillStyle = '#e0b060'; x.fillRect(0, H * 0.82, W, 8); // zellige-ish dado
  for (let i = 0; i < W; i += 40) { x.fillStyle = (i / 40) % 2 ? '#1f4a5c' : '#e8dcc4'; x.fillRect(i + 8, H * 0.86, 24, 24); }
}

export function buildSalon(scene) {
  const S = new THREE.Group(); scene.add(S);
  const wall = TM(wallTex, 1024, 512, 0.95);
  const floor = mesh(new THREE.PlaneGeometry(40, 30), M('#6b4a30', 0.9), 0, 0, 0, S); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const rug = mesh(new THREE.PlaneGeometry(9, 6), TM(rugTex, 512, 512, 0.95), 0, 0.01, 2.2, S); rug.rotation.x = -Math.PI / 2; rug.receiveShadow = true;
  // back wall with an arched window opening (built from blocks)
  const bw = 22, bh = 11, wz = -4.5, ww = 4.2, wh = 5.2, wy = 2.4;
  mesh(rbox((bw - ww) / 2, bh, 0.6, 0.05), wall, -(ww / 2 + (bw - ww) / 4), bh / 2, wz, S);
  mesh(rbox((bw - ww) / 2, bh, 0.6, 0.05), wall, (ww / 2 + (bw - ww) / 4), bh / 2, wz, S);
  mesh(rbox(ww, wy, 0.6, 0.05), wall, 0, wy / 2, wz, S);
  mesh(rbox(ww, bh - wy - wh, 0.6, 0.05), wall, 0, wy + wh + (bh - wy - wh) / 2, wz, S);
  const arch = mesh(new THREE.CylinderGeometry(ww / 2, ww / 2, 0.62, 32, 1, false, 0, Math.PI), M('#c9805a'), 0, wy + wh - 0.01, wz, S); arch.rotation.set(Math.PI / 2, 0, Math.PI / 2); arch.visible = false;
  // window frame + view
  const view = mesh(new THREE.PlaneGeometry(ww * 2.6, wh * 1.6), new THREE.MeshBasicMaterial({ map: TM(nightView, 1024, 768).map }), 0, wy + wh * 0.55, wz - 3, S); view.userData.keepPBR = true;
  const wood = M('#3a2418', 0.7);
  mesh(rbox(0.2, wh, 0.3, 0.04), wood, 0, wy + wh / 2, wz + 0.05, S); mesh(rbox(ww, 0.2, 0.3, 0.04), wood, 0, wy + wh * 0.55, wz + 0.05, S);
  mesh(rbox(ww + 0.6, 0.25, 0.7, 0.05), M('#e8dcc4'), 0, wy - 0.05, wz + 0.25, S); // sill
  // left wall
  const lw = mesh(rbox(0.6, bh, 16, 0.05), wall, -9, bh / 2, 3, S); void lw;
  // banquette along the back wall
  const bench = M('#5b2a2a', 0.85);
  mesh(rbox(9, 0.7, 1.6, 0.15), bench, 0, 0.35, wz + 1.2, S);
  mesh(rbox(9, 1.2, 0.5, 0.2), TM(cushion, 512, 128), 0, 1.25, wz + 0.6, S);
  for (let i = 0; i < 4; i++) { const c = mesh(rbox(1.0, 0.9, 0.3, 0.18), TM(cushion, 128, 128), -3.4 + i * 2.25, 1.15, wz + 0.95, S); c.rotation.z = (i % 2 ? 1 : -1) * 0.08; }
  // low table with a brass tray, teapot, glasses
  const brass = M('#c9973a', 0.35, { metalness: 0.7 });
  mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.1, 40), brass, 3.6, 0.85, 1.6, S);
  mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.8, 8), M('#3a2418'), 3.6, 0.4, 1.6, S);
  const pot = new THREE.Group(); pot.position.set(3.4, 0.9, 1.5); S.add(pot);
  const silver = M('#d9dde2', 0.25, { metalness: 0.9 });
  mesh(new THREE.SphereGeometry(0.3, 20, 14), silver, 0, 0.3, 0, pot).scale.y = 0.9;
  mesh(new THREE.ConeGeometry(0.16, 0.3, 16), silver, 0, 0.66, 0, pot);
  const sp = mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.5, 8), silver, 0.36, 0.42, 0, pot); sp.rotation.z = -0.9;
  for (let k = 0; k < 4; k++) { const a = k * 1.4 + 0.5; mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.24, 12), new THREE.MeshStandardMaterial({ color: '#d97a2a', roughness: 0.1, transparent: true, opacity: 0.85 }), 3.6 + Math.cos(a) * 0.75, 1.02, 1.6 + Math.sin(a) * 0.75, S); }
  // paper lantern (the practical key light), on a side stand at screen-left
  const lantern = mesh(new THREE.SphereGeometry(0.75, 24, 18), new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), -4.6, 4.3, -0.6, S); lantern.scale.y = 1.15; lantern.userData.keepPBR = true; lantern.userData.noOutline = true;
  for (let k = -2; k <= 2; k++) { const rib = mesh(new THREE.TorusGeometry(0.75 * Math.cos(k * 0.32), 0.012, 6, 40), M('#8a5a2a'), -4.6, 4.3 + Math.sin(k * 0.32) * 0.86, -0.6, S); rib.rotation.x = Math.PI / 2; }
  mesh(rbox(0.06, 3.4, 0.06, 0.02), wood, -4.6, 6.3, -0.6, S);
  const key = new THREE.SpotLight(0xffb366, 38, 26, 0.9, 0.75, 1.6); key.position.set(-4.4, 4.6, 0.4); key.target.position.set(0.5, 1.2, 1.5);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.radius = 5; S.add(key, key.target);
  const glow = new THREE.PointLight(0xffa850, 7, 9, 1.8); glow.position.set(-4.6, 4.3, 0.4); S.add(glow);
  // moonlight from the window: cool rim + shafts
  const moon = new THREE.DirectionalLight(0x6fa8ff, 2.2); moon.position.set(1.5, 8, -14); moon.target.position.set(0, 1, 2); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -4, near: 1, far: 40 }); S.add(moon, moon.target);
  S.add(new THREE.HemisphereLight(0x7aa0c8, 0x3a2014, 0.6));
  const fill = new THREE.DirectionalLight(0xffd2a8, 0.5); fill.position.set(3, 4, 14); fill.target.position.set(0, 2, 2); S.add(fill, fill.target); // soft face fill from camera side
  S.add(shaft(V(-0.8, wy + wh, wz), V(0.6, 0, 3.2), 1.4, 3.2, '#7fb4ff', 0.22));
  S.add(shaft(V(0.9, wy + wh * 0.6, wz), V(1.8, 0, 3.0), 0.9, 2.4, '#7fb4ff', 0.16));
  S.add(shaft(V(-4.6, 4.3, -0.6), V(-1.0, 0, 2.5), 0.6, 3.6, '#ffb366', 0.12));
  const motes = dust(V(-1.5, 3, 1.5), V(8, 5, 5), 300); S.add(motes);
  // a framed photo + plant for life
  mesh(rbox(1.1, 1.4, 0.08, 0.03), M('#3a2418'), 6.0, 4.6, wz + 0.35, S);
  mesh(new THREE.PlaneGeometry(0.85, 1.12), TM((x, W, H) => { x.fillStyle = '#d8c4a0'; x.fillRect(0, 0, W, H); x.fillStyle = '#6a5038'; x.beginPath(); x.arc(W / 2, H * 0.4, W * 0.22, 0, Math.PI * 2); x.fill(); x.fillRect(W * 0.25, H * 0.6, W * 0.5, H * 0.4); }, 128, 160), 6.0, 4.6, wz + 0.4, S);
  mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.9, 16), M('#b5562a'), 6.8, 0.45, 0.5, S);
  const leaf = M('#2f6b3a', 0.8); const r = rng(8);
  for (let i = 0; i < 14; i++) { const l = mesh(rbox(0.18, 1.4, 0.06, 0.05), leaf, 6.8 + (r() - 0.5) * 0.5, 1.5 + r() * 0.6, 0.5 + (r() - 0.5) * 0.5, S); l.rotation.set((r() - 0.5) * 1.2, r() * 3, (r() - 0.5) * 1.2); }
  return { group: S, motes, key };
}

// 1944 flashback: night newsroom corner — desk, typewriter, hanging bulb, a writer seen from behind (no face, no lines)
export function buildFlashback(scene) {
  const F = new THREE.Group(); F.position.x = 60; scene.add(F);
  const fl = mesh(new THREE.PlaneGeometry(30, 30), M('#4a3a2a', 0.9), 0, 0, 0, F); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
  mesh(rbox(20, 10, 0.5, 0.05), M('#5a4a3a', 0.95), 0, 5, -4, F);
  mesh(rbox(0.5, 10, 14, 0.05), M('#5a4a3a', 0.95), -6, 5, 3, F);
  const wood = M('#3a2418', 0.7);
  mesh(rbox(4.2, 0.18, 2.0, 0.04), wood, 0.6, 2.1, -1.2, F);
  for (const [dx, dz] of [[-1.9, -2], [1.9, -2], [-1.9, -0.4], [1.9, -0.4]]) mesh(rbox(0.15, 2.0, 0.15, 0.03), wood, 0.6 + dx * 0.95, 1.0, dz * 0.6 - 0.6, F);
  // typewriter
  const tw = new THREE.Group(); tw.position.set(0.6, 2.2, -1.1); F.add(tw);
  mesh(rbox(1.3, 0.35, 0.9, 0.1), M('#1a1a1a', 0.4), 0, 0.18, 0, tw);
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 16).rotateZ(Math.PI / 2), M('#111'), 0, 0.45, -0.25, tw);
  mesh(rbox(0.9, 0.8, 0.02, 0.01), M('#f3ead8'), 0, 0.82, -0.3, tw).rotation.x = -0.2;
  for (let i = 0; i < 24; i++) mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 8), M('#e8e0d0'), -0.5 + (i % 8) * 0.14, 0.38, 0.12 + Math.floor(i / 8) * 0.1, tw);
  // the writer, from behind: trench coat, hat — anonymous silhouette
  const wr = new THREE.Group(); wr.position.set(0.6, 0, 0.6); F.add(wr);
  const coat = M('#6b5a44', 0.85);
  mesh(rbox(1.3, 1.5, 0.8, 0.2), coat, 0, 2.3, 0, wr);
  mesh(rbox(1.0, 1.0, 0.9, 0.2), M('#2a2018'), 0, 3.4, 0, wr);
  mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 24), M('#2a2018'), 0, 3.9, 0, wr);
  mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.4, 24), M('#2a2018'), 0, 4.1, 0, wr);
  for (const s of [-1, 1]) { const a = mesh(rbox(0.36, 1.2, 0.36, 0.12), coat, s * 0.8, 2.3, -0.3, wr); a.rotation.x = -0.8; }
  mesh(rbox(1.2, 1.2, 0.9, 0.1), coat, 0, 1.1, 0.1, wr); // chair-seated block
  // hanging bulb + smoke
  const bulb = mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe7b0' }), 0.6, 5.2, -0.4, F); bulb.userData.keepPBR = true; bulb.userData.noOutline = true;
  mesh(rbox(0.03, 3.0, 0.03, 0.01), M('#111'), 0.6, 6.8, -0.4, F);
  const sl = new THREE.SpotLight(0xffd8a0, 40, 18, 0.9, 0.6, 1.5); sl.position.set(0.6, 5.1, -0.4); sl.target.position.set(0.6, 0, 0.2); sl.castShadow = true; sl.shadow.mapSize.set(1024, 1024); F.add(sl, sl.target);
  F.add(new THREE.HemisphereLight(0xb0a080, 0x302010, 0.45));
  F.add(shaft(V(0.6, 5.1, -0.4), V(0.6, 0, 0.6), 0.2, 3.4, '#ffd8a0', 0.25));
  const motes = dust(V(0.6, 3, 0), V(5, 4, 4), 200, '#fff0d0'); F.add(motes);
  return { group: F, motes };
}
