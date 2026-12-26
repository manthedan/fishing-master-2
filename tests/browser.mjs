/* The game in a real browser: does it start, draw every part, take real keys and
   fingers, get its picture back, turn the case over, save a print, and fit the
   window. Run: node tests/browser.mjs */
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { chrome } from './chrome.mjs'; import { FIGHT, enter, films } from './parts.mjs';
const page = path.join(import.meta.dirname, '../web/index.html'), b = await chrome(), saves = mkdtempSync(path.join(tmpdir(), 'fm-saved-'));
if (!b) { console.log('SKIPPED: no Chromium found. Name one in CHROME.'); process.exit(0); }
let bad = 0; const check = (what, ok, saw = '') => { if (!ok) { bad++; console.log('  FAIL', what, saw); } };
const middle = sel => b.run(`const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`), mode = () => b.run('return FM.game.mode');
const until = async (code, ms = 9000) => { for (const end = Date.now() + ms; Date.now() < end; await b.pause(40)) if (await b.run(`const G = FM.game; return !!(${code});`)) return true; return false; }; // the game runs slowly on a busy machine
const seen = (id = 'gl') => `(() => { const c = document.createElement('canvas'), a = document.getElementById('${id}'); c.width = a.width; c.height = a.height; const g = c.getContext('2d'); g.drawImage(a, 0, 0); return new Set(new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer)).size; })()`;
const colours = id => b.run(`return ${seen(id)};`), key = async (code, ms = 60) => { await b.key('rawKeyDown', code); await b.pause(ms); await b.key('keyUp', code); await b.pause(60); };
try {
  await b.view(1280, 800); console.log('starting'); check('it did not start', await b.load(page)); check('the cover is blank', await colours() > 200, await colours());

  console.log('the back of the case'); await b.click(...await middle('#turn')); await b.pause(1000); check('it did not turn', await b.run(`return document.body.classList.contains('turned') && document.getElementById('front').inert && !document.getElementById('back').inert`));
  for (let i = 0; i < 5; i++) check(`picture ${i} is blank`, await colours('still' + i) > 100, await colours('still' + i)); check('the cover did not come back', await colours() > 200); await b.click(...await middle('.case')); await b.pause(1000); check('it did not turn back', await b.run(`return !document.body.classList.contains('turned')`));

  console.log('a print'); await b.cdp('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: saves }); check('an album with nothing in it', await b.run(`return document.getElementById('album').hidden`)); await b.run(`const c = FM.game.card; c.fish = { ahi: 188, marlin: 520, mola: 712, vend: 880, yokozuna: 1244 }; FM.game.showCard();`);
  for (const [w, h, touch] of [[1280, 800, false], [390, 844, true], [844, 390, true]]) {
    await b.view(w, h, touch); await b.pause(100); await b.run(`document.querySelectorAll('#prints button')[1].scrollIntoView({ block: 'center' })`); await b.click(...await middle('#prints li:nth-child(2) button')); await b.pause(200);
    const r = await b.run(`const d = document.getElementById('print'), r = d.getBoundingClientRect(); return [d.open, r.left, r.top, r.right, r.bottom, d.scrollWidth - d.clientWidth, innerWidth, innerHeight];`); check(`the print does not open at ${w} x ${h}`, r[0]); check(`the print leaves the window at ${w} x ${h}`, r[1] >= 0 && r[2] >= 0 && r[3] <= w && r[4] <= h && r[5] <= 0, r.join()); check('the print is blank', await b.run(`const c = document.querySelector('#sheet canvas'); return new Set(new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer)).size;`) > 200);
    if (!touch) { await b.click(...await middle('[data-act=save]')); await b.pause(900); const file = path.join(saves, 'gyotaku-marlin-520lb.png'); check('the picture was not saved', existsSync(file) && readFileSync(file).subarray(1, 4).toString() === 'PNG'); }
    await b.run(`document.querySelector('[data-act=shut]').scrollIntoView()`); await b.click(...await middle('[data-act=shut]')); await b.pause(60); check('the print does not close', await b.run(`return !document.getElementById('print').open`));
  }

  console.log('real keys'); await b.view(1280, 800); await b.run('scrollTo(0, 0)'); await b.click(...await middle('#start')); check('the start button did nothing', await until(`G.mode === 'boot' && G.t > .6`), await mode());
  await key('Space'); check('the first start does not show the film', await until(`G.mode === 'film' && G.reel.age > .5`), await mode()); await key('Space'); check('the film cannot be skipped', await until(`G.mode === 'title' && G.t > .5`), await mode());
  await key('ArrowDown'); check('the down arrow does not move down', await until('G.cur === 1')); await key('Space'); check('the reel does not pick', await until(`G.mode === 'card' && !G.cup`), await mode()); await b.run(`FM.game.enter('troll')`);
  const was = await b.run('return FM.game.troll.head'); await b.key('rawKeyDown', 'ArrowLeft'); check('the left arrow does not steer left', await until(`G.troll.head < ${was} - .1`)); await b.key('keyUp', 'ArrowLeft');

  console.log('every part'); for (const [i, [name, code]] of Object.entries(enter).entries()) { const id = i < 9 ? 'hud' : 'gl', r = await b.run(`const G = FM.game; G.still = true; ${code}; for (let i = 0; i < 12; i++) G.frame(1 / 30); G.still = false; return [${seen(id)}, G.R.gl.getError()];`); check(name + ' is blank', r[0] > (id === 'hud' ? 3 : 150), r[0]); check(name + ' has a WebGL error', r[1] === 0, r[1]); }
  console.log('his arms'); const arms = await b.run(`const G = FM.game, { R } = G, A = G.world.master, { draw } = R, s = document.getElementById('gl'), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), out = []; c.width = s.width; c.height = s.height; G.still = true; G.dawn(null); FM.shirt = false;
    const shot = without => { R.draw = function (mesh, o) { if (mesh !== without) return draw.call(R, mesh, o); }; G.paused = true; G.frame(1 / 60); G.paused = false; R.draw = draw; g.drawImage(s, 0, 0); return new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer); };
    for (const rod of [-1, 0, 1]) for (const swing of [-1, 0, 1]) { ${FIGHT('marlin', 400)}; G.fight.set('run', 9); const hold = () => Object.assign(G.fight, { rod, swing }); for (let i = 0; i < 14; i++) { hold(); G.frame(1 / 15); } hold(); const whole = shot(), seen = mesh => shot(mesh).reduce((n, p, i) => n + (p !== whole[i]), 0); out.push([rod, swing, seen(A.fore) / seen(A.torso)]); } G.still = false; return out;`);
  for (const [rod, swing, share] of arms) check(`his own back hides his arms, rod ${rod}, lean ${swing}`, share > .05, share.toFixed(3)); // once he fought a whole marlin with, it seemed, none

  for (const [name, code, then] of films) {
    const r = await b.run(`const G = FM.game, out = []; G.still = true; ${code}; while (G.reel.shot) { const s = G.reel.shot; for (let i = 1; i < 7; i++) { G.t = s.len * i / 8; G.frame(1 / 60); } out.push([s.plain && s.soft || ${seen()} > 100, G.R.gl.getError()]); G.nextShot(); } G.still = false; return [out, G.mode];`);
    console.log(`${name}, ${r[0].length} shots`); r[0].forEach(([ok, e], i) => check(`shot ${i + 1} of ${name}`, ok && e === 0, e)); check(`${name} leads somewhere else`, r[1] === then, r[1]);
  }

  console.log('losing the graphics'); await b.run(`const G = FM.game; G.dawn(null); ${FIGHT('marlin', 400)}; window.lose = G.R.gl.getExtension('WEBGL_lose_context'); lose.loseContext();`); await b.pause(300);
  const at = await b.run('return [FM.game.dark, FM.game.paused, FM.game.fight.t]'); check('it did not stop', at[0] && at[1]); await b.pause(200); check('the fight went on', await b.run('return FM.game.fight.t') === at[2]);
  await b.run('lose.restoreContext()'); check('the picture did not come back', await until(`!G.dark && ${seen()} > 150`));
  await key('KeyP'); check('the fight did not go on', await until(`G.fight.t > ${at[2]}`));

  // claude.ai says when to begin, and until then the graphics are already open.
  const early = async (source, then) => { const { identifier } = await b.cdp('Page.addScriptToEvaluateOnNewDocument', { source }); await then(); await b.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); };
  await early('window.claude = { hot: { ready: f => { window.go = f; } } };', async () => {
    for (const [when, before, after] of [['as it begins', '', 'lose.restoreContext();'], ['for longer than that', 'await nap(150);', 'lose.restoreContext();'], ['for a moment', 'await nap(150); lose.restoreContext(); await nap(150);', '']]) {
      console.log('losing them before it begins,', when); await b.cdp('Page.navigate', { url: 'file://' + page }); await b.run(`window.nap = ms => new Promise(r => setTimeout(r, ms)); for (let i = 0; i < 300 && !window.go; i++) await nap(20); window.lose = document.getElementById('gl').getContext('webgl').getExtension('WEBGL_lose_context'); lose.loseContext(); ${before} go({}); await nap(150);`);
      check('it did not begin', await until('G')); if (after) { check('it says nothing about the dark', await until(`G && G.dark && document.getElementById('cue').textContent.includes('went out')`)); await b.run(after); } check('there is no picture on the cover', await until(`G && !G.dark && ${seen()} > 200`));
    }
  });

  console.log('a brush that comes late'); await early(`{ const { load } = FontFaceSet.prototype, all = []; FontFaceSet.prototype.load = function (font, ...a) { return /Yuji/.test(font) ? new Promise(r => { all.push(r); }) : load.call(this, font, ...a); }; window.arrive = () => all.forEach(r => r([])); }`, async () => {
    await b.load(page); await b.run(`const c = FM.game.card; c.fish = { ahi: 188, marlin: 520 }; FM.game.showCard(); document.querySelectorAll('#prints button')[1].click(); window.sheets = () => [...document.querySelectorAll('#sheet canvas, #prints canvas')].map(c => c.getContext('2d')); window.dots = () => sheets().map(g => [...g.getImageData(g.canvas.width >> 1, 3, 1, 1).data].join());`);
    check('the album waits for the brush for ever', await until(`dots().every(d => d.endsWith('255'))`)); await b.run(`for (const g of sheets()) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0f0'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }`); await b.pause(200); check('they are painted again without a reason', await b.run(`return dots().every(d => d === '0,255,0,255')`), await b.run('return dots()'));
    await b.run('arrive()'); check('what was painted without the brush stays like that', await until(`dots().every(d => d !== '0,255,0,255')`), await b.run('return dots()')); check('the picture without the brush is the one that is saved', await b.run(`let got; const { toBlob } = HTMLCanvasElement.prototype; HTMLCanvasElement.prototype.toBlob = function (...a) { got = this; HTMLCanvasElement.prototype.toBlob = toBlob; }; FM.savePrint(); return got === document.querySelector('#sheet canvas')`));
  });

  console.log('two real fingers'); await b.view(390, 844, true); await b.load(page); const touch = async at => { await b.touch('touchStart', at); await b.touch('touchEnd'); }, row = name => b.run(`const r = document.getElementById('screen').getBoundingClientRect(), k = FM.game.rows.findIndex(q => q[0] === '${name}'); [y, gap] = FM.game.spread(); return [r.left + r.width * .75, r.top + r.height * (y + 4 + k * gap) / 240];`);
  await touch(await middle('#start')); check('a tap did not start it', await until(`G.mode === 'boot' && G.t > .6`), await mode()); await touch(await middle('#screen')); check('a tap does not go on, or the film was shown twice', await until(`G.mode === 'title' && G.t > .5`), await mode()); await touch(await row('NEW DAY OFF')); check('it does not ask before the day off in the dark is thrown back', await until(`G.sure`) && await mode() === 'title', await mode());
  await until('G.t > G.sure + .5'); await touch(await row('THROW THE OLD ONE BACK?')); check('a finger cannot pick', await until(`G.mode === 'card' && !G.cup`), await mode()); await b.run(`FM.game.enter('troll')`);
  const [x, y] = await middle('[data-key=reel]'), held = () => b.run(`return FM.game.input.held('reel')`); await b.touch('touchStart', [x - 20, y]); await b.touch('touchStart', [x - 20, y], [x + 20, y]); await b.touch('touchEnd', [x - 20, y]); await b.pause(60); check('lifting one finger let go of the reel', await held()); await b.touch('touchEnd'); await b.pause(60); check('the reel is stuck', !(await held()));
  await b.run(`FM.game.dive({ part: 'change' })`); check('the button for the discs does not show', await until(`G.t > .5 && document.getElementById('swap').getClientRects().length`)); await touch(await middle('#swap')); check('a finger cannot change the discs', await until(`G.swapAt`)); check('the second disc does not start', await until(`G.mode === 'chapter'`, 20000), await mode()); check('the discs are still there', await b.run(`return document.getElementById('swap').hidden`)); await b.run(`FM.game.dive({ part: 'change' })`);

  for (const [w, h, mobile, least] of [[390, 844, true, 390], [390, 365, true, 250], [360, 640, true, 300], [320, 568, true, 280], [568, 320, true, 260], [844, 390, true, 420], [768, 1024, true, 760], [1024, 768, true, 640], [1280, 800, false, 900], [700, 420, false, 440]]) {
    await b.view(w, h, mobile); await b.pause(120);
    const r = await b.run(`const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; return { swap: box(document.getElementById('swap')), picture: box(document.getElementById('screen')), parts: [...document.querySelectorAll('#tv button')].filter(e => e.id !== 'swap' && e.getClientRects().length).map(e => [e.textContent, box(e)]) };`);
    const p = r.picture, on = (a, c) => Math.min(a[2], c[2]) - Math.max(a[0], c[0]) > 1 && Math.min(a[3], c[3]) - Math.max(a[1], c[1]) > 1, name = `${w} x ${h}`;
    console.log(`${name}: picture ${p[2] - p[0]} x ${p[3] - p[1]}`); check(name + ': the picture is too small', p[2] - p[0] >= least, p.join()); check(name + ': the picture leaves the window', p[0] >= 0 && p[1] >= 0 && p[2] <= w && p[3] <= h, p.join()); check(name + ': the discs leave the picture, or are too small for a finger', r.swap[0] >= p[0] && r.swap[1] >= p[1] + (p[3] - p[1]) * .41 && r.swap[2] <= p[2] && r.swap[3] <= p[3] && r.swap[3] - r.swap[1] >= 44, r.swap.join());
    r.parts.forEach(([t, q], i) => { check(`${name}: ${t} is on the picture`, !on(q, p), q.join()); check(`${name}: ${t} leaves the window`, q[0] >= 0 && q[1] >= 0 && q[2] <= w && q[3] <= h, q.join()); check(`${name}: ${t} is too small`, !mobile || q[3] - q[1] >= 36, q.join()); for (const [u, s] of r.parts.slice(0, i)) check(`${name}: ${t} and ${u} overlap`, !on(q, s)); });
  }

  console.log('the page round it'); await b.run('FM.game.eject()'); for (const side of ['front', 'back']) {
    if (side === 'back') { await b.view(1280, 800); await b.run(`FM.turnCase(FM.game, true)`); await b.pause(1000); }
    for (const [w, h, mobile] of [[1280, 800, false], [1280, 720, false], [900, 640, false], [768, 1024, true], [640, 900, false], [430, 932, true], [390, 844, true], [320, 568, true]]) {
      await b.view(w, h, mobile); await b.pause(120); const r = await b.run(`const q = document.querySelector('.blurb'), a = q.getBoundingClientRect(); return [document.documentElement.scrollWidth, [...q.querySelectorAll('h2, p, li, .shots, .famituna, .fine')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 24), Math.round(r.bottom - a.bottom), Math.round(Math.abs(r.right - r.left) - a.width)]; }).filter(k => k[1] > 0 || k[2] > 0), [false, true].flatMap(none => { document.getElementById('album').hidden = none; return [1e5, 0].map(y => { scrollTo(0, y); return Math.round(document.getElementById('turn').getBoundingClientRect().bottom); }); }), document.getElementById('album').hidden = false];`);
      check(`${w} x ${h}: the ${side} scrolls sideways`, r[0] <= w, r[0]); if (w > 1200) check(`${w} x ${h}: the case is pushed out of the window, by the album or without one`, r[2].every(y => y > 0 && y <= h), r[2].join()); if (side === 'back') check(`${w} x ${h}: cut off on the back`, !r[1].length, JSON.stringify(r[1]));
    }
  }
  // A scrollbar takes its room from the page, and not from the width that the style asks about.
  for (const w of [1190, 1204, 1209, 1210]) { await b.view(w, 800); check(`${w} wide, with a scrollbar: the case covers the sheet`, await b.run(`document.body.style.width = 'calc(100vw - 17px)'; scrollTo(0, 500); const [a, c] = ['.stand', '.obi'].map(q => document.querySelector(q).getBoundingClientRect()); document.body.style.width = ''; scrollTo(0, 0); return a.right <= c.left || a.bottom <= c.top`)); }
  check('errors in the console', !b.log.length, [...new Set(b.log)].slice(0, 8).join('\n'));
} catch (e) { check('stopped', false, e.stack); }
b.close(); rmSync(saves, { recursive: true, force: true }); console.log(bad ? `FAILED ${bad}` : 'All good'); process.exitCode = bad ? 1 : 0;
