/* How long the player waits, before and after. Everything is measured in pairs, turn
   about, with a control beside it that has nothing to do with the game: if the control
   moves, the machine did it. Run: node tests/bench.mjs OLD [NEW]. Each is a commit or a
   folder, and NEW is this one.
     --rounds=N    how many new browsers for each (5)
     --only=WHAT   opening, playing or waiting
     --card        on the real graphics card, and not as on a computer without one
     --json=FILE   every number, for a chart
   Opening: from the address to the first finished picture on the cover. Cold is a new
   browser profile, warm is the next visits. Playing: the work of one frame, in every part
   of the game, and until its picture is finished. Waiting: what stops the game for a moment. */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path';
import { CARD, NONE, chrome } from './chrome.mjs'; import { enter } from './parts.mjs'; import { folder, serve } from './site.mjs';
process.setMaxListeners(0); // one browser after another
const args = process.argv.slice(2), opt = (k, or) => { const a = args.find(q => q === '--' + k || q.startsWith(`--${k}=`)); return a ? a.split('=')[1] ?? true : or; }, [old, now] = args.filter(a => !a.startsWith('--'));
if (!old) { console.log('Which one was it before? Name a commit or a folder.'); process.exit(2); }
const rounds = +opt('rounds', 5), only = opt('only', ''), gpu = opt('card', false), flags = gpu ? CARD : NONE, env = { __GL_SHADER_DISK_CACHE: '0' }; // the driver would remember the shaders from the last browser
const at = (list, q) => list.length ? [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))] : NaN, ms = x => (x < 10 ? x.toFixed(2) : x.toFixed(0)).padStart(8), all = {};
const row = (name, a, b) => { all[name] = { before: a, after: b }; console.log(name.padEnd(44) + [.5, .95].map(q => `${ms(at(a, q))} ${ms(at(b, q))} ${at(a, q) === at(b, q) ? '     1.0' : (at(a, q) / at(b, q)).toFixed(1).padStart(7)}x`).join('  ')); };
const head = what => console.log(`\n${what.padEnd(44)}${'p50 old'.padStart(8)} ${'new'.padStart(8)} ${''.padStart(7)}  ${'p95 old'.padStart(8)} ${'new'.padStart(8)}`);

// The control: some sums, and some drawing that is not the game's.
const CONTROL = `<!doctype html><title>Control</title><canvas id="c" width="320" height="240"></canvas><script>
  const gl = c.getContext('webgl', { antialias: false }), p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, 'attribute vec2 a; uniform vec4 u; void main() { gl_Position = vec4(a * u.xy + u.zw, 0., 1.); }'], [gl.FRAGMENT_SHADER, 'precision mediump float; uniform vec4 k; void main() { gl_FragColor = k; }']]) { const s1 = gl.createShader(t); gl.shaderSource(s1, s); gl.compileShader(s1); gl.attachShader(p, s1); }
  gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 0, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const u = gl.getUniformLocation(p, 'u'), k = gl.getUniformLocation(p, 'k');
  window.control = () => { const t = performance.now(); let s = 0; const a = new Float64Array(4096); for (let j = 0; j < 300; j++) for (let i = 0; i < 4096; i++) { a[i] = Math.sin(i * .01 + j) * .5 + a[i] * .5; s += a[i]; } for (let i = 0; i < 400; i++) { gl.uniform4f(u, .1, .1, Math.sin(i), Math.cos(i)); gl.uniform4f(k, i / 400, s % 1, .5, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - t; }; control(); document.body.classList.add('ready');
</script>`;
const FULL = { best: 25152, days: 5, champ: 1, palace: 1, pearls: 495, man: 219, film: 1, fish: { mahi: 41, ono: 60, ahi: 188, ulua: 88, marlin: 612, mola: 712, vend: 880, komusubi: 402, ozeki: 902, yokozuna: 1244 } };
// Notes when the first picture is finished, down to the last pixel of it.
const early = `if (location.pathname !== '/') { const done = () => { const gl = document.getElementById('gl').getContext('webgl'); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); window.seen = performance.now(); };
  window.stops = []; new PerformanceObserver(l => { for (const e of l.getEntries()) stops.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
  new MutationObserver((l, me) => { if (document.body?.classList.contains('ready')) { me.disconnect(); done(); } }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); if (new URLSearchParams(location.search).has('full')) for (const k of ['fishing-master-2', 'fishing-master-2-copy']) localStorage.setItem(k, ${JSON.stringify(JSON.stringify(FULL))}); }`;

