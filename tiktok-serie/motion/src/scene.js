// Signature scene, LANTERNE look: « J'étais là, wlidi » → dream dive into Nanna's head → 1944 reconstitution
// → « Wow, t'étais aussi vieille… » → « Skout wlidi… » (slipper) → back to the dream.
import * as THREE from 'three';
import { makeFamily, pose } from './family.js';
import { buildSalon, buildFlashback } from './salon.js';
import { toonify, outline, makeLook } from './look.js';

const W = 1080, H = 1920;
const EV = await (await fetch('./scene-events.json')).json();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const prog = (t, a, b) => clamp((t - a) / (b - a));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a0f1c');
const salon = buildSalon(scene), fb = buildFlashback(scene);
const fam = makeFamily(); const { nanna, tino, taz } = fam;
scene.add(nanna.group, tino.group, taz.group);
// tea glass in Nanna's left hand (flashback: she serves the writer)
const tea = new THREE.Group(); tea.position.set(0, -0.98, 0.22); nanna.armL.add(tea);
tea.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.3, 16), new THREE.MeshStandardMaterial({ color: '#d1862a', roughness: 0.05, transparent: true, opacity: 0.85 })));
const mint = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: '#3fa35a' })); mint.position.y = 0.17; tea.add(mint);
toonify(scene); outline(scene, 0.026);
const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 200);
const look = makeLook(renderer, scene, camera, W, H);

// ---------------- helpers ----------------
const SHOTS = EV.shots;
function shotAt(t) { let k = 0; SHOTS.forEach((s, i) => { if (t >= s.t) k = i; }); const a = SHOTS[k].t, b = k + 1 < SHOTS.length ? SHOTS[k + 1].t : EV.end; return { k: SHOTS[k].k, a, b, u: prog(t, a, b), i: k }; }
function mouthFor(who, t) {
  let m = 0;
  for (const w of EV.words) if (w.who === who && t >= w.t && t < w.t + w.d) {
    const u = (t - w.t) / w.d, syl = Math.max(1, Math.round(w.d / 0.11));
    m = Math.max(m, Math.abs(Math.sin(u * Math.PI * syl)) * 0.85);
  }
  return m;
}
const tmp = new THREE.Vector3();
function headPos(ch) { ch.head.getWorldPosition(tmp); return tmp.clone().add(V(0, ch.spec.body.headS * 0.5, 0)); }
function placeSalon() {
  nanna.group.position.set(0.1, 0, 2.6); nanna.group.rotation.y = 0;
  tino.group.position.set(-2.0, 0, 1.6); tino.group.rotation.y = 0.35;
  taz.group.position.set(2.1, 0, 1.7); taz.group.rotation.y = -0.4;
  tino.group.visible = taz.group.visible = true;
}
function placeFlashback() {
  nanna.group.position.set(58.5, 0, 1.4); nanna.group.rotation.y = 0.25;
  tino.group.visible = taz.group.visible = false;
}

