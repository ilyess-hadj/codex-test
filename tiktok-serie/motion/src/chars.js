// Character prototype: the trio in a toy-block Marseille street, word-by-word captions, name tags.
import * as THREE from 'three';
import { makeCharacter, poseCharacter, SPECS } from './blocky.js';
import { buildStreet } from './street.js';

const W = 1080, H = 1920;
const EV = await (await fetch('./chars-events.json')).json();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const prog = (t, a, b) => clamp((t - a) / (b - a));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.3, 600);
scene.add(new THREE.HemisphereLight(0xdcefff, 0x9a8a6a, 1.5));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.position.set(22, 40, 26); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 });
sun.shadow.bias = -0.0005; sun.shadow.radius = 3;
scene.add(sun, sun.target);
buildStreet(scene);

const kiwi = makeCharacter(SPECS.kiwi), kais = makeCharacter(SPECS.kais), taous = makeCharacter(SPECS.taous);
scene.add(kiwi.group, kais.group, taous.group);
kais.group.position.set(-2.3, 0, 3.0); kais.group.rotation.y = 0.25;
taous.group.position.set(2.3, 0, 3.0); taous.group.rotation.y = -0.3;
// pen in Kaïs's hand (swapped with the ear pen at the grab)
const handPen = kais.pen.clone(); handPen.position.set(0.05, -1.25, 0.25); handPen.rotation.set(-1.2, 0, 0); handPen.visible = false; kais.armR.add(handPen);

// ---------------- speech: mouth from word timings ----------------
function mouthFor(who, t) {
  let m = 0;
  for (const w of EV.words) if (w.who === who && t >= w.t && t < w.t + w.d) {
    const u = (t - w.t) / w.d; const syl = Math.max(1, Math.round(w.d / 0.11));
    m = Math.max(m, Math.abs(Math.sin(u * Math.PI * syl)) * 0.9);
  }
  return m;
}
const speaking = (who, t) => EV.words.some((w) => w.who === who && t >= w.t - 0.05 && t < w.t + w.d + 0.1);

