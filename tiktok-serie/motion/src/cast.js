// Cast v2 — Nanna Ouardia, Moh, Massi.
// Each character has its own body plan (silhouette), 3D nose, signature props, wear/asymmetry and idle personality.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const rbox = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
export const M = (color, rough = 0.75, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
export function ctex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { canvas: c, tex: t };
}
export const TM = (draw, w = 512, h = 512, rough = 0.8) => new THREE.MeshStandardMaterial({ map: ctex(w, h, draw).tex, roughness: rough });
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent?.add(m); return m; }

// ---------------- fabric textures ----------------
function knit(base, dark) {
  return (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    x.strokeStyle = dark; x.lineWidth = 3;
    for (let cx = 16; cx < W; cx += 32) for (let y = 0; y < H; y += 20) { x.beginPath(); x.moveTo(cx - 8, y); x.lineTo(cx, y + 10); x.lineTo(cx + 8, y); x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,0.08)'; for (let cx = 0; cx < W; cx += 64) x.fillRect(cx, 0, 4, H);
  };
}
function kabyleDress(x, W, H) {
  x.fillStyle = '#b3121b'; x.fillRect(0, 0, W, H);
  // fine floral print
  for (let i = 0; i < 260; i++) { const px = (i * 131) % W, py = (i * 197) % H; x.fillStyle = i % 2 ? 'rgba(255,214,90,0.55)' : 'rgba(40,110,60,0.5)'; x.beginPath(); x.arc(px, py, 3, 0, Math.PI * 2); x.fill(); }
  // zigzag bands (taqendurt trims)
  const band = (y, h, cols) => {
    x.fillStyle = cols[0]; x.fillRect(0, y, W, h);
    x.fillStyle = cols[1]; const s = h * 0.9;
    for (let k = 0; k < W; k += s) { x.beginPath(); x.moveTo(k, y + h); x.lineTo(k + s / 2, y + h * 0.1); x.lineTo(k + s, y + h); x.fill(); }
    x.fillStyle = cols[2]; x.fillRect(0, y, W, h * 0.12); x.fillRect(0, y + h * 0.88, W, h * 0.12);
  };
  band(H * 0.55, H * 0.09, ['#f2c200', '#1f7a3a', '#111']);
  band(H * 0.78, H * 0.07, ['#111', '#f2c200', '#e9e1d0']);
  band(H * 0.92, H * 0.06, ['#1f7a3a', '#f2c200', '#111']);
}
function fouta(x, W, H) {
  const cols = ['#e43d30', '#f6d24a', '#e43d30', '#2b2b2b', '#f6d24a', '#3a8a4a'];
  for (let i = 0; i < 24; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(0, (i * H) / 24, W, H / 24 + 1); }
}
function scarf(x, W, H) {
  x.fillStyle = '#1a1414'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    const px = (i * 113) % W, py = (i * 71 + (i % 5) * 23) % H, c = ['#e03a3a', '#f3c623', '#3fa35a', '#ff8fb1'][i % 4];
    x.fillStyle = c; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(px + Math.cos(k * 1.26) * 7, py + Math.sin(k * 1.26) * 7, 5, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#fff1b8'; x.beginPath(); x.arc(px, py, 3.5, 0, Math.PI * 2); x.fill();
  }
}
function track(base, stripe) { return (x, W, H) => { x.fillStyle = base; x.fillRect(0, 0, W, H); x.fillStyle = stripe; x.fillRect(W * 0.08, 0, W * 0.07, H); x.fillRect(W * 0.2, 0, W * 0.07, H); }; }
function hoodie(x, W, H) {
  x.fillStyle = '#a6e22e'; x.fillRect(0, 0, W, H);
  // hand-drawn doodle: a cracked smiley with a question mark
  x.strokeStyle = '#2b1b4a'; x.lineWidth = 12; x.lineCap = 'round';
  x.beginPath(); x.arc(W / 2, H * 0.45, W * 0.2, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(W / 2 - W * 0.07, H * 0.41, 8, 0, Math.PI * 2); x.arc(W / 2 + W * 0.07, H * 0.41, 8, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.moveTo(W / 2 - W * 0.09, H * 0.52); x.lineTo(W / 2 + W * 0.09, H * 0.5); x.stroke();
  x.fillStyle = '#ff4fa3'; x.font = `900 ${W * 0.16}px Poppins`; x.textAlign = 'center'; x.fillText('?', W * 0.78, H * 0.3);
  x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, H * 0.86, W, H * 0.14); // ribbed hem
}

// ---------------- faces ----------------
export function drawFace(ctx, S, F, e) {
  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = F.skin; ctx.fillRect(0, 0, S, S);
  const sh = ctx.createLinearGradient(0, S * 0.5, 0, S); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(80,30,10,0.18)');
  ctx.fillStyle = sh; ctx.fillRect(0, 0, S, S);
  F.under?.(ctx, S, e);
  // cheeks
  ctx.fillStyle = F.blush;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(S / 2 + sx * S * 0.29, S * 0.62, S * 0.085, S * 0.05, 0, 0, Math.PI * 2); ctx.fill(); }
  const ey = S * (F.eyeY ?? 0.45), ex = S * (F.eyeX ?? 0.19), es = F.eyeScale ?? 1;
  for (const sx of [-1, 1]) {
    const cx = S / 2 + sx * ex;
    let kind = e.eyes; if (kind === 'wink' && sx > 0) kind = 'closed';
    if (kind === 'closed' || kind === 'happy') {
      ctx.strokeStyle = '#1a100a'; ctx.lineWidth = S * 0.028; ctx.lineCap = 'round';
      ctx.beginPath(); kind === 'happy' ? ctx.arc(cx, ey + S * 0.03, S * 0.055 * es, Math.PI * 1.1, Math.PI * 1.9) : ctx.arc(cx, ey - S * 0.01, S * 0.055 * es, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
    } else {
      const wide = kind === 'wide' ? 1.25 : 1, lid = kind === 'tired' ? 0.45 : kind === 'narrow' ? 0.55 : 0;
      const rw = S * 0.062 * es * wide, rh = S * 0.082 * es * wide;
      ctx.fillStyle = '#fbf7f0'; ctx.beginPath(); ctx.ellipse(cx, ey, rw * 1.25, rh * 1.15, 0, 0, Math.PI * 2); ctx.fill();
      const lookX = (e.lookX || 0) * rw * 0.45;
      ctx.fillStyle = F.iris || '#3b2414'; ctx.beginPath(); ctx.ellipse(cx + lookX, ey + rh * 0.08, rw * 0.85, rh * 0.85, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0e0805'; ctx.beginPath(); ctx.ellipse(cx + lookX, ey + rh * 0.1, rw * 0.48, rh * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + lookX - rw * 0.32, ey - rh * 0.28, rw * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + lookX + rw * 0.25, ey + rh * 0.3, rw * 0.12, 0, Math.PI * 2); ctx.fill();
      if (lid > 0) { ctx.fillStyle = F.lid || F.skin; ctx.fillRect(cx - rw * 1.4, ey - rh * 1.3, rw * 2.8, rh * 1.3 * lid * 1.6); ctx.strokeStyle = 'rgba(40,20,10,0.6)'; ctx.lineWidth = S * 0.012; ctx.beginPath(); ctx.moveTo(cx - rw * 1.3, ey - rh * 1.3 + rh * 1.3 * lid * 1.6); ctx.lineTo(cx + rw * 1.3, ey - rh * 1.3 + rh * 1.3 * lid * 1.6); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(30,15,8,0.9)'; ctx.lineWidth = S * 0.012 * (F.lidW || 1); ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(cx, ey, rw * 1.25, rh * 1.15, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      if (F.lashes) { ctx.lineWidth = S * 0.01; for (let k = 0; k < 3; k++) { const a0 = Math.PI * (sx > 0 ? 1.8 - k * 0.09 : 1.2 + k * 0.09); const px = cx + Math.cos(a0) * rw * 1.25, py = ey + Math.sin(a0) * rh * 1.15; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + sx * S * 0.022, py - S * 0.02); ctx.stroke(); } }
    }
    F.eyeExtra?.(ctx, S, cx, ey, sx, e);
  }
  // brows
  ctx.strokeStyle = F.brow; ctx.lineCap = 'round'; ctx.lineWidth = S * (F.browW ?? 0.03);
  for (const sx of [-1, 1]) {
    const cx = S / 2 + sx * ex, by = ey - S * 0.115;
    let l = 0, tl = 0;
    if (e.brows === 'up') l = -S * 0.055;
    if (e.brows === 'skeptic') { if (sx > 0) l = -S * 0.075; else tl = S * 0.025; }
    if (e.brows === 'angry') { tl = S * 0.05; l = S * 0.015; }
    if (e.brows === 'sad') { tl = -S * 0.045; l = -S * 0.02; }
    ctx.beginPath(); ctx.moveTo(cx - sx * S * 0.075, by + l + tl); ctx.quadraticCurveTo(cx, by + l - S * 0.018, cx + sx * S * 0.075, by + l - tl); ctx.stroke();
  }
  if (F.unibrow) { ctx.beginPath(); ctx.moveTo(S / 2 - S * 0.04, ey - S * 0.11); ctx.lineTo(S / 2 + S * 0.04, ey - S * 0.11); ctx.stroke(); }
  // mouth
  const my = S * (F.mouthY ?? 0.74), mo = clamp(e.mouth || 0), sm = e.smile ?? 0.3, mw = S * (F.mouthW ?? 0.12);
  if (mo < 0.08 && !e.grin) {
    ctx.strokeStyle = '#4a1a12'; ctx.lineWidth = S * 0.028; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(S / 2 - mw, my - sm * S * 0.03 + (e.smirk ? -S * 0.02 : 0)); ctx.quadraticCurveTo(S / 2, my + sm * S * 0.08, S / 2 + mw, my - sm * S * 0.02 - (e.smirk ? S * 0.02 : 0)); ctx.stroke();
  } else {
    const oh = e.grin ? S * 0.085 : S * (0.03 + mo * 0.1), ow = e.grin ? mw * 1.3 : mw * (0.75 + mo * 0.35);
    ctx.fillStyle = '#3a0f0c';
    ctx.beginPath(); ctx.moveTo(S / 2 - ow, my); ctx.quadraticCurveTo(S / 2, my + oh * 1.9, S / 2 + ow, my); ctx.quadraticCurveTo(S / 2, my + (e.grin ? oh * 0.2 : -oh * 0.3), S / 2 - ow, my); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#f6f3ea'; ctx.fillRect(S / 2 - ow, my - S * 0.01, ow * 2, oh * 0.55); // top teeth
    F.teeth?.(ctx, S, my, ow, oh, e);
    ctx.fillStyle = '#d9555f'; ctx.beginPath(); ctx.ellipse(S / 2, my + oh * 1.25, ow * 0.55, oh * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  F.over?.(ctx, S, e);
}

// ---------------- body plan ----------------
// B: { headS, torso:[w,h,d], legs:[w,len], arms:[w,len], hipY, hunch, belly, shoe:[w,h,d,color] }
export function body(spec) {
  const B = spec.body;
  const g = new THREE.Group();
  const rig = new THREE.Group(); g.add(rig);
  const hips = new THREE.Group(); hips.position.y = B.legs[1] + 0.1; rig.add(hips);
  const torso = new THREE.Group(); torso.rotation.x = B.hunch || 0; hips.add(torso);
  const [tw, th, td] = B.torso;
  const torsoMesh = mesh(rbox(tw, th, td, Math.min(0.22, tw * 0.2)), spec.mats.torso, 0, th / 2, 0, torso);
  const neck = new THREE.Group(); neck.position.y = th + (B.neck ?? 0.02); torso.add(neck);
  const head = new THREE.Group(); neck.add(head);
  const hs = B.headS;
  const face = ctex(512, 512, () => {});
  const skin = M(spec.face.skin, 0.55);
  const faceMat = new THREE.MeshStandardMaterial({ map: face.tex, roughness: 0.55 });
  const headMesh = mesh(rbox(hs * (B.headW ?? 1), hs, hs * 0.95, hs * 0.18), [skin, skin, skin, skin, faceMat, skin], 0, hs / 2, 0, head);
  // 3D nose
  const [nw, nh, nd, ny] = spec.nose;
  const nose = mesh(rbox(nw, nh, nd, Math.min(nw, nh) * 0.45), M(spec.face.nose || spec.face.skin, 0.5), 0, hs * ny, hs * 0.475 + nd * 0.35, head);
  // ears
  for (const s of [-1, 1]) mesh(rbox(0.1, hs * 0.26, hs * 0.18, 0.04), skin, s * hs * (B.headW ?? 1) * 0.51, hs * 0.48, 0, head);
  // arms (pivot shoulder)
  const [aw, al] = B.arms;
  const arm = (s) => {
    const p = new THREE.Group(); p.position.set(s * (tw / 2 + aw * 0.55), th - aw * 0.4, 0);
    mesh(rbox(aw, al, aw * 1.1, aw * 0.4), spec.mats.sleeve, 0, -al / 2, 0, p);
    const hand = mesh(rbox(aw * 0.9, aw * 0.8, aw, aw * 0.38), skin, 0, -al - aw * 0.3, 0, p);
    p.hand = hand; torso.add(p); return p;
  };
  const armL = arm(-1), armR = arm(1);
  // legs (pivot hip)
  const [lw, ll] = B.legs;
  const leg = (s) => {
    const p = new THREE.Group(); p.position.set(s * tw * 0.24, 0.02, 0);
    mesh(rbox(lw, ll, lw * 1.05, lw * 0.3), spec.mats.legs, 0, -ll / 2, 0, p);
    const [sw, shh, sd, sc] = B.shoe;
    const shoe = mesh(rbox(sw, shh, sd, shh * 0.45), M(sc, 0.5), 0, -ll - shh / 2 + 0.06, sd * 0.18, p);
    p.shoe = shoe; hips.add(p); return p;
  };
  const legL = leg(-1), legR = leg(1);
  const ch = { group: g, rig, hips, torso, torsoMesh, neck, head, headMesh, nose, armL, armR, legL, legR, face, spec, expr: { eyes: 'open', brows: 'flat', mouth: 0, smile: 0.3 }, _fk: '' };
  ch.setFace = (e) => {
    Object.assign(ch.expr, e);
    const k = JSON.stringify(ch.expr, (kk, v) => (typeof v === 'number' ? Math.round(v * 8) / 8 : v));
    if (k === ch._fk) return; ch._fk = k;
    drawFace(face.canvas.getContext('2d'), 512, spec.face, ch.expr); face.tex.needsUpdate = true;
  };
  return ch;
}

// ---------------- NANNA OUARDIA ----------------
function nanna() {
  const spec = {
    name: 'NANNA OUARDIA', tag: '#c8102e', seed: 3,
    body: { headS: 1.12, headW: 1.04, torso: [1.05, 0.9, 0.78], legs: [0.36, 0.52], arms: [0.3, 0.82], hunch: 0.16, neck: -0.04, shoe: [0.42, 0.18, 0.66, '#f2c200'] },
    nose: [0.2, 0.18, 0.16, 0.5],
    mats: { torso: TM(kabyleDress, 512, 512), sleeve: TM(knit('#d8c3a0', '#b59f7a'), 256, 256), legs: M('#b3121b') },
    face: {
      skin: '#d9a47c', nose: '#d2956b', blush: 'rgba(230,90,90,0.42)', brow: '#bdb6ad', browW: 0.022, iris: '#4a2e1a', eyeY: 0.5, eyeScale: 1.1,
      under: (x, S) => { // wrinkles + mole
        x.strokeStyle = 'rgba(110,55,30,0.35)'; x.lineWidth = S * 0.008; x.lineCap = 'round';
        for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(S / 2 + sx * S * 0.31, S * (0.43 + k * 0.03)); x.lineTo(S / 2 + sx * S * 0.36, S * (0.42 + k * 0.035)); x.stroke(); }
        for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(S * 0.36, S * (0.22 + k * 0.035)); x.quadraticCurveTo(S / 2, S * (0.2 + k * 0.035), S * 0.64, S * (0.22 + k * 0.035)); x.stroke(); }
        for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(S / 2 + sx * S * 0.13, S * 0.63); x.quadraticCurveTo(S / 2 + sx * S * 0.17, S * 0.72, S / 2 + sx * S * 0.13, S * 0.8); x.stroke(); }
        x.fillStyle = '#5a3020'; x.beginPath(); x.arc(S * 0.7, S * 0.7, S * 0.012, 0, Math.PI * 2); x.fill();
        // traditional chin dots
        x.fillStyle = 'rgba(40,60,90,0.55)'; for (const [dx, dy] of [[0, 0.87], [-0.025, 0.9], [0.025, 0.9], [0, 0.93]]) { x.beginPath(); x.arc(S / 2 + dx * S, dy * S, S * 0.008, 0, Math.PI * 2); x.fill(); }
      },
      teeth: (x, S, my, ow, oh) => { x.fillStyle = '#e8b923'; x.fillRect(S / 2 + ow * 0.2, my - S * 0.01, ow * 0.3, oh * 0.55); x.fillStyle = '#3a0f0c'; x.fillRect(S / 2 - ow * 0.55, my - S * 0.01, ow * 0.2, oh * 0.5); },
    },
  };
  const ch = body(spec);
  // bell skirt + fouta wrap
  const skirt = mesh(new THREE.CylinderGeometry(0.62, 0.95, 0.9, 8, 1), spec.mats.torso, 0, -0.32, 0, ch.hips);
  skirt.rotation.y = Math.PI / 8;
  const foutaM = TM(fouta, 256, 256);
  const wrap = mesh(new THREE.CylinderGeometry(0.66, 0.8, 0.55, 8, 1, true), foutaM, 0, -0.08, 0.02, ch.hips); wrap.material.side = THREE.DoubleSide; wrap.rotation.y = Math.PI / 8;
  mesh(rbox(0.5, 0.14, 0.1, 0.04), foutaM, 0.3, 0.02, 0.62, ch.hips).rotation.z = 0.4; // knot
  // open cardigan panels over the dress (asymmetric: one side slipping)
  const cardi = spec.mats.sleeve;
  mesh(rbox(0.36, 0.86, 0.08, 0.04), cardi, -0.36, 0.44, 0.4, ch.torso).rotation.z = 0.05;
  const r = mesh(rbox(0.36, 0.8, 0.08, 0.04), cardi, 0.38, 0.4, 0.4, ch.torso); r.rotation.z = -0.12;
  mesh(rbox(1.12, 0.5, 0.82, 0.1), cardi, 0, 0.66, -0.02, ch.torso); // shoulders/back
  for (let k = 0; k < 3; k++) mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12).rotateX(Math.PI / 2), M('#6b4a2a'), -0.27, 0.65 - k * 0.2, 0.45, ch.torso);
  // silver brooch (tabzimt): disc + enamel dots + chains
  const brooch = new THREE.Group(); brooch.position.set(0.02, 0.72, 0.42); ch.torso.add(brooch);
  const silver = M('#d9dde2', 0.25, { metalness: 0.9 });
  mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 28).rotateX(Math.PI / 2), silver, 0, 0, 0, brooch);
  [[0, 0, '#c8102e'], [0.08, 0, '#1f7a3a'], [-0.08, 0, '#1f7a3a'], [0, 0.08, '#f2c200'], [0, -0.08, '#f2c200']].forEach(([px, py, c]) => mesh(new THREE.SphereGeometry(0.032, 10, 8), M(c, 0.3), px, py, 0.03, brooch));
  for (let k = -2; k <= 2; k++) { const ch2 = mesh(rbox(0.018, 0.16, 0.018, 0.008), silver, k * 0.05, -0.22, 0.01, brooch); mesh(new THREE.SphereGeometry(0.025, 8, 6), silver, k * 0.05, -0.31, 0.01, brooch); void ch2; }
  // headscarf: wraps the head, knot at the back with tails, pompom fringe, henna strand
  const sm = TM(scarf, 512, 512, 0.9);
  const hs = spec.body.headS;
  mesh(rbox(hs * 1.12, hs * 0.48, hs * 1.08, 0.2), sm, 0, hs * 0.86, -0.02, ch.head);
  mesh(rbox(hs * 1.12, hs * 0.9, 0.22, 0.1), sm, 0, hs * 0.55, -hs * 0.5, ch.head);
  for (const s of [-1, 1]) mesh(rbox(0.16, hs * 0.7, hs * 0.85, 0.07), sm, s * hs * 0.56, hs * 0.62, -0.05, ch.head);
  const knot = mesh(new THREE.SphereGeometry(0.2, 16, 12), sm, 0, hs * 0.75, -hs * 0.62, ch.head);
  for (const s of [-1, 1]) { const tail = mesh(rbox(0.18, 0.5, 0.06, 0.04), sm, s * 0.12, hs * 0.48, -hs * 0.66, ch.head); tail.rotation.z = s * 0.25; }
  const pomC = ['#e03a3a', '#f3c623', '#3fa35a'];
  for (let k = 0; k < 11; k++) mesh(new THREE.SphereGeometry(0.055, 10, 8), M(pomC[k % 3], 0.8), -hs * 0.5 + k * hs * 0.1, hs * 0.62, hs * 0.53, ch.head);
  mesh(rbox(0.22, 0.12, 0.05, 0.03), M('#d2601a', 0.85), -hs * 0.3, hs * 0.66, hs * 0.5, ch.head).rotation.z = 0.3; // henna strand
  // big round glasses (3D), slightly crooked, with a chain
  const gold = M('#b98a2e', 0.3, { metalness: 0.8 });
  const glasses = new THREE.Group(); glasses.position.set(0, hs * 0.48, hs * 0.5); glasses.rotation.z = -0.05; ch.head.add(glasses);
  for (const s of [-1, 1]) {
    mesh(new THREE.TorusGeometry(0.17, 0.028, 10, 32), gold, s * hs * 0.2, 0, 0.03, glasses);
    const lens = mesh(new THREE.CircleGeometry(0.16, 28), new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: 0.07, roughness: 0.05 }), s * hs * 0.2, 0, 0.035, glasses);
    void lens;
  }
  mesh(rbox(0.12, 0.03, 0.03, 0.01), gold, 0, 0.02, 0.03, glasses);
  for (let k = 0; k < 7; k++) mesh(new THREE.SphereGeometry(0.018, 6, 5), gold, hs * 0.38 + k * 0.02, -0.08 - k * 0.07, -0.05 - k * 0.04, glasses);
  // props: istikan of mint tea (right hand) + blue archive tin (left)
  const tea = new THREE.Group(); tea.position.set(0, -0.95, 0.2); ch.armR.add(tea);
  mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.3, 16), new THREE.MeshStandardMaterial({ color: '#d1862a', roughness: 0.05, transparent: true, opacity: 0.85 }), 0, 0.1, 0, tea);
  mesh(new THREE.SphereGeometry(0.06, 8, 6), M('#3fa35a'), 0.03, 0.27, 0, tea);
  const tin = new THREE.Group(); tin.position.set(0.1, -0.95, 0.34); tin.rotation.x = 0.2; ch.armL.add(tin);
  const blue = M('#1b4fa3', 0.35, { metalness: 0.4 });
  mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 40), blue, 0, 0, 0, tin);
  mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 30), M('#efe6cf'), 0, 0.03, 0, tin);
  const lid = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 40), [blue, TM((x, W) => { x.fillStyle = '#1b4fa3'; x.fillRect(0, 0, W, W); x.strokeStyle = '#fff'; x.lineWidth = 7; for (let r2 = 30; r2 < 120; r2 += 28) { x.beginPath(); x.arc(W / 2, W / 2, r2, 0, Math.PI * 2); x.stroke(); } }, 256, 256, 0.35), blue], 0, 0.15, 0, tin);
  ch.tin = tin; ch.lid = lid; ch.tea = tea;
  ch.idle = (t, st) => ({ rock: Math.sin(t * 1.6) * 0.04, bob: Math.abs(Math.sin(t * 1.6)) * 0.015, look: Math.sin(t * 0.7) * 0.12, armUpR: 0.38 + Math.sin(t * 1.6) * 0.03, armUpL: 0.3 });
  ch.signature = { eyes: 'happy', brows: 'up', grin: true, smile: 0.6 };
  return ch;
}

