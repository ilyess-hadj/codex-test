// 1999 map as a 3D paper diorama (origin x = +300): clouds to dive through, West Africa extruded from real
// lon/lat outlines, Niger rising out of the sand, sand dunes walling it in, the rail laid sleeper by sleeper
// from Niamey to Cotonou with Nanna's little train behind, and a splash when it reaches the Atlantic.
import * as THREE from 'three';
import { M, mesh, rbox, ctex } from './cast.js';

const LON0 = 3, LAT0 = 13; // map centre
export const geo = (lon, lat, y = 0) => new THREE.Vector3(lon - LON0, y, -(lat - LAT0));
const NIGER = [[0.2, 14.9], [1.3, 15.3], [3.6, 15.6], [4.2, 16.9], [4.2, 19.1], [5.8, 19.4], [9, 21], [12, 23.5], [14.2, 22.6], [15.2, 21], [15.9, 20.4], [15.5, 16.9], [13.6, 13.7], [12.3, 13.1], [10.6, 13.3], [8.5, 12.9], [5.6, 13.8], [3.6, 11.7], [2.8, 12.4], [2.1, 11.9], [0.9, 13.0]];
const BENIN = [[0.8, 10.9], [1.4, 11.4], [2.8, 12.4], [3.6, 11.7], [3.6, 10.3], [2.7, 9.0], [2.7, 6.4], [1.6, 6.2], [1.6, 9.0]];
const BURKINA = [[-5.4, 10.4], [-4.5, 9.6], [-2.9, 9.6], [-2.7, 11.0], [0.0, 11.0], [0.8, 10.9], [1.4, 11.4], [2.1, 11.9], [0.9, 13.0], [0.2, 14.9], [-0.7, 15.1], [-2.0, 14.2], [-3.1, 13.6], [-4.4, 12.5], [-5.5, 11.3]];
const COAST = [[-12, 6.5], [-9, 4.6], [-7.5, 4.4], [-5, 5.1], [-2, 4.8], [0, 5.8], [1.6, 6.2], [2.7, 6.4], [4.5, 6.3], [5.5, 5.0], [6.5, 4.3], [8.5, 4.6], [9.6, 3.8], [10, 2.0], [20, 2.0]];
export const RAIL = [[2.1, 13.5], [2.4, 11.6], [2.6, 9.35], [2.45, 7.8], [2.4, 6.37]]; // Niamey → Parakou → Cotonou
const LAND_H = 0.25, CTRY_H = 0.32;

