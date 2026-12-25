/* The game in a real browser: does it start, draw, take real keys and fingers, get
   its picture back, and fit the window. Run: node tests/browser.mjs */
import path from 'node:path'; import { chrome } from './chrome.mjs';
const page = path.join(import.meta.dirname, '..', 'index.html'), b = await chrome();
if (!b) { console.log('SKIPPED: no Chromium found. Name one in CHROME.'); process.exit(0); }
let bad = 0; const check = (what, ok, saw = '') => { if (!ok) { bad++; console.log('  FAIL', what, saw); } };
const middle = sel => b.run(`const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`);
const look = `const c = document.createElement('canvas'), a = document.getElementById('gl'); c.width = a.width; c.height = a.height; const g = c.getContext('2d'); g.drawImage(a, 0, 0); const d = new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer); const colours = new Set(d).size;`;
const colours = () => b.run(look + 'return colours;');
const enter = { // a way into every part of the game
  troll: `G.enter('troll')`, strike: `G.enter('strike', { kind: 'marlin' })`, fight: `G.enter('fight', { kind: 'marlin', lb: 400 })`, leap: `G.enter('fight', { kind: 'marlin', lb: 400 }); G.fight.set('jump', 3); G.fight.phase.age = 1.5`,
  count: `G.enter('count')`, photo: `G.count = { hits: [.1, .1, .1] }; G.enter('photo')`, lost: `G.enter('lost', { how: 'snap' })`, pau: `G.enter('pau')`,
};
try {
  await b.view(1280, 800); console.log('starting'); check('it did not start', await b.load(page)); check('the cover is blank', await colours() > 200, await colours());
  await b.click(...await middle('#start')); await b.pause(300); check('the start button did nothing', await b.run('return FM.game.mode') === 'troll');
  console.log('real keys'); const was = await b.run('return FM.game.troll.head'); await b.key('rawKeyDown', 'ArrowLeft'); await b.pause(500); await b.key('keyUp', 'ArrowLeft'); check('the left arrow does not steer left', await b.run('return FM.game.troll.head') < was - .1);
  console.log('every part'); for (const [name, code] of Object.entries(enter)) { const r = await b.run(`const G = FM.game; G.still = true; ${code}; for (let i = 0; i < 12; i++) G.frame(1 / 30); G.still = false; ${look} return [colours, G.R.gl.getError()];`); check(name + ' is blank', r[0] > 150, r[0]); check(name + ' has a WebGL error', r[1] === 0, r[1]); }
  console.log('losing the graphics'); await b.run(`const G = FM.game; G.enter('fight', { kind: 'marlin', lb: 400 }); window.lose = G.R.gl.getExtension('WEBGL_lose_context'); lose.loseContext();`); await b.pause(300);
  const at = await b.run('return [FM.game.dark, FM.game.paused, FM.game.fight.t]'); check('it did not stop', at[0] && at[1]); await b.pause(200); check('the fight went on', await b.run('return FM.game.fight.t') === at[2]);
  await b.run('lose.restoreContext()'); await b.pause(900); check('the picture did not come back', !(await b.run('return FM.game.dark')) && await colours() > 150, await colours());
  await b.key('rawKeyDown', 'KeyP', 'p'); await b.key('keyUp', 'KeyP', 'p'); await b.pause(200); check('the fight did not go on', await b.run('return FM.game.fight.t') > at[2]);
  console.log('two real fingers'); await b.view(390, 844, true); await b.load(page); await b.touch('touchStart', await middle('#start')); await b.touch('touchEnd'); await b.pause(900); check('a tap did not start it', await b.run('return FM.game.mode') === 'troll');
  const [x, y] = await middle('[data-key=reel]'), held = () => b.run(`return FM.game.input.held('reel')`); await b.touch('touchStart', [x - 20, y]); await b.touch('touchStart', [x - 20, y], [x + 20, y]); await b.touch('touchEnd', [x - 20, y]); await b.pause(60); check('lifting one finger let go of the reel', await held()); await b.touch('touchEnd'); await b.pause(60); check('the reel is stuck', !(await held()));
  for (const [w, h, mobile, least] of [[390, 844, true, 390], [390, 365, true, 250], [360, 640, true, 300], [320, 568, true, 280], [568, 320, true, 260], [844, 390, true, 420], [768, 1024, true, 760], [1024, 768, true, 640], [1280, 800, false, 900], [700, 420, false, 440]]) {
    await b.view(w, h, mobile); await b.pause(120);
    const r = await b.run(`const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, seen = e => e.offsetParent !== null || e.getClientRects().length; return { picture: box(document.getElementById('screen')), parts: [...document.querySelectorAll('#tv button')].filter(e => e.getClientRects().length).map(e => [e.textContent, box(e)]) };`);
    const p = r.picture, on = (a, c) => Math.min(a[2], c[2]) - Math.max(a[0], c[0]) > 1 && Math.min(a[3], c[3]) - Math.max(a[1], c[1]) > 1, name = `${w} x ${h}`;
    console.log(`${name}: picture ${p[2] - p[0]} x ${p[3] - p[1]}`); check(name + ': the picture is too small', p[2] - p[0] >= least, p.join()); check(name + ': the picture leaves the window', p[0] >= 0 && p[1] >= 0 && p[2] <= w && p[3] <= h, p.join());
    r.parts.forEach(([t, q], i) => { check(`${name}: ${t} is on the picture`, !on(q, p), q.join()); check(`${name}: ${t} leaves the window`, q[0] >= 0 && q[1] >= 0 && q[2] <= w && q[3] <= h, q.join()); check(`${name}: ${t} is too small`, !mobile || q[3] - q[1] >= 36, q.join()); for (const [u, s] of r.parts.slice(0, i)) check(`${name}: ${t} and ${u} overlap`, !on(q, s)); });
  }
  check('errors in the console', !b.log.length, [...new Set(b.log)].slice(0, 8).join('\n'));
} catch (e) { check('stopped', false, e.stack); }
b.close(); console.log(bad ? `FAILED ${bad}` : 'All good'); process.exitCode = bad ? 1 : 0;