// ---------------- MOH ----------------
function moh() {
  const spec = {
    name: 'MOH', tag: '#1d3f8f', seed: 7,
    body: { headS: 0.86, headW: 1.1, torso: [1.55, 1.35, 1.05], legs: [0.62, 0.9], arms: [0.44, 1.12], hunch: -0.04, neck: -0.06, shoe: [0.6, 0.12, 0.85, '#1a1a1a'] },
    nose: [0.26, 0.24, 0.22, 0.47],
    mats: { torso: M('#1d2f5e', 0.6), sleeve: TM(track('#1d2f5e', '#f4f4f4'), 256, 256, 0.6), legs: M('#8a8d93', 0.9) },
    face: {
      skin: '#c48a5e', nose: '#b97b51', blush: 'rgba(200,80,60,0.25)', brow: '#1b120c', browW: 0.045, unibrow: true, iris: '#2e1c10', eyeScale: 0.95, eyeY: 0.42, mouthY: 0.84, mouthW: 0.14, lid: '#b87e55',
      under: (x, S) => { // stubble + eye bags
        x.fillStyle = 'rgba(40,25,15,0.18)'; for (let i = 0; i < 900; i++) { const a = (i * 2.39996), r = Math.sqrt(i / 900); const px = S / 2 + Math.cos(a) * r * S * 0.42, py = S * 0.82 + Math.sin(a) * r * S * 0.22; if (py > S * 0.62) x.fillRect(px, py, 3, 3); }
        x.strokeStyle = 'rgba(90,40,30,0.4)'; x.lineWidth = S * 0.01;
        for (const sx of [-1, 1]) { x.beginPath(); x.arc(S / 2 + sx * S * 0.19, S * 0.5, S * 0.06, Math.PI * 0.15, Math.PI * 0.85); x.stroke(); }
      },
    },
  };
  const ch = body(spec);
  const hs = spec.body.headS;
  // belly
  mesh(new THREE.SphereGeometry(0.62, 28, 20), spec.mats.torso, 0, 0.42, 0.3, ch.torso).scale.set(1.1, 0.8, 0.55);
  // white tank top in the open zip + chest hair tuft
  mesh(rbox(0.36, 0.34, 0.05, 0.03), M('#f2f2f2'), 0, 1.14, 0.53, ch.torso);
  for (const s2 of [-1, 1]) mesh(rbox(0.05, 1.2, 0.04, 0.02), M('#f4f4f4'), s2 * 0.24, 0.62, 0.54, ch.torso);
  // zipper pull
  mesh(rbox(0.05, 0.12, 0.03, 0.01), M('#cccccc', 0.3, { metalness: 0.8 }), 0.24, 0.78, 0.55, ch.torso);
  // bald top + horseshoe hair, 3D moustache
  const hair = M('#1b120c', 0.9);
  mesh(rbox(hs * 1.13, hs * 0.38, 0.18, 0.06), hair, 0, hs * 0.5, -hs * 0.46, ch.head);
  for (const s of [-1, 1]) mesh(rbox(0.12, hs * 0.38, hs * 0.55, 0.05), hair, s * hs * 0.56, hs * 0.52, -hs * 0.18, ch.head);
  const stache = mesh(rbox(0.5, 0.13, 0.12, 0.06), hair, 0, hs * 0.33, hs * 0.5, ch.head);
  for (const s of [-1, 1]) { const tip = mesh(rbox(0.12, 0.14, 0.1, 0.05), hair, s * 0.27, hs * 0.29, hs * 0.48, ch.head); tip.rotation.z = s * 0.4; }
  void stache;
  // socks + slides (claquettes-chaussettes)
  for (const l of [ch.legL, ch.legR]) {
    mesh(rbox(0.5, 0.28, 0.6, 0.08), M('#f4f4f4', 0.95), 0, -spec.body.legs[1] + 0.12, 0.05, l);
    mesh(rbox(0.56, 0.12, 0.34, 0.04), M('#111'), 0, -spec.body.legs[1] + 0.12, 0.15, l);
  }
  // TV remote in the right hand
  const remote = mesh(rbox(0.16, 0.5, 0.08, 0.04), M('#2a2a2a', 0.5), 0, -1.32, 0.2, ch.armR); remote.rotation.x = -0.5;
  mesh(rbox(0.06, 0.06, 0.02, 0.01), M('#d62b2b'), 0, -1.2, 0.27, ch.armR);
  ch.remote = remote;
  ch.idle = (t) => ({ rock: Math.sin(t * 1.1) * 0.02, bob: Math.sin(t * 2.2) * 0.012, look: Math.sin(t * 0.5) * 0.08, armUpL: 0.15, armUpR: 0.2, armIn: 0.35 });
  ch.signature = { eyes: 'wide', brows: 'sad', mouth: 0.25, smile: 0.8 };
  return ch;
}