// ---------------- animation ----------------
function animate(t, s) {
  const inFb = s.k === 'fb1' || s.k === 'fb2';
  inFb ? placeFlashback() : placeSalon();
  salon.motes.material.uniforms.t.value = t; fb.motes.material.uniforms.t.value = t;
  // NANNA
  const sl = EV.slipper;
  const whip = t >= sl - 0.08 && s.k === 'skout';
  const wu = prog(t, sl - 0.08, sl + 0.14);
  const out = whip ? lerp(0.35, 2.2, easeOut(wu)) + Math.sin(prog(t, sl + 0.14, sl + 0.6) * Math.PI * 3) * 0.12 * (1 - prog(t, sl + 0.14, sl + 0.6)) : 0.35;
  nanna.slipper.visible = s.k === 'skout';
  nanna.slipper.rotation.set(0.3, 0, -0.6);
  tea.visible = !nanna.slipper.visible;
  const serve = inFb ? smooth(prog(t, 7.9, 8.6)) * (1 - smooth(prog(t, 9.8, 10.3))) : 0;
  pose(nanna, t, {
    armUpR: whip ? 0.15 : 0.12, armOutR: whip ? out : 0.12, armOutL: inFb ? 0.1 : 0.35, armUpL: inFb ? 0.25 + serve * 0.35 : 0.05,
    look: inFb ? 0.35 : s.k === 'skout' ? -0.1 : 0.1 + Math.sin(t * 0.7) * 0.05, tilt: s.k === 'skout' ? 0.08 : 0.04, nod: s.k === 's1' && t > 1.3 && t < 1.8 ? Math.sin(prog(t, 1.3, 1.8) * Math.PI) * 0.12 : 0,
  });
  const nm = mouthFor('nanna', t);
  if (s.k === 'skout' && t < EV.sweet) nanna.setFace({ eyes: 'narrow', brows: 'angry', smirk: false, grin: false, smile: -0.2, mouth: Math.max(nm, 0.05), lookX: 0 });
  else if (s.k === 'skout') nanna.setFace({ eyes: nm > 0.05 ? 'open' : 'happy', brows: 'up', smirk: false, grin: false, smile: 0.7, mouth: nm, lookX: 0 });
  else if (inFb) nanna.setFace({ eyes: 'happy', brows: 'up', grin: true, smirk: false, smile: 0.7, mouth: 0 });
  else nanna.setFace({ eyes: t > 1.2 && t < 2.2 ? 'wink' : 'narrow', brows: 'up', smirk: nm < 0.05, grin: false, smile: 0.5, mouth: nm, lookX: 0.2 });
  // TAZ
  const zm = mouthFor('taz', t);
  pose(taz, t, { look: -0.45, lean: 0, nod: s.k === 'taz2' ? -0.08 : 0 });
  if (s.k === 'taz2') taz.setFace({ eyes: 'wide', brows: 'up', mouth: Math.max(zm, 0.25), smile: 0.2, lookX: -0.5 });
  else taz.setFace({ eyes: 'narrow', brows: 'skeptic', mouth: zm, smile: 0.1, smirk: zm < 0.05, lookX: -0.6 });
  // TINO
  const tm = mouthFor('tino', t);
  pose(tino, t, { look: 0.4, tilt: s.k === 'tino1' ? 0.1 : 0.06 });
  tino.setFace({ eyes: s.k === 'tino1' ? 'wide' : 'open', brows: s.k === 'tino1' ? 'sad' : 'flat', mouth: tm, smile: 0.7, smirk: false, lookX: 0.6 });
}