const roots = { old: folder(old), new: folder(now) }, site = await serve({ '/old/': roots.old, '/new/': roots.new }, { '/': CONTROL, '/pair': ['old', 'new'].map(id => `<iframe id="${id}" src="/${id}/index.html" width="1280" height="800"></iframe>`).join('') });
const turns = i => i % 2 ? ['new', 'old'] : ['old', 'new'], pair = () => ({ old: [], new: [] });
const go = async (b, url) => { await b.cdp('Page.navigate', { url: site.url + url }); await b.run(`for (let i = 0; i < 1200 && !(${url === '/' ? 'window.control' : 'window.seen'}); i++) await new Promise(r => setTimeout(r, 25));`); };

const opening = async (name, { later = 0, query = '' } = {}) => {
  const cold = pair(), warm = pair(), work = pair(), after = pair(), still = pair();
  for (let i = 0; i < rounds; i++) for (const who of turns(i)) {
    const home = mkdtempSync(path.join(tmpdir(), 'fm-bench-')), b = await chrome({ home, flags, later, early, env });
    await b.view(1280, 800); await go(b, '/'); for (let k = 0; k < 9; k++) still[who].push(await b.run('return control()')); // the browser itself is awake by now
    for (let k = 0; k < 4; k++) {
      if (k) { await go(b, '/'); await b.pause(200); } const t = await b.worked(); await go(b, `/${who}/${query}`); (k ? warm : cold)[who].push(await b.run('return seen')); await b.pause(1500);
      if (k) { work[who].push(await b.worked() - t); after[who].push(await b.run('return Math.max(0, ...stops.filter(q => q[0] >= seen - 1).map(q => q[1]))')); }
    }
    await b.close(); rmSync(home, { recursive: true, force: true, maxRetries: 5 });
  }
  row(`${name}, cold`, cold.old, cold.new); row(`${name}, warm`, warm.old, warm.new); row('  all the work of the browser, 1.5 s on', work.old, work.new); row('  longest stop after the picture', after.old, after.new); row('  control', still.old, still.new);
};

const playing = async () => {
  const b = await chrome({ flags, early: `if (location.pathname !== '/pair') { window.requestAnimationFrame = () => 0; window.deal = s => { Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }; }`, env }), work = pair(), whole = pair(), first = pair(), still = pair(), parts = {};
  const beside = await chrome({ flags, env }); await beside.view(1280, 800); await beside.cdp('Page.navigate', { url: site.url + '/' }); await beside.pause(600);
  await b.view(1300, 820); await b.cdp('Page.navigate', { url: site.url + '/pair' }); await b.run(`for (let i = 0; i < 600 && [...document.querySelectorAll('iframe')].filter(f => f.contentDocument?.body?.classList.contains('ready')).length < 2; i++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 2500)); for (const f of document.querySelectorAll('iframe')) f.contentWindow.eval("FM.game.size(320, 240); window.gl = FM.game.R.gl; window.dot = new Uint8Array(4); window.done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); window.play = n => { const G = FM.game, out = []; for (let i = 0; i < n; i++) { done(); const t = performance.now(); G.frame(1 / 60); const u = performance.now(); done(); out.push([u - t, performance.now() - t]); } return out; }");`);
  let n = 1; for (const pass of [0, 1]) for (const [name, code] of Object.entries(enter)) {
    for (const who of turns(n)) { const t = await b.run(`return document.getElementById('${who}').contentWindow.eval(${JSON.stringify(`(() => { deal(${n}); const G = FM.game; done(); const t = performance.now(); ${code}; G.frame(1 / 60); return performance.now() - t; })()`)})`); if (!pass) first[who].push(t); await b.run(`document.getElementById('${who}').contentWindow.play(10)`); }
    for (let k = 0; k < 4; k++) for (const who of turns(k + n)) { const r = await b.run(`return document.getElementById('${who}').contentWindow.play(10)`); if (pass) { for (const [a, c] of r) { work[who].push(a); whole[who].push(c); } ((parts[name] ||= pair())[who]).push(...r.map(q => q[0])); } }
    n++; if (pass) still[n % 2 ? 'old' : 'new'].push(await beside.run('return control()'));
  }
  row('one frame, the work of the page', work.old, work.new); row('one frame, until it is finished', whole.old, whole.new); row('coming into a part, for the first time', first.old, first.new); row('  control', still.old, still.new);
  if (opt('parts', false)) for (const [name, r] of Object.entries(parts)) row('    ' + name, r.old, r.new); await b.close(); await beside.close();
};

