import * as THREE from 'three';
import { makeFamily, pose } from './family.js';
import { buildTribunal, animTribunal, buildTrain, animTrain } from './ep02sets.js';
import { toonify, outline, makeLook } from './look.js';
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#f0e0c0');
const fam = makeFamily(); scene.add(fam.nanna.group);
const trib = buildTribunal(scene), train = buildTrain(scene, fam.nanna);
toonify(scene); outline(scene, 0.026);
const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 600);
const look = makeLook(renderer, scene, camera, W, H);
window.renderAt = function (t, frame) {
  let dream = 0, flash = 0, highTint;
  if (frame <= 2) {
    const tt = [1.8, 2.32, 3.05][frame]; animTribunal(trib, tt); fam.nanna.group.visible = false; scene.background.set('#c3cdd8');
    camera.fov = 34; camera.position.set(-60 - 0.4, 1.8, 15); camera.lookAt(-60 - 0.4, 2.6, 0); flash = frame === 1 ? 0.35 : 0; highTint = '#e6eeff';
  } else {
    fam.nanna.group.visible = true; scene.background.set('#f0e0c0'); const tt = frame === 3 ? 2 : 3; animTrain(train, fam.nanna, tt);
    if (frame === 4) fam.nanna.group.rotation.y = 0.08; pose(fam.nanna, tt, frame === 3 ? { armUpR: 0.9, armOutR: 0.3, look: 0.4 } : { armUpR: 2.4, armOutR: 0.5, look: 0 }); fam.nanna.setFace({ eyes: 'happy', brows: 'up', grin: true, smile: 0.8, mouth: 0 });
    const tx = train.train.position.x + train.group.position.x;
    if (frame === 3) { camera.fov = 40; camera.position.set(tx + 9, 3.2, 16); camera.lookAt(tx - 2, 3.2, 0); }
    else { camera.fov = 36; camera.position.set(tx - 1.8, 5.2, 9.5); camera.lookAt(tx - 1.8, 5.0, 0); }
    dream = 0.45;
  }
  camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  look.render(t + frame, { dream, flash, highTint });
  return 1;
};
window.READY = true;
