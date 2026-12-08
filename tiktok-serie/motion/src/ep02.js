// Episode 02, part 1 (voices received so far): the real courthouse footage → it shrinks into Taz's phone in the
// salon → Nanna, Tino → dive into Nanna's head → 1999 as a 3D paper diorama → the train driven by Nanna →
// « T'étais déjà vieille ! » → « Skout wlidi, wella ma takoulch ! »
import * as THREE from 'three';
import { makeFamily, pose } from './family.js';
import { buildSalon } from './salon.js';
import { buildTribunal, animTribunal, buildTrain, animTrain } from './ep02sets.js';
import { toonify, outline, makeLook } from './look.js';
import { mesh, rbox, TM } from './cast.js';
import { buildMap, animMap, mapCamera, faceSigns } from './map3d.js';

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
const trib = buildTribunal(scene), train = buildTrain(scene, nanna), map = buildMap(scene);
// the real footage, frame by frame (private screening only; source watermark kept)
const CL = EV.clip;
const FR = await Promise.all([...Array(CL.frames)].map((_, i) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = `assets/gifle/g_${String(i + 1).padStart(4, '0')}.jpg`; })));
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
const SALON = ['clip', 'taz1', 'n1', 'taz2', 'tino1', 'dive', 'taz3', 'skout', 'out'];
function setWorld(k) {
  const inSalon = SALON.includes(k), inTrain = k === 'train' || k === 'cab';
  salon.group.visible = inSalon; trib.group.visible = false; train.group.visible = inTrain; map.group.visible = k === 'map';
  nanna.group.visible = inSalon || inTrain; tino.group.visible = taz.group.visible = inSalon;
  scene.background.set(k === 'map' ? '#f3dcae' : inTrain ? '#f0e0c0' : '#0a0f1c');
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
  if (s.k === 'map') animMap(map, t - EV.map0);
  const inTrain = s.k === 'train' || s.k === 'cab';
  // NANNA
  const sl = EV.slipper, whip = s.k === 'skout' && t >= sl - 0.08, wu = prog(t, sl - 0.08, sl + 0.14);
  const out = whip ? lerp(0.35, 2.2, easeOut(wu)) + Math.sin(prog(t, sl + 0.14, sl + 0.6) * Math.PI * 3) * 0.12 * (1 - prog(t, sl + 0.14, sl + 0.6)) : 0.35;
  if (inTrain) {
    animTrain(train, nanna, t - 25.7, { speed: 6 });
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
      nod: s.k === 'n1' && t > 11.7 && t < 12.2 ? Math.sin(prog(t, 11.7, 12.2) * Math.PI) * 0.12 : 0,
    });
    const nm = mouthFor('nanna', t);
    if (s.k === 'skout') nanna.setFace({ eyes: 'narrow', brows: 'angry', smirk: false, grin: false, smile: -0.2, mouth: Math.max(nm, 0.05), lookX: 0 });
    else nanna.setFace({ eyes: t > 11.8 && t < 12.3 ? 'wink' : 'narrow', brows: 'up', smirk: nm < 0.05, grin: false, smile: 0.5, mouth: nm, lookX: 0.2 });
  }
  // TAZ
  const zm = mouthFor('taz', t);
  const holdPhone = s.k === 'clip' ? 1 : s.k === 'taz1' ? 1 : 0;
  phone.visible = s.k === 'taz1' || s.k === 'clip'; phone.rotation.x = Math.PI / 2 + holdPhone * 0.62 * 2.2;
  pose(taz, t, { look: s.k === 'taz1' || s.k === 'clip' ? -0.15 : -0.45, armUpR: holdPhone * 0.62, armOutR: holdPhone * -0.75, lean: 0, nod: s.k === 'taz3' ? -0.08 : 0 });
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
  if (s.k === 'map') {
    const c = mapCamera(map, t - EV.map0); return c;
  } else if (s.k === 'taz1' || s.k === 'clip') {
    const h = headPos(taz), e = s.k === 'clip' ? 0 : smooth(u);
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
  } else if (s.k === 'dive') {
    const h = headPos(nanna), e = easeIn(u);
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
  if (t >= 17.0 && t < 17.7) f = Math.max(f, easeIn(prog(t, 17.0, 17.7)) * 0.9);   // into the dream
  if (t >= 17.7) f = Math.max(f, Math.exp(-(t - 17.7) * 5) * 0.9);
  if (t >= 25.4 && t < 25.7) f = Math.max(f, easeIn(prog(t, 25.4, 25.7)) * 0.7);   // whip from the map to the train
  if (t >= 25.7) f = Math.max(f, Math.exp(-(t - 25.7) * 7) * 0.7);
  if (t >= 30.3) f = Math.max(f, Math.exp(-(t - 30.3) * 8) * 0.6);
  return f;
}
function dreamAt(t, s) {
  if (s.k === 'dive') return easeIn(s.u) * 0.8;
  if (s.k === 'train' || s.k === 'cab') return 0.45;
  if (s.k === 'map') return 0.22;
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
// the real footage: full screen, then pulled into the phone's screen
const fr = (t) => FR[Math.min(CL.frames - 1, Math.max(0, Math.floor(t * CL.fps)))];
const pv = new THREE.Vector3();
function toPx(v) { pv.copy(v).project(camera); return [(pv.x * 0.5 + 0.5) * W, (-pv.y * 0.5 + 0.5) * H]; }
function quad(img, TL, TR, BL) {
  if (!img) return; const w = img.width, h = img.height;
  ov.save(); ov.setTransform((TR[0] - TL[0]) / w, (TR[1] - TL[1]) / w, (BL[0] - TL[0]) / h, (BL[1] - TL[1]) / h, TL[0], TL[1]); ov.drawImage(img, 0, 0); ov.restore();
}
function phoneCorners() {
  scr.updateMatrixWorld(true);
  return [toPx(scr.localToWorld(new THREE.Vector3(-0.23, 0.44, 0))), toPx(scr.localToWorld(new THREE.Vector3(0.23, 0.44, 0))), toPx(scr.localToWorld(new THREE.Vector3(-0.23, -0.44, 0)))];
}
function clip(t, s) {
  const img = fr(t);
  if (s.k === 'clip') {
    ov.drawImage(img, 0, 0, W, H);
    const [qa, qb] = CL.quote;
    if (t > qa && t < qb) {
      const k = t - qa;
      word('« Vous avez volé', W / 2, 1650, 88, '#ffffff', k);
      if (k > 0.55) word('Michel Rocard ! »', W / 2, 1765, 88, '#ffd60a', k - 0.55);
    }
    return;
  }
  const [pa, pb] = CL.pull, e = easeOut(prog(t, pa, pb)) * smooth(prog(t, pa, pb) * 0.6 + 0.4 * prog(t, pa, pb));
  const [TL, TR, BL] = phoneCorners(), F = [[0, 0], [W, 0], [0, H]];
  const L = (a, b) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
  quad(img, L(F[0], TL), L(F[1], TR), L(F[2], BL));
}
function drawOverlay(t, s) {
  ov.clearRect(0, 0, W, H);
  if (s.k === 'clip' || s.k === 'taz1') clip(t, s);
  const dreamy = s.k === 'train' || s.k === 'cab' || (s.k === 'dive' && s.u > 0.85);
  if (dreamy) label('RECONSTITUTION', 60, 140, 'rgba(40,25,10,0.85)', 46);
  const tags = { taz1: ['TAZ', '#2f6fb3'], n1: ['NANNA', '#c0506a'], taz2: ['TAZ', '#2f6fb3'], tino1: ['TINO', '#b3121b'], taz3: ['TAZ', '#2f6fb3'], skout: ['NANNA', '#c0506a'] };
  if (tags[s.k]) pill(tags[s.k][0], W / 2, 250, tags[s.k][1], t - s.a - 0.08);
  if (s.k === 'cab' || s.k === 'train') for (const h of EV.honk) if (t > h && t < h + 0.9) word('TUUUT !', W / 2, 520, 130, '#ffd60a', t - h);
  const cur = WORDS.filter((w) => t >= w.t && t < Math.min(s.b, w.t + Math.max(w.d, 0.18) + 0.12) && w.t >= s.a).pop();
  if (cur) word(cur.w, W / 2, 1400, cur.w.length > 10 ? 96 : 118, cur.hl === 'red' ? '#ff3b30' : cur.hl ? '#ffd60a' : '#ffffff', t - cur.t);
  if (s.k === 'out') { ov.fillStyle = `rgba(0,0,0,${smooth(prog(t, EV.fadeOut, EV.end))})`; ov.fillRect(0, 0, W, H); }
}

window.renderAt = function renderAt(t) {
  const s = shotAt(t);
  animate(t, s);
  const c = cameraAt(t, s);
  camera.position.copy(c.p); camera.fov = c.fov; camera.lookAt(c.l); camera.updateProjectionMatrix();
  if (s.k === 'map') { faceSigns(map, camera.position); for (const q of map.puffs) { const w = new THREE.Vector3(); q.getWorldPosition(w); if (w.distanceTo(camera.position) < 3.2) q.visible = false; } }
  scene.updateMatrixWorld(true);
  look.render(t, { dream: dreamAt(t, s), flash: flashAt(t, s) });
  drawOverlay(t, s);
  return 1;
};
window.READY = true;
