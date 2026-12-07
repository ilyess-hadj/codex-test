// Episode 02, part 1 (voices received so far): tribunal shadow-play → salon (Taz, Nanna, Tino) → dive into
// Nanna's head → 1999 map → the train driven by Nanna → « T'étais déjà vieille ! » → « Skout wlidi, wella ma takoulch ! »
import * as THREE from 'three';
import { makeFamily, pose } from './family.js';
import { buildSalon } from './salon.js';
import { buildTribunal, animTribunal, buildTrain, animTrain } from './ep02sets.js';
import { toonify, outline, makeLook } from './look.js';
import { mesh, rbox, TM } from './cast.js';

const W = 1080, H = 1920;
const EV = await (await fetch('./ep02-events.json')).json();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const prog = (t, a, b) => clamp((t - a) / (b - a));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// words: each line split evenly (weighted by length) over its spoken duration
const WORDS = [];
for (const L of EV.lines) {
  const ws = L.text.split(' ').reduce((a, w) => { if (/^[!?;:,.]+$/.test(w) && a.length) a[a.length - 1] += '\u00a0' + w; else a.push(w); return a; }, []), tot = ws.reduce((s, w) => s + w.length + 2, 0); let acc = 0;
  for (const w of ws) { const d = L.d * (w.length + 2) / tot; WORDS.push({ who: L.who, w, t: L.t + acc, d, hl: (L.hl || []).some((h) => w.startsWith(h)) ? (L.red ? 'red' : 'y') : null }); acc += d; }
}

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a0f1c');
const salon = buildSalon(scene);
const fam = makeFamily(); const { nanna, tino, taz } = fam;
scene.add(nanna.group, tino.group, taz.group);
const trib = buildTribunal(scene), train = buildTrain(scene, nanna);
// tea glass in Nanna's left hand
const tea = new THREE.Group(); tea.position.set(0, -0.98, 0.22); nanna.armL.add(tea);
tea.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.3, 16), new THREE.MeshStandardMaterial({ color: '#d1862a', roughness: 0.05, transparent: true, opacity: 0.85 })));
// Taz's phone (invented news app, no logo)
function phoneTex(x, w, h) {
  x.fillStyle = '#0d1420'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#e8eef6'; x.font = '800 30px Poppins'; x.fillText('ALERTE INFO', 26, 70);
  x.fillStyle = '#ff3b30'; x.fillRect(26, 86, 120, 6);
  x.fillStyle = '#9fb0c4'; x.fillRect(26, 120, w - 52, 220);
  x.fillStyle = '#0b0d12'; for (const [cx, s] of [[110, 1], [200, 1.05]]) { x.beginPath(); x.arc(cx, 190, 22 * s, 0, 7); x.fill(); x.fillRect(cx - 28 * s, 214, 56 * s, 126); }
  x.fillStyle = '#e8eef6'; x.font = '700 26px Poppins'; ['Bolloré giflé', 'au tribunal', 'de Paris'].forEach((l, i) => x.fillText(l, 26, 390 + i * 34));
}
const phone = new THREE.Group(); phone.position.set(0, -1.05, 0.3); phone.rotation.set(-1.3, 0, 0); taz.armR.add(phone);
mesh(rbox(0.52, 0.06, 0.95, 0.04), new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.3 }), 0, 0, 0, phone);
const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.88), new THREE.MeshBasicMaterial({ map: TM(phoneTex, 300, 560).map }));
scr.rotation.x = -Math.PI / 2; scr.position.y = 0.035; phone.add(scr); scr.userData.keepPBR = true;
toonify(scene); outline(scene, 0.026);
const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 900);
const look = makeLook(renderer, scene, camera, W, H);