// ---------------- MASSI ----------------
function massi() {
  const spec = {
    name: 'MASSI', tag: '#7a2cff', seed: 11,
    body: { headS: 0.96, headW: 0.96, torso: [1.25, 1.05, 0.72], legs: [0.34, 1.12], arms: [0.36, 1.12], hunch: 0.04, neck: 0.06, shoe: [0.56, 0.3, 0.86, '#f6f6f6'] },
    nose: [0.15, 0.2, 0.15, 0.5],
    mats: { torso: TM(hoodie, 512, 512, 0.85), sleeve: M('#a6e22e', 0.85), legs: M('#2b2b30', 0.85) },
    face: {
      skin: '#a8714a', nose: '#9c6640', blush: 'rgba(210,90,70,0.3)', brow: '#120b07', browW: 0.04, iris: '#2b1608', eyeScale: 1.15, eyeY: 0.46,
      eyeExtra: () => {},
      teeth: (x, S, my, ow, oh) => { x.strokeStyle = '#9aa3ad'; x.lineWidth = S * 0.012; x.beginPath(); x.moveTo(S / 2 - ow, my + oh * 0.25); x.lineTo(S / 2 + ow, my + oh * 0.25); x.stroke(); x.fillStyle = '#c8d0d8'; for (let k = -3; k <= 3; k++) x.fillRect(S / 2 + k * ow * 0.28 - 4, my + oh * 0.18, 8, 8); },
      over: (x, S) => { x.fillStyle = 'rgba(70,35,20,0.6)'; x.beginPath(); x.arc(S * 0.64, S * 0.79, S * 0.008, 0, Math.PI * 2); x.fill(); }, // dimple
    },
  };
  const ch = body(spec);
  const hs = spec.body.headS;
  // big curly hair: cluster of spheres
  const hairM = M('#140c08', 0.95);
  const r = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, up = r();
    const px = Math.cos(a) * hs * (0.42 + r() * 0.2), pz = Math.sin(a) * hs * (0.4 + r() * 0.2) - 0.05;
    if (pz > hs * 0.3 && up < 0.5) continue; // keep the face clear
    mesh(new THREE.SphereGeometry(0.17 + r() * 0.08, 10, 8), hairM, px, hs * (0.92 + up * 0.35), pz, ch.head);
  }
  for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(0.14, 10, 8), hairM, -hs * 0.4 + i * hs * 0.1, hs * 0.98, hs * 0.38, ch.head); // fringe line
  // hood bunched at the back + drawstrings
  mesh(rbox(1.0, 0.36, 0.5, 0.15), spec.mats.sleeve, 0, 1.02, -0.32, ch.torso);
  for (const s of [-1, 1]) mesh(rbox(0.04, 0.4, 0.04, 0.015), M('#ff4fa3'), s * 0.14, 0.82, 0.38, ch.torso);
  // headphones around the neck
  const hp = M('#f6f6f6', 0.3);
  mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 32, Math.PI), hp, 0, 1.12, 0.05, ch.torso).rotation.x = -1.3;
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 20).rotateZ(Math.PI / 2), M('#ff4fa3', 0.4), s * 0.42, 1.1, 0.1, ch.torso);
  // chunky sneakers detail: sole stripe
  for (const l of [ch.legL, ch.legR]) mesh(rbox(0.6, 0.08, 0.9, 0.03), M('#7a2cff'), 0, -spec.body.legs[1] - 0.2, 0.16, l);
  // cargo pockets
  for (const l of [ch.legL, ch.legR]) mesh(rbox(0.06, 0.26, 0.3, 0.03), M('#3a3a42'), (l === ch.legL ? -1 : 1) * 0.19, -0.55, 0, l);
  // phone with stickers + cracked screen
  const scr = TM((x, W, H) => {
    x.fillStyle = '#111'; x.fillRect(0, 0, W, H); x.fillStyle = '#26c6ff'; x.fillRect(10, 18, W - 20, H - 36);
    x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W * 0.7, H * 0.2); x.lineTo(W * 0.4, H * 0.45); x.lineTo(W * 0.55, H * 0.8); x.moveTo(W * 0.4, H * 0.45); x.lineTo(W * 0.1, H * 0.5); x.stroke();
  }, 128, 256, 0.2);
  const back = TM((x, W, H) => { x.fillStyle = '#7a2cff'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffe14d'; x.beginPath(); x.arc(W * 0.35, H * 0.3, 22, 0, Math.PI * 2); x.fill(); x.fillStyle = '#ff4fa3'; x.fillRect(W * 0.5, H * 0.6, 40, 30); }, 128, 256);
  const phone = mesh(rbox(0.32, 0.58, 0.06, 0.04), [M('#111'), M('#111'), M('#111'), M('#111'), back, scr], 0, -1.32, 0.2, ch.armR);
  phone.rotation.set(-0.4, Math.PI, 0);
  ch.phone = phone;
  ch.idle = (t) => ({ rock: Math.sin(t * 3.2) * 0.03, bob: Math.abs(Math.sin(t * 3.2)) * 0.03, look: Math.sin(t * 1.3) * 0.15, armUpR: 0.5, armUpL: 0.05, tilt: Math.sin(t * 1.7) * 0.05 });
  ch.signature = { eyes: 'narrow', brows: 'skeptic', smirk: true, smile: 0.4 };
  return ch;
}

export function makeCast() {
  const cast = { nanna: nanna(), moh: moh(), massi: massi() };
  for (const c of Object.values(cast)) { c.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); c.setFace({}); }
  return cast;
}

// pose: idle personality + overrides
export function pose(ch, t, st = {}) {
  const id = ch.idle(t, st);
  const w = st.walk || 0, ph = st.phase ?? t * 8;
  const legs = ch.spec.body.legs[1] + 0.1;
  ch.hips.position.y = legs + (id.bob || 0) + Math.abs(Math.sin(ph)) * 0.1 * w;
  ch.rig.rotation.z = (id.rock || 0) * (1 - w);
  ch.legL.rotation.x = Math.sin(ph) * 0.7 * w; ch.legR.rotation.x = -Math.sin(ph) * 0.7 * w;
  const sw = Math.sin(ph) * 0.8 * w;
  const upL = st.armUpL ?? id.armUpL ?? 0, upR = st.armUpR ?? id.armUpR ?? 0;
  ch.armL.rotation.set(-sw - upL * 2.2, 0, -0.06 - (st.armOutL || 0) + (id.armIn || 0) * 0.3);
  ch.armR.rotation.set(sw - upR * 2.2, 0, 0.06 + (st.armOutR || 0) - (id.armIn || 0) * 0.3);
  ch.neck.rotation.set((st.nod || 0), (st.look ?? id.look ?? 0), (st.tilt ?? id.tilt ?? 0));
}
