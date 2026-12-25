/* Is it still the same game, to the last pixel? Two copies of the site stand side by
   side in one browser and get the same dice, the same clock and the same orders. Every
   part, every film, every print, every texture and every model has to come out alike.
   Run: node tests/same.mjs OLD [NEW]. Each is a commit or a folder, and NEW is this one.
   With --card the graphics card paints the textures and the lettering, as it does at
   home. It rounds soft edges in its own way, so then it only says how far apart they are. */
import { SOFT, chrome } from './chrome.mjs'; import { enter, films } from './parts.mjs'; import { folder, serve } from './site.mjs';
const args = process.argv.slice(2), loose = args.includes('--card'), [old, now] = args.filter(a => !a.startsWith('--'));
if (!old) { console.log('Which one was it before? Name a commit or a folder.'); process.exit(2); }

const early = `
  window.deal = s => { Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }; deal(1);
  { let ms = 9e11; Date.now = () => ms += 1000; const kept = {}; Object.defineProperty(window, 'localStorage', { value: { getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = v; } } }); }
  window.requestAnimationFrame = () => 0; // nothing moves unless it is told to
  window.models = []; window.sizes = new WeakMap();
  for (const P of [WebGLRenderingContext.prototype]) {
    const { bufferData, texImage2D } = P;
    P.bufferData = function (at, data, use) { if (use === this.STATIC_DRAW) models.push(new Uint8Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength))); return bufferData.call(this, at, data, use); };
    P.texImage2D = function (...a) { const from = a[a.length - 1]; sizes.set(this.getParameter(this.TEXTURE_BINDING_2D), a.length > 6 ? [a[3], a[4]] : [from.width, from.height]); return texImage2D.apply(this, a); };
  }
  window.flat = c => new Uint8Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer);
  window.look = () => { const { R: { gl }, hud } = FM.game, w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return [a, flat(hud.canvas)]; };
  window.watch = (n, every, dt = 1 / 30) => { const out = []; for (let i = 1; i <= n; i++) { FM.game.frame(dt); if (i % every === 0) out.push(...look()); } return out; };
  window.film = () => { const G = FM.game, out = []; while (G.reel.shot) { const s = G.reel.shot; for (let i = 1; i < 7; i++) { G.t = s.len * i / 8; G.frame(1 / 60); out.push(...look()); } G.nextShot(); } return out; };
  window.inside = t => { const { R } = FM.game, { gl } = R; if (!sizes.has(t)) { R.texture(t); R.sent.tex = null; t = gl.getParameter(gl.TEXTURE_BINDING_2D); } const [w, h] = sizes.get(t), a = new Uint8Array(w * h * 4), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); return a; };`;

// In the page that holds the two of them. code gives a list of pictures.
const beside = `
  window.W = ['old', 'new'].map(id => document.getElementById(id).contentWindow);
  window.apart = (a, b) => { // how many pixels differ, and by how much at the most
    if (a.length !== b.length) return [Infinity, 255]; let n = 0, most = 0; const p = new Uint32Array(a.buffer), q = new Uint32Array(b.buffer);
    for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) { n++; for (let k = 0; k < 4; k++) most = Math.max(most, Math.abs(a[i * 4 + k] - b[i * 4 + k])); } return [n, most];
  };
  window.both = code => { const [a, b] = W.map(w => w.eval('(() => { const G = FM.game; ' + code + ' })()')), out = { pictures: a.length, other: 0, pixels: 0, most: 0 };
    if (a.length !== b.length) return { ...out, other: Math.max(a.length, b.length), pixels: Infinity, most: 255 };
    a.forEach((p, i) => { const [n, most] = apart(p, b[i]); if (n) out.other++; out.pixels = Math.max(out.pixels, n); out.most = Math.max(out.most, most); }); return out; };`;