// ---------------- helpers ----------------
const SHOTS = EV.shots;
function shotAt(t) { let k = 0; SHOTS.forEach((s, i) => { if (t >= s.t) k = i; }); const a = SHOTS[k].t, b = k + 1 < SHOTS.length ? SHOTS[k + 1].t : EV.end; return { k: SHOTS[k].k, a, b, u: prog(t, a, b), i: k }; }
function mouthFor(who, t) {
  let m = 0;
  for (const w of WORDS) if (w.who === who && t >= w.t && t < w.t + w.d) {
    const u = (t - w.t) / w.d, syl = Math.max(1, Math.round(w.d / 0.11));
    m = Math.max(m, Math.abs(Math.sin(u * Math.PI * syl)) * 0.85);
  }
  return m;
}
const tmp = new THREE.Vector3();
function headPos(ch) { ch.head.getWorldPosition(tmp); return tmp.clone().add(V(0, ch.spec.body.headS * 0.5, 0)); }
const SALON = ['taz1', 'n1', 'taz2', 'tino1', 'dive', 'taz3', 'skout', 'out'];
function setWorld(k) {
  const inSalon = SALON.includes(k), inTrain = k === 'train' || k === 'cab';
  salon.group.visible = inSalon; trib.group.visible = k === 'trib'; train.group.visible = inTrain;
  nanna.group.visible = inSalon || inTrain; tino.group.visible = taz.group.visible = inSalon;
  scene.background.set(k === 'trib' ? '#c3cdd8' : inTrain ? '#f0e0c0' : '#0a0f1c');
  if (inSalon) {
    nanna.group.position.set(0.1, 0, 2.6); nanna.group.rotation.y = 0;
    tino.group.position.set(-2.0, 0, 1.6); tino.group.rotation.y = 0.35;
    taz.group.position.set(2.1, 0, 1.7); taz.group.rotation.y = -0.4;
  }
}

// ---------------- animation ----------------
function animate(t, s) {
  setWorld(s.k);
  salon.motes.material.uniforms.t.value = t;
  if (s.k === 'trib') animTribunal(trib, t, { hand: 1.4, slap: EV.slap, point: 2.8, police: 3.2 });
  const inTrain = s.k === 'train' || s.k === 'cab';
  // NANNA
  const sl = EV.slipper, whip = s.k === 'skout' && t >= sl - 0.08, wu = prog(t, sl - 0.08, sl + 0.14);
  const out = whip ? lerp(0.35, 2.2, easeOut(wu)) + Math.sin(prog(t, sl + 0.14, sl + 0.6) * Math.PI * 3) * 0.12 * (1 - prog(t, sl + 0.14, sl + 0.6)) : 0.35;
  if (inTrain) {
    animTrain(train, nanna, t - 20.4, { speed: 6 });
    const honk = EV.honk.some((h) => t > h - 0.2 && t < h + 0.7);
    if (s.k === 'cab') nanna.group.rotation.y = 0.08;
    pose(nanna, t, s.k === 'cab' ? { armUpR: honk ? 2.5 : 2.2, armOutR: 0.5, look: 0 } : { armUpR: 0.9 + Math.sin(t * 9) * 0.15, armOutR: 0.3, look: 0.4 });
    nanna.setFace({ eyes: honk ? 'wide' : 'happy', brows: 'up', grin: !honk, smile: 0.8, mouth: honk ? 0.6 : 0 });
    tea.visible = false;
  } else {
    nanna.slipper.visible = s.k === 'skout'; nanna.slipper.rotation.set(0.3, 0, -0.6);
    tea.visible = !nanna.slipper.visible; train.cap.visible = false;
    pose(nanna, t, {
      armUpR: whip ? 0.15 : 0.12, armOutR: whip ? out : 0.12, armOutL: 0.35, armUpL: 0.05,
      look: s.k === 'skout' ? -0.1 : 0.1 + Math.sin(t * 0.7) * 0.05, tilt: s.k === 'skout' ? 0.08 : 0.04,
      nod: s.k === 'n1' && t > 10.4 && t < 10.9 ? Math.sin(prog(t, 10.4, 10.9) * Math.PI) * 0.12 : 0,
    });
    const nm = mouthFor('nanna', t);
    if (s.k === 'skout') nanna.setFace({ eyes: 'narrow', brows: 'angry', smirk: false, grin: false, smile: -0.2, mouth: Math.max(nm, 0.05), lookX: 0 });
    else nanna.setFace({ eyes: t > 10.5 && t < 11.0 ? 'wink' : 'narrow', brows: 'up', smirk: nm < 0.05, grin: false, smile: 0.5, mouth: nm, lookX: 0.2 });
  }
  // TAZ
  const zm = mouthFor('taz', t);
  const holdPhone = s.k === 'taz1' ? smooth(prog(t, 5.6, 5.95)) : 0;
  phone.visible = s.k === 'taz1'; phone.rotation.x = Math.PI / 2 + holdPhone * 0.62 * 2.2;
  pose(taz, t, { look: s.k === 'taz1' ? -0.15 : -0.45, armUpR: holdPhone * 0.62, armOutR: holdPhone * -0.75, lean: 0, nod: s.k === 'taz3' ? -0.08 : 0 });
  if (s.k === 'taz3') taz.setFace({ eyes: 'wide', brows: 'up', mouth: Math.max(zm, 0.25), smile: 0.2, lookX: -0.5 });
  else if (s.k === 'taz1') taz.setFace({ eyes: 'wide', brows: 'up', mouth: zm, smile: 0.6, lookX: -0.3 });
  else taz.setFace({ eyes: 'narrow', brows: 'skeptic', mouth: zm, smile: 0.1, smirk: zm < 0.05, lookX: -0.6 });
  // TINO
  const tm = mouthFor('tino', t);
  pose(tino, t, { look: 0.4, tilt: s.k === 'tino1' ? 0.1 : 0.06 });
  tino.setFace({ eyes: s.k === 'tino1' ? 'wide' : 'open', brows: s.k === 'tino1' ? 'sad' : 'flat', mouth: tm, smile: 0.7, smirk: false, lookX: 0.6 });
}