const waiting = async () => {
  const out = { 'the first time below the sea': pair(), 'turning the case over': pair(), 'eleven prints for the album, longest stop': pair(), 'eleven prints for the album, the last one': pair(), 'one print, opened': pair() }, still = pair();
  for (let i = 0; i < rounds; i++) for (const who of turns(i)) {
    const b = await chrome({ flags, env, early }); await b.view(1280, 800); await go(b, '/'); for (let k = 0; k < 9; k++) still[who].push(await b.run('return control()')); await go(b, `/${who}/`); await b.pause(1500);
    const r = await b.run(`const G = FM.game, gl = G.R.gl, dot = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot), took = f => { done(); const t = performance.now(); f(); done(); return performance.now() - t; }; G.still = true;
      return [took(() => { G.dive({ part: 'cards', p1: 90, bottles: 60, lent: 1, round: 0, cards: 0 }); G.enter('meishi'); G.frame(1 / 60); }), (G.deep = null, G.enter('cover'), took(() => { document.body.classList.add('turned'); FM.fillStills(G); document.getElementById('still4').getContext('2d').getImageData(0, 0, 1, 1); document.body.classList.remove('turned'); })), ...await (async () => { // the page beats every moment, and the longest gap between two beats is the stop
        const from = performance.now(); let was = from, most = 0; const beat = () => { const t = performance.now(); most = Math.max(most, t - was); was = t; }; const { gyotaku } = FM; let n = 0; FM.gyotaku = (...a) => { const c = gyotaku(...a); n++; return c; }; G.card = FM.readCard(${JSON.stringify(JSON.stringify(FULL))}); G.showCard(); beat();
        while (n < 11) { await new Promise(r => setTimeout(r)); beat(); } [...document.querySelectorAll('#prints canvas')].at(-1).getContext('2d').getImageData(0, 0, 1, 1); beat(); return [most, was - from]; })(), took(() => { FM.gyotaku('marlin', 612, undefined, 2).getContext('2d').getImageData(0, 0, 1, 1); })];`);
    Object.values(out).forEach((q, k) => q[who].push(r[k])); await b.close();
  }
  for (const [name, r] of Object.entries(out)) row(name, r.old, r.new); row('  control', still.old, still.new);
};

try {
  const probe = await chrome({ flags, env }); if (!probe) { console.log('SKIPPED: no Chromium found. Name one in CHROME.'); process.exit(0); }
  console.log('drawn by', await probe.run(`const gl = document.createElement('canvas').getContext('webgl'), e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER);`)); await probe.close();
  if (!only || only === 'opening') { head('Opening the page, milliseconds'); await opening('no wait for the network'); await opening('lettering that takes 2 x 150 ms', { later: 300 }); await opening('all ten fish on the card', { query: '?full' }); }
  if (!only || only === 'playing') { head('Playing, milliseconds'); await playing(); }
  if (!only || only === 'waiting') { head('Waiting, milliseconds'); await waiting(); }
  if (opt('json')) writeFileSync(opt('json'), JSON.stringify(all));
} catch (e) { console.log('stopped', e.stack); process.exitCode = 1; }
site.close();
