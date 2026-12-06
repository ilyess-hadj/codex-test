// Procedural newspaper / card textures drawn on 2D canvases.
// Everything is deterministic (seeded RNG) so any frame can be re-rendered identically.

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FILLER = [
  "La séance a repris en fin d'après-midi dans une ambiance particulièrement tendue.",
  "Plusieurs intervenants ont rappelé l'importance du débat public et de la mesure.",
  "Les observateurs notent une progression constante des échanges sur les réseaux.",
  "Selon nos informations, la discussion devrait se poursuivre dans les prochains jours.",
  "Les élus de la commission ont promis un compte rendu détaillé avant la fin du mois.",
  "Dans les rues du centre, les passants commentaient la formule avec amusement.",
  "Le texte, souvent cité, revient régulièrement dans les discours et les tribunes.",
  "Interrogé à la sortie, un participant a refusé de commenter la polémique naissante.",
  "La phrase a été reprise des milliers de fois en quelques heures seulement.",
  "Les spécialistes appellent à la prudence face aux citations sorties de leur cadre.",
  "Le marché du port a ouvert plus tôt que prévu en raison de la chaleur.",
  "Une exposition consacrée à l'histoire de la presse ouvre ses portes samedi.",
];

const PAPER = '#ece5d6';
const INK = '#1b1813';