function cameraAt(t, s) {
  const u = s.u; let p, l, fov = 36;
  scene.updateMatrixWorld(true);
  if (s.k === 'trib' || s.k === 'quote') {
    const e = smooth(clamp(t / 3.8));
    p = V(-60.4, 1.8, lerp(16, 13.5, e)); l = V(-60.4, 2.6, 0); fov = 34;
    if (t > EV.slap && t < EV.slap + 0.5) { const k = Math.exp(-(t - EV.slap) * 9) * 0.18; p.x += Math.sin(t * 95) * k; p.y += Math.cos(t * 80) * k; }
  } else if (s.k === 'taz1') {
    const h = headPos(taz), e = smooth(u);
    p = h.clone().add(V(lerp(-1.0, -0.6, e), lerp(-0.1, 0.1, e), lerp(6.0, 5.2, e))); l = h.clone().add(V(0.15, -0.6, 0));
  } else if (s.k === 'n1') {
    const h = headPos(nanna), e = smooth(u);
    p = V(0.3, 2.6, 14).lerp(V(0.0, h.y + 0.5, h.z + 6.6), e); l = V(0.1, 2.7, 0.8).lerp(h.clone().add(V(0, 0.1, 0)), e);
  } else if (s.k === 'taz2' || s.k === 'taz3') {
    const h = headPos(taz), d = s.k === 'taz3' ? lerp(3.6, 4.3, easeOut(prog(u, 0, 0.3))) : lerp(5.0, 4.5, u);
    p = h.clone().add(V(-1.1, 0.35, d)); l = h.clone().add(V(-0.25, 0.05, 0));
  } else if (s.k === 'tino1') {
    const h = headPos(tino), d = lerp(5.0, 4.4, u);
    p = h.clone().add(V(1.0, 0.35, d)); l = h.clone().add(V(0.25, 0.05, 0));
  } else if (s.k === 'dive' || s.k === 'map') {
    const h = headPos(nanna), e = easeIn(s.k === 'map' ? 1 : u);
    p = h.clone().add(V(lerp(-0.3, 0.22, e), lerp(0.4, 0.05, e), lerp(5.0, 0.95, e))); l = h.clone().add(V(lerp(0, 0.22, e), lerp(0.1, 0.03, e), 0));
    fov = lerp(36, 30, e);
  } else if (s.k === 'train') {
    const tx = train.train.position.x + train.group.position.x, e = smooth(u);
    p = V(tx + lerp(14, 9, e), lerp(2.2, 3.4, e), lerp(17, 15, e)); l = V(tx - 2, 3.0, 0); fov = 40;
  } else if (s.k === 'cab') {
    const tx = train.train.position.x + train.group.position.x, e = smooth(u);
    p = V(tx - 1.8, 5.2, lerp(10.5, 9.0, e)); l = V(tx - 1.8, 5.0, 0); fov = 36;
    if (EV.honk.some((h) => t > h && t < h + 0.5)) { const k = 0.05; p.x += Math.sin(t * 90) * k; p.y += Math.cos(t * 70) * k; }
  } else { // skout / out
    const h = headPos(nanna), e = smooth(s.k === 'out' ? 1 : u);
    p = h.clone().add(V(lerp(-1.2, -1.0, e), 0.4, lerp(6.4, 5.4, e))); l = h.clone().add(V(0.4, -0.1, 0));
    const sl = EV.slipper; if (t >= sl + 0.1 && t < sl + 0.6) { const k = Math.exp(-(t - sl - 0.1) * 10) * 0.12; p.x += Math.sin((t - sl) * 90) * k; p.y += Math.cos((t - sl) * 75) * k; }
  }
  return { p, l, fov };
}
function flashAt(t, s) {
  let f = 0;
  for (const sh of SHOTS) if (sh.t > 0) f = Math.max(f, Math.exp(-Math.max(0, t - sh.t) * 14) * (t >= sh.t ? 0.12 : 0));
  if (t >= EV.slap - 0.04) f = Math.max(f, Math.exp(-(t - EV.slap + 0.04) * 7) * 0.45 * (s.k === 'trib'));
  if (t >= 15.7 && t < 16.4) f = Math.max(f, easeIn(prog(t, 15.7, 16.4)) * 0.9);
  if (t >= 16.4) f = Math.max(f, Math.exp(-(t - 16.4) * 5) * 0.9);
  if (t >= 25.0) f = Math.max(f, Math.exp(-(t - 25.0) * 8) * 0.6);
  return f;
}
function dreamAt(t, s) {
  if (s.k === 'dive') return easeIn(s.u) * 0.8;
  if (s.k === 'train' || s.k === 'cab') return 0.45;
  return 0;
}

