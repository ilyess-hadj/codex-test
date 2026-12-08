// Episode 02, complete: the real courthouse footage → it shrinks into Taz's phone in the salon → Nanna, Tino →
// dive into Nanna's head → 1999 as a 3D paper diorama → the train driven by Nanna → « T'étais déjà vieille ! » →
// « Skout wlidi » → back into the dream: Rocard (silhouette), the money that never comes, 2014, « sans eux » →
// both versions as on-screen text → the years of trials → the real slap in slow motion → NON PROUVÉ → the salon
// gags (« une gifle ça règle rien », « la claquette c'est l'éducation ») → Nanna's last word → end card.
import * as THREE from 'three';
import { makeFamily, pose } from './family.js';
import { buildSalon, buildFlashback } from './salon.js';
import { buildTribunal, animTribunal, buildTrain, animTrain } from './ep02sets.js';
import { toonify, outline, makeLook } from './look.js';
import { mesh, rbox, TM } from './cast.js';
import { buildMap, animMap, mapCamera, faceSigns, MAPB } from './map3d.js';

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
for (const L of [...EV.lines, ...EV.caps]) {
  const ws = L.text.split(' ').reduce((a, w) => { if (/^[!?;:,.»…]+$/.test(w) && a.length) a[a.length - 1] += '\u00a0' + w; else a.push(w); return a; }, []), tot = ws.reduce((s, w) => s + w.length + 2, 0); let acc = 0;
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
const trib = buildTribunal(scene), train = buildTrain(scene, nanna), map = buildMap(scene), office = buildFlashback(scene);
// light for Nanna's last word, standing in front of the real footage
const finLight = new THREE.Group(); scene.add(finLight);
finLight.add(new THREE.HemisphereLight(0xfff0dc, 0x5a4030, 1.15));
const fk = new THREE.DirectionalLight(0xffe2c0, 2.4); fk.position.set(-3, 7, 8); finLight.add(fk, fk.target);
const rim = new THREE.DirectionalLight(0xffb36b, 1.6); rim.position.set(4, 5, -4); finLight.add(rim, rim.target);
const bgCol = new THREE.Color('#0a0f1c'), bgTex = new THREE.Texture(); bgTex.colorSpace = THREE.SRGBColorSpace;
bgTex.repeat.set(0.64, 0.64); bgTex.offset.set(0.2, 0.36);   // the upper part of the footage, without its news banner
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
const SALON = ['clip', 'taz1', 'n1', 'taz2', 'tino1', 'dive', 'taz3', 'skout', 'dive2', 'tino2', 'n7', 'taz4', 'n8'];
const MAPB_SHOTS = ['money', 'y2014', 'bosio', 'proces'];
function setWorld(k) {
  const inSalon = SALON.includes(k), inTrain = k === 'train' || k === 'cab', inMap = k === 'map' || MAPB_SHOTS.includes(k);
  salon.group.visible = inSalon; trib.group.visible = false; train.group.visible = inTrain; map.group.visible = inMap;
  office.group.visible = k === 'rocard'; finLight.visible = k === 'final';
  nanna.group.visible = inSalon || inTrain || k === 'rocard' || k === 'final'; tino.group.visible = taz.group.visible = inSalon;
  scene.background = k === 'final' ? bgTex : bgCol;
  bgCol.set(inMap ? '#f3dcae' : inTrain ? '#f0e0c0' : k === 'rocard' ? '#1a120c' : '#0a0f1c');
  if (k === 'rocard') { nanna.group.position.set(58.4, 0, 1.6); nanna.group.rotation.y = 0.35; }
  if (k === 'final') { nanna.group.position.set(0, 0, 0); nanna.group.rotation.y = 0.12; }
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
  if (s.k === 'map') animMap(map, t - EV.map0, 'A');
  if (MAPB_SHOTS.includes(s.k)) animMap(map, Math.min(t - EV.mapB0, MAPB.end), 'B');
  if (s.k === 'rocard') office.motes.material.uniforms.t.value = t;
  if (s.k === 'final') { const im = FR[Math.min(CL.frames - 1, Math.floor(105 + (t - 89.4) * 9.4))]; if (im && bgTex.image !== im) { bgTex.image = im; bgTex.needsUpdate = true; } }
  const inTrain = s.k === 'train' || s.k === 'cab';
  // NANNA
  const sl = EV.slipper, whip = s.k === 'skout' && t >= sl - 0.08, wu = prog(t, sl - 0.08, sl + 0.14);
  const out = whip ? lerp(0.35, 2.2, easeOut(wu)) + Math.sin(prog(t, sl + 0.14, sl + 0.6) * Math.PI * 3) * 0.12 * (1 - prog(t, sl + 0.14, sl + 0.6)) : 0.35;
  if (inTrain) {
    animTrain(train, nanna, t - 37.1, { speed: 6 });
    const honk = EV.honk.some((h) => t > h - 0.2 && t < h + 0.7);
    if (s.k === 'cab') nanna.group.rotation.y = 0.08;
    pose(nanna, t, s.k === 'cab' ? { armUpR: honk ? 2.5 : 2.2, armOutR: 0.5, look: 0 } : { armUpR: 0.9 + Math.sin(t * 9) * 0.15, armOutR: 0.3, look: 0.4 });
    nanna.setFace({ eyes: honk ? 'wide' : 'happy', brows: 'up', grin: !honk, smile: 0.8, mouth: honk ? 0.6 : 0 });
    tea.visible = false;
  } else {
    const n8 = s.k === 'n8', lift = n8 ? easeOut(prog(t, 85.0, 85.4)) : 0;
    nanna.slipper.visible = s.k === 'skout' || n8; nanna.slipper.rotation.set(0.3, 0, -0.6);
    tea.visible = !nanna.slipper.visible; train.cap.visible = false;
    const nm = mouthFor('nanna', t), laugh = (t > 82.4 && t < 83.3) || (t > 88.4 && t < 89.3);
    if (n8 || s.k === 'n7' || s.k === 'rocard' || s.k === 'final') {
      const wag = s.k === 'n7' && t > 81.1 && t < 82.4 ? Math.sin(t * 16) * 0.18 : 0;
      pose(nanna, t, s.k === 'rocard' ? { armUpL: 0.75, armOutL: 0.15, armUpR: 0.12, armOutR: 0.12, look: 0.35, tilt: 0.06, nod: t > 52.6 && t < 53.4 ? Math.sin(prog(t, 52.6, 53.4) * Math.PI) * 0.1 : 0 }
        : n8 ? { armUpR: lerp(0.12, 1.3, lift) + Math.sin(t * 11) * 0.12 * lift, armOutR: lerp(0.12, 0.35, lift), armOutL: 0.35, armUpL: 0.05, look: lerp(0.1, -0.35, lift), tilt: laugh ? Math.sin(t * 18) * 0.05 : 0.05 }
          : s.k === 'n7' ? { armUpR: 0.75 + wag, armOutR: 0.3, armOutL: 0.35, armUpL: 0.05, look: 0.05, tilt: laugh ? Math.sin(t * 18) * 0.05 : 0.04 }
            : { armUpR: 0.12, armOutR: 0.12, armOutL: 0.35, armUpL: 0.05, look: 0.05 + Math.sin(t * 0.6) * 0.05, tilt: 0.04 });
      const wink = s.k === 'final' && t > 94.55 && t < 95.2;
      if (laugh) nanna.setFace({ eyes: 'happy', brows: 'up', grin: true, smile: 1, mouth: 0.4 + Math.abs(Math.sin(t * 22)) * 0.4, lookX: 0 });
      else if (n8 && t < 86.6) nanna.setFace({ eyes: 'narrow', brows: 'angry', smirk: false, grin: false, smile: 0.1, mouth: nm, lookX: 0.4 });
      else nanna.setFace({ eyes: wink ? 'wink' : s.k === 'rocard' ? 'happy' : 'narrow', brows: 'up', smirk: nm < 0.05, grin: false, smile: 0.6, mouth: nm, lookX: s.k === 'rocard' ? 0.5 : 0.1 });
    } else {
    pose(nanna, t, {
      armUpR: whip ? 0.15 : 0.12, armOutR: whip ? out : 0.12, armOutL: 0.35, armUpL: 0.05,
      look: s.k === 'skout' ? -0.1 : 0.1 + Math.sin(t * 0.7) * 0.05, tilt: s.k === 'skout' ? 0.08 : 0.04,
      nod: s.k === 'n1' && t > 11.7 && t < 12.2 ? Math.sin(prog(t, 11.7, 12.2) * Math.PI) * 0.12 : 0,
    });
    if (s.k === 'skout') nanna.setFace({ eyes: 'narrow', brows: 'angry', smirk: false, grin: false, smile: -0.2, mouth: Math.max(nm, 0.05), lookX: 0 });
    else nanna.setFace({ eyes: t > 11.8 && t < 12.3 ? 'wink' : 'narrow', brows: 'up', smirk: nm < 0.05, grin: false, smile: 0.5, mouth: nm, lookX: 0.2 });
    }
  }
  // TAZ
  const zm = mouthFor('taz', t);
  const holdPhone = s.k === 'clip' ? 1 : s.k === 'taz1' ? 1 : 0;
  phone.visible = s.k === 'taz1' || s.k === 'clip'; phone.rotation.x = Math.PI / 2 + holdPhone * 0.62 * 2.2;
  const flinch = s.k === 'n8' ? easeOut(prog(t, 85.15, 85.45)) * (1 - prog(t, 88.3, 88.9)) : 0;
  taz.group.position.x += flinch * 0.35; taz.group.rotation.y += flinch * -0.35;
  pose(taz, t, { look: s.k === 'taz1' || s.k === 'clip' ? -0.15 : -0.45, armUpR: holdPhone * 0.62 + flinch * 0.95, armOutR: holdPhone * -0.75 - flinch * 0.6, armUpL: flinch * 0.95, armOutL: flinch * -0.6, tilt: flinch * -0.12, nod: s.k === 'taz3' ? -0.08 : flinch * -0.1 });
  if (flinch > 0.05) taz.setFace({ eyes: 'wide', brows: 'sad', mouth: 0.35, smile: -0.2, lookX: -0.8 });
  else if (s.k === 'taz4') taz.setFace({ eyes: 'narrow', brows: 'skeptic', mouth: zm, smile: 0.5, smirk: zm < 0.05, lookX: -0.7 });
  else if (s.k === 'taz3') taz.setFace({ eyes: 'wide', brows: 'up', mouth: Math.max(zm, 0.25), smile: 0.2, lookX: -0.5 });
  else if (s.k === 'taz1') taz.setFace({ eyes: 'wide', brows: 'up', mouth: zm, smile: 0.6, lookX: -0.3 });
  else taz.setFace({ eyes: 'narrow', brows: 'skeptic', mouth: zm, smile: 0.1, smirk: zm < 0.05, lookX: -0.6 });
  // TINO
  const tm = mouthFor('tino', t);
  pose(tino, t, { look: 0.4, tilt: s.k === 'tino1' || s.k === 'tino2' ? 0.1 : 0.06 });
  if (s.k === 'tino2') tino.setFace({ eyes: 'open', brows: 'up', mouth: tm, smile: 0.2, smirk: false, lookX: 0.6 });
  else tino.setFace({ eyes: s.k === 'tino1' ? 'wide' : 'open', brows: s.k === 'tino1' ? 'sad' : 'flat', mouth: tm, smile: 0.7, smirk: false, lookX: 0.6 });
}

function cameraAt(t, s0) {
  let s = s0;
  const u = s0.u; let p, l, fov = 36;
  scene.updateMatrixWorld(true);
  if (s.k === 'map') return mapCamera(map, t - EV.map0, 'A');
  if (MAPB_SHOTS.includes(s.k)) { const c = mapCamera(map, Math.min(t - EV.mapB0, MAPB.end), 'B'); if (s.k !== 'money' && s.k !== 'y2014') c.p.add(V(Math.sin(t * 0.4) * 0.15, 0, 0)); return c; }
  if (s.k === 'concl' || s.k === 'verdict' || s.k === 'end') return { p: V(0, 200, 0), l: V(0, 200, -1), fov: 36 };
  if (s.k === 'rocard') { const e = smooth(u); return { p: V(57.0, 3.7, 12.8).lerp(V(57.5, 3.4, 10.4), e), l: V(59.6, 2.7, -0.2).lerp(V(59.4, 2.8, 0.2), e), fov: 36 }; }
  if (s.k === 'final') { const h = headPos(nanna), e = smooth(u); return { p: h.clone().add(V(lerp(0.3, 0.1, e), lerp(0.2, 0.3, e), lerp(8.4, 7.4, e))), l: h.clone().add(V(-0.6, 0.75, 0)), fov: 36 }; }
  if (s.k === 'n8') { const e = smooth(u); return { p: V(lerp(0.9, 0.8, e), 3.4, lerp(13.6, 12.2, e)), l: V(0.75, 3.0, 2.0), fov: 36 }; }
  if (s.k === 'taz4') s = { ...s, k: 'taz2' };
  if (s.k === 'tino2') s = { ...s, k: 'tino1' };
  if (s.k === 'n7') { const h = headPos(nanna), e = smooth(u); p = h.clone().add(V(lerp(-0.4, -0.2, e), 0.3, lerp(5.6, 4.6, e))); l = h.clone().add(V(0.1, -0.15, 0)); return { p, l, fov }; }
  if (s.k === 'dive2') s = { ...s, k: 'dive' };
  if (s.k === 'taz1' || s.k === 'clip') {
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
  const into = (a, b, k) => { if (t >= a && t < b) f = Math.max(f, easeIn(prog(t, a, b)) * k); if (t >= b) f = Math.max(f, Math.exp(-(t - b) * 5) * k); };
  const hit = (a, k, r = 8) => { if (t >= a) f = Math.max(f, Math.exp(-(t - a) * r) * k); };
  into(17.0, 17.7, 0.9);   // into the dream
  into(36.8, 37.1, 0.7);   // whip from the map to the train
  hit(41.7, 0.6);          // back to the salon
  into(48.45, 48.9, 0.9);  // back into the dream
  into(53.6, 53.9, 0.6);   // office → map
  hit(73.7, 0.5); hit(78.3, 0.5); hit(89.4, 0.5);
  return f;
}
function dreamAt(t, s) {
  if (s.k === 'dive' || s.k === 'dive2') return easeIn(s.u) * 0.8;
  if (s.k === 'train' || s.k === 'cab') return 0.45;
  if (s.k === 'rocard') return 0.55;
  if (s.k === 'final') return 0.5;
  if (s.k === 'map' || MAPB_SHOTS.includes(s.k)) return 0.22;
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
// ---- full-screen 2D moments ----
function card(x, y, w, h, rot, bg, popT, draw) {
  const k = easeOut(clamp(popT / 0.25)); if (k <= 0) return;
  ov.save(); ov.translate(x + (1 - k) * -W, y); ov.rotate(rot); ov.globalAlpha = 1;
  ov.shadowColor = 'rgba(0,0,0,0.45)'; ov.shadowBlur = 30; ov.shadowOffsetY = 14; ov.fillStyle = bg; ov.fillRect(-w / 2, -h / 2, w, h);
  ov.shadowColor = 'transparent'; draw(w, h); ov.restore();
}
function txt(text, x, y, font, color, align = 'center') { ov.font = font; ov.fillStyle = color; ov.textAlign = align; ov.textBaseline = 'middle'; ov.fillText(text, x, y); }
function bosio(t) {
  ov.fillStyle = 'rgba(10,8,6,0.55)'; ov.fillRect(0, 0, W, H);
  card(W / 2, 560, 900, 330, -0.035, '#f6efe2', t - 65.75, (w, h) => {
    txt('BOSIO (Africarail) :', -w / 2 + 50, -h / 2 + 62, '800 44px Poppins', '#8a2a1a', 'left');
    ov.font = '400 74px Anton'; ov.fillStyle = '#1a120c'; ov.textAlign = 'left'; ov.textBaseline = 'middle';
    ov.font = '400 66px Anton'; wrap('« On nous a volé le projet ! »', -w / 2 + 50, -h / 2 + 150, w - 60, 80);
    txt('SA VERSION', w / 2 - 40, h / 2 - 40, '800 30px Poppins', 'rgba(26,18,12,0.5)', 'right');
  });
  card(W / 2, 960, 900, 330, 0.03, '#ffd60a', t - 67.15, (w, h) => {
    txt('LES PAYS :', -w / 2 + 50, -h / 2 + 62, '800 44px Poppins', '#15171c', 'left');
    ov.font = '400 70px Anton'; ov.fillStyle = '#15171c'; ov.textAlign = 'left'; ov.textBaseline = 'middle';
    wrap("l'accord de 1999 ne donnait pas d'exclusivité", -w / 2 + 50, -h / 2 + 150, w - 100, 82);
    txt('LEUR VERSION', w / 2 - 40, h / 2 - 40, '800 30px Poppins', 'rgba(21,23,28,0.55)', 'right');
  });
}
const GAVEL = [69.0, 69.45, 69.9, 70.35, 70.8, 71.25, 71.7, 72.15, 72.6, 73.05, 73.5];
function proces(t) {
  const lastHit = GAVEL.filter((g) => t >= g).pop() ?? -9, sh = Math.exp(-(t - lastHit) * 14) * 14;
  ov.save(); ov.translate(Math.sin(t * 91) * sh, Math.cos(t * 77) * sh);
  ov.fillStyle = '#efe3c8'; ov.fillRect(-40, -40, W + 80, H + 80);
  ov.fillStyle = 'rgba(120,90,50,0.07)'; for (let i = 0; i < 60; i++) ov.fillRect((i * 397) % W, (i * 811) % H, 3 + (i % 5), 3 + (i % 3));
  // the year counter
  const yr = Math.min(2026, 2015 + Math.floor(prog(t, 68.8, 73.3) * 11.99));
  txt(String(yr), W / 2, 520, '400 300px Anton', '#1a120c');
  txt('PROCÈS SUR PROCÈS', W / 2, 720, '800 56px Poppins', '#8a2a1a');
  // the paper pile
  const n = GAVEL.filter((g) => t >= g).length;
  for (let i = 0; i < n; i++) { ov.save(); ov.translate(W / 2 + Math.sin(i * 2.3) * 18, 1810 - i * 26); ov.rotate(Math.sin(i * 1.7) * 0.05); ov.fillStyle = i % 2 ? '#fffaf0' : '#f4ead6'; ov.shadowColor = 'rgba(0,0,0,0.25)'; ov.shadowBlur = 8; ov.fillRect(-300, -12, 600, 24); ov.restore(); }
  // stamps
  [['PLAINTE', 69.0, -0.12, 300, 930], ['ARBITRAGE', 70.35, 0.08, 760, 1030], ['APPEL', 71.7, -0.05, 330, 1150], ['ENCORE ?', 73.05, 0.1, 740, 1240]].forEach(([w, t0, r, x, y]) => {
    if (t < t0) return; const k = clamp((t - t0) / 0.12), sc = lerp(2.4, 1, k * k);
    ov.save(); ov.translate(x, y); ov.rotate(r); ov.scale(sc, sc); ov.globalAlpha = k * 0.9;
    ov.font = '400 96px Anton'; const ww = ov.measureText(w).width + 50; ov.strokeStyle = '#c81e2a'; ov.lineWidth = 9; ov.strokeRect(-ww / 2, -64, ww, 128);
    txt(w, 0, 4, '400 96px Anton', '#c81e2a'); ov.restore();
  });
  // the gavel, striking
  const ph = lastHit > 0 ? clamp((t - lastHit) / 0.45) : 0.5;
  ov.save(); ov.translate(900, 330); ov.rotate(0.35 - Math.sin(ph * Math.PI) * 0.8); ov.fillStyle = '#5a3418'; ov.fillRect(-14, 0, 28, 230); ov.fillStyle = '#3a2010'; ov.fillRect(-90, -50, 180, 80); ov.restore();
  ov.restore();
}
function concl(t) {
  const u = prog(t, 73.7, 75.8), img = FR[Math.round(lerp(36, 66, u))]; ov.fillStyle = '#000'; ov.fillRect(0, 0, W, H);
  if (img) { const z = lerp(1.0, 1.14, smooth(u)); ov.save(); ov.filter = 'contrast(1.12) saturate(0.8)'; ov.translate(W / 2, H * 0.42); ov.scale(z, z); ov.drawImage(img, -W / 2, -H * 0.42, W, H); ov.restore(); }
  const g = ov.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.7)'); ov.fillStyle = g; ov.fillRect(0, 0, W, H);
  ov.fillStyle = '#000'; ov.fillRect(0, 0, W, 150 * smooth(clamp(u * 3))); ov.fillRect(0, H - 150 * smooth(clamp(u * 3)), W, 150);
}
function verdict(t) {
  ov.fillStyle = '#000'; ov.fillRect(0, 0, W, H);
  const img = FR[66]; if (img) { ov.save(); ov.filter = 'grayscale(1) brightness(0.38) blur(2px)'; ov.translate(W / 2, H * 0.42); ov.scale(1.14, 1.14); ov.drawImage(img, -W / 2, -H * 0.42, W, H); ov.restore(); }
  const t0 = 76.05; if (t < t0 - 0.12) return;
  const k = clamp((t - t0 + 0.12) / 0.12), sc = lerp(2.6, 1, k * k) + (t > t0 ? Math.exp(-(t - t0) * 12) * 0.05 : 0);
  ov.save(); ov.translate(W / 2, 860); ov.rotate(-0.07); ov.scale(sc, sc); ov.globalAlpha = k;
  ov.strokeStyle = '#ff3b30'; ov.lineWidth = 14; ov.strokeRect(-410, -190, 820, 380); ov.lineWidth = 5; ov.strokeRect(-388, -168, 776, 336);
  txt('LE VOL ?', 0, -95, '400 92px Anton', '#ff3b30'); txt('NON PROUVÉ', 0, 50, '400 170px Anton', '#ff3b30'); ov.restore();
  if (t > 76.6) { ov.globalAlpha = smooth(prog(t, 76.6, 77.0)); txt("Aucun tribunal ne l'a reconnu à ce jour.", W / 2, 1180, '800 46px Poppins', '#ffffff'); ov.globalAlpha = 1; }
}
function endCard(t) {
  ov.fillStyle = '#0a0f1c'; ov.fillRect(0, 0, W, H);
  const a = 99.2, rows = [
    ['IL A VRAIMENT DIT ÇA ?', 330, '400 104px Anton', '#ffd60a', 0.1],
    ['« Vous avez volé Michel Rocard ! »', 600, '800 50px Poppins', '#ffffff', 0.5],
    ["→ OUI, il l'a crié.", 690, '800 58px Poppins', '#34c759', 0.9],
    ['Le vol du projet ?', 880, '800 50px Poppins', '#ffffff', 1.3],
    ['→ NON PROUVÉ', 970, '800 58px Poppins', '#ff3b30', 1.7],
    ['Une gifle ne règle rien.', 1180, '400 86px Anton', '#ffd60a', 2.1],
    ['Sources : vidéo CLPRESS (7/12/2026) · presse · reconstitution animée', 1700, '600 30px Poppins', 'rgba(255,255,255,0.6)', 2.4],
  ];
  for (const [s, y, f, c, d] of rows) { const k = easeOut(clamp((t - a - d) / 0.3)); if (k <= 0) continue; ov.globalAlpha = k; ov.save(); ov.translate(0, (1 - k) * 40); txt(s, W / 2, y, f, c); ov.restore(); }
  ov.globalAlpha = 1;
  ov.fillStyle = `rgba(0,0,0,${smooth(prog(t, EV.fadeOut, EV.end))})`; ov.fillRect(0, 0, W, H);
}
function drawOverlay(t, s) {
  ov.clearRect(0, 0, W, H);
  if (s.k === 'clip' || s.k === 'taz1') clip(t, s);
  if (s.k === 'bosio') bosio(t);
  if (s.k === 'proces') proces(t);
  if (s.k === 'concl') concl(t);
  if (s.k === 'verdict') verdict(t);
  if (s.k === 'end') { endCard(t); return; }
  const dreamy = s.k === 'train' || s.k === 'cab' || s.k === 'rocard' || ((s.k === 'dive' || s.k === 'dive2') && s.u > 0.85);
  if (dreamy) label('RECONSTITUTION', 60, 140, s.k === 'rocard' ? 'rgba(255,240,215,0.85)' : 'rgba(40,25,10,0.85)', 46);
  if (s.k === 'rocard' && t > 49.3) { ov.globalAlpha = smooth(prog(t, 49.3, 49.7)); label('MICHEL ROCARD', 60, 300, '#ffd60a', 64); txt('ancien Premier ministre · silhouette', 60, 360, '700 34px Poppins', 'rgba(255,240,215,0.85)', 'left'); ov.globalAlpha = 1; }
  const tags = { taz1: ['TAZ', '#2f6fb3'], n1: ['NANNA', '#c0506a'], taz2: ['TAZ', '#2f6fb3'], tino1: ['TINO', '#b3121b'], taz3: ['TAZ', '#2f6fb3'], skout: ['NANNA', '#c0506a'], tino2: ['TINO', '#b3121b'], n7: ['NANNA', '#c0506a'], taz4: ['TAZ', '#2f6fb3'], n8: ['NANNA', '#c0506a'] };
  if (tags[s.k]) pill(tags[s.k][0], W / 2, 250, tags[s.k][1], t - s.a - 0.08);
  if (s.k === 'cab' || s.k === 'train') for (const h of EV.honk) if (t > h && t < h + 0.9) word('TUUUT !', W / 2, 520, 130, '#ffd60a', t - h);
  const cur = WORDS.filter((w) => t >= w.t && t < Math.min(s.b, w.t + Math.max(w.d, 0.18) + 0.12) && w.t >= s.a).pop();
  if (cur && s.k !== 'verdict') word(cur.w, W / 2, s.k === 'final' ? 980 : s.k === 'concl' ? 1700 : 1400, cur.w.length > 10 ? 96 : 118, cur.hl === 'red' ? '#ff3b30' : cur.hl ? '#ffd60a' : '#ffffff', t - cur.t);
}

window.renderAt = function renderAt(t) {
  const s = shotAt(t);
  animate(t, s);
  const c = cameraAt(t, s);
  camera.position.copy(c.p); camera.fov = c.fov; camera.lookAt(c.l); camera.updateProjectionMatrix();
  if (map.group.visible) { faceSigns(map, camera.position); for (const q of map.puffs) { const w = new THREE.Vector3(); q.getWorldPosition(w); if (w.distanceTo(camera.position) < 4.2) q.visible = false; } }
  scene.updateMatrixWorld(true);
  look.render(t, { dream: dreamAt(t, s), flash: flashAt(t, s) });
  drawOverlay(t, s);
  return 1;
};
window.READY = true;