function shapeOf(pts) { const s = new THREE.Shape(); pts.forEach(([lo, la], i) => (i ? s.lineTo(lo - LON0, la - LAT0) : s.moveTo(lo - LON0, la - LAT0))); s.closePath(); return s; }
function slab(pts, h, mat, parent) {
  const g = new THREE.ExtrudeGeometry(shapeOf(pts), { depth: h, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
function paperTex(base, speck) {
  return ctex(1024, 1024, (x, W, H) => { x.fillStyle = base; x.fillRect(0, 0, W, H); const r = rng(9); for (let i = 0; i < 9000; i++) { x.fillStyle = speck[i % speck.length]; x.globalAlpha = 0.08 + r() * 0.12; x.fillRect(r() * W, r() * H, 2 + r() * 4, 2 + r() * 4); } x.globalAlpha = 1; }).tex;
}
// a standing letterpress sign (paper card on a stick)
export function sign(text, { w = 4, h = 1.2, bg = '#f3e6c8', fg = '#2a1a0e', font = 'Anton', size = 150, sub = null } = {}) {
  const g = new THREE.Group();
  const T = ctex(1024, Math.round(1024 * h / w), (x, W, H) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = fg; x.lineWidth = 14; x.strokeRect(18, 18, W - 36, H - 36);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${font === 'Anton' ? 400 : 800} ${size}px ${font}`;
    x.fillText(text, W / 2, sub ? H * 0.42 : H / 2 + 6);
    if (sub) { x.font = `800 ${Math.round(size * 0.34)}px Poppins`; x.fillText(sub, W / 2, H * 0.78); }
  }).tex;
  const card = mesh(rbox(w, h, 0.08, 0.03), M('#e8d9b8', 0.9), 0, h / 2 + 0.6, 0, g);
  const face = mesh(new THREE.PlaneGeometry(w * 0.97, h * 0.94), new THREE.MeshStandardMaterial({ map: T, roughness: 0.9 }), 0, 0, 0.045, card); void face;
  card.castShadow = true;
  mesh(rbox(0.08, 0.7, 0.08, 0.02), M('#6b4a2a'), 0, 0.35, -0.06, g);
  return g;
}

export function buildMap(scene) {
  const G = new THREE.Group(); G.position.x = 300; scene.add(G);
  // desk paper under everything + ocean
  const desk = mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#cdb48a', roughness: 1 }), 0, -0.02, 0, G); desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true;
  const waterU = { t: { value: 0 }, splash: { value: new THREE.Vector3(geo(2.4, 6.37).x, geo(2.4, 6.37).z, -10) } };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(120, 60, 1, 1), new THREE.ShaderMaterial({
    uniforms: waterU,
    vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix*vec4(position,1.); wp = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float t; uniform vec3 splash; varying vec3 wp;
      void main(){ vec3 deep = vec3(0.08,0.32,0.40), shal = vec3(0.30,0.62,0.66);
        float d = wp.z; float band = smoothstep(0.55,0.6, sin(d*2.2 - t*1.6 + sin(wp.x*0.5)*0.8)*0.5+0.5);
        vec3 c = mix(deep, shal, 0.35 + 0.25*band);
        float sd = length(wp.xz - splash.xy) ; float age = t - splash.z;
        float ring = age > 0. ? smoothstep(0.35,0.0,abs(sd - age*5.0)) * exp(-age*0.9) : 0.;
        c += vec3(0.9,0.95,1.0)*ring*0.9;
        gl_FragColor = vec4(c,1.); }`,
  }));
  water.userData.keepPBR = true; water.rotation.x = -Math.PI / 2; water.position.set(0, 0.03, 30 - 13 + 4.5); water.userData.noOutline = true; G.add(water);
  // land = everything north of the coastline
  const land = [...COAST, [20, 26], [-12, 26]];
  const sandMap = paperTex('#d9b47a', ['#a8763e', '#f3dcae', '#8c5e2e']); sandMap.wrapS = sandMap.wrapT = THREE.RepeatWrapping; sandMap.repeat.set(0.08, 0.08);
  slab(land, LAND_H, new THREE.MeshStandardMaterial({ map: sandMap, roughness: 1 }), G);
  const top = LAND_H + 0.08;
  const niger = slab(NIGER, CTRY_H, M('#c8442c', 0.85), G); niger.position.y = top;
  const benin = slab(BENIN, CTRY_H, M('#4f8f4a', 0.85), G); benin.position.y = top;
  const burkina = slab(BURKINA, CTRY_H, M('#e0a030', 0.85), G); burkina.position.y = top;
  const TOP = top + CTRY_H + 0.04;
  // sand dunes walling Niger in (« sa prison de sable »)
  const dunes = [];
  const r = rng(3);
  for (let i = 0; i < NIGER.length; i++) {
    const a = NIGER[i], b = NIGER[(i + 1) % NIGER.length];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7));
    for (let k = 0; k < n; k++) {
      const f = k / n, p = geo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, top);
      const d = mesh(new THREE.ConeGeometry(0.42 + r() * 0.25, 1, 10), M('#e8c27e', 1), p.x, 0, p.z, G);
      d.userData.h = 0.6 + r() * 0.7; d.userData.y = top; d.userData.delay = (i + f) / NIGER.length; d.castShadow = true; dunes.push(d);
    }
  }
  // rail: path, two steel rails (tubes revealed with drawRange), sleepers dropped in order
  const pts = RAIL.map(([lo, la]) => geo(lo, la, TOP));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
  const rails = [];
  for (const off of [-0.12, 0.12]) {
    const P = []; for (let i = 0; i <= 200; i++) { const u = i / 200, p = curve.getPointAt(u), tg = curve.getTangentAt(u); P.push(p.clone().add(new THREE.Vector3(-tg.z, 0, tg.x).normalize().multiplyScalar(off)).add(new THREE.Vector3(0, 0.1, 0))); }
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 400, 0.035, 6, false);
    const m = mesh(tube, M('#3a3f46', 0.4, { metalness: 0.6 }), 0, 0, 0, G); m.userData.keepPBR = true; m.userData.noOutline = true; rails.push(m);
  }
  const sleepers = []; const L = curve.getLength(), NS = Math.round(L / 0.22);
  for (let i = 0; i <= NS; i++) {
    const u = i / NS, p = curve.getPointAt(u), tg = curve.getTangentAt(u);
    const s = mesh(rbox(0.42, 0.06, 0.1, 0.02), M('#5a3a22', 0.9), p.x, p.y + 0.04, p.z, G); s.rotation.y = Math.atan2(tg.x, tg.z); s.userData.u = u; s.userData.y = p.y + 0.04; sleepers.push(s);
  }
  // Nanna's little train: red loco, pink hijab in the cab, yellow stripe
  const train = new THREE.Group(); G.add(train);
  mesh(rbox(0.5, 0.36, 0.9, 0.08), M('#c8202a', 0.6), 0, 0.3, 0.1, train);
  mesh(rbox(0.52, 0.06, 0.92, 0.02), M('#f2c200', 0.6), 0, 0.22, 0.1, train);
  mesh(rbox(0.46, 0.34, 0.36, 0.06), M('#c8202a', 0.6), 0, 0.62, -0.22, train);
  mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 10), M('#222', 0.5), 0, 0.62, 0.38, train);
  mesh(new THREE.SphereGeometry(0.15, 16, 12), M('#e78fb0', 0.8), 0, 0.84, -0.22, train);
  mesh(new THREE.SphereGeometry(0.1, 12, 10), M('#8a5a3c', 0.8), 0, 0.82, -0.1, train);
  for (const z of [-0.25, 0.1, 0.42]) for (const x of [-0.27, 0.27]) mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12).rotateZ(Math.PI / 2), M('#111', 0.5), x, 0.12, z, train);
  const puffs = []; for (let i = 0; i < 8; i++) { const p = mesh(new THREE.SphereGeometry(0.16, 10, 8), M('#ffffff', 1), 0, 0, 0, G); p.castShadow = false; puffs.push(p); }
  // splash spray
  const spray = []; for (let i = 0; i < 26; i++) { const p = mesh(new THREE.SphereGeometry(0.08 + r() * 0.08, 8, 6), M('#e9f6ff', 0.5), 0, -5, 0, G); p.userData.v = new THREE.Vector3((r() - 0.5) * 3, 3 + r() * 3, 0.5 + r() * 2.5); spray.push(p); }
  // dust burst when Niger rises
  const dust = []; for (let i = 0; i < 40; i++) { const p = mesh(new THREE.SphereGeometry(0.2 + r() * 0.3, 8, 6), M('#f0d6a0', 1), 0, -5, 0, G); const q = NIGER[i % NIGER.length]; p.userData.p = geo(q[0], q[1], top); p.userData.v = new THREE.Vector3((r() - 0.5) * 2, 1 + r() * 1.5, (r() - 0.5) * 2); dust.push(p); }
  // clouds to dive through
  const clouds = []; const cr = rng(17);
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Group(); for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(1 + cr() * 1.4, 16, 12), M('#fffaf0', 1), (cr() - 0.5) * 4, (cr() - 0.5) * 0.8, (cr() - 0.5) * 2.4, c).scale.y = 0.55;
    c.position.set((cr() - 0.5) * 22, 14 + cr() * 10, (cr() - 0.5) * 22); G.add(c); clouds.push(c);
  }
  // the dream line (1999): glowing dots along the route
  const dots = []; for (let i = 0; i <= 70; i++) { const u = i / 70, p = curve.getPointAt(u); const d = mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff3c4' }), p.x, p.y + 0.35, p.z, G); d.userData.u = u; d.userData.keepPBR = true; d.userData.noOutline = true; dots.push(d); }
  // « ils signent tous » : red ink stamps slammed on each country
  const stampTex = (txt) => ctex(512, 512, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#c81e2a'; x.fillStyle = '#c81e2a'; x.lineWidth = 26; x.beginPath(); x.arc(W / 2, H / 2, W * 0.42, 0, 7); x.stroke(); x.lineWidth = 8; x.beginPath(); x.arc(W / 2, H / 2, W * 0.34, 0, 7); x.stroke(); x.font = '400 120px Anton'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, W / 2, H / 2 + 6); }).tex;
  const stamps = [[8.5, 17.2], [2.2, 9.6], [-2.2, 12.6]].map(([lo, la]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: stampTex('SIGNÉ'), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(geo(lo, la, TOP + 0.03)); m.userData.keepPBR = true; G.add(m); return m; });
  // money that never comes: gold coins
  const coins = []; const cr2 = rng(77);
  for (let i = 0; i < 46; i++) { const c = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 18), M('#f2c230', 0.35, { metalness: 0.7 }), 0, -5, 0, G); const u = cr2(); const p = curve.getPointAt(u); c.userData.p = p.clone().add(new THREE.Vector3((cr2() - 0.5) * 2.4, 0, (cr2() - 0.5) * 1.2)); c.userData.d = cr2() * 1.4; c.userData.spin = cr2() * 6; coins.push(c); }
  // 2014: another builder's line, black and yellow, from Niamey eastwards then south (its own route, without them)
  const B = [[2.1, 13.5], [3.2, 13.05], [3.9, 12.0], [3.7, 10.6], [3.4, 9.6]].map(([lo, la]) => geo(lo, la, TOP));
  const curve2 = new THREE.CatmullRomCurve3(B, false, 'catmullrom', 0.3);
  const rails2 = []; for (const off of [-0.12, 0.12]) { const P = []; for (let i = 0; i <= 120; i++) { const u = i / 120, p = curve2.getPointAt(u), tg = curve2.getTangentAt(u); P.push(p.clone().add(new THREE.Vector3(-tg.z, 0, tg.x).normalize().multiplyScalar(off)).add(new THREE.Vector3(0, 0.1, 0))); } const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 240, 0.035, 6, false), M('#15171c', 0.4, { metalness: 0.6 }), 0, 0, 0, G); m.userData.keepPBR = true; m.userData.noOutline = true; rails2.push(m); }
  const sleepers2 = []; const L2 = curve2.getLength(), NS2 = Math.round(L2 / 0.22);
  for (let i = 0; i <= NS2; i++) { const u = i / NS2, p = curve2.getPointAt(u), tg = curve2.getTangentAt(u); const sl = mesh(rbox(0.42, 0.06, 0.1, 0.02), M(i % 2 ? '#f2c200' : '#15171c', 0.8), p.x, p.y + 0.04, p.z, G); sl.rotation.y = Math.atan2(tg.x, tg.z); sl.userData.u = u; sl.userData.y = p.y + 0.04; sleepers2.push(sl); }
  const cones = []; for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, p = curve2.getPointAt(u), tg = curve2.getTangentAt(u); const side = i % 2 ? 1 : -1; const c = mesh(new THREE.ConeGeometry(0.14, 0.42, 12), M('#ff7a1a', 0.7), p.x - tg.z * 0.55 * side, p.y + 0.21, p.z + tg.x * 0.55 * side, G); c.userData.u = u; cones.push(c); }
  // signs
  const signs = {
    y1999: sign('1999', { w: 6, h: 2.4, size: 330, bg: '#2a1a0e', fg: '#f3e6c8' }),
    niger: sign('NIGER', { w: 4.6, h: 1.9, size: 190, sub: 'AUCUN ACCÈS À LA MER' }),
    niamey: sign('NIAMEY', { w: 2.6, h: 0.8, size: 120 }),
    cotonou: sign('COTONOU', { w: 3.0, h: 0.8, size: 120, bg: '#2a1a0e', fg: '#f3e6c8' }),
    ocean: sign('OCÉAN ATLANTIQUE', { w: 5.2, h: 0.9, size: 112, bg: '#e6f1f2', fg: '#1d4a57' }),
    benin: sign('BÉNIN', { w: 2.0, h: 0.7, size: 110 }),
    burkina: sign('BURKINA', { w: 2.4, h: 0.7, size: 110 }),
    milliards: sign('DES MILLIARDS', { w: 5.4, h: 1.5, size: 170, bg: '#c81e2a', fg: '#fff3e0' }),
    y2014: sign('2014', { w: 4.2, h: 1.8, size: 260, bg: '#15171c', fg: '#f2c200' }),
    chantier: sign('CHANTIER BOLLORÉ', { w: 4.4, h: 0.9, size: 110, bg: '#f2c200', fg: '#15171c' }),
    africarail: sign('AFRICARAIL', { w: 3.6, h: 1.1, size: 150, sub: 'LE PROJET DE 1999' }),
  };
  const at = { y1999: geo(4, 15.2, TOP), niger: geo(9.5, 17.2, TOP), niamey: geo(1.0, 14.1, TOP), cotonou: geo(0.6, 5.0, 0.05), ocean: geo(3.5, 3.2, 0.05), benin: geo(4.6, 9.6, TOP), burkina: geo(-2.4, 12.4, TOP), milliards: geo(5.6, 10.6, TOP), y2014: geo(6.2, 13.6, TOP), chantier: geo(5.6, 11.6, TOP), africarail: geo(-0.4, 11.2, TOP) };
  for (const k in signs) { signs[k].position.copy(at[k]); G.add(signs[k]); }
  // light
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x8a6a40, 1.0); G.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe0b0, 2.4); sun.position.set(-14, 26, 10); sun.target.position.set(0, 0, 2); G.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 }); sun.shadow.bias = -0.0005;
  signs.africarail.userData.fall = true;
  return { group: G, niger, benin, burkina, dunes, rails, sleepers, curve, train, puffs, spray, dust, clouds, signs, waterU, TOP, top, dots, stamps, coins, rails2, sleepers2, curve2, cones };
}

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const back = (t) => { const s = 1.9; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };
// beats, visit A (1999, seconds from the map shot start), timed on Nanna's narration
export const MAPK = { slam1999: 0.8, off1999: 3.2, dreamA: 3.4, dreamB: 6.2, rise: 8.3, duneA: 8.9, duneB: 9.9, ocean: 11.0, cN: 12.6, cB: 13.5, cK: 14.3, st: [15.35, 15.65, 15.95], railA: 16.4, railB: 18.5, splash: 18.55, end: 19.4 };
// beats, visit B (the money never comes, 2014, « sans eux »), seconds from that shot start
export const MAPB = { mill: 2.4, coinA: 2.6, coinB: 4.4, back: 4.6, crumbleA: 4.9, crumbleB: 6.4, y2014: 6.9, buildA: 7.4, buildB: 9.8, chantier: 8.0, fall: 10.25, end: 11.7 };
const sm = (t) => t * t * (3 - 2 * t), ease = (t) => 1 - Math.pow(1 - t, 3);
function lerp(a, b, t) { return a + (b - a) * t; }

