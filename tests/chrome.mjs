/* Opens the page in a real Chromium, driven directly, with no libraries. Uses the
   browser named in CHROME, or one that Playwright has left on this machine. */
import { spawn } from 'node:child_process'; import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { homedir, tmpdir } from 'node:os'; import path from 'node:path';

const find = () => {
  const home = path.join(homedir(), '.cache/ms-playwright'), dirs = existsSync(home) ? readdirSync(home).sort().reverse() : [];
  return [process.env.CHROME, ...dirs.flatMap(d => ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux64/chrome', 'chrome-linux/chrome'].map(f => path.join(home, d, f))), '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => f && existsSync(f));
};

/* fonts: fetch the real lettering. later: how many milliseconds the network takes for each
   file of it. flags: which graphics. home: a folder that is kept, for a second visit. early:
   code that runs in the page before its own.
   SOFT plays a graphics card in software, and the browser paints on it as if it were one: the
   same picture on every machine, but no measure of anything. NONE is a computer without a
   card, where the browser paints for itself. CARD is the real one. */
export const NONE = ['--disable-gpu', '--enable-unsafe-swiftshader'], SOFT = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], CARD = ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'];
export const chrome = async ({ fonts = false, later = 0, flags = SOFT, home: kept, early = '', env = {} } = {}) => {
  const bin = find(); if (!bin) return null;
  const home = kept || mkdtempSync(path.join(tmpdir(), 'fm-'));
  const p = spawn(bin, ['--remote-debugging-port=0', '--headless', '--no-sandbox', '--password-store=basic', '--use-mock-keychain', '--hide-scrollbars', ...flags, '--user-data-dir=' + home, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, ...env } });
  // It goes when the script goes, however that ends, and takes its folder with it.
  const sweep = () => { if (!kept) try { rmSync(home, { recursive: true, force: true, maxRetries: 5 }); } catch (e) { /* somebody is still writing in it */ } }, gone = new Promise(r => p.once('exit', () => { sweep(); r(); }));
  process.once('exit', () => { if (p.exitCode === null && p.signalCode === null) { p.kill('SIGKILL'); sweep(); } }); for (const s of ['SIGINT', 'SIGTERM']) process.once(s, () => process.exit(1));
  const url = await new Promise((ok, no) => { let b = ''; p.stderr.on('data', d => { b += d; const m = /DevTools listening on (ws:\S+)/.exec(b); if (m) ok(m[1]); }); setTimeout(() => no(new Error('The browser did not start: ' + b.slice(-400))), 15000); });
  const ws = new WebSocket(url); await new Promise(r => ws.onopen = r);
  const wait = new Map(), log = []; let id = 0, session;
  const send = (method, params, sessionId) => new Promise((ok, no) => { const n = ++id; wait.set(n, [ok, no]); ws.send(JSON.stringify({ id: n, method, params, sessionId })); }), cdp = (method, params = {}) => send(method, params, session);
  ws.onmessage = e => {
    const m = JSON.parse(e.data), q = m.params;
    if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w[1](new Error(JSON.stringify(m.error))) : w[0](m.result); return; }
    if (m.method === 'Fetch.requestPaused') supply(q);
    if (m.method === 'Runtime.exceptionThrown') log.push(q.exceptionDetails.exception?.description || q.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(q.type)) log.push(q.args.map(a => a.description || a.value).join(' '));
    if (m.method === 'Log.entryAdded' && !['verbose', 'info'].includes(q.entry.level)) log.push(q.entry.text + ' ' + (q.entry.url || '').slice(0, 120));
  };
  // The lettering comes from the network. A test does without it, and pictures fetch it through Node.
  const supply = async ({ requestId, request }) => {
    try {
      if (later) await new Promise(r => setTimeout(r, later)); if (!fonts) throw 0;
      const r = await fetch(request.url, { headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36' } }), body = Buffer.from(await r.arrayBuffer()).toString('base64');
      await cdp('Fetch.fulfillRequest', { requestId, responseCode: r.status, body, responseHeaders: [{ name: 'content-type', value: r.headers.get('content-type') || 'text/css' }, { name: 'access-control-allow-origin', value: '*' }] });
    } catch (e) { cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, body: '', responseHeaders: [{ name: 'content-type', value: 'text/css' }] }).catch(() => 0); }
  };
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' }); session = (await cdp('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  for (const d of ['Page', 'Runtime', 'Log']) await cdp(d + '.enable');
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }); await cdp('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] }); if (early) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: early });

  const run = async code => { const r = await cdp('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  return {
    cdp, run, log,
    worked: async () => (await send('SystemInfo.getProcessInfo', {})).processInfo.reduce((s, q) => s + q.cpuTime, 0) * 1000, // milliseconds of work, by every process of the browser
    pause: ms => new Promise(r => setTimeout(r, ms)),
    view: (width, height, mobile = false) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }).then(() => cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile })),
    load: async file => { await cdp('Page.navigate', { url: file.startsWith('http') ? file : 'file://' + file }); return run(`for (let i = 0; i < 300; i++) { if (document.body?.classList.contains('ready') || document.getElementById('art')?.classList.contains('broken')) break; await new Promise(r => setTimeout(r, 50)); } return document.body.classList.contains('ready');`); },
    shot: async (file, clip) => writeFileSync(file, Buffer.from((await cdp('Page.captureScreenshot', { format: 'png', ...(clip && { clip: { x: 0, y: 0, scale: 1, ...clip }, captureBeyondViewport: true }) })).data, 'base64')),
    key: (type, code, key = code) => cdp('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Space: 32, KeyP: 80 }[code] || 0 }),
    touch: (type, ...points) => cdp('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], i) => ({ x, y, id: i + 1 })) }),
    click: async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); },
    close: () => { ws.close(); p.kill(); return gone; },
  };
};
