/* Plays the real game from the cover to the end of the day, several times over,
   pressing the real keys. Run: node tests/play.js [seed] */
'use strict';
const path = require('path'), { open, rng } = require('./stand-in'), { PEOPLE, fighter, bell } = require('./players');
const seed = +process.argv[2] || 11, r = rng(seed), g = open(path.join(__dirname, '..'), { seed }), { FM, note } = g;

const shown = new Set(), heard = new Set(), { say, remark } = FM.HUD.prototype;
FM.HUD.prototype.say = function (name, ...a) { if (!FM.CALLS[name]) note('no such caption: ' + name); shown.add(name); return say.call(this, name, ...a); };
FM.HUD.prototype.remark = function (s) { heard.add(s); return remark.call(this, s); };

const hold = i => { g.key('ArrowLeft', i.x < 0); g.key('ArrowRight', i.x > 0); g.key('ArrowUp', i.y < 0); g.key('ArrowDown', i.y > 0); g.key('Space', i.reel); g.key('KeyF', i.kiai); };

// `cut` ends the first few fights by force, to see each way of losing.
const day = (who, name, cut = []) => {
  const secs = {}, start = g.seconds; let fight, press, strike, lag, count, off, beat, fights = 0, tested = false;
  for (let n = 0; n < 60 * 60 * 30; n++) {
    const G = FM.game, m = G.mode, i = { x: 0, y: 0, reel: false }; secs[m] = (secs[m] || 0) + 1 / 60;
    if (m === 'troll') {
      const tr = G.troll, far = s => Math.hypot(s.x - tr.x, s.z - tr.z), s = tr.schools.slice().sort((a, b) => far(a) - far(b))[0];
      if (s) { const [dx, dz] = tr.dir(), rx = s.x - tr.x, rz = s.z - tr.z, side = dx * rz - dz * rx; if (Math.abs(side) > 3 && dx * rx + dz * rz > -5) i.x = Math.sign(side); i.reel = far(s) > (who.jumpy ? 25 : 60); }
    } else if (m === 'strike') {
      const s = G.strike; if (s !== strike) { strike = s; lag = .3 + r() * .2; }
      i.reel = s.state === 'bite' ? s.t > s.at + lag : r() < who.jumpy / 60;
    } else if (m === 'fight') {
      if (G.fight !== fight) { fight = G.fight; press = fighter(FM, who, r); if (cut[fights]) fight.end(cut[fights]); fights++; }
      Object.assign(i, press(fight));
      if (!tested && fight.t > 6) {
        tested = true; g.tap('KeyE'); if (fight.drag !== 4) note('more drag did nothing');
        g.tap('KeyP'); g.step(40); if (!G.paused) note('pause did not pause'); g.tap('KeyP'); if (G.paused) note('resume did not resume');
        g.tap('KeyM'); g.tap('KeyM');
      }
    } else if (m === 'count') {
      const c = G.count; if (c !== count) { count = c; beat = -1; } if (c.beat !== beat) { beat = c.beat; off = bell(r) * who.beat; }
      i.reel = c.t > c.when(c.beat) + off && !g.held.Space;
    } else if (m === 'photo' || m === 'lost') { if (G.t > 3.4) i.reel = !g.held.Space; }
    else if (m === 'pau' && G.t > 8) {
      console.log(`${name}: ${((g.seconds - start) / 60).toFixed(1)} min, landed ${G.run.catches.length}, lost ${G.run.lost}, ${G.run.points} points, ${FM.rankFor(G.run.points).en}. Seconds in each part: ${Object.entries(secs).map(([a, b]) => `${a} ${Math.round(b)}`).join(', ')}`);
      hold({ x: 0, y: 0 }); g.step(); g.tap('Space'); if (g.mode() !== 'troll') note('no new day after pau hana, but ' + g.mode());
      return;
    }
    hold(i); g.step();
  }
  note(`${name} never ended, stuck in ${g.mode()}`);
};

(async () => {
  try {
    await FM.boot({}); if (g.parts.trouble?.textContent) throw new Error('did not start');
    g.step(600); g.click('start'); if (g.mode() !== 'troll') note('start did not start');
    day(PEOPLE.skilled, 'Skilled'); day({ ...PEOPLE.casual, beat: .16 }, 'Casual'); day(PEOPLE.novice, 'Novice, with three fights cut short', ['hook', 'spool', 'snap']);
    g.pads.push({ buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === 5 })), axes: [.8, 0] }); g.step(120); g.pads.length = 0;
    g.click('pause'); g.step(); g.click('eject'); g.step(120); if (g.mode() !== 'cover') note('eject did not go back to the cover');
    g.click('start'); g.step(60); if (g.mode() !== 'troll' || FM.game.paused) note('the second start failed');
  } catch (e) { note(`STOPPED in ${g.mode()} after ${g.seconds.toFixed(0)} s: ${e.stack.split('\n').slice(0, 5).join('\n')}`); }
  console.log(`${g.frames} frames. Never shown this time: ${[...Object.keys(FM.CALLS).filter(k => !shown.has(k)), ...Object.keys(FM.ANALYSIS).filter(k => !FM.ANALYSIS[k].some(s => heard.has(s)))].join(', ') || 'nothing'}`);
  for (const [k, n] of [...g.faults].sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(6), k);
  console.log(g.faults.size ? `FAILED with ${g.faults.size} faults` : 'No faults'); process.exitCode = g.faults.size ? 1 : 0;
})();
