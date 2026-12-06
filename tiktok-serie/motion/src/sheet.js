// Character sheet: frame 0 = lineup with names & traits, frame 1 = expression grid, frame 2 = 3/4 back turnaround.
import * as THREE from 'three';
import { makeCast, pose } from './cast.js';

const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.autoClear = false;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#f3e3c7');
scene.add(new THREE.HemisphereLight(0xfff6e8, 0xb08a60, 1.6));
const key = new THREE.DirectionalLight(0xffefd6, 2.8); key.position.set(8, 14, 12); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 50 }); key.shadow.bias = -0.0005; key.shadow.radius = 4;
const rim = new THREE.DirectionalLight(0xbfd8ff, 1.4); rim.position.set(-8, 6, -8);
scene.add(key, rim);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#ead2ad', roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const cast = makeCast();
const order = [cast.massi, cast.nanna, cast.moh];
const xs = [-2.15, 0, 2.3];
order.forEach((c, i) => { c.group.position.set(xs[i], 0, i === 1 ? 1.3 : 0); c.group.rotation.y = [0.25, 0, -0.25][i]; scene.add(c.group); });
const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 200);

const INFO = {
  massi: { age: '17 ans · le neveu', traits: ['Vérifie tout sur son tél fissuré', 'Interrompt toujours la mamie', '« Mais Khalti… »'] },
  nanna: { age: '78 ans · la mémoire', traits: ['Était là. Partout. Toujours.', 'Raconte… à sa façon', '« J\'étais là, wlidi. »'] },
  moh: { age: '52 ans · le fils', traits: ['Fils à maman, cœur fondant', 'Claquettes-chaussettes', '« Raconte-nous, Mma. »'] },
};
const ov = document.getElementById('ov').getContext('2d');
const tmp = new THREE.Vector3();
function scr(obj, dy = 0) { obj.getWorldPosition(tmp); tmp.y += dy; tmp.project(camera); return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H }; }
function pill(text, x, y, color, size = 46) {
  ov.save(); ov.font = `800 ${size}px Poppins`; const w = ov.measureText(text).width + 50, h = size * 1.6;
  x = Math.min(W - w / 2 - 16, Math.max(w / 2 + 16, x));
  ov.fillStyle = color; ov.strokeStyle = '#fff'; ov.lineWidth = 6; ov.beginPath(); ov.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ov.fill(); ov.stroke();
  ov.fillStyle = '#fff'; ov.textAlign = 'center'; ov.textBaseline = 'middle'; ov.fillText(text, x, y + 3); ov.restore();
}
function txt(s, x, y, size, color = '#2a1a0e', weight = 800, align = 'center') { ov.save(); ov.font = `${weight} ${size}px Poppins`; ov.fillStyle = color; ov.textAlign = align; ov.textBaseline = 'middle'; ov.fillText(s, x, y); ov.restore(); }

const EXPR = {
  massi: [['sceptique', { eyes: 'narrow', brows: 'skeptic', smirk: true, mouth: 0, smile: 0.4 }], ['choqué', { eyes: 'wide', brows: 'up', mouth: 0.9 }], ['mdr', { eyes: 'happy', brows: 'up', grin: true, mouth: 0, smile: 0.8 }]],
  nanna: [['malicieuse', { eyes: 'wink', brows: 'up', grin: true, mouth: 0 }], ['skout !', { eyes: 'narrow', brows: 'angry', mouth: 0, smile: -0.6 }], ['raconte', { eyes: 'happy', brows: 'up', mouth: 0.6 }]],
  moh: [['ému', { eyes: 'wide', brows: 'sad', mouth: 0.2, smile: 0.8 }], ['fatigué', { eyes: 'tired', brows: 'flat', mouth: 0, smile: -0.1 }], ['outré', { eyes: 'wide', brows: 'angry', mouth: 0.8 }]],
};
const NAMES = { massi: 'MASSI', nanna: 'NANNA OUARDIA', moh: 'MOH' };

