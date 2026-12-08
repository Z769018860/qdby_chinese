// Screenshot a 特刊 page set (1000x1800 CSS, dpr 2 => 2000x3600) straight to WebP.
// node scripts/report_shoot_webp.mjs <reportDir> <season> <pages> [quality]
//   reportDir: folder holding pages/s1.html ... ; out: assets/morimens/reports/s<season>-pageN.webp
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9361 + Math.floor(Math.random() * 40);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [reportDir = 'report73', season = '73', pagesArg = '7', qualityArg = '88'] = process.argv.slice(2);
const COUNT = Number(pagesArg), QUALITY = Number(qualityArg);
const DIR = path.join(ROOT, reportDir, 'pages').replace(/\\/g, '/');
const OUT = path.join(ROOT, 'assets/morimens/reports');
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const profile = 'H:/Temp/edgeprof-rshoot-' + Date.now();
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

let bad = 0;
for (let i = 1; i <= COUNT; i++) {
  await S('Page.navigate', { url: `file:///${DIR}/s${i}.html` });
  const ready = await S('Runtime.evaluate', {
    expression: `new Promise(r=>{const t0=Date.now();const check=()=>{const im=[...document.images];const ok=document.readyState==='complete'&&im.every(i=>i.complete&&i.naturalWidth>0);if(ok)return r('ok:'+im.length);if(Date.now()-t0>15000)return r('timeout:'+im.filter(i=>!i.complete||!i.naturalWidth).length+'/'+im.length);setTimeout(check,100)};check()})`,
    awaitPromise: true, returnByValue: true,
  });
  const state = ready.result?.result?.value || '';
  await sleep(500);
  const info = JSON.parse((await S('Runtime.evaluate', {
    expression: `(()=>{const b=document.body;return JSON.stringify({h:b.scrollHeight,w:b.scrollWidth,overflowY:b.scrollHeight>1800})})()`,
    returnByValue: true,
  })).result.result.value || '{}');
  const shot = await S('Page.captureScreenshot', { format: 'webp', quality: QUALITY, captureBeyondViewport: false });
  const file = path.join(OUT, `s${season}-page${i}.webp`);
  fs.writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
  const kb = (fs.statSync(file).size / 1024).toFixed(0);
  if (info.overflowY || state.startsWith('timeout')) bad++;
  console.log(`page ${i}: ${state} overflowY=${info.overflowY} h=${info.h} -> ${path.basename(file)} ${kb} KB`);
}
ws.close(); proc.kill();
try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
if (bad) { console.error(`WARN ${bad} page(s) overflowed or timed out`); process.exitCode = 2; }
