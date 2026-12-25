/* The game in a real browser: does it start, draw every part, take real keys and
   fingers, get its picture back, turn the case over, save a print, and fit the
   window. Run: node tests/browser.mjs */
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { chrome } from './chrome.mjs';
const page = path.join(import.meta.dirname, '..', 'index.html'), b = await chrome(), saves = mkdtempSync(path.join(tmpdir(), 'fm-saved-'));
if (!b) { console.log('SKIPPED: no Chromium found. Name one in CHROME.'); process.exit(0); }
let bad = 0; const check = (what, ok, saw = '') => { if (!ok) { bad++; console.log('  FAIL', what, saw); } };
const middle = sel => b.run(`const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`), mode = () => b.run('return FM.game.mode');
const until = async (code, ms = 9000) => { for (const end = Date.now() + ms; Date.now() < end; await b.pause(40)) if (await b.run(`const G = FM.game; return !!(${code});`)) return true; return false; }; // the game runs slowly on a busy machine
const seen = (id = 'gl') => `(() => { const c = document.createElement('canvas'), a = document.getElementById('${id}'); c.width = a.width; c.height = a.height; const g = c.getContext('2d'); g.drawImage(a, 0, 0); return new Set(new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer)).size; })()`;
const colours = id => b.run(`return ${seen(id)};`), key = async (code, ms = 60) => { await b.key('rawKeyDown', code); await b.pause(ms); await b.key('keyUp', code); await b.pause(60); };
const DAY = `G.run = { points: 14000, money: 90, catches: [{ kind: 'mahi', lb: 40 }, { kind: 'marlin', lb: 520 }], lost: 1 };`, CUP = `G.cup = new FM.Cup(); G.cup.stamps = [9]; G.cup.machine = true; G.cup.endDay(14000, 90); ${DAY}`, WON = `G.cup = new FM.Cup({ day: 2, days: [20000, 20000, 20000], evening: true }); ${DAY}`;
const FIGHT = (kind, lb) => `G.enter('fight', { kind: '${kind}', lb: ${lb} })`;
const enter = { // a way into every part of the game. The first four are lettering alone
  boot: `G.enter('boot'); G.t = 1`, chime: `G.enter('boot'); G.t = 2.4`, 'the card': `G.dawn(new FM.Cup()); G.t = 1`, 'the card on a day off': `G.dawn(null); G.t = 1`,
  title: `G.enter('title')`, exercises: `G.dawn(new FM.Cup()); G.enter('taiso'); G.t = 3; G.tick = G.ex.t = 2.4`, 'a stamp': `G.over = 2`, troll: `G.dawn(null); G.enter('troll')`, 'troll in a cup': `G.dawn(new FM.Cup({ day: 1, items: ['finder'] })); G.clock = 13.5; G.enter('troll')`,
  strike: `G.enter('strike', { kind: 'marlin' })`, vs: `G.enter('vs', { kind: 'ozeki', lb: 900 })`, 'vs a machine': `G.enter('vs', { kind: 'vend', lb: 880 })`, fight: FIGHT('marlin', 400), leap: `${FIGHT('marlin', 400)}; G.fight.set('jump', 3); G.fight.phase.age = 1.5`,
  'his face': `${FIGHT('ozeki', 900)}; G.cut = { who: 'him', t: 0 }`, sunfish: FIGHT('mola', 700), machine: FIGHT('vend', 880), 'the face of the fish': `${FIGHT('yokozuna', 1200)}; G.cut = { who: 'fish', t: 0 }`, count: `G.cut = null; G.enter('count')`, photo: `G.count = { hits: [.1, .1, .1] }; G.land(); G.enter('photo')`, 'photo of a machine': `${FIGHT('vend', 880)}; G.count = { hits: [.1, .1, .1] }; G.land(); G.enter('photo')`,
  lost: `${FIGHT('marlin', 400)}; G.enter('lost', { how: 'snap' })`, pau: `G.dawn(null); G.enter('pau')`, results: `G.t = 5`, print: `${CUP} G.enter('harbor')`, sheet: `G.goTo('sheet')`, shop: `G.shop()`, sleep: `G.goTo('sleep'); G.speak('GOOD NIGHT.')`, talk: `G.goTo('talk'); G.lines = []; G.speak('AUNTIE IS SORRY.')`,
};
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

  console.log('every part'); for (const [i, [name, code]] of Object.entries(enter).entries()) { const id = i < 4 ? 'hud' : 'gl', r = await b.run(`const G = FM.game; G.still = true; ${code}; for (let i = 0; i < 12; i++) G.frame(1 / 30); G.still = false; return [${seen(id)}, G.R.gl.getError()];`); check(name + ' is blank', r[0] > (id === 'hud' ? 3 : 150), r[0]); check(name + ' has a WebGL error', r[1] === 0, r[1]); }
  for (const [name, code] of [['the opening', 'G.opening()'], ['the ending', `${WON} G.enter('ending')`]]) {
    const r = await b.run(`const G = FM.game, out = []; G.still = true; ${code}; while (G.reel.shot) { const s = G.reel.shot; for (let i = 1; i < 7; i++) { G.t = s.len * i / 8; G.frame(1 / 60); } out.push([s.plain && s.soft || ${seen()} > 100, G.R.gl.getError()]); G.nextShot(); } G.still = false; return [out, G.mode];`);
    console.log(`${name}, ${r[0].length} shots`); r[0].forEach(([ok, e], i) => check(`shot ${i + 1} of ${name}`, ok && e === 0, e)); check(`${name} leads nowhere`, r[1] === 'title', r[1]);
  }

  console.log('losing the graphics'); await b.run(`const G = FM.game; G.dawn(null); ${FIGHT('marlin', 400)}; window.lose = G.R.gl.getExtension('WEBGL_lose_context'); lose.loseContext();`); await b.pause(300);
  const at = await b.run('return [FM.game.dark, FM.game.paused, FM.game.fight.t]'); check('it did not stop', at[0] && at[1]); await b.pause(200); check('the fight went on', await b.run('return FM.game.fight.t') === at[2]);
  await b.run('lose.restoreContext()'); check('the picture did not come back', await until(`!G.dark && ${seen()} > 150`));
  await key('KeyP'); check('the fight did not go on', await until(`G.fight.t > ${at[2]}`));

  console.log('two real fingers'); await b.view(390, 844, true); await b.load(page); const touch = async at => { await b.touch('touchStart', at); await b.touch('touchEnd'); }, row = name => b.run(`const r = document.getElementById('screen').getBoundingClientRect(), k = FM.game.rows.findIndex(q => q[0] === '${name}'); return [r.left + r.width * .75, r.top + r.height * (137 + k * 17) / 240];`);
  await touch(await middle('#start')); check('a tap did not start it', await until(`G.mode === 'boot' && G.t > .6`), await mode()); await touch(await middle('#screen')); check('a tap does not go on, or the film was shown twice', await until(`G.mode === 'title' && G.t > .5`), await mode()); await touch(await row('NEW DAY OFF')); check('it does not ask before the day off in the dark is thrown back', await until(`G.sure`) && await mode() === 'title', await mode());
  await until('G.t > G.sure + .5'); await touch(await row('THROW THE OLD ONE BACK?')); check('a finger cannot pick', await until(`G.mode === 'card' && !G.cup`), await mode()); await b.run(`FM.game.enter('troll')`);
  const [x, y] = await middle('[data-key=reel]'), held = () => b.run(`return FM.game.input.held('reel')`); await b.touch('touchStart', [x - 20, y]); await b.touch('touchStart', [x - 20, y], [x + 20, y]); await b.touch('touchEnd', [x - 20, y]); await b.pause(60); check('lifting one finger let go of the reel', await held()); await b.touch('touchEnd'); await b.pause(60); check('the reel is stuck', !(await held()));

  for (const [w, h, mobile, least] of [[390, 844, true, 390], [390, 365, true, 250], [360, 640, true, 300], [320, 568, true, 280], [568, 320, true, 260], [844, 390, true, 420], [768, 1024, true, 760], [1024, 768, true, 640], [1280, 800, false, 900], [700, 420, false, 440]]) {
    await b.view(w, h, mobile); await b.pause(120);
    const r = await b.run(`const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; return { picture: box(document.getElementById('screen')), parts: [...document.querySelectorAll('#tv button')].filter(e => e.getClientRects().length).map(e => [e.textContent, box(e)]) };`);
    const p = r.picture, on = (a, c) => Math.min(a[2], c[2]) - Math.max(a[0], c[0]) > 1 && Math.min(a[3], c[3]) - Math.max(a[1], c[1]) > 1, name = `${w} x ${h}`;
    console.log(`${name}: picture ${p[2] - p[0]} x ${p[3] - p[1]}`); check(name + ': the picture is too small', p[2] - p[0] >= least, p.join()); check(name + ': the picture leaves the window', p[0] >= 0 && p[1] >= 0 && p[2] <= w && p[3] <= h, p.join());
    r.parts.forEach(([t, q], i) => { check(`${name}: ${t} is on the picture`, !on(q, p), q.join()); check(`${name}: ${t} leaves the window`, q[0] >= 0 && q[1] >= 0 && q[2] <= w && q[3] <= h, q.join()); check(`${name}: ${t} is too small`, !mobile || q[3] - q[1] >= 36, q.join()); for (const [u, s] of r.parts.slice(0, i)) check(`${name}: ${t} and ${u} overlap`, !on(q, s)); });
  }

  console.log('the page round it'); await b.run('FM.game.eject()'); for (const side of ['front', 'back']) {
    if (side === 'back') { await b.view(1280, 800); await b.run(`FM.turnCase(FM.game, true)`); await b.pause(1000); }
    for (const [w, h, mobile] of [[1280, 800, false], [1280, 720, false], [900, 640, false], [768, 1024, true], [640, 900, false], [430, 932, true], [390, 844, true], [320, 568, true]]) {
      await b.view(w, h, mobile); await b.pause(120); const r = await b.run(`const q = document.querySelector('.blurb'), a = q.getBoundingClientRect(); return [document.documentElement.scrollWidth, [...q.querySelectorAll('h2, p, li, .shots, .famituna, .fine')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 24), Math.round(r.bottom - a.bottom), Math.round(Math.abs(r.right - r.left) - a.width)]; }).filter(k => k[1] > 0 || k[2] > 0)];`);
      check(`${w} x ${h}: the ${side} scrolls sideways`, r[0] <= w, r[0]); if (side === 'back') check(`${w} x ${h}: cut off on the back`, !r[1].length, JSON.stringify(r[1]));
    }
  }
  check('errors in the console', !b.log.length, [...new Set(b.log)].slice(0, 8).join('\n'));
} catch (e) { check('stopped', false, e.stack); }
b.close(); rmSync(saves, { recursive: true, force: true }); console.log(bad ? `FAILED ${bad}` : 'All good'); process.exitCode = bad ? 1 : 0;