const site = await serve({ '/old/': folder(old), '/new/': folder(now) }, { '/': '<!doctype html><title>Side by side</title>' + ['old', 'new'].map(id => `<iframe id="${id}" src="/${id}/index.html" width="1280" height="800"></iframe>`).join('') });
const b = await chrome({ early, flags: loose ? SOFT : [...SOFT, '--disable-accelerated-2d-canvas'] }); if (!b) { console.log('SKIPPED: no Chromium found. Name one in CHROME.'); process.exit(0); }
let bad = 0, seen = 0, far = 0; const tell = (what, r) => { seen += r.pictures; far = Math.max(far, r.most); if (r.other && !loose) bad++; if (r.other) console.log(`  ${loose ? '' : 'FAIL '}${what}: ${r.other} of ${r.pictures} pictures differ, at most ${r.pixels} pixels, by ${r.most} of 255 or less`); };
const both = async (what, code) => tell(what, await b.run(`return both(${JSON.stringify(code)});`));
try {
  await b.view(1300, 820); await b.cdp('Page.navigate', { url: site.url + '/' });
  await b.run(`for (let i = 0; i < 600 && [...document.querySelectorAll('iframe')].filter(f => f.contentDocument?.body?.classList.contains('ready')).length < 2; i++) await new Promise(r => setTimeout(r, 50));`); await b.run(beside);

  console.log('the cover'); for (const [shirt, beard] of [[0, 0], [1, 1]]) await both(`the cover, ${shirt ? 'dressed' : 'as printed'}`, `deal(5); FM.shirt = !!${shirt}; FM.beard = !!${beard}; return watch(270, 15);`);
  await b.run(`for (const w of W) w.eval('FM.shirt = FM.beard = undefined; FM.game.size(320, 240)');`);
  console.log('every part'); let n = 10; for (const [name, code] of Object.entries(enter)) await both(name, `deal(${n++}); ${code}; return watch(24, 6);`);
  await both('the pause', `deal(3); G.dawn(null); G.enter('troll'); watch(30, 30); G.paused = true; const out = watch(2, 1); G.paused = false; return out;`);
  console.log('every film'); for (const [name, code] of films) await both(name, `deal(${n++}); ${code}; return film();`);
  console.log('the pictures on the back'); await both('the back of the case', `deal(4); G.enter('cover'); return FM.takeStills(G).map(flat);`);
  console.log('the album'); await b.run(`for (const w of W) w.eval("Object.assign(FM.game.card, { fish: { marlin: 612, vend: 880, yokozuna: 1244, mola: 90 }, when: { mola: '一月二日' }, man: 219 }); FM.game.enter('cover'); FM.game.showCard()"); const blank = () => W.some(w => [...w.document.querySelectorAll('#prints canvas')].some(c => !w.flat(c)[3])); for (let i = 0; i < 200 && blank(); i++) await new Promise(r => setTimeout(r, 50));`);
  await both('the album', `return [...document.querySelectorAll('#prints canvas')].map(flat);`);
  console.log('the prints'); await both('the prints', `FM.inkMan(G); return [...Object.keys(FM.SPECIES), 'man'].flatMap((k, i) => [1, 2].map(s => flat(FM.gyotaku(k, 100 + i * 61, undefined, s))));`);

  console.log('every texture'); const names = await b.run(`return W.map(w => Object.keys(w.FM.T).sort().join());`); if (names[0] !== names[1]) { bad++; console.log('  FAIL not the same textures:', ...names); }
  for (const k of names[0].split(',')) await both(`the texture ${k}`, `return [inside(FM.T[${JSON.stringify(k)}])];`);
  const models = await b.run(`const names = W.map(w => new Set(w.models.map(d => { let a = 0xdeadbeef, c = 0x41c6ce57; for (const x of d) { a = Math.imul(a ^ x, 2654435761); c = Math.imul(c ^ x, 1597334677); } return d.length + ' ' + (a >>> 0) + ' ' + (c >>> 0); }))), [a, c] = names; return [a.size, c.size, [...a].filter(k => !c.has(k)).length, [...c].filter(k => !a.has(k)).length];`);
  console.log(`every model: ${models[0]} pieces before, ${models[1]} now. ${models[2]} are gone, and if anybody had seen those the pictures would say so`); if (models[3]) { bad++; console.log(`  FAIL ${models[3]} are new`); }

  console.log('after the graphics have failed'); await b.run(`for (const w of W) { w.eval("deal(6); FM.game.dawn(null); FM.game.enter('fight', { kind: 'marlin', lb: 400 }); window.lose = FM.game.R.gl.getExtension('WEBGL_lose_context'); lose.loseContext()"); } await new Promise(r => setTimeout(r, 300)); for (const w of W) w.lose.restoreContext(); for (let i = 0; i < 100 && W.some(w => w.FM.game.dark); i++) await new Promise(r => setTimeout(r, 50));`);
  await both('the fight, when the picture is back', `G.paused = false; G.world.drops.length = G.world.rings.length = 0; return watch(24, 6);`); await both('the hotel, when the picture is back', `deal(7); ${enter['business card 1']}; return watch(24, 6);`);
  const log = b.log.filter(s => !/readback|ReadPixels/.test(s)); if (log.length) { bad++; console.log('  FAIL errors in the console', [...new Set(log)].slice(0, 5).join('\n')); } // reading the pictures back is the point here
} catch (e) { bad++; console.log('  FAIL stopped', e.stack); }
b.close(); site.close(); console.log(bad ? `FAILED ${bad}` : `${seen} pictures, ${loose ? `at most ${far} of 255 apart` : 'all the same'}`); process.exitCode = bad ? 1 : 0;