window.renderAt = function renderAt(t, frame) {
  ov.clearRect(0, 0, W, H);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.clear();
  if (frame === 0 || frame === 2) {
    order.forEach((c) => { c.group.visible = true; pose(c, 1.3); c.setFace(c.signature); });
    if (frame === 2) order.forEach((c, i) => { c.group.rotation.y = Math.PI + [0.6, 0.5, 0.4][i]; });
    camera.fov = 34; camera.position.set(0, 2.3, 20.5); camera.lookAt(0, 1.45, 0); camera.updateProjectionMatrix();
    scene.updateMatrixWorld(true); renderer.render(scene, camera);
    txt('LE CASTING', W / 2, 150, 96, '#c8102e');
    txt('« IL A VRAIMENT DIT ÇA ? »', W / 2, 245, 40, '#2a1a0e', 800);
    const keys = ['massi', 'nanna', 'moh'];
    order.forEach((c, i) => { const p = scr(c.head, c.spec.body.headS * 1.6); pill(NAMES[keys[i]], p.x, p.y - 40, c.spec.tag, keys[i] === 'nanna' ? 40 : 46); });
    if (frame === 0) keys.forEach((k, i) => {
      const y0 = 1430 + i * 160, c = cast[k];
      ov.fillStyle = c.spec.tag; ov.fillRect(60, y0 - 50, 12, 130);
      txt(`${NAMES[k]} — ${INFO[k].age}`, 100, y0 - 22, 40, c.spec.tag, 800, 'left');
      txt(INFO[k].traits.slice(0, 2).join(' · '), 100, y0 + 24, 30, '#3a2a1e', 600, 'left');
      txt(INFO[k].traits[2], 100, y0 + 64, 30, '#2a1a0e', 800, 'left');
    });
    if (frame === 2) txt('vue de dos', W / 2, 1500, 44, '#6b5a4a', 600);
    return 1;
  }
  // frame 1: expression grid (rows = characters, cols = expressions)
  const keys = ['nanna', 'moh', 'massi'];
  const cw = W / 3, rh = 540, top = 260;
  txt('EXPRESSIONS', W / 2, 140, 84, '#c8102e');
  renderer.setScissorTest(true);
  keys.forEach((k, r) => {
    const c = cast[k];
    order.forEach((o) => { o.group.visible = o === c; });
    c.group.rotation.y = 0; pose(c, 1.3, { look: 0 });
    scene.updateMatrixWorld(true);
    const hp = new THREE.Vector3(); c.head.getWorldPosition(hp); const hs = c.spec.body.headS;
    EXPR[k].forEach(([label, e], col) => {
      c.setFace({ eyes: 'open', brows: 'flat', mouth: 0, smile: 0.3, grin: false, smirk: false, lookX: 0, ...e });
      const vx = col * cw, vy = H - (top + (r + 1) * rh);
      renderer.setViewport(vx, vy, cw, rh); renderer.setScissor(vx, vy, cw, rh);
      camera.fov = 30; camera.aspect = cw / rh; camera.position.set(hp.x + 0.25, hp.y + hs * 0.6, hp.z + 3.4 * hs + 0.9); camera.lookAt(hp.x, hp.y + hs * 0.45, hp.z); camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      ov.save(); ov.font = '800 38px Poppins'; ov.textAlign = 'center'; ov.textBaseline = 'middle'; ov.lineJoin = 'round'; ov.lineWidth = 10; ov.strokeStyle = '#fff'; ov.strokeText(label, vx + cw / 2, top + r * rh + rh - 40); ov.fillStyle = '#2a1a0e'; ov.fillText(label, vx + cw / 2, top + r * rh + rh - 40); ov.restore();
    });
    pill(NAMES[k], W / 2, top + r * rh + 30, c.spec.tag, 36);
  });
  camera.aspect = W / H; renderer.setScissorTest(false);
  order.forEach((o) => { o.group.visible = true; });
  return 1;
};
window.READY = true;
