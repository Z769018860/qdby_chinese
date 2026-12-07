// Screenshot a 特刊 page set to PNG at 2000x3600 (1000x1800 CSS, dpr 2).
// node scripts/report_shoot_png.mjs <reportDir> <season> <pages>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9401 + Math.floor(Math.random() * 40);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [reportDir = 'report74', season = '74', pagesArg = '7'] = process.argv.slice(2);
const COUNT = Number(pagesArg);
const DIR = path.join(ROOT, reportDir, 'pages').replace(/\\/g, '/');
const OUT = path.join(ROOT, 'exports', `season${season}-report`);
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const profile = 'H:/Temp/edgeprof-rpng-' + Date.now();
const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--allow-file-access-from-files', '--hide-scrollbars', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`, '--window-size=1000,1800', 'about:blank'], { stdio: 'ignore' });

async function getJson(p) {
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}${p}`); if (r.ok) return await r.json(); } catch {}
    await sleep(300);
  }
  throw new Error('devtools not reachable');
}
const ver = await getJson('/json/version');
const ws = new WebSocket(ver.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
await new Promise(r => ws.addEventListener('open', r));
const send = (method, params = {}, sessionId) => new Promise(res => {
  const mid = ++id; pending.set(mid, res);
  ws.send(JSON.stringify({ id: mid, method, params, ...(sessionId ? { sessionId } : {}) }));
});
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride', { width: 1000, height: 1800, deviceScaleFactor: 2, mobile: false });

for (let i = 1; i <= COUNT; i++) {
  await S('Page.navigate', { url: `file:///${DIR}/s${i}.html` });
  await sleep(1800);
  const shot = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const file = path.join(OUT, `融灾第${season}期特刊-第${i}版.png`);
  fs.writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
  console.log(`page ${i} -> ${path.basename(file)} ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
ws.close(); proc.kill();
try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
