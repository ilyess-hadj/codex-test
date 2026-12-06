// Screen-space typography. Every letter is an actor with its own timing.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOutBack = (t, s = 1.9) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
const easeIn = (t) => t * t * t;
const hash = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };

function layout(ctx, text, font, cx, tracking = 0) {
  ctx.font = font;
  const ws = [...text].map((ch) => ctx.measureText(ch).width);
  const total = ws.reduce((a, b) => a + b, 0) + tracking * (ws.length - 1);
  let x = cx - total / 2;
  return [...text].map((ch, i) => { const o = { ch, x: x + ws[i] / 2, w: ws[i] }; x += ws[i] + tracking; return o; });
}

// draw one glyph with state {x,y,s,r,a} plus optional trailing ghosts for motion blur
function glyph(ctx, ch, st, style, prev) {
  const draw = (s, alpha) => {
    if (alpha <= 0.002) return;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.r || 0);
    ctx.scale(s.s, s.s);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = style.font;
    if (style.shadow) { ctx.fillStyle = style.shadow; ctx.fillText(ch, 0, style.sh || 10); }
    if (style.stroke) { ctx.lineWidth = style.strokeW || 8; ctx.strokeStyle = style.stroke; ctx.lineJoin = 'round'; ctx.strokeText(ch, 0, 0); }
    ctx.fillStyle = style.fill;
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  };
  if (prev) {
    const d = Math.hypot(st.x - prev.x, st.y - prev.y) + Math.abs(st.s - prev.s) * 200;
    if (d > 6) {
      const n = Math.min(6, Math.ceil(d / 8));
      for (let k = n; k >= 1; k--) {
        const u = k / (n + 1);
        draw({ x: st.x + (prev.x - st.x) * u, y: st.y + (prev.y - st.y) * u, s: st.s + (prev.s - st.s) * u, r: (st.r || 0) + ((prev.r || 0) - (st.r || 0)) * u }, st.a * 0.5 / n * 2 * (1 - u));
      }
    }
  }
  draw(st, st.a);
}

// --- element: slam-in word ---
function slamState(L, i, t, t0, outT, baseY, stagger = 0.035) {
  const ti = t0 + i * stagger;
  const p = prog(t, ti, ti + 0.24);
  let s = p <= 0 ? 2.2 : 2.2 + (1 - 2.2) * easeOutBack(p, 1.6);
  let y = baseY - (1 - smooth(p)) * 50;
  let a = clamp(p * 4);
  let r = (1 - p) * (hash(i) - 0.5) * 0.4;
  let x = L.x;
  if (outT !== null && t > outT + i * 0.025) {
    const v = t - (outT + i * 0.025);
    y += 0.5 * 9000 * v * v;
    x += (hash(i + 7) - 0.5) * 900 * v;
    r += (hash(i + 3) - 0.5) * 9 * v;
    a *= clamp(1 - v * 3.2);
  }
  return { x, y, s, r, a };
}