// ---------------- overlay ----------------
const ov = document.getElementById('ov').getContext('2d');
function word(text, x, y, size, fill, popT) {
  const sc = 0.7 + 0.3 * easeOut(clamp(popT / 0.09)) + Math.sin(clamp(popT / 0.18) * Math.PI) * 0.06;
  ov.save(); ov.translate(x, y); ov.scale(sc, sc);
  ov.font = `800 ${size}px Poppins`; ov.textAlign = 'center'; ov.textBaseline = 'middle'; ov.lineJoin = 'round';
  ov.lineWidth = size * 0.16; ov.strokeStyle = '#111'; ov.shadowColor = 'rgba(0,0,0,0.4)'; ov.shadowOffsetY = size * 0.06; ov.strokeText(text, 0, 0);
  ov.shadowColor = 'transparent'; ov.fillStyle = fill; ov.fillText(text, 0, 0); ov.restore();
}
function pill(text, x, y, color, popT, size = 40) {
  const sc = easeOut(clamp(popT / 0.15)); if (sc <= 0) return;
  ov.save(); ov.translate(x, y); ov.scale(sc, sc); ov.font = `800 ${size}px Poppins`; const w = ov.measureText(text).width + 46, h = size * 1.6;
  ov.fillStyle = color; ov.strokeStyle = '#fff'; ov.lineWidth = 5; ov.beginPath(); ov.roundRect(-w / 2, -h / 2, w, h, h / 2); ov.fill(); ov.stroke();
  ov.fillStyle = '#fff'; ov.textAlign = 'center'; ov.textBaseline = 'middle'; ov.fillText(text, 0, 2); ov.restore();
}
function label(text, x, y, color = 'rgba(255,255,255,0.9)', size = 42) {
  ov.save(); ov.font = `400 ${size}px Anton`; ov.fillStyle = color; ov.textAlign = 'left'; ov.fillText(text, x, y); ov.fillRect(x, y + 14, ov.measureText(text).width, 5); ov.restore();
}
function wrap(text, x, y, maxW, lh) {
  const ws = text.split(' '); let line = '', yy = y;
  for (const w of ws) { if (ov.measureText(line + w).width > maxW && line) { ov.fillText(line.trim(), x, yy); line = ''; yy += lh; } line += w + ' '; }
  ov.fillText(line.trim(), x, yy); return yy;
}
// the black card with the real, sourced quote
function quoteCard(t) {
  const u = prog(t, 3.8, 4.1);
  ov.fillStyle = '#05070b'; ov.fillRect(0, 0, W, H);
  const QUOTE = '« Vous êtes un voleur, vous avez volé Michel Rocard ! »', n = Math.floor(QUOTE.length * prog(t, 3.95, 4.9));
  ov.save(); ov.globalAlpha = u; ov.font = '800 74px Poppins'; ov.fillStyle = '#fff'; ov.textAlign = 'center';
  const yy = wrap(QUOTE.slice(0, n), W / 2, 820, 900, 96);
  ov.font = '600 30px Poppins'; ov.fillStyle = 'rgba(255,255,255,0.6)';
  if (t > 4.9) { ov.globalAlpha = prog(t, 4.9, 5.1); ov.fillText('Crié au tribunal de Paris, 7 décembre 2026', W / 2, yy + 110); ov.fillText('Sources : franceinfo · Ouest-France · AFP', W / 2, yy + 154); }
  ov.restore();
}
// 1999 map: schematic West Africa, Niger landlocked, the rail drawn to the sea, Nanna's little train
const LON0 = -9, LAT0 = 24, K = 40, MY = 420;
const P = ([lo, la]) => [(lo - LON0) * K + 20, (LAT0 - la) * K + MY];
const NIGER = [[0.2, 14.9], [1.3, 15.3], [3.6, 15.6], [4.2, 16.9], [4.2, 19.1], [5.8, 19.4], [9, 21], [12, 23.5], [14.2, 22.6], [15.2, 21], [15.9, 20.4], [15.5, 16.9], [13.6, 13.7], [12.3, 13.1], [10.6, 13.3], [8.5, 12.9], [5.6, 13.8], [3.6, 11.7], [2.8, 12.4], [2.1, 11.9], [0.9, 13.0]];
const BENIN = [[0.8, 10.9], [1.4, 11.4], [2.8, 12.4], [3.6, 11.7], [3.6, 10.3], [2.7, 9.0], [2.7, 6.4], [1.6, 6.2], [1.6, 9.0]];
const BURKINA = [[-5.4, 10.4], [-4.5, 9.6], [-2.9, 9.6], [-2.7, 11.0], [0.0, 11.0], [0.8, 10.9], [1.4, 11.4], [2.1, 11.9], [0.9, 13.0], [0.2, 14.9], [-0.7, 15.1], [-2.0, 14.2], [-3.1, 13.6], [-4.4, 12.5], [-5.5, 11.3]];
const COAST = [[-9, 4.6], [-7.5, 4.4], [-5, 5.1], [-2, 4.8], [0, 5.8], [1.6, 6.2], [2.7, 6.4], [4.5, 6.3], [5.5, 5.0], [6.5, 4.3], [8.5, 4.6], [9.6, 3.8], [17, 3.8]];
const RAIL = [[-1.5, 12.4], [2.1, 13.5], [2.6, 9.35], [2.4, 6.37]]; // Ouagadougou → Niamey → Parakou → Cotonou
function poly(pts, fill, stroke) { ov.beginPath(); pts.forEach((q, i) => { const [x, y] = P(q); i ? ov.lineTo(x, y) : ov.moveTo(x, y); }); ov.closePath(); if (fill) { ov.fillStyle = fill; ov.fill(); } if (stroke) { ov.strokeStyle = stroke; ov.lineWidth = 3; ov.stroke(); } }
function railPoint(f) {
  const seg = []; let tot = 0;
  for (let i = 1; i < RAIL.length; i++) { const a = P(RAIL[i - 1]), b = P(RAIL[i]), d = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([a, b, d]); tot += d; }
  let r = f * tot; for (const [a, b, d] of seg) { if (r <= d) return [a[0] + (b[0] - a[0]) * r / d, a[1] + (b[1] - a[1]) * r / d, seg]; r -= d; }
  const last = seg[seg.length - 1][1]; return [last[0], last[1], seg];
}
function mapCard(t) {
  const u = prog(t, 16.4, 16.8), dr = prog(t, 17.6, 19.6);
  ov.save(); ov.globalAlpha = u;
  ov.fillStyle = '#e9d8b4'; ov.fillRect(0, 0, W, H);
  // ocean
  ov.beginPath(); COAST.forEach((q, i) => { const [x, y] = P(q); i ? ov.lineTo(x, y) : ov.moveTo(x, y); }); ov.lineTo(W, H); ov.lineTo(0, H); ov.closePath(); ov.fillStyle = '#7fa9b8'; ov.fill();
  ov.strokeStyle = '#4b6f7c'; ov.lineWidth = 3; ov.stroke();
  const pulse = 0.5 + 0.5 * Math.sin(t * 6);
  poly(BURKINA, '#d8c29a', '#7a5a3a'); poly(BENIN, '#d8c29a', '#7a5a3a'); poly(NIGER, `rgba(214,120,90,${0.55 + 0.25 * pulse * (t < 17.8)})`, '#7a3a2a');
  ov.fillStyle = '#3a2414'; ov.font = '400 44px Anton'; ov.textAlign = 'center';
  let [x, y] = P([9, 17.5]); ov.fillText('NIGER', x, y);
  ov.font = '700 26px Poppins'; ov.fillText('aucun accès à la mer', x, y + 36);
  [x, y] = P([-3.2, 10.4]); ov.font = '400 30px Anton'; ov.fillText('BURKINA', x, y);
  [x, y] = P([4.6, 8.6]); ov.fillText('BÉNIN', x, y);
  [x, y] = P([3, 3.2]); ov.font = '400 34px Anton'; ov.fillStyle = '#2c4c58'; ov.fillText('OCÉAN ATLANTIQUE', x, y);
  // the rail, drawn progressively, dashed like sleepers
  const [hx, hy, seg] = railPoint(dr);
  ov.strokeStyle = '#1b1b1b'; ov.lineWidth = 9; ov.lineCap = 'round'; ov.beginPath(); let first = true, r = dr * seg.reduce((s, q) => s + q[2], 0);
  for (const [a, b, d] of seg) { if (r <= 0) break; if (first) { ov.moveTo(a[0], a[1]); first = false; } const f = Math.min(1, r / d); ov.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); r -= d; }
  ov.stroke(); ov.strokeStyle = '#e9d8b4'; ov.lineWidth = 3; ov.setLineDash([6, 14]); ov.stroke(); ov.setLineDash([]);
  for (const [nm, q, dx] of [['Ouagadougou', [-1.5, 12.4], -10], ['Niamey', [2.1, 13.5], 18], ['Cotonou', [2.4, 6.37], 18]]) {
    const [cx, cy] = P(q); ov.fillStyle = '#1b1b1b'; ov.beginPath(); ov.arc(cx, cy, 10, 0, 7); ov.fill();
    ov.font = '700 26px Poppins'; ov.textAlign = dx < 0 ? 'right' : 'left'; ov.fillText(nm, cx + dx, cy - 14);
  }
  // Nanna's train on the line: red loco, pink hijab dot, a puff
  if (dr > 0) {
    ov.save(); ov.translate(hx, hy); ov.fillStyle = '#c8202a'; ov.strokeStyle = '#111'; ov.lineWidth = 3;
    ov.beginPath(); ov.roundRect(-26, -20, 52, 30, 6); ov.fill(); ov.stroke();
    ov.fillStyle = '#e78fb0'; ov.beginPath(); ov.arc(-8, -30, 11, 0, 7); ov.fill(); ov.stroke();
    ov.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 3; i++) { const k = (t * 2 + i / 3) % 1; ov.beginPath(); ov.arc(16 + k * 20, -30 - k * 40, 6 + k * 10, 0, 7); ov.fill(); }
    ov.restore();
  }
  ov.textAlign = 'left'; ov.fillStyle = '#3a2414'; ov.font = '400 120px Anton'; ov.fillText('1999', 60, 300);
  ov.font = '700 30px Poppins'; ov.fillText('Un projet : relier le Niger à la mer par le rail', 64, 352);
  ov.font = '600 24px Poppins'; ov.fillStyle = 'rgba(58,36,20,0.7)'; ov.fillText('Carte et tracé schématiques', 64, H - 300);
  ov.restore();
}
function drawOverlay(t, s) {
  ov.clearRect(0, 0, W, H);
  if (s.k === 'quote') quoteCard(t);
  if (s.k === 'map') mapCard(t);
  if (s.k === 'trib') {
    label('PARIS · 7 DÉCEMBRE 2026', 60, 150);
    ov.save(); ov.font = '600 26px Poppins'; ov.fillStyle = 'rgba(255,255,255,0.8)'; ov.fillText('Reconstitution en ombres · personnes anonymisées', 60, 210); ov.restore();
  }
  const dreamy = s.k === 'map' || s.k === 'train' || s.k === 'cab' || (s.k === 'dive' && s.u > 0.85);
  if (dreamy) label('RECONSTITUTION', 60, 140, 'rgba(40,25,10,0.85)', 46);
  const tags = { taz1: ['TAZ', '#2f6fb3'], n1: ['NANNA', '#c0506a'], taz2: ['TAZ', '#2f6fb3'], tino1: ['TINO', '#b3121b'], taz3: ['TAZ', '#2f6fb3'], skout: ['NANNA', '#c0506a'] };
  if (tags[s.k]) pill(tags[s.k][0], W / 2, 250, tags[s.k][1], t - s.a - 0.08);
  if (s.k === 'taz1' && t > 6.6) pill('BOLLORÉ GIFLÉ AU TRIBUNAL', W / 2, 1560, '#ff3b30', t - 6.6, 44);
  if (s.k === 'cab' || s.k === 'train') for (const h of EV.honk) if (t > h && t < h + 0.9) word('TUUUT !', W / 2, 520, 130, '#ffd60a', t - h);
  const cur = WORDS.filter((w) => t >= w.t && t < Math.min(s.b, w.t + Math.max(w.d, 0.18) + 0.12) && w.t >= s.a).pop();
  if (cur) word(cur.w, W / 2, 1400, cur.w.length > 10 ? 96 : 118, cur.hl === 'red' ? '#ff3b30' : cur.hl ? '#ffd60a' : '#ffffff', t - cur.t);
  ov.save(); ov.font = '600 24px Poppins'; ov.fillStyle = 'rgba(255,255,255,0.55)'; ov.textAlign = 'right'; ov.fillText('contenu IA · fiction + faits sourcés', W - 40, H - 60); ov.restore();
  if (s.k === 'out') { ov.fillStyle = `rgba(0,0,0,${smooth(prog(t, EV.fadeOut, EV.end))})`; ov.fillRect(0, 0, W, H); }
}

window.renderAt = function renderAt(t) {
  const s = shotAt(t);
  animate(t, s);
  const c = cameraAt(t, s);
  camera.position.copy(c.p); camera.fov = c.fov; camera.lookAt(c.l); camera.updateProjectionMatrix();
  scene.updateMatrixWorld(true);
  look.render(t, { dream: dreamAt(t, s), flash: flashAt(t, s), highTint: s.k === 'trib' ? '#e6eeff' : undefined });
  drawOverlay(t, s);
  return 1;
};
window.READY = true;
