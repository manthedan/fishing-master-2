/* Presses, lifts, unplugs and interrupts the game in awkward ways, and checks what
   it does about it. Run: node tests/controls.js */
'use strict';
const path = require('path'), { open } = require('./stand-in'), dir = path.join(__dirname, '../web');
let bad = 0;
const check = (what, ok, saw = '') => { if (!ok) { bad++; console.log('  FAIL', what, saw); } };
const game = async (o, saved = {}) => { const g = open(dir, o); await g.FM.boot(JSON.parse(JSON.stringify(saved))); g.step(3); return g; };
// Out on the water: past the start-up screen, on a day off. A day that was left half way goes on instead.
const begin = g => { g.click('start'); const G = g.FM.game; if (G.mode === 'boot') { G.dawn(null); G.enter('troll'); } g.step(3); return G; };
const gamepad = (...on) => ({ buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: on.includes(i) })), axes: [0, 0] });

const tests = {
  async 'two keys for one action'() {
    const g = await game(), G = begin(g), was = G.troll.head;
    g.key('ArrowLeft', true); g.key('KeyA', true); g.key('KeyA', false); g.step(30);
    check('letting go of A let go of the left arrow too', G.troll.head < was - .2, G.troll.head - was);
    g.key('ArrowLeft', false); const now = G.troll.head; g.step(30); check('still turning with nothing held', G.troll.head === now);
  },
  async 'the pause card has the screen to itself'() {
    const g = await game(), G = begin(g); G.enter('fight', { kind: 'marlin', lb: 400 }); g.step(5); G.say('warn', 5); g.step(5); g.tap('KeyP'); g.step(40);
    check('something is written across the pause card', ![...g.faults.keys()].some(k => k.includes('休憩中')), [...g.faults.keys()].join('; '));
  },
  async 'touch pads'() {
    const g = await game(), G = begin(g), reel = g.pad('reel'), more = g.pad('more');
    G.enter('fight', { kind: 'marlin', lb: 400 }); g.step(5);
    reel.fire('pointerdown', { pointerId: 1 }); reel.fire('pointerdown', { pointerId: 2 }); reel.fire('pointerup', { pointerId: 2 }); const was = G.crank; g.step(10);
    check('the first finger stopped reeling when the second one lifted', G.crank > was && reel.classes.has('down'));
    reel.fire('pointerup', { pointerId: 1 }); g.step(2); const now = G.crank; g.step(10); check('reeling with no finger on the pad', G.crank === now && !reel.classes.has('down'));
    const drag = G.fight.drag; more.fire('pointerdown', { pointerId: 3 }); more.fire('pointerup', { pointerId: 3 }); g.step(2); check('a tap inside one frame was lost', G.fight.drag === drag + 1, G.fight.drag);
    g.step(20); check('one tap moved the drag more than once', G.fight.drag === drag + 1);
    G.enter('strike', { kind: 'marlin' }); G.strike.state = 'bite'; G.strike.at = G.strike.t; reel.fire('pointerdown', { pointerId: 4 }); reel.fire('pointerup', { pointerId: 4 }); g.step(2); check('a quick tap did not set the hook', G.strike.done === 'hooked');
    G.enter('fight', { kind: 'marlin', lb: 400 }); reel.fire('pointerdown', { pointerId: 5 }); g.step(3); g.fire('blur'); g.step(3); check('looking away did not pause', G.paused); check('the pad stayed lit', !reel.classes.has('down'));
  },
  async 'a gamepad'() {
    const g = await game(), G = begin(g);
    g.pads.push(gamepad(5)); G.enter('fight', { kind: 'marlin', lb: 400 }); const drag = G.fight.drag; g.step(20); check('the shoulder button did not change the drag once', G.fight.drag === drag + 1, G.fight.drag);
    g.pads.length = 0; g.step(5); g.pads.push(gamepad(5)); g.step(5); check('after unplugging, the shoulder button was dead', G.fight.drag === drag + 2, G.fight.drag);
    g.pads[0] = gamepad(9); g.step(3); check('Start did not pause', G.paused); g.pads[0] = gamepad(); g.step(3); g.pads[0] = gamepad(9); g.step(3); check('Start did not resume', !G.paused); g.pads[0] = gamepad(); g.step(2);
    G.enter('strike', { kind: 'marlin' }); g.step(10); g.tap('KeyP'); g.pads[0] = gamepad(0); g.step(5); G.pause(false); g.step(5); check('a button held through the pause cost a chance', G.strike.chances === 2);
    g.pads[0] = gamepad(); g.step(2); g.pads[0] = gamepad(0); g.step(2); check('the button did nothing after it was let go', G.strike.chances === 1);
    g.pads[0] = { buttons: [], axes: [.9, 0] }; G.enter('troll'); const was = G.troll.head; g.step(20); check('the stick did not steer', G.troll.head > was + .1);
  },
  async pause() {
    const g = await game(), G = begin(g); G.enter('fight', { kind: 'marlin', lb: 400 }); g.step(30);
    g.tap('KeyP'); const f = G.fight, was = [f.t, f.line, G.t, G.world.t].join(); g.step(120); check('time went on during the pause', [f.t, f.line, G.t, G.world.t].join() === was); check('the pause was not silent', G.snd.muted);
    g.sounds[0].state = 'interrupted'; g.tap('KeyP'); g.step(5); check('it did not go on', !G.paused && f.t > +was.split(',')[0] && !G.snd.muted); check('the sound did not come back after an interruption', g.sounds[0].state === 'running');
    const band = G.snd.band; let faded = false; band.gain.setTargetAtTime = v => { faded = v === 0; }; G.snd.music(null); check('the old song rings on', faded && G.snd.band !== band);
  },
  async 'losing the graphics'() {
    const g = await game(), G = begin(g); G.enter('fight', { kind: 'marlin', lb: 400 }); g.step(30);
    const f = G.fight, was = f.t, world = G.world, gl = g.parts.gl; let kept = false; gl.fire('webglcontextlost', { preventDefault() { kept = true; } }); const n = g.drawn; g.step(60);
    check('the browser was not asked to give the picture back', kept); check('it went on drawing into nothing', g.drawn === n); check('the fight went on in the dark', f.t === was && G.paused); check('nobody was told', /picture/i.test(g.parts.cue.textContent), g.parts.cue.textContent);
    g.tap('KeyP'); check('it resumed in the dark', G.paused); gl.fire('webglcontextrestored'); g.step(3); check('the models were not rebuilt', G.world !== world && g.drawn > n); check('it did not wait for the player', G.paused && f.t === was);
    g.tap('KeyP'); g.step(30); check('the same fight did not go on', G.fight === f && f.t > was);
  },
  async 'a reload in the middle of a day'() {
    const a = await game(), A = begin(a), run = { points: 900, catches: [{ kind: 'mahi', lb: 30 }], lost: 1 }; A.run = run; A.clock = 12; A.enter('fight', { kind: 'marlin', lb: 400 }); a.step(3);
    const b = await game({}, A.snapshot()), B = b.FM.game; check('the cover forgot the day it is holding', B.snapshot().run?.points === 900); begin(b); check('the day did not go on', B.mode === 'troll' && B.run.points === 900 && B.clock >= 12);
    A.clock = 17.5; A.troll.callBoss('yokozuna'); A.enter('fight', { kind: 'yokozuna', lb: 1200 }); A.count = { hits: [.03, .05, .1] }; A.land(); A.enter('photo'); a.step(3);
    const c = await game({ memory: a.memory }, A.snapshot()), C = begin(c); check('the last fish has to be caught twice', C.mode === 'pau', C.mode); check('the day was not counted', C.card.days === 1);
    const d = await game({ memory: c.memory }, C.snapshot()), D = begin(d); check('the day was counted twice', D.mode === 'pau' && D.card.days === 1, D.card.days);
  },
  async manners() {
    const { FM } = open(dir), f = new FM.Fight('yokozuna', 1200); for (let i = 0; i < 100; i++) { f.set('jump', 3); f.judge(f.phase, 45); } check('bowing pays without end', f.points === 1500, f.points);
  },
  async 'the three-count'() {
    const { FM } = open(dir);
    for (const kind of Object.keys(FM.SPECIES)) for (const off of [-.12, 0, .12]) {
      const c = new FM.Count(kind), at = []; let old = false; const kinds = [];
      while (!c.done && c.t < 9) { const near = [0, 1, 2].some(k => Math.abs(c.t - c.when(k) - off) < .009), knock = [-2, -1].some(k => Math.abs(c.t - c.when(k)) < .009), reel = near || knock; c.step(1 / 60, { reel, tap: reel && !old }); old = reel; for (const e of c.events.splice(0)) if (e.type !== 'count') { kinds.push(e.type); at.push(c.t); } }
      check(`${kind}, pressing ${off} s off the beat`, c.done === 'win' && kinds.join() === 'knock,knock,slap,slap,slap', kinds.join() + ' ' + c.done);
      for (let i = 1; i < 4; i++) check(`${kind}: the slaps are uneven`, Math.abs(at[i] - at[i - 1] - c.iv) < .02, at.map(x => x.toFixed(2)).join());
    }
  },
  async 'less motion'() {
    const g = await game({ calm: true }), { FM } = g, G = begin(g); let white = 0, wiped = ''; const { g: ink } = G.hud, fill = ink.fillRect; ink.fillRect = (...a) => { if (/255,255,255/.test(ink.fillStyle) && a[2] === 320 && a[3] === 240) white++; return fill(...a); };
    const go = (mode, o, n = 20) => { G.enter(mode, o); for (let i = 0; i < n; i++) { g.step(); if (G.wipe) wiped = G.mode; } }; go('troll'); go('vs', { kind: 'marlin', lb: 400 }); go('fight', { kind: 'marlin', lb: 400 }); G.count = { hits: [.1, .1, .1] }; G.land(); go('photo'); go('pau');
    G.cup = new FM.Cup(); G.cup.day = 2; G.cup.days = [9e4, 9e4, 9e4]; go('card'); go('taiso'); G.enter('harbor'); G.goTo('shop'); G.shop(); g.step(20); go('ending', {}, 1); while (G.mode === 'ending') { g.step(10); if (G.wipe) wiped = 'ending'; } check('a wipe', !wiped, wiped); check('a white flash', !white, white);
  },
  async 'every shot of the film'() {
    const g = await game({ blind: 4 }), G = begin(g); G.opening(); let shots = 0, last = -1; for (let i = 0; i < 60 * 40 && G.mode === 'film'; i++) { g.step(); if (G.reel.n !== last) { last = G.reel.n; shots++; } } check('the film stopped', G.mode === 'title' && shots > 11, `${G.mode} ${shots}`); check('something broke in it', !g.faults.size, [...g.faults.keys()].join('; '));
    G.opening(); g.step(500); g.tap('KeyP'); g.step(60); g.tap('KeyP'); g.step(30); check('a pause in the film', G.mode === 'film' && !g.faults.size); g.fire('blur'); check('it plays to an empty room', G.paused);
  },
  async 'his arms'() { // on the bout card he is drawn two and a half times as large, and once his arms were not
    const g = await game(), { FM } = g, { M, V } = FM, w = FM.game.world, { R, master: A } = w, { draw } = R, left = [-.16, .27, .2], right = [.16, .31, .22];
    for (const s of [1, 1.12, 2.5]) {
      const sizes = []; R.draw = (mesh, o) => { if (mesh === A.arm || mesh === A.fore) sizes.push(V.len(M.dir(o.m, [1, 0, 0]))); return draw.call(R, mesh, o); };
      const him = FM.drawFree(R, A, M.scale(s), { left, right }); R.draw = draw; check(`his arms are not as large as he is, at ${s}`, sizes.length === 4 && sizes.every(q => Math.abs(q - s) < .001), sizes.join());
      check(`his hands are not where he puts them, at ${s}`, [[him.left, left], [him.right, right]].every(([is, to]) => V.len(V.sub(is, V.mul(to, s))) < .01), JSON.stringify([him.left, him.right]));
    }
    for (const rod of [-1, -.5, 0, .5, 1]) for (const swing of [-1, 0, 1]) for (const crank of [0, 1.6, 3.1, 4.7]) { // in a fight: one hand on the rod, one on the reel, whatever he does with them
      const hands = [], pose = FM.fightPose(rod, swing); R.draw = (mesh, o) => { if (mesh === A.fore) hands.push(M.at(o.m, [0, .325, 0])); return draw.call(R, mesh, o); };
      const { butt, dir, crankM } = w.drawMaster(M.move(0, 0, 0), { ...pose, load: .5, crank, pull: [0, 0, 40] }); R.draw = draw;
      const off = [V.mad(butt, dir, pose.grip), M.at(crankM, [-.095, .055, 0])].map((to, i) => V.len(V.sub(hands[i], to))); check(`he cannot reach the rod or the reel, rod ${rod}, lean ${swing}, reel ${crank}`, off.every(q => q < .01), off.map(q => q.toFixed(3)).join());
    }
  },
  async 'cues in words'() {
    const g = await game(), G = begin(g), said = new Set(); const look = () => said.add(g.parts.cue.textContent); look(); G.enter('strike', { kind: 'marlin' }); g.step(2); look();
    G.enter('fight', { kind: 'marlin', lb: 400 }); g.step(2); look(); G.fight.set('rest', 3); g.step(2); look(); G.fight.set('jump', 3); g.step(2); look(); check('the page says too little', said.size === 5 && !said.has(''), [...said].join(' | '));
  },
};
(async () => {
  for (const [name, f] of Object.entries(tests)) { console.log(name); try { await f(); } catch (e) { check('stopped', false, e.stack.split('\n').slice(0, 4).join('\n')); } }
  console.log(bad ? `FAILED ${bad}` : 'All good'); process.exitCode = bad ? 1 : 0;
})();
