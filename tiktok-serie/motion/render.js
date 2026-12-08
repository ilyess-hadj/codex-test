// Deterministic frame renderer: node render.js <outDir> [from] [to] [step]  (frame indices, 60 fps)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
(async () => {
  const port = server.address().port;
  const out = process.argv[2] || 'frames';
  fs.mkdirSync(out, { recursive: true });
  const ev = JSON.parse(fs.readFileSync(path.join(root, process.env.EVENTS || 'events.json')));
  const total = Math.round(ev.end * ev.fps);
  const from = +(process.argv[3] ?? 0), to = +(process.argv[4] ?? total - 1), step = +(process.argv[5] ?? 1);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (m.type() === 'error') console.error('PAGE:', m.text()); });
  p.on('pageerror', (e) => console.error('PAGEERR:', e.message));
  await p.goto(`http://localhost:${port}/${process.env.PAGE || 'index.html'}`);
  await p.waitForFunction('window.READY === true', null, { timeout: 120000 });
  const t0 = Date.now();
  const list = process.env.TIMES ? process.env.TIMES.split(',').map((x) => Math.round(+x * ev.fps)) : null;
  for (let i = from; list ? list.length : i <= to; i += step) {
    if (list) i = list.shift();
    if (process.env.SKIP && fs.existsSync(path.join(out, `f_${String(i).padStart(6, "0")}.png`))) continue;
    const n = await p.evaluate(([t, i]) => window.renderAt(t, i), [i / ev.fps, i]);
    await p.screenshot({ path: path.join(out, `f_${String(i).padStart(6, '0')}.png`), clip: { x: 0, y: 0, width: 1080, height: 1920 } });
    if (!list && (i - from) % (step * 30) === 0) console.log(`frame ${i} t=${(i / ev.fps).toFixed(2)} samples=${n} elapsed=${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  console.log('done', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  await b.close(); server.close();
})();
