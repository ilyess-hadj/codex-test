// Episode 02 sets: the courthouse hall in shadow-play (anonymous silhouettes, no likeness), and the 1999 dream train driven by Nanna.
import * as THREE from 'three';
import { M, TM, mesh, rbox } from './cast.js';
import { dust } from './look.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// ---------------- silhouettes ----------------
const INK = new THREE.MeshBasicMaterial({ color: '#0b0d12' });
export function silhouette({ h = 1, wide = 1, cap = false, gown = false, hair = false, hijab = false } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.2 * wide, 1.3 * h, 0); body.add(p); mesh(new THREE.CapsuleGeometry(0.15 * wide, 1.05 * h, 4, 12), INK, 0, -0.62 * h, 0, p); mesh(new THREE.SphereGeometry(0.17, 10, 8), INK, 0, -1.25 * h, 0.1, p).scale.set(1, 0.6, 1.6); legs.push(p); }
  // coat: lathe profile (hem → waist → chest → shoulders → neck), flattened front-to-back
  const hem = gown || hijab ? 0.68 : 0.46, low = gown || hijab ? 0.55 : 1.15;
  const prof = [[0.001, low], [hem, low], [0.44, 1.55], [0.47, 2.1], [0.55, 2.42], [0.42, 2.62], [0.16, 2.7], [0.001, 2.72]].map(([r, y]) => new THREE.Vector2(r * wide, y * h));
  const torso = mesh(new THREE.LatheGeometry(prof, 24), INK, 0, 0, 0, body); torso.scale.z = 0.62;
  const head = new THREE.Group(); head.position.y = 2.68 * h; body.add(head);
  mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.25, 10), INK, 0, 0.08, 0, head);
  mesh(new THREE.SphereGeometry(0.3, 20, 14), INK, 0, 0.42, 0.02, head).scale.set(0.95, 1.12, 1);
  mesh(new THREE.SphereGeometry(0.07, 8, 6), INK, 0, 0.4, 0.31, head); // nose: reads in profile
  if (cap) { mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.2, 18), INK, 0, 0.74, 0, head); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 18, 1, false, -Math.PI / 2, Math.PI), INK, 0, 0.64, 0.12, head); }
  if (hair) mesh(new THREE.SphereGeometry(0.31, 16, 10), INK, 0, 0.5, -0.05, head).scale.set(1, 0.75, 1.05);
  if (hijab) { mesh(new THREE.SphereGeometry(0.42, 20, 14), INK, 0, 0.44, -0.06, head).scale.set(1, 1.08, 1); mesh(new THREE.ConeGeometry(0.62, 0.7, 20, 1, true), INK, 0, 0.0, -0.02, head); }
  const arms = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.5 * wide, 2.4 * h, 0); body.add(p); mesh(new THREE.CapsuleGeometry(0.12, 0.95 * h, 4, 10), INK, 0, -0.55 * h, 0, p); mesh(new THREE.SphereGeometry(0.13, 10, 8), INK, 0, -1.12 * h, 0, p); arms.push(p); }
  return { group: g, body, legs, arms, head, torso };
}
function walk(sil, t, speed = 1, amp = 0.5) {
  const ph = t * 6 * speed;
  sil.legs[0].rotation.x = Math.sin(ph) * amp; sil.legs[1].rotation.x = -Math.sin(ph) * amp;
  sil.arms[0].rotation.x = -Math.sin(ph) * amp * 0.6; sil.arms[1].rotation.x = Math.sin(ph) * amp * 0.6;
  sil.body.position.y = Math.abs(Math.sin(ph)) * 0.05 * amp;
}