// ---------------- animation ----------------
function animate(t) {
  // KIWI: runs in, skids, phone up
  const stop = EV.kiwiStop;
  const ku = prog(t, 0, stop);
  const kz = lerp(-26, 4.2, easeOut(ku));
  kiwi.group.position.set(0, 0, t < 7 ? kz : 4.2);
  kiwi.group.rotation.y = 0;
  const running = t < stop ? 1 - smooth(prog(t, stop - 0.25, stop)) : 0;
  const skid = t >= stop && t < stop + 0.4 ? Math.sin(prog(t, stop, stop + 0.4) * Math.PI) * 0.25 : 0;
  poseCharacter(kiwi, t, {
    walk: running, phase: t * 15,
    armUpR: t > stop ? smooth(prog(t, stop, stop + 0.2)) * 0.55 : 0, armOutR: 0.15,
    lean: -skid, nod: speaking('kiwi', t) ? Math.sin(t * 18) * 0.05 : 0,
    look: t > 7 ? Math.sin(t * 2) * 0.1 : 0,
  });
  kiwi.setFace({ eyes: 'wide', brows: 'up', mouth: mouthFor('kiwi', t), smile: 0.6 });

  // KAÏS: calm, grabs the pen, points it
  const [g0, g1] = EV.penGrab;
  const reach = t < g0 ? 0 : t < g1 ? smooth(prog(t, g0, g1)) : 1 - smooth(prog(t, g1, g1 + 0.25)) * 0.45;
  const fp = smooth(prog(t, EV.facepalm, EV.facepalm + 0.2));
  kais.pen.visible = t < g1; handPen.visible = t >= g1;
  poseCharacter(kais, t, {
    armUpR: Math.max(reach * 1.08, fp * 1.05), armOutR: reach * 0.35 + fp * 0.2,
    look: t < 2.7 ? -0.2 : lerp(-0.2, 0.05, smooth(prog(t, 2.7, 3.0))) - (t > 7 ? 0.35 : 0) + (t > EV.facepalm ? 0.3 : 0),
    nod: t > EV.facepalm ? fp * 0.25 : speaking('kais', t) ? 0.06 : 0,
    tilt: t > 3.4 && t < 4.6 ? -0.08 : 0,
  });
  kais.setFace({ eyes: t > EV.facepalm ? 'closed' : 'calm', brows: t > 3.3 && t < 4.6 ? 'skeptic' : 'flat', mouth: mouthFor('kais', t), smile: t > 3.3 && t < 4.6 ? 0.15 : 0.1 });

  // MAMIE TAOUS: tin up, opens, closes with a bang
  const [o0, o1] = EV.lidOpen, cl = EV.lidClose;
  const lidUp = t < o0 ? 0 : t < cl - 0.12 ? easeOut(prog(t, o0, o1)) : 1 - prog(t, cl - 0.12, cl);
  taous.lid.position.y = 0.22 + lidUp * 0.55; taous.lid.rotation.z = lidUp * 0.5; taous.lid.position.x = lidUp * 0.25;
  const bang = t >= cl && t < cl + 0.25 ? Math.sin(prog(t, cl, cl + 0.25) * Math.PI) : 0;
  poseCharacter(taous, t, {
    armUpL: 0.28 + bang * 0.08, armOutL: -0.2,
    look: t > 7 ? 0.35 + Math.sin(t * 3) * 0.12 : 0.1, nod: speaking('taous', t) ? 0.08 : bang * -0.1,
  });
  taous.setFace({ eyes: t > 5.3 && t < 6.2 ? 'calm' : (t > cl && t < cl + 0.4 ? 'closed' : 'open'), brows: t > 7 ? 'skeptic' : 'flat', mouth: mouthFor('taous', t), smile: 0.45 });
}

// ---------------- cameras: four hard cuts ----------------
const SHOTS = [
  { a: { p: V(0.5, 2.3, 15.5), l: V(0.2, 2.8, -6) }, b: { p: V(0.2, 2.9, 11.2), l: V(0, 2.4, 4.2) }, ease: (u) => smooth(prog(u, 0.25, 0.6)) },
  { a: { p: V(-1.6, 2.9, 9.6), l: V(-2.3, 2.35, 3.0) }, b: { p: V(-1.8, 3.0, 8.4), l: V(-2.3, 2.45, 3.0) }, ease: (u) => u },
  { a: { p: V(1.7, 2.8, 9.6), l: V(2.3, 2.25, 3.0) }, b: { p: V(1.8, 2.85, 8.4), l: V(2.3, 2.35, 3.0) }, ease: (u) => u },
  { a: { p: V(0, 3.3, 19.5), l: V(0, 2.9, 3) }, b: { p: V(0, 3.4, 18.0), l: V(0, 3.0, 3) }, ease: (u) => u },
];
function shotIndex(t) { let k = 0; EV.shots.forEach((s, i) => { if (t >= s) k = i; }); return k; }
function cameraAt(t) {
  const k = shotIndex(t), s = SHOTS[k];
  const a = EV.shots[k], b = k + 1 < EV.shots.length ? EV.shots[k + 1] : EV.end;
  const u = s.ease(prog(t, a, b));
  const p = s.a.p.clone().lerp(s.b.p, u), l = s.a.l.clone().lerp(s.b.l, u);
  // impact shakes: Kiwi's skid, the tin slam
  for (const [ti, amp] of [[EV.kiwiStop, 0.12], [EV.lidClose, 0.18]]) if (t >= ti && t < ti + 0.4) { const e = Math.exp(-(t - ti) * 12) * amp; p.x += Math.sin((t - ti) * 80) * e; p.y += Math.cos((t - ti) * 70) * e; }
  return { p, l };
}

