// Style frames for the "LANTERNE" look: 0 = salon wide, 1 = Nanna close-up "Skout wlidi", 2 = flashback (dream mode).
import * as THREE from 'three';
import { makeFamily, pose } from './family.js';
import { buildSalon, buildFlashback } from './salon.js';
import { toonify, outline, makeLook } from './look.js';

const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a0f1c');
const salon = buildSalon(scene), fb = buildFlashback(scene);
const fam = makeFamily();
const { nanna, tino, taz } = fam;
scene.add(nanna.group, tino.group, taz.group);
toonify(scene); outline(scene, 0.026);
if (location.search.includes('noshaft')) scene.traverse((o) => { if (o.isMesh && o.material.isShaderMaterial) o.visible = false; });
const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 200);
const look = makeLook(renderer, scene, camera, W, H);

const ov = document.getElementById('ov').getContext('2d');
function word(text, x, y, size, fill) {
  ov.save(); ov.font = `800 ${size}px Poppins`; ov.textAlign = 'center'; ov.textBaseline = 'middle'; ov.lineJoin = 'round';
  ov.lineWidth = size * 0.16; ov.strokeStyle = '#111'; ov.shadowColor = 'rgba(0,0,0,0.4)'; ov.shadowOffsetY = size * 0.06; ov.strokeText(text, x, y);
  ov.shadowColor = 'transparent'; ov.fillStyle = fill; ov.fillText(text, x, y); ov.restore();
}
function pill(text, x, y, color, size = 40) {
  ov.save(); ov.font = `800 ${size}px Poppins`; const w = ov.measureText(text).width + 46, h = size * 1.6;
  ov.fillStyle = color; ov.strokeStyle = '#fff'; ov.lineWidth = 5; ov.beginPath(); ov.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ov.fill(); ov.stroke();
  ov.fillStyle = '#fff'; ov.textAlign = 'center'; ov.textBaseline = 'middle'; ov.fillText(text, x, y + 2); ov.restore();
}
const tmp = new THREE.Vector3();
function scr(o, dy) { o.getWorldPosition(tmp); tmp.y += dy; tmp.project(camera); return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H }; }

window.renderAt = function renderAt(t, frame) {
  ov.clearRect(0, 0, W, H);
  const T = 1.2;
  salon.motes.material.uniforms.t.value = T; fb.motes.material.uniforms.t.value = T;
  nanna.group.position.set(0.1, 0, 2.6); nanna.group.rotation.y = 0;
  tino.group.position.set(-2.0, 0, 1.6); tino.group.rotation.y = 0.35;
  taz.group.position.set(2.1, 0, 1.7); taz.group.rotation.y = -0.4;
  [nanna, tino, taz].forEach((c) => { c.group.visible = true; });
  let dream = 0; nanna.slipper.rotation.set(0, 0, 0); nanna.slipper.visible = true;
  if (frame === 0) {
    pose(nanna, T, { armUpR: 0.15, armOutR: 2.1, armOutL: 0.35, look: 0.15 }); nanna.setFace({ eyes: 'narrow', brows: 'angry', smirk: true, smile: 0.4, mouth: 0 }); nanna.slipper.rotation.set(0.3, 0, -0.6);
    pose(tino, T, { look: 0.35 }); tino.setFace({ eyes: 'open', brows: 'up', smirk: true, smile: 0.6, mouth: 0, lookX: 0.6 });
    pose(taz, T, { look: -0.4 }); taz.setFace({ eyes: 'wide', brows: 'up', mouth: 0.7, lookX: -0.6 });
    camera.fov = 36; camera.position.set(0.3, 2.5, 18.5); camera.lookAt(0.1, 2.75, 0.8);
  } else if (frame === 1) {
    pose(nanna, T, { armUpR: 0.15, armOutR: 2.3, armOutL: 0.35, look: -0.1, tilt: 0.08 }); nanna.setFace({ eyes: 'narrow', brows: 'angry', smirk: false, smile: -0.2, mouth: 0.55 }); nanna.slipper.rotation.set(0.3, 0, -0.6);
    pose(tino, T); pose(taz, T);
    const hp = new THREE.Vector3(); scene.updateMatrixWorld(true); nanna.head.getWorldPosition(hp);
    camera.fov = 34; camera.position.set(hp.x - 1.2, hp.y + 0.6, hp.z + 6.2); camera.lookAt(hp.x + 0.35, hp.y + 0.2, hp.z);
  } else {
    dream = 0.8;
    tino.group.visible = taz.group.visible = false; nanna.slipper.visible = false;
    nanna.group.position.set(60 - 1.5, 0, 1.4); nanna.group.rotation.y = 0.25;
    pose(nanna, T, { armUpR: 0.55, armUpL: 0.4, look: 0.3 }); nanna.setFace({ eyes: 'happy', brows: 'up', grin: true, smile: 0.7, mouth: 0 });
    camera.fov = 38; camera.position.set(60 - 2.6, 3.1, 10.5); camera.lookAt(60 + 0.1, 2.6, -0.2);
  }
  camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  look.render(T, { dream });
  if (frame === 0) {
    pill('NANNA', scr(nanna.head, 2.0).x, scr(nanna.head, 2.0).y, '#c0506a');
    pill('TINO', scr(tino.head, 2.0).x, scr(tino.head, 2.0).y, '#b3121b');
    pill('TAZ', scr(taz.head, 1.9).x, scr(taz.head, 1.9).y, '#2f6fb3');
    word('wlidi.', W / 2, 1460, 118, '#ffd60a');
  }
  if (frame === 1) word('Skout', W / 2, 1460, 130, '#ffffff');
  if (frame === 2) {
    ov.save(); ov.font = '400 46px Anton'; ov.fillStyle = 'rgba(40,25,10,0.85)'; ov.textAlign = 'left'; ov.fillText('RECONSTITUTION', 60, 140); ov.fillRect(60, 156, 300, 5); ov.restore();
    word('aussi vieille', W / 2, 1460, 110, '#ffffff');
  }
  return 1;
};
window.READY = true;