// ---------------- courthouse hall (origin x = -60) ----------------
function glassTex(x, W, H) {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#dfe9f5'); g.addColorStop(0.6, '#c2d0de'); g.addColorStop(1, '#a9b8c8'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(150,170,190,0.35)'; for (let k = 0; k < 7; k++) x.fillRect(W * 0.05 + k * W * 0.14, H * 0.55, W * 0.1, H * 0.45 * (0.4 + (k % 3) * 0.2)); // the city beyond, washed out
  x.fillStyle = '#8b97a6'; for (let k = 0; k <= 8; k++) x.fillRect(k * W / 8 - 3, 0, 6, H); x.fillRect(0, H * 0.5, W, 4);
}
export function buildTribunal(scene) {
  const T = new THREE.Group(); T.position.x = -60; scene.add(T);
  const floor = mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshBasicMaterial({ color: '#b9c2cc' }), 0, 0, 0, T); floor.rotation.x = -Math.PI / 2;
  const glass = mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshBasicMaterial({ map: TM(glassTex, 1024, 512).map }), 0, 7, -6, T); void glass;
  const sideL = mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({ color: '#eef0f2' }), -12, 7, 6, T); sideL.rotation.y = Math.PI / 2;
  // floor reflection of the windows: soft bright band
  const band = mesh(new THREE.PlaneGeometry(40, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 }), 0, 0.01, -3, T); band.rotation.x = -Math.PI / 2;
  // crowd: lawyers in gowns, journalists, police — all ink
  const r = rng(31), crowd = [];
  for (let i = 0; i < 16; i++) {
    const s = silhouette({ h: 0.9 + r() * 0.18, wide: 0.9 + r() * 0.25, gown: r() < 0.35, cap: false, hair: r() < 0.3 });
    { let x = -10 + r() * 20; if (Math.abs(x) < 3.5) x += Math.sign(x || 1) * 3.5; s.group.position.set(x, 0, -5.4 + r() * 2); } s.group.rotation.y = (r() - 0.5) * 1.2; T.add(s.group);
    crowd.push({ s, speed: 0.6 + r() * 0.6, dir: r() < 0.5 ? -1 : 1, x0: s.group.position.x, ph: r() * 10 });
  }
  const man = silhouette({ h: 1.0, wide: 1.0, hair: true });   // the man who arrives (anonymous)
  const other = silhouette({ h: 1.02, wide: 1.05, hair: true }); // the one who slaps (anonymous)
  man.group.position.set(-3, 0, 2.0); other.group.position.set(0.6, 0, 2.0);
  T.add(man.group, other.group);
  const cops = [silhouette({ cap: true, wide: 1.15 }), silhouette({ cap: true, wide: 1.1 })];
  cops.forEach((c, i) => { c.group.position.set(6 + i * 1.2, 0, 0.5); T.add(c.group); });
  const nanna = silhouette({ h: 0.72, wide: 1.15, hijab: true }); nanna.group.position.set(-6.4, 0, -1.2); nanna.group.visible = false; T.add(nanna.group);
  return { group: T, crowd, man, other, cops, nanna };
}
// choreography modelled on the real timing: hand offered → slap → finger → police
export function animTribunal(S, t, k = {}) {
  const { hand = 1.6, slap = 2.3, point = 2.9, police = 3.4 } = k;
  for (const c of S.crowd) { c.s.group.position.x = c.x0 + c.dir * t * c.speed * 0.6; c.s.group.rotation.y = c.dir * Math.PI / 2 * 0.8; walk(c.s, t + c.ph, c.speed, 0.4); }
  // the man walks in from the left, stops
  const mu = Math.min(1, t / 1.5);
  S.man.group.position.x = -5.2 + mu * 4.6; S.man.group.rotation.y = Math.PI / 2;
  walk(S.man, t, 1, t < 1.5 ? 0.45 : 0);
  // recoil after the slap
  const rec = t > slap ? Math.exp(-(t - slap) * 4) : 0;
  S.man.head.rotation.y = rec * -0.8; S.man.body.rotation.z = rec * 0.12;
  // the other: offers his hand, then slaps, then points
  S.other.group.rotation.y = -Math.PI / 2;
  const A = S.other.arms[1];
  if (t < hand) A.rotation.set(0, 0, 0);
  else if (t < slap - 0.12) A.rotation.set(-1.3 * Math.min(1, (t - hand) / 0.3), 0, 0); // hand offered
  else if (t < slap + 0.1) { const u = (t - (slap - 0.12)) / 0.22; A.rotation.set(-1.4, 0, -1.6 + u * 2.4); } // swing
  else if (t < point) A.rotation.set(-1.1, 0, 0.6 * Math.exp(-(t - slap) * 6));
  else A.rotation.set(-1.55, 0, 0); // finger pointed
  // police rush in
  S.cops.forEach((c, i) => { const u = Math.max(0, t - police - i * 0.15); c.group.position.x = 6 + i * 1.2 - Math.min(4.2, u * 5); c.group.rotation.y = -Math.PI / 2; walk(c, t, 1.6, u > 0 && u < 0.9 ? 0.6 : 0); });
}

