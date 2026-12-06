// Toy-block characters for the trio (Kaïs, Kiwi, Mamie Taous): rounded boxes, canvas-drawn faces,
// procedural idle / walk / talk / gesture. Everything is code — no external models.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t) => t * t * (3 - 2 * t);

export const rbox = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));
const mat = (color, rough = 0.75, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { canvas: c, tex: t };
}

// ---------------- faces ----------------
// expr: { eyes: 'open'|'wide'|'calm'|'closed'|'wink', brows: 'flat'|'up'|'skeptic'|'angry', mouth: 0..1 (open), smile: -1..1 }
function drawFace(ctx, S, spec, expr) {
  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = spec.skin; ctx.fillRect(0, 0, S, S);
  const ey = S * 0.47, ex = S * 0.2, ew = S * 0.085, eh = S * 0.15;
  // beard (Kaïs)
  if (spec.beard) {
    ctx.fillStyle = spec.beard;
    ctx.beginPath();
    ctx.moveTo(0, S * 0.58); ctx.lineTo(S * 0.18, S * 0.66); ctx.quadraticCurveTo(S * 0.5, S * 0.6, S * 0.82, S * 0.66); ctx.lineTo(S, S * 0.58);
    ctx.lineTo(S, S); ctx.lineTo(0, S); ctx.closePath(); ctx.fill();
  }
  // blush
  ctx.fillStyle = spec.blush || 'rgba(240,110,110,0.35)';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(S / 2 + sx * S * 0.3, S * 0.63, S * 0.08, S * 0.045, 0, 0, Math.PI * 2); ctx.fill(); }
  // freckles (Kiwi)
  if (spec.freckles) {
    ctx.fillStyle = 'rgba(150,80,40,0.55)';
    for (const [fx, fy] of [[-0.3, 0.6], [-0.25, 0.64], [-0.34, 0.65], [0.3, 0.6], [0.25, 0.64], [0.34, 0.65]]) { ctx.beginPath(); ctx.arc(S / 2 + fx * S, fy * S, S * 0.012, 0, Math.PI * 2); ctx.fill(); }
  }
  // eyes
  for (const sx of [-1, 1]) {
    const cx = S / 2 + sx * ex;
    const kind = expr.eyes === 'wink' && sx > 0 ? 'closed' : expr.eyes;
    ctx.fillStyle = '#17110c';
    if (kind === 'closed') {
      ctx.lineWidth = S * 0.03; ctx.strokeStyle = '#17110c'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, ey + eh * 0.05, ew * 0.9, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      continue;
    }
    const k = kind === 'wide' ? 1.25 : kind === 'calm' ? 0.62 : 1;
    ctx.beginPath(); ctx.ellipse(cx, ey, ew * (kind === 'wide' ? 1.15 : 1), eh * k / 2 * 1.0, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx - ew * 0.3, ey - eh * k * 0.18, ew * 0.32, 0, Math.PI * 2); ctx.fill();
    if (kind === 'calm') { ctx.fillStyle = spec.skin; ctx.fillRect(cx - ew * 1.3, ey - eh * 0.6, ew * 2.6, eh * 0.38); }
  }
  // glasses (Mamie)
  if (spec.glasses) {
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = S * 0.022;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(S / 2 + sx * ex, ey, S * 0.12, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(S / 2 - ex + S * 0.12, ey); ctx.lineTo(S / 2 + ex - S * 0.12, ey); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(S / 2 + sx * ex, ey, S * 0.11, 0, Math.PI * 2); ctx.fill(); }
  }
  // brows
  ctx.strokeStyle = spec.brow || '#2a1a10'; ctx.lineWidth = S * 0.032; ctx.lineCap = 'round';
  for (const sx of [-1, 1]) {
    const cx = S / 2 + sx * ex, by = ey - eh * 0.85;
    let lift = expr.brows === 'up' ? -S * 0.04 : 0, tilt = 0;
    if (expr.brows === 'skeptic' && sx > 0) lift = -S * 0.055;
    if (expr.brows === 'skeptic' && sx < 0) tilt = S * 0.012;
    if (expr.brows === 'angry') tilt = S * 0.025;
    ctx.beginPath(); ctx.moveTo(cx - sx * ew * 1.1, by + lift + tilt); ctx.lineTo(cx + sx * ew * 1.1, by + lift - tilt); ctx.stroke();
  }
  // mouth
  const my = S * 0.72, mo = clamp(expr.mouth || 0), sm = expr.smile ?? 0.3;
  if (mo < 0.08) {
    ctx.strokeStyle = '#3a1a12'; ctx.lineWidth = S * 0.025;
    ctx.beginPath(); ctx.moveTo(S * 0.42, my - sm * S * 0.02); ctx.quadraticCurveTo(S * 0.5, my + sm * S * 0.06, S * 0.58, my - sm * S * 0.02); ctx.stroke();
  } else {
    ctx.fillStyle = '#3a120e';
    ctx.beginPath(); ctx.ellipse(S * 0.5, my + mo * S * 0.02, S * (0.06 + mo * 0.02), S * (0.015 + mo * 0.06), 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0626a';
    ctx.beginPath(); ctx.ellipse(S * 0.5, my + mo * S * 0.055, S * 0.04, S * 0.018 * mo + 0.001, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------------- patterned textures ----------------
export function kabylePattern(w, h, base = '#c8102e') {
  return canvasTex(w, h, (ctx, W, H) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
    const bands = [['#f2c200', 0.18], ['#1f7a3a', 0.42], ['#111111', 0.66], ['#f2c200', 0.86]];
    for (const [col, y] of bands) {
      ctx.fillStyle = col; ctx.fillRect(0, y * H, W, H * 0.06);
      ctx.fillStyle = col === '#111111' ? '#f2c200' : '#111111';
      for (let x = 0; x < W; x += H * 0.08) { ctx.beginPath(); ctx.moveTo(x, y * H + H * 0.06); ctx.lineTo(x + H * 0.04, y * H + H * 0.1); ctx.lineTo(x + H * 0.08, y * H + H * 0.06); ctx.fill(); }
    }
  });
}

// ---------------- character ----------------
export function makeCharacter(spec) {
  const g = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 1.0; g.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const torsoMesh = new THREE.Mesh(rbox(1.05, 1.15, 0.6, 0.12), spec.shirtMat || mat(spec.shirt));
  torsoMesh.position.y = 0.58; torso.add(torsoMesh);
  // neck + head
  const headPivot = new THREE.Group(); headPivot.position.y = 1.18; torso.add(headPivot);
  const face = canvasTex(256, 256, () => {});
  const skinM = mat(spec.skin, 0.6);
  const faceM = new THREE.MeshStandardMaterial({ map: face.tex, roughness: 0.6 });
  const head = new THREE.Mesh(rbox(1.0, 1.0, 1.0, 0.14), [skinM, skinM, skinM, skinM, faceM, skinM]);
  head.position.y = 0.52; headPivot.add(head);
  // limbs (pivot at joint)
  const limb = (w, h, d, m, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); const me = new THREE.Mesh(rbox(w, h, d, 0.1), m); me.position.y = -h / 2; p.add(me); return p; };
  const armM = spec.sleeveMat || mat(spec.sleeve || spec.shirt);
  const armL = limb(0.34, 1.05, 0.38, armM, -0.72, 1.08, 0), armR = limb(0.34, 1.05, 0.38, armM, 0.72, 1.08, 0);
  // hands
  for (const a of [armL, armR]) { const h = new THREE.Mesh(rbox(0.3, 0.26, 0.34, 0.1), skinM); h.position.y = -1.12; a.add(h); a.hand = h; }
  torso.add(armL, armR);
  const legM = mat(spec.pants);
  const legL = limb(0.46, 0.92, 0.5, legM, -0.27, 0.02, 0), legR = limb(0.46, 0.92, 0.5, legM, 0.27, 0.02, 0);
  for (const l of [legL, legR]) { const sh = new THREE.Mesh(rbox(0.5, 0.18, 0.62, 0.07), mat(spec.shoes || '#222', 0.5)); sh.position.set(0, -0.95, 0.06); l.add(sh); }
  hips.add(legL, legR);
  const ch = { group: g, hips, torso, headPivot, head, armL, armR, legL, legR, face, spec, expr: { eyes: 'open', brows: 'flat', mouth: 0, smile: 0.3 }, _fk: '' };
  spec.dress?.(ch, mat);
  spec.hair?.(ch, mat);
  spec.props?.(ch, mat);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  ch.setFace = (e) => {
    Object.assign(ch.expr, e);
    const k = JSON.stringify(ch.expr) + (ch.expr.mouth > 0.08 ? Math.round(ch.expr.mouth * 6) : '');
    if (k === ch._fk) return;
    ch._fk = k;
    drawFace(face.canvas.getContext('2d'), 256, spec, ch.expr);
    face.tex.needsUpdate = true;
  };
  ch.setFace({});
  return ch;
}

// procedural motion; call every frame with the character's own state
// st: { walk: 0..1 speed, phase, talk: 0..1 (mouth amount), look: yaw, nod, armUpL, armUpR, lean }
export function poseCharacter(ch, t, st = {}) {
  const w = st.walk || 0, ph = st.phase ?? t * 9;
  const breathe = Math.sin(t * 2.2 + (ch.spec.seed || 0)) * 0.02;
  ch.hips.position.y = 1.0 + Math.abs(Math.sin(ph)) * 0.12 * w + breathe;
  ch.legL.rotation.x = Math.sin(ph) * 0.8 * w; ch.legR.rotation.x = -Math.sin(ph) * 0.8 * w;
  const swing = Math.sin(ph) * 0.9 * w;
  ch.armL.rotation.set(-swing + (st.armUpL || 0) * -2.5, 0, 0.08 + Math.sin(t * 1.7) * 0.03 + (st.armOutL || 0));
  ch.armR.rotation.set(swing + (st.armUpR || 0) * -2.5, 0, -0.08 - Math.sin(t * 1.9) * 0.03 - (st.armOutR || 0));
  ch.torso.rotation.set(w * 0.12 + (st.lean || 0), Math.sin(ph) * 0.06 * w, 0);
  ch.headPivot.rotation.set((st.nod || 0) + Math.sin(t * 1.3) * 0.02, (st.look || 0), (st.tilt || 0));
}

// ---------------- the trio ----------------
export const SPECS = {
  kiwi: {
    name: 'KIWI', tag: '#2fb34a', seed: 1, skin: '#f2c9a0', freckles: true, brow: '#a5502a', shirt: '#ffcf33', pants: '#2c4a8a', shoes: '#f4f4f4',
    hair: (ch, mat) => { // green bucket hat over orange hair
      const hair = new THREE.Mesh(rbox(1.06, 0.3, 1.06, 0.1), mat('#d9692b')); hair.position.y = 0.9; ch.headPivot.add(hair);
      const hatM = mat('#3fae49', 0.9);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.92, 0.26, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#3fae49', roughness: 0.9, side: THREE.DoubleSide })); brim.position.y = 0.98; ch.headPivot.add(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.44, 40), hatM); crown.position.y = 1.3; ch.headPivot.add(crown);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), hatM); cap.scale.y = 0.35; cap.position.y = 1.52; ch.headPivot.add(cap);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.685, 0.69, 0.1, 40), mat('#23753a', 0.9)); band.position.y = 1.13; ch.headPivot.add(band);
    },
    props: (ch, mat) => { // cracked phone in the right hand
      const c = canvasTex(128, 256, (x, W, H) => {
        x.fillStyle = '#0d0d12'; x.fillRect(0, 0, W, H);
        x.fillStyle = '#3d8bff'; x.fillRect(8, 16, W - 16, H - 32);
        x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(20, 30); x.lineTo(60, 110); x.lineTo(40, 170); x.moveTo(60, 110); x.lineTo(110, 140); x.moveTo(60, 110); x.lineTo(95, 40); x.stroke();
      });
      const phone = new THREE.Mesh(rbox(0.36, 0.62, 0.06, 0.04), [mat('#111'), mat('#111'), mat('#111'), mat('#111'), new THREE.MeshBasicMaterial({ map: c.tex }), mat('#111')]);
      phone.position.set(0, -1.18, 0.24); phone.rotation.x = -0.3; ch.armR.add(phone); ch.phone = phone;
    },
  },
  kais: {
    name: 'KAÏS', tag: '#1f3f8a', seed: 2, skin: '#b98457', beard: '#2a1a12', brow: '#1a110b', shirt: '#1f2f4f', sleeve: '#1f2f4f', pants: '#c9b48a', shoes: '#5a3a22',
    hair: (ch, mat) => {
      const top = new THREE.Mesh(rbox(1.06, 0.26, 1.06, 0.1), mat('#17110c', 0.9)); top.position.y = 1.0; ch.headPivot.add(top);
      const back = new THREE.Mesh(rbox(1.06, 0.55, 0.2, 0.08), mat('#17110c', 0.9)); back.position.set(0, 0.78, -0.47); ch.headPivot.add(back);
      // red pen behind the right ear
      const pen = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 16), mat('#d0121b', 0.35));
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 16), mat('#dddddd', 0.3, { metalness: 0.7 })); tip.position.y = -0.37; tip.rotation.x = Math.PI;
      pen.add(body, tip); pen.rotation.set(0.2, 0, 1.25); pen.position.set(0.54, 0.62, -0.05);
      ch.headPivot.add(pen); ch.pen = pen; ch.penHome = { p: pen.position.clone(), r: pen.rotation.clone(), parent: ch.headPivot };
    },
    dress: (ch, mat) => { // white tee showing at the collar
      const tee = new THREE.Mesh(rbox(0.34, 0.12, 0.05, 0.02), mat('#f2f2f2')); tee.position.set(0, 1.08, 0.31); ch.torso.add(tee);
    },
  },
  taous: {
    name: 'MAMIE TAOUS', tag: '#c8102e', seed: 3, skin: '#d9a57a', glasses: true, brow: '#8a8a8a', blush: 'rgba(230,100,100,0.45)', pants: '#7a1020', shoes: '#3a2418',
    dress: (ch, mat) => {
      const pat = kabylePattern(512, 512, '#c8102e');
      const dm = new THREE.MeshStandardMaterial({ map: pat.tex, roughness: 0.8 });
      ch.torso.children[0].material = dm;
      // long dress skirt hides most of the legs
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.78, 0.82, 6, 1), dm); skirt.position.y = -0.38; ch.hips.add(skirt);
      ch.armL.children[0].material = ch.armR.children[0].material = mat('#c8102e');
      // belt of wool
      const belt = new THREE.Mesh(rbox(1.1, 0.12, 0.66, 0.04), mat('#f2c200')); belt.position.y = 0.06; ch.torso.add(belt);
    },
    hair: (ch, mat) => { // patterned headscarf + grey fringe + knot
      const pat = canvasTex(256, 256, (x, W) => {
        x.fillStyle = '#f0a400'; x.fillRect(0, 0, W, W);
        for (let i = 0; i < 70; i++) { const px = (i * 97) % W, py = (i * 61 + (i % 3) * 17) % W; x.fillStyle = ['#b3121b', '#1f7a3a', '#7a1fa0'][i % 3]; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(px + Math.cos(k * 1.26) * 6, py + Math.sin(k * 1.26) * 6, 4, 0, Math.PI * 2); x.fill(); } x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(px, py, 3, 0, Math.PI * 2); x.fill(); }
      });
      const sm = new THREE.MeshStandardMaterial({ map: pat.tex, roughness: 0.85 });
      const top = new THREE.Mesh(rbox(1.12, 0.42, 1.12, 0.16), sm); top.position.y = 1.02; ch.headPivot.add(top);
      const back = new THREE.Mesh(rbox(1.12, 0.8, 0.22, 0.1), sm); back.position.set(0, 0.62, -0.5); ch.headPivot.add(back);
      const fringe = new THREE.Mesh(rbox(0.9, 0.1, 0.06, 0.03), mat('#cfcfcf')); fringe.position.set(0, 0.86, 0.5); ch.headPivot.add(fringe);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), sm); knot.position.set(0.5, 1.15, -0.2); ch.headPivot.add(knot);
      for (let k = 0; k < 9; k++) { const fr = new THREE.Mesh(rbox(0.05, 0.16, 0.05, 0.02), mat(['#b3121b', '#1f7a3a', '#111'][k % 3])); fr.position.set(-0.48 + k * 0.12, 0.2, -0.6); ch.headPivot.add(fr); }
    },
    props: (ch, mat) => { // the blue biscuit tin (archives) in her left hand
      const tin = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 48), mat('#1b4fa3', 0.35, { metalness: 0.4 }));
      const lidTex = canvasTex(256, 256, (x, W) => { x.fillStyle = '#1b4fa3'; x.fillRect(0, 0, W, W); x.strokeStyle = '#ffffff'; x.lineWidth = 6; for (let r = 30; r < 120; r += 26) { x.beginPath(); x.arc(W / 2, W / 2, r, 0, Math.PI * 2); x.stroke(); } });
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.07, 48), [mat('#1b4fa3', 0.35, { metalness: 0.4 }), new THREE.MeshStandardMaterial({ map: lidTex.tex, roughness: 0.35, metalness: 0.3 }), mat('#1b4fa3')]);
      lid.position.y = 0.18;
      const papers = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.26, 32), mat('#efe6cf'));
      papers.position.y = 0.04;
      tin.add(body, papers, lid);
      tin.position.set(0.35, -1.15, 0.4); tin.rotation.x = 0.15;
      ch.armL.add(tin); ch.tin = tin; ch.lid = lid;
    },
  },
};