// ---------------- overlay: captions, name tags, onomatopoeia ----------------
const ov = document.getElementById('ov').getContext('2d');
function word(ctx, text, x, y, size, fill, popT) {
  const s = 0.7 + 0.3 * easeOut(clamp(popT / 0.09)) + Math.sin(clamp(popT / 0.18) * Math.PI) * 0.06;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.font = `800 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = '#111';
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = size * 0.06;
  ctx.strokeText(text, 0, 0); ctx.shadowColor = 'transparent';
  ctx.fillStyle = fill; ctx.fillText(text, 0, 0);
  ctx.restore();
}
function pill(ctx, text, x, y, color, popT) {
  const s = easeOut(clamp(popT / 0.15)); if (s <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.font = '800 46px Poppins'; const w = ctx.measureText(text).width + 56, h = 76;
  x = Math.min(W - w * s / 2 - 24, Math.max(w * s / 2 + 24, x)); ctx.setTransform(s, 0, 0, s, x, y);
  ctx.fillStyle = color; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 3);
  ctx.restore();
}
const tmp = new THREE.Vector3();
function screenOf(ch) { ch.headPivot.getWorldPosition(tmp); tmp.y += 2.0; tmp.project(camera); return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H }; }
function drawOverlay(t) {
  ov.clearRect(0, 0, W, H);
  const k = shotIndex(t), s0 = EV.shots[k];
  // name tags
  const tags = [[kiwi, 0, s0 + 0.85], [kais, 1, s0 + 0.15], [taous, 2, s0 + 0.15]];
  for (const [ch, shot, at] of tags) if (k === shot) { const p = screenOf(ch); pill(ov, ch.spec.name, p.x, Math.max(330, p.y), ch.spec.tag, t - at); }
  if (k === 3) for (const ch of [kiwi, kais, taous]) { const p = screenOf(ch); pill(ov, ch.spec.name, p.x, p.y, ch.spec.tag, t - s0 - 0.1); }
  // caption: current word
  const cutEnd = k + 1 < EV.shots.length ? EV.shots[k + 1] : EV.end;
  const cur = EV.words.filter((w) => t >= w.t && t < Math.min(cutEnd, w.t + Math.max(w.d, 0.18) + 0.12) && w.t >= s0).pop();
  if (cur) word(ov, cur.w, W / 2, 1400, cur.w.length > 8 ? 104 : 118, cur.hl === 'red' ? '#ff3b30' : cur.hl ? '#ffd60a' : '#ffffff', t - cur.t);
  // CLAC !
  const c = EV.lidClose;
  if (t >= c && t < c + 0.55) {
    const u = t - c; const s = 0.6 + easeOut(clamp(u / 0.08)) * 0.5 - clamp((u - 0.4) / 0.15) * 0.3;
    ov.save(); ov.translate(W * 0.62, 640); ov.rotate(-0.12); ov.scale(s, s);
    ov.font = '400 190px Anton'; ov.textAlign = 'center'; ov.textBaseline = 'middle'; ov.lineJoin = 'round';
    ov.lineWidth = 26; ov.strokeStyle = '#1b0f05'; ov.strokeText('CLAC !', 0, 0);
    ov.fillStyle = '#ff9f1a'; ov.fillText('CLAC !', 0, 0);
    ov.fillStyle = '#ffe14d'; ov.save(); ov.beginPath(); ov.rect(-400, -140, 800, 120); ov.clip(); ov.fillText('CLAC !', 0, 0); ov.restore();
    ov.restore();
  }
}

window.renderAt = function renderAt(t) {
  animate(t);
  const c = cameraAt(t);
  camera.position.copy(c.p); camera.lookAt(c.l); camera.updateProjectionMatrix();
  scene.updateMatrixWorld(true);
  renderer.render(scene, camera);
  drawOverlay(t);
  return 1;
};
window.READY = true;