export function drawOverlay(ctx, t, W, H, EV) {
  ctx.clearRect(0, 0, W, H);
  const dt = 1 / 120;

  // ---------- S2: ELLE EST / PARTOUT. ----------
  if (t > EV.partout[0] - 0.05 && t < EV.partoutOut + 0.6) {
    const f1 = '400 180px "Anton"', f2 = '400 230px "Anton"';
    const L1 = layout(ctx, 'ELLE EST', f1, W / 2, 6);
    const L2 = layout(ctx, 'PARTOUT.', f2, W / 2, 6);
    const st1 = { font: f1, fill: '#fff6e3', shadow: 'rgba(0,0,0,0.6)', sh: 12, stroke: 'rgba(20,12,6,0.9)', strokeW: 10 };
    const st2 = { font: f2, fill: '#ffe228', shadow: 'rgba(0,0,0,0.6)', sh: 14, stroke: 'rgba(20,12,6,0.95)', strokeW: 12 };
    L1.forEach((L, i) => glyph(ctx, L.ch, slamState(L, i, t, EV.partout[0], EV.partoutOut, 1170), st1, slamState(L, i, t - dt, EV.partout[0], EV.partoutOut, 1170)));
    L2.forEach((L, i) => glyph(ctx, L.ch, slamState(L, i, t, EV.partout[1], EV.partoutOut + 0.08, 1400, 0.03), st2, slamState(L, i, t - dt, EV.partout[1], EV.partoutOut + 0.08, 1400, 0.03)));
  }

  // ---------- S3: SAUF QUE… ----------
  if (t > EV.saufQue[0] && t < EV.saufQue[1] + 0.4) {
    const font = '400 150px "Special Elite"';
    const L = layout(ctx, 'SAUF QUE…', font, W / 2, 2);
    const style = { font, fill: '#f4ecd8', shadow: 'rgba(0,0,0,0.75)', sh: 8 };
    const state = (tt, i, Li) => {
      const ti = EV.saufQue[0] + i * 0.07;
      const p = prog(tt, ti, ti + 0.05);
      let x = Li.x, a = p > 0 ? 1 : 0, s = 1.18 - 0.18 * p;
      const out = prog(tt, EV.saufQue[1] + i * 0.015, EV.saufQue[1] + 0.25 + i * 0.015);
      x += easeIn(out) * 260; a *= 1 - out;
      return { x, y: 1420 + (hash(i * 3) - 0.5) * 10, s, r: (hash(i) - 0.5) * 0.06, a };
    };
    L.forEach((Li, i) => glyph(ctx, Li.ch, state(t, i, Li), style, state(t - dt, i, Li)));
  }

  // ---------- S4: title ----------
  if (t >= EV.titleStart - 0.1 && t < 13.0) {
    const dim = smooth(prog(t, EV.titleStart - 0.1, EV.titleStart + 0.35)) * 0.55;
    const g = ctx.createRadialGradient(W / 2, H * 0.5, 100, W / 2, H * 0.5, H * 0.7);
    g.addColorStop(0, `rgba(8,4,2,${dim * 0.7})`); g.addColorStop(1, `rgba(8,4,2,${dim})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // global shake on "?"
    let sx = 0, sy = 0;
    if (t > EV.question && t < EV.question + 0.4) { const k = Math.exp(-(t - EV.question) * 10) * 16; sx = Math.sin(t * 190) * k; sy = Math.cos(t * 160) * k; }
    const push = 1 + smooth(prog(t, EV.question + 0.3, 13.0)) * 0.035;
    ctx.save();
    ctx.translate(W / 2 + sx, 1000 + sy); ctx.scale(push, push); ctx.translate(-W / 2, -1000);
    const f1 = '400 142px "Anton"', f2 = '400 240px "Anton"', fq = '400 370px "Anton"';
    ctx.font = f2; const wDit = ctx.measureText('DIT ÇA').width + 5 * 5;
    ctx.font = fq; const wQ = ctx.measureText('?').width;
    const gap = 26, groupW = wDit + gap + wQ;
    const CX = W / 2 - 50;
    const L1 = layout(ctx, 'IL A VRAIMENT', f1, CX, 5);
    const L2 = layout(ctx, 'DIT ÇA', f2, CX - groupW / 2 + wDit / 2, 5);
    const style1 = { font: f1, fill: '#fff6e3', shadow: 'rgba(0,0,0,0.7)', sh: 12 };
    const style2 = { font: f2, fill: '#fff6e3', shadow: 'rgba(0,0,0,0.7)', sh: 16 };
    const letters = [...L1.map((l) => ({ ...l, st: style1, y: 900 })), ...L2.map((l) => ({ ...l, st: style2, y: 1160 }))].filter((l) => l.ch !== ' ');
    const stampState = (tt, i, l) => {
      const ti = EV.titleLetters[i];
      const p = prog(tt, ti - 0.08, ti);
      if (p <= 0) return { x: l.x, y: l.y, s: 1, a: 0 };
      const s = 1.55 - 0.55 * easeIn(p);
      const after = tt - ti;
      const wob = after > 0 ? Math.exp(-after * 18) * Math.sin(after * 60) * 0.03 : 0;
      return { x: l.x, y: l.y, s: s + wob, r: (hash(i * 5) - 0.5) * 0.05 * (1 - p), a: clamp(p * 3) };
    };
    letters.forEach((l, i) => {
      // ink ring on impact
      const after = t - EV.titleLetters[i];
      if (after > 0 && after < 0.2) glyph(ctx, l.ch, { x: l.x, y: l.y, s: 1 + after * 0.9, a: 0.28 * (1 - after / 0.2) }, { font: l.st.font, fill: '#fff6e3' });
      glyph(ctx, l.ch, stampState(t, i, l), l.st, stampState(t - dt, i, l));
    });
    // question mark
    const qx = CX - groupW / 2 + wDit + gap + wQ / 2, qy = 1205;
    const qState = (tt) => {
      const q = EV.question;
      const p = prog(tt, q - 0.14, q);
      if (p <= 0) return { x: qx, y: qy, s: 1, a: 0 };
      const after = Math.max(0, tt - q);
      const spring = Math.exp(-after * 9) * Math.cos(after * 34) * 0.16;
      return { x: qx + (1 - easeIn(p)) * 140, y: qy - (1 - easeIn(p)) * 260, s: 3.0 - 2.0 * easeIn(p) + (after > 0 ? spring : 0), r: (1 - easeIn(p)) * 0.7 + (after > 0 ? spring * 0.6 : 0), a: clamp(p * 2.5) };
    };
    glyph(ctx, '?', qState(t), { font: fq, fill: '#e3202a', shadow: 'rgba(0,0,0,0.75)', sh: 18, stroke: '#5a0a0e', strokeW: 6 }, qState(t - dt));
    ctx.restore();
  }

  // ---------- interstitial ----------
  if (t >= 13.0 && t < 14.0) {
    ctx.fillStyle = '#050403';
    ctx.fillRect(0, 0, W, H);
    const txt = '… 60 SECONDES PLUS TARD';
    const font = '400 74px "Special Elite"';
    const L = layout(ctx, txt, font, W / 2, 1);
    const n = Math.floor(prog(t, EV.later[0], EV.later[1]) * txt.length + 0.0001);
    L.forEach((l, i) => { if (i < n) glyph(ctx, l.ch, { x: l.x, y: 975 + (hash(i * 11) - 0.5) * 5, s: 1, a: 0.95 - hash(i) * 0.15 }, { font, fill: '#efe6d2' }); });
    // cursor
    if (Math.floor(t * 4) % 2 === 0 || n < txt.length) {
      const last = L[Math.max(0, n - 1)];
      ctx.fillStyle = '#efe6d2';
      ctx.fillRect(n === 0 ? L[0].x - 20 : last.x + last.w / 2 + 8, 925, 6, 62);
    }
  }

  // ---------- S5: LE VERDICT header + sources ----------
  if (t >= 14.0) {
    const p = smooth(prog(t, 14.08, 14.6));
    const font = '400 132px "Anton"';
    const L = layout(ctx, 'LE VERDICT', font, W / 2, 70 - 58 * p);
    const style = { font, fill: '#fff6e3', shadow: 'rgba(0,0,0,0.65)', sh: 12, stroke: 'rgba(20,12,6,0.9)', strokeW: 9 };
    L.forEach((l, i) => glyph(ctx, l.ch, { x: l.x, y: 300, s: 1, a: clamp(p * 2 - i * 0.06) }, style));
    // rule that draws under the title
    ctx.fillStyle = '#e3202a';
    const rw = 520 * smooth(prog(t, 14.3, 14.8));
    ctx.fillRect(W / 2 - rw / 2, 332, rw, 10);
    const sp = smooth(prog(t, EV.sources, EV.sources + 0.4));
    if (sp > 0) {
      ctx.globalAlpha = sp;
      ctx.font = '700 46px "Inter"';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillText('Sources en description', W / 2, 410 + 3);
      ctx.fillStyle = '#fff6e3';
      ctx.fillText('Sources en description', W / 2, 410 - (1 - sp) * 20);
      ctx.globalAlpha = 1;
    }
  }
}