function paperBase(ctx, W, H, seed, tint = 0) {
  const r = rng(seed);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  // slight yellowing toward edges
  const g = ctx.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.85);
  g.addColorStop(0, 'rgba(255,250,235,0)');
  g.addColorStop(1, `rgba(170,140,90,${0.22 + tint})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // fibres
  const n = Math.floor((W * H) / 900);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, l = 2 + r() * 7 * (W / 1024);
    const a = r() * Math.PI;
    ctx.strokeStyle = r() < 0.5 ? 'rgba(90,70,40,0.07)' : 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 0.8 * (W / 1024);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
}

function halftone(ctx, x, y, w, h, seed, s) {
  const r = rng(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#d8d0bf';
  ctx.fillRect(x, y, w, h);
  const step = 9 * s;
  const cx = x + w * (0.35 + r() * 0.3), cy = y + h * 0.42;
  for (let yy = y; yy < y + h; yy += step) {
    for (let xx = x; xx < x + w; xx += step) {
      // pseudo photo: head + shoulders silhouette + sky gradient
      const dx = (xx - cx) / w, dy = (yy - cy) / h;
      let v = 0.25 + 0.35 * ((yy - y) / h);
      if (dx * dx * 4 + dy * dy * 2.2 < 0.035) v = 0.85; // head
      if (yy > cy + h * 0.16 && Math.abs(xx - cx) < w * (0.18 + (yy - cy) / h * 0.5)) v = 0.9; // shoulders
      v += (Math.sin(xx * 0.05 + seed) * Math.cos(yy * 0.04)) * 0.06;
      const rad = Math.max(0, Math.min(1, v)) * step * 0.55;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(xx + step / 2, yy + step / 2, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2 * s;
  ctx.strokeRect(x, y, w, h);
}

function bodyColumns(ctx, x, y, w, h, cols, seed, s) {
  const r = rng(seed);
  const gap = 26 * s;
  const cw = (w - gap * (cols - 1)) / cols;
  const fs = 17 * s;
  const lh = fs * 1.32;
  ctx.fillStyle = '#2a251d';
  ctx.font = `400 ${fs}px "Old Standard TT"`;
  for (let c = 0; c < cols; c++) {
    let cx = x + c * (cw + gap);
    let yy = y + fs;
    let line = '';
    let idx = Math.floor(r() * FILLER.length);
    let words = [];
    while (yy < y + h) {
      if (words.length === 0) { words = FILLER[idx % FILLER.length].split(' '); idx++; }
      const wd = words.shift();
      const test = line ? line + ' ' + wd : wd;
      if (ctx.measureText(test).width > cw) {
        ctx.fillText(line, cx, yy);
        yy += lh;
        line = wd;
      } else line = test;
    }
    if (c < cols - 1) {
      ctx.strokeStyle = 'rgba(30,25,20,0.35)';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(cx + cw + gap / 2, y);
      ctx.lineTo(cx + cw + gap / 2, y + h);
      ctx.stroke();
    }
  }
}

function masthead(ctx, W, name, sub, s, y0 = 70) {
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  let fs = 96 * s;
  ctx.font = `900 ${fs}px "Playfair Display"`;
  while (ctx.measureText(name).width > W - 140 * s) { fs -= 2; ctx.font = `900 ${fs}px "Playfair Display"`; }
  ctx.fillText(name, W / 2, y0 * s + fs * 0.85);
  const yb = y0 * s + fs * 1.08;
  ctx.fillRect(50 * s, yb, W - 100 * s, 5 * s);
  ctx.fillRect(50 * s, yb + 9 * s, W - 100 * s, 1.5 * s);
  ctx.font = `400 ${17 * s}px "Old Standard TT"`;
  ctx.fillText(sub, W / 2, yb + 34 * s);
  ctx.fillRect(50 * s, yb + 46 * s, W - 100 * s, 1.5 * s);
  ctx.textAlign = 'left';
  return yb + 60 * s;
}

// Lay out words with wrapping and record rects for "target" words.
// words: [{t:'MAL', key:null}, ...]; returns {rects:{key:[{x,y,w,h}]}, bottom}
function flowWords(ctx, words, x, y, w, lh, fs, align = 'left') {
  const space = ctx.measureText(' ').width;
  const lines = [];
  let cur = [], cw = 0;
  for (const wd of words) {
    if (wd.br) { lines.push(cur); cur = []; cw = 0; continue; }
    const ww = ctx.measureText(wd.t).width;
    if (cur.length && cw + space + ww > w) { lines.push(cur); cur = []; cw = 0; }
    cur.push({ ...wd, w: ww });
    cw += (cur.length > 1 ? space : 0) + ww;
  }
  if (cur.length) lines.push(cur);
  const rects = {};
  let yy = y;
  for (const ln of lines) {
    const lw = ln.reduce((a, b) => a + b.w, 0) + space * (ln.length - 1);
    let xx = align === 'center' ? x + (w - lw) / 2 : align === 'right' ? x + w - lw : x;
    for (const wd of ln) {
      if (wd.color) ctx.fillStyle = wd.color;
      ctx.fillText(wd.t, xx, yy + fs * 0.8);
      if (wd.color) ctx.fillStyle = INK;
      if (wd.key) (rects[wd.key] ||= []).push({ x: xx - fs * 0.06, y: yy + fs * 0.02, w: wd.w + fs * 0.12, h: fs * 0.92 });
      xx += wd.w + space;
    }
    yy += lh;
  }
  return { rects, bottom: yy };
}

const QUOTE_WORDS = (upper) => {
  const raw = ['«', 'Mal', 'nommer', 'les', 'choses,', "c'est", 'ajouter', 'au', 'malheur', 'du', 'monde', '»'];
  return raw.map((t, i) => ({ t: upper ? t.toUpperCase() : t, key: i === 3 || i === 4 ? 'target' : i === 9 || i === 10 ? 'target2' : null }));
};

// ---------- main page (big headline) ----------
export function drawMainPage(W, H) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const s = W / 1024;
  paperBase(ctx, W, H, 11);
  let y = masthead(ctx, W, "L'ÉCHO DES QUAIS", 'ÉDITION DU SOIR  ·  QUOTIDIEN INDÉPENDANT  ·  N° 4 512  ·  1,90 €', s, 52);
  // kicker
  ctx.fillStyle = '#b3121b';
  ctx.font = `700 ${22 * s}px "Old Standard TT"`;
  ctx.fillText('LA PHRASE QUI ENFLAMME LE DÉBAT', 56 * s, y + 30 * s);
  ctx.fillStyle = INK;
  // headline – explicit lines
  const lines = [
    [{ t: '«', key: 'quo' }, { t: 'MAL', key: 'mal' }, { t: 'NOMMER', key: 'nommer' }],
    [{ t: 'LES', key: 'target' }, { t: 'CHOSES,', key: 'target' }],
    [{ t: "C'EST", key: 'l3' }, { t: 'AJOUTER', key: 'l3' }],
    [{ t: 'AU', key: 'l4' }, { t: 'MALHEUR', key: 'l4' }],
    [{ t: 'DU', key: 'target2' }, { t: 'MONDE', key: 'target2' }, { t: '»', key: 'quoEnd' }],
  ];
  let fs = 150 * s;
  ctx.font = `900 ${fs}px "Playfair Display"`;
  const maxW = W - 112 * s;
  const lineW = (ln) => ln.map((w) => ctx.measureText(w.t).width).reduce((a, b) => a + b) + ctx.measureText(' ').width * (ln.length - 1);
  while (Math.max(...lines.map(lineW)) > maxW) { fs -= 2 * s; ctx.font = `900 ${fs}px "Playfair Display"`; }
  const words = [];
  lines.forEach((ln, i) => { words.push(...ln); if (i < lines.length - 1) words.push({ br: true }); });
  const lh = fs * 0.98;
  const res = flowWords(ctx, words, 56 * s, y + 48 * s, maxW, lh, fs, 'left');
  y = res.bottom + 8 * s;
  ctx.font = `italic 400 ${34 * s}px "Playfair Display"`;
  ctx.textAlign = 'right';
  ctx.fillText('— Albert Camus', W - 56 * s, y + 30 * s);
  ctx.textAlign = 'left';
  const aw = ctx.measureText('— Albert Camus').width;
  res.rects.attrib = [{ x: W - 56 * s - aw, y: y + 30 * s - 34 * s * 0.8, w: aw, h: 34 * s }];
  y += 58 * s;
  ctx.fillRect(56 * s, y, W - 112 * s, 2 * s);
  // photo + body
  halftone(ctx, 56 * s, y + 22 * s, 470 * s, 330 * s, 3, s);
  ctx.font = `italic 400 ${15 * s}px "Old Standard TT"`;
  ctx.fillStyle = '#3a342a';
  ctx.fillText('La citation, reprise lors du débat de mardi soir.', 56 * s, y + 372 * s);
  bodyColumns(ctx, 556 * s, y + 22 * s, W - 612 * s, 360 * s, 2, 5, s);
  bodyColumns(ctx, 56 * s, y + 400 * s, W - 112 * s, H - y - 440 * s, 3, 9, s);
  return { canvas: c, rects: res.rects };
}

// ---------- secondary pages ----------
const OTHER = [
  { name: 'LE MÉRIDIEN', layout: 'pull', seed: 21 },
  { name: 'LE RÉVERBÈRE', layout: 'head', seed: 22 },
  { name: "L'HORIZON DU SOIR", layout: 'col', seed: 23 },
  { name: 'LA PLUME LIBRE', layout: 'pull', seed: 24 },
  { name: 'LE PETIT MATIN', layout: 'head', seed: 25 },
  { name: 'GAZETTE DES TOITS', layout: 'col', seed: 26 },
];
export const OTHER_COUNT = OTHER.length;

export function drawOtherPage(i, W, H) { return drawNews(OTHER[i], i, W, H); }

function drawNews(spec, i, W, H) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const s = W / 1024;
  paperBase(ctx, W, H, spec.seed, (i % 3) * 0.06);
  let y = masthead(ctx, W, spec.name, `ÉDITION ${['MATIN', 'SOIR', 'WEEK-END'][i % 3]}  ·  N° ${1200 + i * 317}`, s, 50);
  let rects;
  if (spec.layout === 'head') {
    let fs = 92 * s;
    ctx.font = `900 ${fs}px "Playfair Display"`;
    const r = flowWords(ctx, QUOTE_WORDS(false), 56 * s, y + 26 * s, W - 112 * s, fs * 1.05, fs);
    rects = r.rects; y = r.bottom + 20 * s;
    halftone(ctx, 56 * s, y, W - 112 * s, 300 * s, spec.seed, s);
    bodyColumns(ctx, 56 * s, y + 330 * s, W - 112 * s, H - y - 380 * s, 3, spec.seed, s);
  } else if (spec.layout === 'pull') {
    halftone(ctx, 56 * s, y + 20 * s, W - 112 * s, 330 * s, spec.seed, s);
    y += 380 * s;
    ctx.fillStyle = '#b3121b';
    ctx.fillRect(56 * s, y, 10 * s, 260 * s);
    ctx.fillStyle = INK;
    let fs = 62 * s;
    ctx.font = `italic 700 ${fs}px "Playfair Display"`;
    const r = flowWords(ctx, QUOTE_WORDS(false), 90 * s, y + 10 * s, W - 160 * s, fs * 1.12, fs);
    rects = r.rects; y = r.bottom + 30 * s;
    bodyColumns(ctx, 56 * s, y, W - 112 * s, H - y - 50 * s, 3, spec.seed + 3, s);
  } else {
    bodyColumns(ctx, 56 * s, y + 20 * s, 440 * s, H - y - 70 * s, 2, spec.seed, s);
    let fs = 58 * s;
    ctx.font = `700 ${fs}px "Playfair Display"`;
    const r = flowWords(ctx, QUOTE_WORDS(true), 530 * s, y + 30 * s, W - 586 * s, fs * 1.1, fs);
    rects = r.rects;
    halftone(ctx, 530 * s, r.bottom + 30 * s, W - 586 * s, 380 * s, spec.seed, s);
    bodyColumns(ctx, 530 * s, r.bottom + 440 * s, W - 586 * s, H - r.bottom - 500 * s, 1, spec.seed + 7, s);
  }
  return { canvas: c, rects };
}

// ---------- montage pages: the same sentence everywhere, in every format ----------
const MONTAGE = [
  { kind: 'news', name: 'LA VIGIE DU SUD', layout: 'head', seed: 31 },
  { kind: 'mag', seed: 32 },
  { kind: 'news', name: "LE TRAIT D'UNION", layout: 'col', seed: 33 },
  { kind: 'cal', seed: 34 },
  { kind: 'exam', seed: 35 },
  { kind: 'news', name: 'LE PHARE', layout: 'pull', seed: 36 },
  { kind: 'web', seed: 37 },
  { kind: 'poster', seed: 38 },
  { kind: 'news', name: 'LE COURRIER DES COLLINES', layout: 'head', seed: 39 },
  { kind: 'mag', seed: 40, alt: true },
];
export const MONTAGE_COUNT = MONTAGE.length;

function lines(ctx, x, y, w, h, gap, color, lw) {
  ctx.strokeStyle = color; ctx.lineWidth = lw;
  for (let yy = y; yy < y + h; yy += gap) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
}
function greyText(ctx, x, y, w, h, s, seed, color = 'rgba(40,36,30,0.55)') {
  const r = rng(seed);
  ctx.fillStyle = color;
  for (let yy = y; yy < y + h; yy += 26 * s) {
    let xx = x;
    const end = x + w * (r() < 0.15 ? 0.6 : 1);
    while (xx < end) { const ww = (18 + r() * 70) * s; ctx.fillRect(xx, yy, Math.min(ww, end - xx), 9 * s); xx += ww + 9 * s; }
  }
}

export function drawMontagePage(i, W, H) {
  const spec = MONTAGE[i];
  if (spec.kind === 'news') return drawNews(spec, i, W, H);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const s = W / 1024;
  const r = rng(spec.seed);
  let rects;
  if (spec.kind === 'mag') {
    paperBase(ctx, W, H, spec.seed, -0.1);
    ctx.fillStyle = spec.alt ? '#123a5c' : '#b3121b';
    ctx.fillRect(0, 0, W, 150 * s);
    ctx.fillStyle = '#fff';
    ctx.font = `400 ${104 * s}px Anton`;
    ctx.fillText(spec.alt ? 'CONTREPOINT' : 'REGARDS', 56 * s, 122 * s);
    ctx.font = `700 ${22 * s}px "Old Standard TT"`;
    ctx.textAlign = 'right';
    ctx.fillText(spec.alt ? 'DOSSIER · LES MOTS DU DÉBAT' : 'IDÉES · PHILOSOPHIE · SOCIÉTÉ', W - 56 * s, 80 * s);
    ctx.textAlign = 'left';
    halftone(ctx, 56 * s, 200 * s, W - 112 * s, 420 * s, spec.seed, s);
    ctx.fillStyle = spec.alt ? '#123a5c' : '#b3121b';
    ctx.font = `900 ${260 * s}px "Playfair Display"`;
    ctx.fillText('“', 40 * s, 900 * s);
    ctx.fillStyle = INK;
    const fs = 76 * s;
    ctx.font = `italic 700 ${fs}px "Playfair Display"`;
    const q = flowWords(ctx, QUOTE_WORDS(false), 150 * s, 700 * s, W - 220 * s, fs * 1.1, fs);
    rects = q.rects;
    greyText(ctx, 56 * s, q.bottom + 50 * s, W - 112 * s, H - q.bottom - 110 * s, s, spec.seed);
  } else if (spec.kind === 'cal') {
    ctx.fillStyle = '#f6f2ea'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c4161c'; ctx.fillRect(0, 0, W, 420 * s);
    ctx.fillStyle = '#2a2420';
    for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.arc((112 + k * 100) * s, 40 * s, 16 * s, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.font = `400 ${250 * s}px Anton`; ctx.fillText('14', W / 2, 330 * s);
    ctx.font = `400 ${58 * s}px Anton`; ctx.fillText('MARDI', W / 2, 395 * s);
    ctx.fillStyle = '#c4161c';
    ctx.font = `400 ${40 * s}px "Special Elite"`; ctx.fillText('CITATION DU JOUR', W / 2, 520 * s);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    const fs = 84 * s;
    ctx.font = `italic 700 ${fs}px "Playfair Display"`;
    const q = flowWords(ctx, QUOTE_WORDS(false), 80 * s, 590 * s, W - 160 * s, fs * 1.12, fs, 'center');
    rects = q.rects;
    ctx.font = `italic 400 ${40 * s}px "Playfair Display"`; ctx.textAlign = 'center';
    ctx.fillText('— Albert Camus', W / 2, q.bottom + 70 * s); ctx.textAlign = 'left';
  } else if (spec.kind === 'exam') {
    ctx.fillStyle = '#fbfbf7'; ctx.fillRect(0, 0, W, H);
    lines(ctx, 0, 160 * s, W, H, 44 * s, 'rgba(70,110,200,0.35)', 2 * s);
    ctx.strokeStyle = 'rgba(220,40,40,0.6)'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(130 * s, 0); ctx.lineTo(130 * s, H); ctx.stroke();
    ctx.fillStyle = '#1d2a55';
    ctx.font = `400 ${36 * s}px "Special Elite"`;
    ctx.fillText('PHILOSOPHIE — ÉPREUVE ÉCRITE', 160 * s, 110 * s);
    ctx.fillText('Sujet n° 2 :', 160 * s, 290 * s);
    const fs = 62 * s;
    ctx.font = `400 ${fs}px "Special Elite"`;
    const q = flowWords(ctx, QUOTE_WORDS(false), 160 * s, 330 * s, W - 220 * s, 88 * s, fs);
    rects = q.rects;
    ctx.font = `400 ${46 * s}px "Special Elite"`;
    ctx.fillText('Expliquez et discutez.', 160 * s, q.bottom + 80 * s);
    ctx.fillText('(4 heures)', 160 * s, q.bottom + 168 * s);
  } else if (spec.kind === 'web') {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e7e7ea'; ctx.fillRect(0, 0, W, 90 * s);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, k) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc((50 + k * 40) * s, 45 * s, 13 * s, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = '#fff'; ctx.fillRect(200 * s, 22 * s, W - 260 * s, 46 * s);
    ctx.fillStyle = '#9a9aa3'; ctx.fillRect(225 * s, 40 * s, 300 * s, 10 * s);
    ctx.fillStyle = '#d0021b'; ctx.fillRect(56 * s, 150 * s, 190 * s, 50 * s);
    ctx.fillStyle = '#fff'; ctx.font = `800 ${30 * s}px Inter, Arial, sans-serif`; ctx.fillText('SOCIÉTÉ', 74 * s, 186 * s);
    ctx.fillStyle = '#111';
    const fs = 70 * s;
    ctx.font = `800 ${fs}px Inter, Arial, sans-serif`;
    const words = [...QUOTE_WORDS(false), { t: ':' }, { t: 'la' }, { t: 'phrase' }, { t: 'qui' }, { t: 'fait' }, { t: 'le' }, { t: 'tour' }, { t: 'des' }, { t: 'réseaux' }];
    const q = flowWords(ctx, words, 56 * s, 240 * s, W - 112 * s, fs * 1.15, fs);
    rects = q.rects;
    ctx.fillStyle = '#6b6b73'; ctx.font = `500 ${28 * s}px Inter, Arial, sans-serif`;
    ctx.fillText('Publié il y a 2 h  ·  4 min de lecture', 56 * s, q.bottom + 40 * s);
    halftone(ctx, 56 * s, q.bottom + 80 * s, W - 112 * s, 400 * s, spec.seed, s);
    greyText(ctx, 56 * s, q.bottom + 520 * s, W - 112 * s, H - q.bottom - 560 * s, s, spec.seed, 'rgba(30,30,40,0.45)');
  } else {
    // poster
    paperBase(ctx, W, H, spec.seed, 0.05);
    ctx.strokeStyle = INK; ctx.lineWidth = 10 * s; ctx.strokeRect(50 * s, 50 * s, W - 100 * s, H - 100 * s);
    ctx.fillStyle = INK;
    const fs = 150 * s;
    ctx.font = `400 ${fs}px Anton`;
    const q = flowWords(ctx, QUOTE_WORDS(true), 100 * s, 260 * s, W - 200 * s, fs * 1.02, fs, 'center');
    rects = q.rects;
    ctx.font = `400 ${44 * s}px "Special Elite"`; ctx.textAlign = 'center';
    ctx.fillText('— ALBERT CAMUS —', W / 2, q.bottom + 90 * s); ctx.textAlign = 'left';
  }
  void r;
  return { canvas: c, rects };
}

// ---------- marks: highlighter + red pen ----------
export function drawHighlight(ctx, rects, p, seed, s) {
  if (p <= 0 || !rects) return;
  const total = rects.reduce((a, r) => a + r.w, 0);
  let left = total * p;
  const r0 = rng(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgba(255,226,40,0.92)';
  for (const r of rects) {
    if (left <= 0) break;
    const w = Math.min(r.w, left);
    left -= w;
    const pad = r.h * 0.08;
    ctx.beginPath();
    const steps = 14;
    ctx.moveTo(r.x, r.y + pad + r0() * pad);
    for (let k = 1; k <= steps; k++) ctx.lineTo(r.x + (w * k) / steps, r.y + pad * 0.6 + r0() * pad);
    // rounded chisel end
    ctx.lineTo(r.x + w + pad * 0.6, r.y + r.h * 0.5);
    for (let k = steps; k >= 0; k--) ctx.lineTo(r.x + (w * k) / steps, r.y + r.h - pad * 0.6 - r0() * pad);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function unionRect(rects) {
  const x0 = Math.min(...rects.map((r) => r.x)), y0 = Math.min(...rects.map((r) => r.y));
  const x1 = Math.max(...rects.map((r) => r.x + r.w)), y1 = Math.max(...rects.map((r) => r.y + r.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// point on the hand-drawn ellipse at progress u (0..1)
export function circlePoint(R, u) {
  const cx = R.x + R.w / 2, cy = R.y + R.h / 2;
  const a0 = -2.6;
  const ang = a0 + u * Math.PI * 2.15;
  const wob = 1 + 0.035 * Math.sin(u * 13.0) + 0.05 * u;
  return { x: cx + Math.cos(ang) * (R.w / 2 + R.h * 0.35) * wob, y: cy + Math.sin(ang) * R.h * 0.78 * wob };
}

export function drawCircle(ctx, R, p, s) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.strokeStyle = 'rgba(205,18,28,0.95)';
  ctx.lineCap = 'round';
  const N = Math.max(2, Math.floor(160 * p));
  let prev = circlePoint(R, 0);
  for (let i = 1; i <= N; i++) {
    const u = (i / N) * p;
    const pt = circlePoint(R, u);
    ctx.lineWidth = (9 + 5 * Math.sin(u * 9)) * s;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    prev = pt;
  }
  ctx.restore();
}

// ---------- verdict card ----------
export function drawCard(W, H, st) {
  // st: {strike:0..1, typed:0..1, source:0..1, stamp:0..1}
  const c = st.canvas || document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const s = W / 1024;
  // index card: off-white with blue rules
  ctx.fillStyle = '#f4efe2';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(70,110,170,0.28)';
  ctx.lineWidth = 2 * s;
  for (let y = 190 * s; y < H; y += 54 * s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(200,60,60,0.45)';
  ctx.beginPath(); ctx.moveTo(0, 150 * s); ctx.lineTo(W, 150 * s); ctx.stroke();
  ctx.fillStyle = '#2b2620';
  ctx.font = `400 ${40 * s}px "Special Elite"`;
  ctx.fillText('FICHE N° 001  —  VÉRIFICATION', 60 * s, 105 * s);
  // ON DIT
  ctx.fillStyle = '#6a6256';
  ctx.font = `400 ${44 * s}px "Anton"`;
  ctx.fillText('ON DIT :', 60 * s, 250 * s);
  ctx.fillStyle = '#4a443a';
  let fs = 62 * s;
  ctx.font = `italic 400 ${fs}px "Playfair Display"`;
  const said = flowWords(ctx, QUOTE_WORDS(false).map((w) => ({ t: w.t })), 60 * s, 280 * s, W - 120 * s, fs * 1.2, fs);
  // strike-through
  if (st.strike > 0) {
    ctx.strokeStyle = '#c4141c';
    ctx.lineWidth = 6 * s;
    ctx.lineCap = 'round';
    const lines = Math.round((said.bottom - 280 * s) / (fs * 1.2));
    for (let i = 0; i < lines; i++) {
      const pl = Math.max(0, Math.min(1, st.strike * lines - i));
      if (pl <= 0) continue;
      const yy = 280 * s + i * fs * 1.2 + fs * 0.52;
      ctx.beginPath(); ctx.moveTo(56 * s, yy); ctx.lineTo(56 * s + (W - 112 * s) * pl, yy - 4 * s * pl); ctx.stroke();
    }
  }
  // IL A ÉCRIT
  let y = said.bottom + 60 * s;
  ctx.fillStyle = '#1d1a15';
  ctx.font = `400 ${44 * s}px "Anton"`;
  ctx.fillText('IL A ÉCRIT :', 60 * s, y);
  fs = 82 * s;
  ctx.font = `italic 700 ${fs}px "Playfair Display"`;
  const real = ['«', 'Mal', 'nommer', 'un', 'objet,', "c'est", 'ajouter', 'au', 'malheur', 'de', 'ce', 'monde.', '»'];
  const red = new Set([3, 4, 9, 10]);
  const nChars = real.join(' ').length;
  let shown = Math.floor(st.typed * nChars);
  const words = [];
  for (let i = 0; i < real.length && shown > 0; i++) {
    const t = real[i].slice(0, shown);
    shown -= real[i].length + 1;
    words.push({ t, color: red.has(i) ? '#c4141c' : null });
  }
  ctx.fillStyle = '#1d1a15';
  const rr = flowWords(ctx, words, 60 * s, y + 25 * s, W - 120 * s, fs * 1.18, fs);
  // source
  y = Math.max(rr.bottom, y + 25 * s + fs * 1.18 * 4) + 40 * s;
  const src = 'Albert Camus, « Sur une philosophie de l’expression », revue Poésie 44, 1944.';
  ctx.fillStyle = '#3b352c';
  ctx.font = `400 ${34 * s}px "Special Elite"`;
  const sn = Math.floor(st.source * src.length);
  if (sn > 0) flowWords(ctx, src.slice(0, sn).split(' ').map((t) => ({ t })), 60 * s, y, W - 120 * s, 46 * s, 34 * s);
  // stamp ink
  if (st.stamp > 0) drawStampInk(ctx, W, H, s, st.stamp);
  return c;
}

export const STAMP_POS = { u: 0.5, v: 0.865, rot: -0.16 }; // card-relative

function drawStampInk(ctx, W, H, s, a) {
  const r = rng(77);
  ctx.save();
  ctx.translate(W * STAMP_POS.u, H * STAMP_POS.v);
  ctx.rotate(STAMP_POS.rot);
  const w = 760 * s, h = 230 * s;
  const off = document.createElement('canvas');
  off.width = Math.ceil(w + 40 * s); off.height = Math.ceil(h + 40 * s);
  const o = off.getContext('2d');
  o.translate(off.width / 2, off.height / 2);
  o.strokeStyle = '#c0141c';
  o.fillStyle = '#c0141c';
  o.lineWidth = 14 * s;
  o.strokeRect(-w / 2, -h / 2, w, h);
  o.lineWidth = 4 * s;
  o.strokeRect(-w / 2 + 22 * s, -h / 2 + 22 * s, w - 44 * s, h - 44 * s);
  o.font = `400 ${150 * s}px "Anton"`;
  o.textAlign = 'center';
  o.textBaseline = 'middle';
  o.fillText('DÉFORMÉ', 0, 8 * s);
  // ink voids
  o.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) {
    const x = (r() - 0.5) * off.width, y = (r() - 0.5) * off.height;
    o.globalAlpha = 0.25 + r() * 0.6;
    o.beginPath(); o.arc(x, y, (1 + r() * 4.5) * s, 0, Math.PI * 2); o.fill();
  }
  ctx.globalAlpha = 0.9 * a;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(off, -off.width / 2, -off.height / 2);
  ctx.restore();
}

export function drawFolder(W, H) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const r = rng(5);
  ctx.fillStyle = '#b48a55';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(90,60,25,0.10)' : 'rgba(240,210,160,0.10)';
    ctx.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3);
  }
  ctx.fillStyle = 'rgba(60,40,15,0.85)';
  ctx.font = `400 ${W * 0.05}px "Special Elite"`;
  ctx.fillText('DOSSIER : CAMUS — 1944', W * 0.06, H * 0.975);
  return c;
}

export function drawDesk(W, H) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const r = rng(9);
  ctx.fillStyle = '#3b2519';
  ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 2) {
    const v = Math.sin(y * 0.013 + Math.sin(y * 0.002) * 6) * 0.5 + 0.5;
    ctx.fillStyle = `rgba(${20 + v * 40},${10 + v * 22},${5 + v * 10},0.35)`;
    ctx.fillRect(0, y, W, 2);
  }
  for (let i = 0; i < 260; i++) {
    const y = r() * H;
    ctx.strokeStyle = `rgba(15,8,4,${0.15 + r() * 0.25})`;
    ctx.lineWidth = 1 + r() * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 64) ctx.lineTo(x, y + Math.sin(x * 0.004 + i) * 10);
    ctx.stroke();
  }
  // coffee ring
  ctx.strokeStyle = 'rgba(25,12,5,0.35)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(W * 0.78, H * 0.3, W * 0.05, 0.3, Math.PI * 1.85); ctx.stroke();
  return c;
}
