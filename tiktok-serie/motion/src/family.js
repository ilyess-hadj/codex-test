// Cast v3 — from the user's designs: TINO (the son, 17), TAZ (his best friend, 17), NANNA (the mother, ageless).
// No logos anywhere. Silhouettes deliberately different: Tino tall & lanky, Taz short & wide, Nanna small & round.
import * as THREE from 'three';
import { M, TM, mesh, rbox, body } from './cast.js';

const rng = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

// ---------------- textures ----------------
function knitTex(base, dark) {
  return (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    x.strokeStyle = dark; x.lineWidth = 2.5;
    for (let cx = 8; cx < W; cx += 16) for (let y = 0; y < H; y += 11) { x.beginPath(); x.moveTo(cx - 5, y); x.lineTo(cx, y + 6); x.lineTo(cx + 5, y); x.stroke(); }
  };
}
// Tino sweater front: red knit, V-neck showing white shirt + burgundy tie
function tinoFront(x, W, H) {
  knitTex('#a3141c', '#7d0d14')(x, W, H);
  x.fillStyle = '#f4efe6'; x.beginPath(); x.moveTo(W * 0.3, 0); x.lineTo(W * 0.5, H * 0.42); x.lineTo(W * 0.7, 0); x.fill();
  x.fillStyle = '#5a0d18'; x.beginPath(); x.moveTo(W * 0.45, H * 0.04); x.lineTo(W * 0.55, H * 0.04); x.lineTo(W * 0.53, H * 0.36); x.lineTo(W * 0.5, H * 0.42); x.lineTo(W * 0.47, H * 0.36); x.fill();
  x.strokeStyle = 'rgba(255,190,190,0.35)'; x.lineWidth = 3; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(W * 0.45, H * (0.08 + k * 0.05)); x.lineTo(W * 0.55, H * (0.06 + k * 0.05)); x.stroke(); }
  x.strokeStyle = '#6e0a12'; x.lineWidth = 14; x.beginPath(); x.moveTo(W * 0.29, 0); x.lineTo(W * 0.5, H * 0.44); x.lineTo(W * 0.71, 0); x.stroke(); // ribbed V
  x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(0, H * 0.9, W, H * 0.1); // ribbed hem
}
function cordTex(x, W, H) { x.fillStyle = '#c9ad84'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(100,75,45,0.3)'; for (let k = 0; k < W; k += 7) x.fillRect(k, 0, 3, H); }
// Taz jacket front: ice-blue fleece, open zip, black polo
function tazFront(x, W, H) {
  x.fillStyle = '#86b2e0'; x.fillRect(0, 0, W, H);
  const r = rng(5); for (let i = 0; i < 900; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(60,90,130,0.12)'; x.fillRect(r() * W, r() * H, 3, 3); }
  x.fillStyle = '#141416'; x.fillRect(W * 0.38, 0, W * 0.24, H);
  x.fillStyle = '#1f1f23'; x.beginPath(); x.moveTo(W * 0.38, 0); x.lineTo(W * 0.5, H * 0.16); x.lineTo(W * 0.62, 0); x.fill(); // polo placket
  x.fillStyle = '#2b2b2f'; for (let k = 0; k < 2; k++) { x.beginPath(); x.arc(W * 0.5, H * (0.2 + k * 0.08), 5, 0, Math.PI * 2); x.fill(); }
  x.strokeStyle = '#0c0c0e'; x.lineWidth = 9; for (const z of [0.38, 0.62]) { x.beginPath(); x.moveTo(W * z, 0); x.lineTo(W * z, H); x.stroke(); }
  x.lineWidth = 6; x.beginPath(); x.moveTo(W * 0.16, H * 0.55); x.lineTo(W * 0.22, H * 0.78); x.moveTo(W * 0.84, H * 0.55); x.lineTo(W * 0.78, H * 0.78); x.stroke(); // pocket zips
}
function fleece(x, W, H) { x.fillStyle = '#86b2e0'; x.fillRect(0, 0, W, H); const r = rng(9); for (let i = 0; i < 400; i++) { x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(r() * W, r() * H, 3, 3); } }
function joggers(x, W, H) { x.fillStyle = '#7d8087'; x.fillRect(0, 0, W, H); const r = rng(3); for (let i = 0; i < 600; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)'; x.fillRect(r() * W, r() * H, 4, 4); } }
// Nanna: dusty-rose robe with a burgundy embroidered band
function embroBand(x, x0, y0, w, h, vertical) {
  x.fillStyle = '#5c1a2c'; x.fillRect(x0, y0, w, h);
  x.fillStyle = '#f1dcc4'; const n = vertical ? Math.floor(h / w) : Math.floor(w / h), s = vertical ? w : h;
  for (let k = 0; k < n; k++) {
    const cx = vertical ? x0 + w / 2 : x0 + k * s + s / 2, cy = vertical ? y0 + k * s + s / 2 : y0 + h / 2;
    x.beginPath(); x.moveTo(cx, cy - s * 0.38); x.lineTo(cx + s * 0.38, cy); x.lineTo(cx, cy + s * 0.38); x.lineTo(cx - s * 0.38, cy); x.fill();
    x.fillStyle = '#b0304e'; x.beginPath(); x.arc(cx, cy, s * 0.12, 0, Math.PI * 2); x.fill(); x.fillStyle = '#f1dcc4';
  }
  x.fillStyle = '#e8c9a8'; if (vertical) { x.fillRect(x0, y0, 3, h); x.fillRect(x0 + w - 3, y0, 3, h); } else { x.fillRect(x0, y0, w, 3); x.fillRect(x0, y0 + h - 3, w, 3); }
}
function roseCloth(x, W, H) {
  x.fillStyle = '#c0707a'; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(255,220,220,0.18)'; x.lineWidth = 2; for (let i = 0; i < 70; i++) { const px = (i * 97) % W, py = (i * 53) % H; x.beginPath(); x.arc(px, py, 9, 0, Math.PI * 1.5); x.stroke(); }
}
function robeFront(x, W, H) { roseCloth(x, W, H); embroBand(x, W * 0.42, 0, W * 0.16, H, true); }
function robeSkirt(x, W, H) { roseCloth(x, W, H); embroBand(x, 0, 0, W * 0.04, H, true); embroBand(x, W * 0.96, 0, W * 0.04, H, true); embroBand(x, 0, H * 0.9, W, H * 0.07, false); }
function hijabTex(x, W, H) {
  x.fillStyle = '#e3a9b0'; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(255,240,240,0.35)'; x.lineWidth = 2;
  for (let i = 0; i < 160; i++) { const px = (i * 131) % W, py = (i * 71) % H; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + 8, py - 10, px + 16, py + 10, px + 24, py); x.stroke(); }
}

const hairMesh = (r, mat, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.IcosahedronGeometry(r, 1), mat, x, y, z, p); m.scale.set(sx, sy, sz); return m; };

// ---------------- TINO ----------------
function tino() {
  const spec = {
    name: 'TINO', tag: '#b3121b',
    body: { headS: 1.0, headW: 1.0, torso: [1.18, 1.12, 0.68], legs: [0.46, 1.2], arms: [0.34, 1.12], hunch: 0.02, neck: 0.04, shoe: [0.5, 0.26, 0.82, '#f2f0ea'] },
    nose: [0.13, 0.16, 0.1, 0.47],
    mats: { torso: [M('#a3141c'), M('#a3141c'), M('#a3141c'), M('#a3141c'), TM(tinoFront, 512, 512), TM(knitTex('#a3141c', '#7d0d14'), 256, 256)], sleeve: TM(knitTex('#a3141c', '#7d0d14'), 256, 256), legs: TM(cordTex, 256, 256) },
    face: { skin: '#e8b48c', nose: '#dea47c', blush: 'rgba(230,110,100,0.28)', brow: '#4a1d0e', browW: 0.038, iris: '#5a2a12', eyeScale: 0.95, lidW: 2.4, eyeY: 0.5, mouthY: 0.75 },
  };
  const ch = body(spec); const hs = 1.0;
  // white shirt: collar points, hem and rolled cuffs
  const white = M('#f4efe6', 0.7);
  for (const s of [-1, 1]) { const c = mesh(rbox(0.22, 0.1, 0.16, 0.03), white, s * 0.14, 1.12, 0.3, ch.torso); c.rotation.z = s * 0.5; }
  mesh(rbox(1.14, 0.2, 0.64, 0.05), white, 0, -0.04, 0, ch.torso);
  for (const a of [ch.armL, ch.armR]) mesh(rbox(0.4, 0.22, 0.42, 0.06), white, 0, -1.0, 0, a);
  // messy auburn hair
  const hm = M('#6e2e14', 0.85), hl = M('#9a4a22', 0.85), r = rng(21);
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, rad = 0.38 + r() * 0.2, px = Math.cos(a) * rad, pz = Math.sin(a) * rad * 0.9 - 0.08;
    if (pz > 0.28 && r() < 0.6) continue;
    hairMesh(0.16 + r() * 0.08, r() > 0.7 ? hl : hm, px, hs * (0.95 + r() * 0.28), pz, ch.head, 1, 0.8 + r() * 0.6, 1);
  }
  for (let i = 0; i < 7; i++) { const m = hairMesh(0.13, i % 2 ? hl : hm, -0.36 + i * 0.12, hs * 0.92, 0.42, ch.head, 1, 1.4, 0.8); m.rotation.z = (r() - 0.5) * 0.8; } // fringe
  for (let i = 0; i < 6; i++) { const m = mesh(new THREE.ConeGeometry(0.08, 0.36, 6), r() > 0.5 ? hl : hm, -0.3 + r() * 0.6, hs * 1.28, -0.1 + r() * 0.3, ch.head); m.rotation.set((r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.4); } // stray spikes
  ch.idle = (t) => ({ rock: Math.sin(t * 1.4) * 0.02, bob: Math.sin(t * 2.8) * 0.01, look: Math.sin(t * 0.6) * 0.1, armUpL: 0.02, armUpR: 0.02, armIn: 0.2, tilt: 0.06 });
  ch.signature = { eyes: 'open', brows: 'skeptic', smirk: true, smile: 0.5 };
  return ch;
}

// ---------------- TAZ ----------------
function taz() {
  const spec = {
    name: 'TAZ', tag: '#2f6fb3',
    body: { headS: 1.0, headW: 1.04, torso: [1.42, 1.0, 0.86], legs: [0.56, 0.9], arms: [0.42, 1.0], hunch: 0.06, neck: 0.0, shoe: [0.6, 0.3, 0.9, '#f2f0ea'] },
    nose: [0.15, 0.15, 0.12, 0.46],
    mats: { torso: [TM(fleece, 256, 256), TM(fleece, 256, 256), TM(fleece, 256, 256), TM(fleece, 256, 256), TM(tazFront, 512, 512), TM(fleece, 256, 256)], sleeve: TM(fleece, 256, 256), legs: TM(joggers, 256, 256) },
    face: { skin: '#d9a172', nose: '#cc9264', blush: 'rgba(200,90,70,0.2)', brow: '#1a0f08', browW: 0.05, iris: '#2b1a10', eyeScale: 0.9, lidW: 2.6, eyeY: 0.5, mouthY: 0.76 },
  };
  const ch = body(spec); const hs = 1.0;
  // hood + collar ring
  mesh(rbox(1.12, 0.42, 0.42, 0.16), spec.mats.sleeve, 0, 1.0, -0.38, ch.torso);
  for (const s of [-1, 1]) mesh(rbox(0.36, 0.3, 0.12, 0.05), spec.mats.sleeve, s * 0.36, 1.02, 0.36, ch.torso).rotation.z = s * 0.25;
  // cuffs + baggy joggers flare
  for (const a of [ch.armL, ch.armR]) mesh(rbox(0.46, 0.16, 0.48, 0.06), M('#8fb3d6'), 0, -0.94, 0, a);
  for (const l of [ch.legL, ch.legR]) mesh(rbox(0.66, 0.3, 0.68, 0.12), spec.mats.legs, 0, -0.78, 0, l);
  // curly top, faded sides
  const dark = M('#1c120b', 0.9), curl = M('#5a3820', 0.85), tip = M('#a2703f', 0.85), r = rng(77);
  mesh(rbox(1.06, 0.3, 0.84, 0.1), M('#2a1a10', 0.9), 0, hs * 0.86, -0.1, ch.head);
  for (let i = 0; i < 54; i++) {
    const px = (r() - 0.5) * 0.95, pz = (r() - 0.5) * 0.9 - 0.02;
    hairMesh(0.13 + r() * 0.07, r() > 0.72 ? tip : curl, px, hs * (1.02 + r() * 0.22), pz, ch.head);
  }
  for (let i = 0; i < 8; i++) hairMesh(0.12, i % 3 ? curl : tip, -0.38 + i * 0.11, hs * 1.0, 0.42, ch.head, 1, 0.9, 0.9);
  // diamond stud
  mesh(new THREE.OctahedronGeometry(0.05), M('#ffffff', 0.1, { metalness: 0.6, emissive: '#cfe8ff', emissiveIntensity: 0.6 }), -0.53, hs * 0.38, 0.05, ch.head);
  ch.idle = (t) => ({ rock: Math.sin(t * 2.4) * 0.025, bob: Math.abs(Math.sin(t * 2.4)) * 0.02, look: Math.sin(t * 1.1) * 0.12, armUpL: -0.08, armUpR: -0.08, armIn: -0.25 });
  ch.signature = { eyes: 'narrow', brows: 'angry', mouth: 0, smile: -0.15 };
  return ch;
}

// ---------------- NANNA ----------------
function nanna() {
  const spec = {
    name: 'NANNA', tag: '#c0506a',
    body: { headS: 1.14, headW: 1.06, torso: [1.2, 0.95, 0.9], legs: [0.4, 0.5], arms: [0.36, 0.86], hunch: 0.12, neck: -0.06, shoe: [0.46, 0.12, 0.7, '#efe0c8'] },
    nose: [0.2, 0.17, 0.14, 0.48],
    mats: { torso: [TM(roseCloth, 256, 256), TM(roseCloth, 256, 256), TM(roseCloth, 256, 256), TM(roseCloth, 256, 256), TM(robeFront, 256, 256), TM(roseCloth, 256, 256)], sleeve: TM(roseCloth, 256, 256), legs: M('#c0707a') },
    face: {
      skin: '#d79c72', nose: '#cc8e64', blush: 'rgba(225,100,100,0.4)', brow: '#5a3a2a', browW: 0.028, iris: '#3a2212', eyeY: 0.5, eyeScale: 1.0, lidW: 2.2, lashes: true, mouthY: 0.76,
      under: (x, S) => {
        x.strokeStyle = 'rgba(110,55,30,0.32)'; x.lineWidth = S * 0.008; x.lineCap = 'round';
        for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(S / 2 + sx * S * 0.3, S * (0.47 + k * 0.03)); x.lineTo(S / 2 + sx * S * 0.35, S * (0.46 + k * 0.035)); x.stroke(); }
        for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(S / 2 + sx * S * 0.13, S * 0.64); x.quadraticCurveTo(S / 2 + sx * S * 0.17, S * 0.72, S / 2 + sx * S * 0.12, S * 0.8); x.stroke(); }
        x.beginPath(); x.moveTo(S * 0.4, S * 0.88); x.quadraticCurveTo(S / 2, S * 0.9, S * 0.6, S * 0.88); x.stroke();
        x.fillStyle = '#5a3020'; x.beginPath(); x.arc(S * 0.68, S * 0.69, S * 0.011, 0, Math.PI * 2); x.fill();
      },
      teeth: (x, S, my, ow, oh) => { x.fillStyle = '#e8b923'; x.fillRect(S / 2 + ow * 0.2, my - S * 0.01, ow * 0.3, oh * 0.55); },
    },
  };
  const ch = body(spec); const hs = spec.body.headS;
  // floor-length robe + embroidered sleeve cuffs
  const skirt = mesh(new THREE.CylinderGeometry(0.66, 0.92, 0.62, 24, 1), TM(robeSkirt, 512, 256), 0, -0.22, 0, ch.hips);
  void skirt;
  for (const a of [ch.armL, ch.armR]) mesh(rbox(0.44, 0.18, 0.44, 0.05), TM((x, W, H) => embroBand(x, 0, 0, W, H, false), 256, 64), 0, -0.74, 0, a);
  // hijab: cream underscarf band, wrap, shoulder drape, front tail
  const hj = TM(hijabTex, 512, 512, 0.95);
  mesh(rbox(hs * 1.1, 0.1, 0.1, 0.04), M('#f1e2cf'), 0, hs * 0.95, hs * 0.47, ch.head);
  mesh(new THREE.SphereGeometry(1, 28, 20), hj, 0, hs * 0.86, -0.2, ch.head).scale.set(hs * 0.64, hs * 0.44, hs * 0.62);
  mesh(rbox(hs * 1.2, hs * 1.05, 0.26, 0.12), hj, 0, hs * 0.5, -hs * 0.52, ch.head);
  for (const s of [-1, 1]) mesh(rbox(0.18, hs * 1.0, hs * 1.0, 0.08), hj, s * hs * 0.6, hs * 0.5, -0.04, ch.head);
  mesh(rbox(hs * 1.0, 0.22, 0.24, 0.1), hj, 0, hs * 0.02, hs * 0.38, ch.head); // under-chin fold
  const drape = mesh(rbox(1.5, 0.46, 1.1, 0.2), hj, 0, 0.86, 0.02, ch.torso); drape.rotation.x = 0.06;
  const tail = mesh(rbox(0.42, 0.95, 0.12, 0.06), hj, 0.26, 0.42, 0.5, ch.torso); tail.rotation.z = -0.08;
  // the slipper (claquette) — her weapon, right hand
  const slip = new THREE.Group(); slip.position.set(0, -0.98, 0.18); ch.armR.add(slip);
  mesh(rbox(0.4, 0.86, 0.09, 0.04), M('#f6ead2', 0.6), 0, 0.2, 0, slip);
  mesh(rbox(0.46, 0.24, 0.18, 0.06), TM((x, W, H) => embroBand(x, 0, 0, W, H, false), 128, 64), 0, 0.2, 0.08, slip);
  ch.slipper = slip;
  // sandal straps
  for (const l of [ch.legL, ch.legR]) mesh(rbox(0.48, 0.1, 0.22, 0.04), M('#8a2a44'), 0, -0.5, 0.12, l);
  ch.idle = (t) => ({ rock: Math.sin(t * 1.5) * 0.035, bob: Math.abs(Math.sin(t * 1.5)) * 0.012, look: Math.sin(t * 0.7) * 0.1, armUpR: 0.12, armUpL: 0.05 });
  ch.signature = { eyes: 'open', brows: 'up', smirk: true, smile: 0.55 };
  return ch;
}

export function makeFamily() {
  const f = { nanna: nanna(), tino: tino(), taz: taz() };
  for (const c of Object.values(f)) { c.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); c.setFace({}); }
  return f;
}
export { pose } from './cast.js';