function cameraAt(t, s) {
  const u = s.u; let p, l, fov = 36;
  scene.updateMatrixWorld(true);
  if (s.k === 's1') {
    const h = headPos(nanna), e = smooth(u);
    p = V(0.3, 2.6, 18).lerp(V(0.0, h.y + 0.5, h.z + 6.8), e); l = V(0.1, 2.7, 0.8).lerp(h.clone().add(V(0, 0.1, 0)), e);
  } else if (s.k === 'taz1' || s.k === 'taz2') {
    const h = headPos(taz), d = s.k === 'taz2' ? lerp(3.6, 4.3, easeOut(prog(u, 0, 0.3))) : lerp(5.0, 4.5, u);
    p = h.clone().add(V(-1.1, 0.35, d)); l = h.clone().add(V(-0.25, 0.05, 0));
  } else if (s.k === 'tino1') {
    const h = headPos(tino), d = lerp(5.0, 4.4, u);
    p = h.clone().add(V(1.0, 0.35, d)); l = h.clone().add(V(0.25, 0.05, 0));
  } else if (s.k === 'dive') {
    const h = headPos(nanna), e = easeIn(u);
    p = h.clone().add(V(lerp(-0.3, 0.22, e), lerp(0.4, 0.05, e), lerp(5.0, 0.95, e))); l = h.clone().add(V(lerp(0, 0.22, e), lerp(0.1, 0.03, e), 0));
    fov = lerp(36, 30, e);
  } else if (s.k === 'fb1') {
    const e = smooth(u);
    p = V(57.4, 3.1, 10.5).lerp(V(57.9, 3.0, 8.6), e); l = V(60.1, 2.6, -0.2);
  } else if (s.k === 'skout') {
    const h = headPos(nanna), e = smooth(u);
    p = h.clone().add(V(lerp(-1.2, -1.0, e), 0.4, lerp(6.4, 5.4, e))); l = h.clone().add(V(0.4, -0.1, 0));
    const sl = EV.slipper; if (t >= sl + 0.1 && t < sl + 0.6) { const k = Math.exp(-(t - sl - 0.1) * 10) * 0.12; p.x += Math.sin((t - sl) * 90) * k; p.y += Math.cos((t - sl) * 75) * k; }
  } else { // fb2
    const e = smooth(u);
    p = V(56.6, 2.9, 7.2).lerp(V(57.3, 2.9, 5.6), e); l = V(59.6, 2.7, 0.2);
  }
  return { p, l, fov };
}
function flashAt(t) {
  let f = 0;
  for (const s of SHOTS) if (s.t > 0) f = Math.max(f, Math.exp(-Math.max(0, t - s.t) * 14) * (t >= s.t ? 0.12 : 0));
  if (t >= 7.6) f = Math.max(f, Math.exp(-(t - 7.6) * 5) * 0.9); // into the dream
  if (t >= 6.9 && t < 7.6) f = Math.max(f, easeIn(prog(t, 6.9, 7.6)) * 0.9);
  if (t >= 15.2) f = Math.max(f, Math.exp(-(t - 15.2) * 6) * 0.5);
  return f;
}
function dreamAt(t, s) {
  if (s.k === 'dive') return easeIn(s.u) * 0.8;
  if (s.k === 'fb1' || s.k === 'fb2') return 0.8;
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
const QUOTE = 'Mal nommer un objet, c\'est ajouter au malheur de ce monde.';
function typed(t) {
  const [a, b] = EV.typing; const n = Math.floor(QUOTE.length * prog(t, a, b)); if (t < a) return;
  ov.save(); ov.fillStyle = 'rgba(243,234,216,0.92)'; ov.strokeStyle = 'rgba(40,25,10,0.8)'; ov.lineWidth = 3;
  ov.beginPath(); ov.roundRect(90, 300, 900, 300, 10); ov.fill(); ov.stroke();
  ov.font = '600 46px "Courier New", monospace'; ov.fillStyle = '#2a1a0e'; ov.textAlign = 'left'; ov.textBaseline = 'top';
  const txt = QUOTE.slice(0, n), words = txt.split(' '); let line = '', y = 340; const lines = [];
  for (const w of words) { if (ov.measureText(line + w).width > 820) { lines.push(line); line = ''; } line += w + ' '; }
  lines.push(line); lines.forEach((ln, i) => ov.fillText(ln, 130, y + i * 62));
  if (n < QUOTE.length && Math.floor(t * 6) % 2 === 0) { const lw = ov.measureText(lines[lines.length - 1]).width; ov.fillRect(130 + lw, y + (lines.length - 1) * 62, 24, 48); }
  ov.font = '700 30px Poppins'; ov.fillStyle = '#6b4a2a'; ov.fillText('— Albert Camus, « Poésie 44 », 1944', 130, 545);
  ov.restore();
}
function drawOverlay(t, s) {
  ov.clearRect(0, 0, W, H);
  const inFb = s.k === 'fb1' || s.k === 'fb2';
  if (inFb || (s.k === 'dive' && s.u > 0.85)) {
    ov.save(); ov.font = '400 46px Anton'; ov.fillStyle = 'rgba(40,25,10,0.85)'; ov.textAlign = 'left'; ov.fillText('RECONSTITUTION', 60, 140); ov.fillRect(60, 156, 300, 5); ov.restore();
  }
  if (s.k === 'fb1') typed(t);
  const tags = { taz1: ['TAZ', '#2f6fb3'], tino1: ['TINO', '#b3121b'], taz2: ['TAZ', '#2f6fb3'], skout: ['NANNA', '#c0506a'], s1: ['NANNA', '#c0506a'] };
  if (tags[s.k] && !(s.k === 's1' && t < 0.3)) pill(tags[s.k][0], W / 2, 250, tags[s.k][1], t - s.a - (s.k === 's1' ? 0.3 : 0.08));
  const cur = EV.words.filter((w) => t >= w.t && t < Math.min(s.b, w.t + Math.max(w.d, 0.18) + 0.12) && w.t >= s.a).pop();
  if (cur) word(cur.w, W / 2, 1400, cur.w.length > 10 ? 96 : 118, cur.hl === 'red' ? '#ff3b30' : cur.hl ? '#ffd60a' : '#ffffff', t - cur.t);
  if (t > EV.fadeOut) { ov.fillStyle = `rgba(0,0,0,${smooth(prog(t, EV.fadeOut, EV.end))})`; ov.fillRect(0, 0, W, H); }
}

window.renderAt = function renderAt(t) {
  const s = shotAt(t);
  animate(t, s);
  const c = cameraAt(t, s);
  camera.position.copy(c.p); camera.fov = c.fov; camera.lookAt(c.l); camera.updateProjectionMatrix();
  scene.updateMatrixWorld(true);
  look.render(t, { dream: dreamAt(t, s), flash: flashAt(t) });
  drawOverlay(t, s);
  return 1;
};
window.READY = true;