// ---------------- 1999 dream: the train driven by Nanna (origin x = -140) ----------------
function sandTex(x, W, H) { x.fillStyle = '#e2a25a'; x.fillRect(0, 0, W, H); const r = rng(4); for (let i = 0; i < 2500; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,220,160,0.25)' : 'rgba(150,80,30,0.15)'; x.fillRect(r() * W, r() * H, 3, 3); } }
function skyTex(x, W, H) { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f6c27a'); g.addColorStop(0.7, '#ffe2a8'); g.addColorStop(1, '#fff1cf'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = '#fff6dc'; x.beginPath(); x.arc(W * 0.7, H * 0.55, 70, 0, Math.PI * 2); x.fill(); }
function locoTex(x, W, H) { x.fillStyle = '#c8202a'; x.fillRect(0, 0, W, H); x.fillStyle = '#f2c200'; x.fillRect(0, H * 0.62, W, H * 0.12); x.fillStyle = '#1f7a3a'; x.fillRect(0, H * 0.76, W, H * 0.05); }
export function buildTrain(scene, nanna) {
  const R = new THREE.Group(); R.position.x = -700; scene.add(R);
  const ground = mesh(new THREE.PlaneGeometry(400, 200), TM(sandTex, 512, 512, 1), 0, 0, 0, R); ground.rotation.x = -Math.PI / 2; ground.material.map.wrapS = ground.material.map.wrapT = THREE.RepeatWrapping; ground.material.map.repeat.set(20, 10);
  const sky = mesh(new THREE.PlaneGeometry(500, 120), new THREE.MeshBasicMaterial({ map: TM(skyTex, 1024, 512).map }), 0, 40, -80, R); sky.userData.keepPBR = true;
  const r = rng(9), dune = M('#d88f45', 1);
  for (let i = 0; i < 26; i++) mesh(new THREE.SphereGeometry(1, 16, 10), dune, -150 + r() * 300, -2, -20 - r() * 50, R).scale.set(12 + r() * 20, 3 + r() * 5, 8 + r() * 10);
  for (let i = 0; i < 22; i++) { // acacias
    const a = new THREE.Group(); a.position.set(-150 + r() * 300, 0, (r() < 0.5 ? -1 : 1) * (6 + r() * 25)); R.add(a);
    mesh(rbox(0.25, 2.4, 0.25, 0.08), M('#5a3a22'), 0, 1.2, 0, a);
    mesh(new THREE.SphereGeometry(1, 12, 8), M('#5f7f2e', 0.9), 0, 2.7, 0, a).scale.set(2.2, 0.55, 1.6);
  }
  // rails
  const steel = M('#6b6b6b', 0.4, { metalness: 0.7 }), wood = M('#5a3a22');
  for (const z of [-0.7, 0.7]) mesh(rbox(400, 0.12, 0.12, 0.03), steel, 0, 0.2, z, R);
  for (let i = -200; i < 200; i += 1.2) mesh(rbox(0.3, 0.1, 2.2, 0.03), wood, i, 0.08, 0, R);
  // locomotive + 2 wagons
  const train = new THREE.Group(); train.position.set(0, 0.3, 0); R.add(train);
  const red = TM(locoTex, 256, 128, 0.5), dark = M('#222', 0.5);
  mesh(rbox(5.2, 2.2, 2.2, 0.3), red, 0, 1.6, 0, train);                // body
  // open cab: low walls, 4 pillars, roof — Nanna stands inside, visible from the waist up
  for (const z of [-1.15, 1.15]) mesh(rbox(2.2, 0.8, 0.12, 0.05), red, -1.8, 3.1, z, train);
  mesh(rbox(0.12, 0.8, 2.3, 0.05), red, -2.85, 3.1, 0, train);
  for (const x of [-2.85, -0.75]) for (const z of [-1.1, 1.1]) mesh(rbox(0.14, 3.2, 0.14, 0.05), dark, x, 4.3, z, train);
  mesh(rbox(2.6, 0.2, 2.7, 0.08), red, -1.8, 6.0, 0, train);
  mesh(new THREE.CylinderGeometry(0.3, 0.38, 1.1, 16), dark, 1.6, 3.2, 0, train);   // chimney
  mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 16).rotateZ(Math.PI / 2), M('#fff6c0', 0.2, { emissive: '#fff0a0', emissiveIntensity: 1 }), 2.65, 1.9, 0, train); // headlight
  for (const x of [-1.8, 0, 1.8]) for (const z of [-1.15, 1.15]) mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 20).rotateX(Math.PI / 2), dark, x, 0.55, z, train);
  for (let w = 1; w <= 2; w++) {
    mesh(rbox(4.6, 2.2, 2.2, 0.25), M(w === 1 ? '#1f7a3a' : '#2f6fb3'), -w * 5.2, 1.6, 0, train);
    for (const x of [-1.5, 1.5]) for (const z of [-1.15, 1.15]) mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.2, 20).rotateX(Math.PI / 2), dark, -w * 5.2 + x, 0.55, z, train);
  }
  // Nanna rides in the cab: re-parented on demand; conductor cap on her head
  const cap = new THREE.Group(); nanna.head.add(cap); cap.visible = false;
  const hs = nanna.spec.body.headS;
  mesh(new THREE.CylinderGeometry(0.5, 0.48, 0.3, 24), M('#1d2f5e', 0.6), 0, hs * 1.22, -0.05, cap);
  mesh(rbox(0.8, 0.06, 0.45, 0.03), M('#111'), 0, hs * 1.1, 0.42, cap);
  mesh(rbox(0.2, 0.12, 0.04, 0.02), M('#e8b923', 0.3, { metalness: 0.8 }), 0, hs * 1.25, 0.47, cap);
  // steam puffs
  const puffs = []; for (let i = 0; i < 10; i++) { const p = mesh(new THREE.SphereGeometry(0.6, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }), 0, 0, 0, R); p.userData.noOutline = true; puffs.push(p); }
  R.add(new THREE.HemisphereLight(0xfff0d0, 0xa06030, 1.1));
  const sun = new THREE.DirectionalLight(0xffd59a, 2.6); sun.position.set(-30, 40, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 120 }); sun.target = train; R.add(sun);
  const motes = dust(V(0, 3, 0), V(30, 6, 12), 200, '#fff0c8'); R.add(motes);
  return { group: R, train, cap, puffs, motes, sun };
}
export function animTrain(S, nanna, t, { speed = 6, honk = -1 } = {}) {
  S.train.position.x = -30 + t * speed;
  S.sun.position.set(S.train.position.x - 30, 40, 30);
  // Nanna leaning out of the cab window
  const wp = new THREE.Vector3(S.train.position.x - 1.8 + S.group.position.x, 3.0, 0.1);
  nanna.group.position.copy(wp); nanna.group.rotation.y = 0.35;
  S.cap.visible = true; nanna.slipper.visible = false;
  S.puffs.forEach((p, i) => {
    const age = ((t * 1.8 + i / S.puffs.length * 3) % 3);
    p.position.set(S.train.position.x + 1.6 - age * 4, 4 + age * 1.6, Math.sin(i * 7) * 0.4);
    const sc = 0.5 + age * 0.9; p.scale.setScalar(sc); p.material.opacity = 0.85 * (1 - age / 3);
  });
  const h = honk >= 0 && t >= honk && t < honk + 0.6;
  return { honk: h };
}