export function animMap(S, u, visit = 'A') {
  const K = MAPK, KB = MAPB, A = visit === 'A';
  S.waterU.t.value = u + (A ? 0 : 40); S.waterU.splash.value.z = A ? K.splash : -50;
  const pop = (sg, t0, t1 = 1e9) => { const k = prog(u, t0, t0 + 0.35); const o = prog(u, t1, t1 + 0.3); sg.scale.setScalar(Math.max(0.001, back(k) * (1 - o))); sg.visible = k > 0 && o < 1; sg.rotation.x = 0; sg.position.y = sg.userData.y0 ?? (sg.userData.y0 = sg.position.y); };
  // Niger: rises in visit A, stays up in B; countries bounce when named
  const bounce = (t0) => (u > t0 && u < t0 + 0.6 ? Math.sin(prog(u, t0, t0 + 0.6) * Math.PI) * 0.9 * (1 - prog(u, t0, t0 + 0.6)) : 0);
  const ri = A ? prog(u, K.rise - 0.35, K.rise + 0.25) : 1;
  S.niger.scale.y = Math.max(0.02, back(ri)) + (A ? bounce(K.cN) : 0);
  S.benin.scale.y = 1 + (A ? bounce(K.cB) : 0); S.burkina.scale.y = 1 + (A ? bounce(K.cK) : 0);
  for (const d of S.dust) { const a = u - K.rise; if (!A || a < 0 || a > 1.6) { d.position.y = -5; continue; } d.position.copy(d.userData.p).addScaledVector(d.userData.v, a); d.position.y += -1.2 * a * a; d.scale.setScalar(Math.max(0.01, 1 - a / 1.6)); }
  for (const d of S.dunes) { const k = A ? prog(u, K.duneA + d.userData.delay * (K.duneB - K.duneA), K.duneA + d.userData.delay * (K.duneB - K.duneA) + 0.3) : 1; const h = d.userData.h * back(k) + 0.001; d.scale.set(1, h, 1); d.position.y = d.userData.y + h / 2; d.visible = k > 0; }
  // dream dots (A: appear along the route while « il rêvait d'un train »; B: what is left once the money never comes)
  for (const d of S.dots) { let v = 0; if (A) v = prog(u, K.dreamA + d.userData.u * 1.8, K.dreamA + d.userData.u * 1.8 + 0.2) * (1 - prog(u, K.railA + d.userData.u * 2, K.railA + d.userData.u * 2 + 0.2)); else v = prog(u, KB.crumbleA + d.userData.u, KB.crumbleB); d.visible = v > 0.01; d.scale.setScalar(Math.max(0.01, v) * (1 + 0.25 * Math.sin(u * 6 + d.userData.u * 30))); }
  // stamps « SIGNÉ »
  S.stamps.forEach((m, i) => { const t0 = K.st[i]; const k = A ? prog(u, t0 - 0.18, t0) : 1; m.visible = A ? u > t0 - 0.18 : false; m.scale.setScalar(lerp(3, 1, k * k)); m.material.opacity = k; });
  // Africarail line: laid in A; in B complete at first, then crumbles when the money never comes
  const rail = A ? Math.pow(prog(u, K.railA, K.railB), 0.9) : 1;
  const crumble = A ? 0 : prog(u, KB.crumbleA, KB.crumbleB);
  for (const m of S.rails) { m.geometry.setDrawRange(0, Math.floor(rail * (1 - crumble) * 400) * 36); m.visible = rail * (1 - crumble) > 0.002; }
  for (const sl of S.sleepers) { const k = prog(rail, sl.userData.u - 0.02, sl.userData.u); const f = A ? 0 : prog(u, KB.crumbleA + sl.userData.u * 0.9, KB.crumbleA + sl.userData.u * 0.9 + 0.5); sl.visible = k > 0 && f < 1; sl.position.y = sl.userData.y + (1 - k) * 0.6 - f * f * 1.2; sl.rotation.z = f * 1.5; }
  // the little train
  const tu = A ? clamp(rail - 0.035, 0, 1) : 1; const p = S.curve.getPointAt(Math.min(tu, 0.999)), tg = S.curve.getTangentAt(Math.min(tu, 0.999));
  const sink = A ? 0 : prog(u, KB.crumbleB - 0.4, KB.crumbleB + 0.4);
  S.train.visible = A ? u > K.railA + 0.25 : sink < 1; S.train.position.copy(p).add(new THREE.Vector3(0, 0.12 - sink * 1.2, 0)); S.train.rotation.y = Math.atan2(tg.x, tg.z); S.train.rotation.z = sink * 0.5;
  S.puffs.forEach((q, i) => { const a = ((u * 1.6 + i / S.puffs.length) % 1); q.visible = S.train.visible && (A || u < KB.crumbleA); q.position.copy(S.train.position).add(new THREE.Vector3(tg.x * 0.38, 0.85 + a * 0.9, tg.z * 0.38)).add(new THREE.Vector3(-0.9 - tg.x * 0.6, 0, -tg.z * 0.6).multiplyScalar(a * 1.6)); q.scale.setScalar(0.35 + a * 1.3); });
  const c = S.curve.getPointAt(1);
  for (const sp of S.spray) { const a = u - K.splash; if (!A || a < 0 || a > 1.4) { sp.position.y = -5; continue; } sp.position.set(c.x + sp.userData.v.x * a, 0.1 + sp.userData.v.y * a - 5 * a * a, c.z + sp.userData.v.z * a); if (sp.position.y < 0) sp.position.y = -5; }
  // coins (B): rain down, hover, then fly back up — the money never arrives
  for (const co of S.coins) {
    if (A) { co.position.y = -5; continue; }
    const fall = prog(u, KB.coinA + co.userData.d, KB.coinA + co.userData.d + 0.9), up = prog(u, KB.back + co.userData.d * 0.4, KB.back + co.userData.d * 0.4 + 0.8);
    const y = lerp(16, 1.6 + co.userData.d * 0.3, ease(fall)) + up * up * 20;
    co.position.set(co.userData.p.x, y, co.userData.p.z); co.rotation.set(u * co.userData.spin, 0, u * 2 + co.userData.spin); co.visible = fall > 0 && up < 1;
  }
  // 2014: the other line gets built (B only)
  const b2 = A ? 0 : Math.pow(prog(u, KB.buildA, KB.buildB), 0.9);
  for (const m of S.rails2) { m.geometry.setDrawRange(0, Math.floor(b2 * 240) * 36); m.visible = b2 > 0.002; }
  for (const sl of S.sleepers2) { const k = prog(b2, sl.userData.u - 0.03, sl.userData.u); sl.visible = k > 0; sl.position.y = sl.userData.y + (1 - k) * 0.6; }
  for (const co of S.cones) { const k = prog(b2, co.userData.u - 0.05, co.userData.u); co.visible = k > 0; co.scale.setScalar(Math.max(0.01, back(k))); }
  // signs
  const sg = S.signs;
  if (A) {
    const k = prog(u, K.slam1999 - 0.35, K.slam1999), off = prog(u, K.off1999, K.off1999 + 0.35), s1 = sg.y1999;
    s1.visible = u > K.slam1999 - 0.35 && off < 1; s1.position.y = S.TOP + (1 - k * k) * 14 + off * off * 16;
    const sq = u > K.slam1999 ? 1 + Math.exp(-(u - K.slam1999) * 10) * 0.25 : 1; s1.scale.set(sq * (1 - off * 0.5), (2 - sq) * (1 - off * 0.5), sq);
    pop(sg.niger, K.rise + 0.5); pop(sg.ocean, K.ocean, K.railA); pop(sg.benin, K.cB); pop(sg.burkina, K.cK); pop(sg.niamey, K.railA - 0.1); pop(sg.cotonou, K.splash + 0.05);
    for (const k2 of ['milliards', 'y2014', 'chantier', 'africarail']) sg[k2].visible = false;
  } else {
    for (const k2 of ['niger', 'benin', 'burkina', 'niamey', 'cotonou', 'ocean']) { sg[k2].visible = true; sg[k2].scale.setScalar(1); }
    sg.y1999.visible = false;
    pop(sg.milliards, KB.mill, KB.crumbleB); pop(sg.y2014, KB.y2014); pop(sg.chantier, KB.chantier);
    // AFRICARAIL stands from the start, then topples over at « Sans eux »
    const af = sg.africarail; af.visible = true; af.scale.setScalar(1); const f = prog(u, KB.fall, KB.fall + 0.45); af.userData.tilt = (f * f) * (Math.PI / 2 - 0.08);
  }
  S.clouds.forEach((cl) => { cl.visible = A; });
}

export function faceSigns(S, cam) {
  for (const k in S.signs) { const sg = S.signs[k], w = new THREE.Vector3(); sg.getWorldPosition(w); sg.rotation.set(0, Math.atan2(cam.x - w.x, cam.z - w.z), 0); if (sg.userData.tilt) sg.rotateX(-sg.userData.tilt); }
}

// fake-oner camera, visit A (1999) or B (money, 2014, « sans eux »)
export function mapCamera(S, u, visit = 'A') {
  const V = (x, y, z) => new THREE.Vector3(x, y, z).add(S.group.position);
  const K = MAPK, KB = MAPB;
  const seg = (keys) => { // keys: [[t, pos, look, fov], ...] smooth between consecutive keys
    let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const [t0, p0, l0, f0] = keys[i], [t1, p1, l1, f1] = keys[i + 1], e = sm(prog(u, t0, t1));
    return { p: p0.clone().lerp(p1, e), l: l0.clone().lerp(l1, e), fov: lerp(f0, f1, e) };
  };
  let r;
  if (visit === 'A') {
    const chaseAt = (uu) => { const rail = prog(uu, K.railA, K.railB), tu = clamp(rail - 0.035, 0, 1); const pp = S.curve.getPointAt(tu), tg = S.curve.getTangentAt(tu);
      return [pp.clone().add(new THREE.Vector3(-tg.x * 4.5 + 1.6, 3.4, -tg.z * 4.5)).add(S.group.position), pp.clone().add(new THREE.Vector3(tg.x * 6, -0.5, tg.z * 6)).add(S.group.position)]; };
    if (u < K.railA) r = seg([
      [0, V(3, 40, 22), V(4, 0, -3), 62], [1.3, V(4, 24, 15.5), V(4, 0, -3), 50], [3.4, V(3, 21, 15), V(4, 0, -2), 50],
      [6.2, V(0.5, 11, 12), V(2.5, 0, 1.5), 52], [8.0, V(6, 19, 10), V(7, 0, -4), 52], [10.2, V(8.5, 16.5, 8.5), V(7, 0, -4), 52],
      [12.0, V(3, 9, 17), V(3, 0, 7), 52], [13.2, V(1, 23, 15.5), V(1, 0, -1), 55], [K.railA, V(1.5, 21, 14.5), V(1.5, 0, -0.5), 55]]);
    else if (u < K.railB + 0.05) { const into = sm(prog(u, K.railA, K.railA + 0.6)); const [cp, cl] = chaseAt(u); r = { p: V(1.5, 21, 14.5).lerp(cp, into), l: V(1.5, 0, -0.5).lerp(cl, into), fov: lerp(55, 60, into) }; }
    else { const e = sm(prog(u, K.railB + 0.05, K.end)); const [cp, cl] = chaseAt(K.railB + 0.05); r = { p: cp.lerp(V(1.8, 8.5, 13.5), e), l: cl.lerp(V(-0.6, 0, 5.8), e), fov: lerp(60, 50, e) }; }
    for (const [t0, a] of [[K.slam1999, 0.35], [K.rise, 0.3], [K.splash, 0.2], ...K.st.map((x) => [x, 0.12])]) if (u > t0 && u < t0 + 0.5) { const k = Math.exp(-(u - t0) * 9) * a; r.p.x += Math.sin(u * 97) * k; r.p.y += Math.cos(u * 83) * k; }
  } else {
    r = seg([
      [0, V(3.5, 20, 18), V(3, 0, 2), 54], [KB.back, V(3.2, 16, 15), V(3, 0, 1), 54], [KB.crumbleB, V(2.8, 15, 13.5), V(2.8, 0, 1), 54],
      [KB.buildA, V(3.0, 9, 9), V(3.0, 0, 1.5), 54], [KB.buildB, V(4.2, 8, 8.5), V(3.4, 0, 0.5), 54], [KB.fall - 0.3, V(-1.5, 2.3, 6.9), V(-3.4, 1.1, 1.8), 50], [KB.end, V(-1.9, 2.0, 6.1), V(-3.4, 0.7, 1.8), 48]]);
    for (const [t0, a] of [[KB.mill, 0.3], [KB.y2014, 0.3], [KB.fall + 0.45, 0.25]]) if (u > t0 && u < t0 + 0.5) { const k = Math.exp(-(u - t0) * 9) * a; r.p.x += Math.sin(u * 97) * k; r.p.y += Math.cos(u * 83) * k; }
  }
  return r;
}
