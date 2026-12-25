/* How often each kind of player lands each fish, and how long it takes. Fails if
   the game stops rewarding skill. Run: node tests/balance.js [fights per cell] */
'use strict';
const path = require('path'), { open, rng } = require('./stand-in'), { PEOPLE, fighter, bell } = require('./players');
const { FM } = open(path.join(__dirname, '..')), N = +process.argv[2] || 60, H = 1 / 60;
const still = reel => () => ({ x: 0, y: 0, reel, kiai: false });
const crowd = { ...PEOPLE, masher: { beat: .4 }, idle: { beat: 9 } }, landed = {};

const land = (kind, name, r) => {
  const f = new FM.Fight(kind, FM.rollWeight(kind, r), r), who = crowd[name], press = who.react ? fighter(FM, who, r) : still(name === 'masher');
  let first = 0;
  for (let round = 0; round < 8; round++) {
    while (!f.over && f.t < 360) { f.step(H, press(f)); f.events.length = 0; }
    first ||= f.t; if (f.over !== 'alongside') return { how: f.over || 'timeout', first };
    const c = new FM.Count(kind, f.kicks); let beat = -1, off = 0;
    while (!c.done) { if (c.beat !== beat) { beat = c.beat; off = bell(r) * who.beat; } c.step(H, { reel: c.t > c.when(c.beat) + off && !c.held }); }
    if (c.done === 'win') return { how: 'win', first };
    f.kickOut(c.beat);
  }
  return { how: 'kicked out', first };
};
for (const name in crowd) {
  console.log(name.padEnd(8), Object.keys(FM.SPECIES).map((kind, q) => {
    const all = Array.from({ length: N }, (_, s) => land(kind, name, rng(s * 131 + 7 + q))), won = all.filter(x => x.how === 'win'), t = won.map(x => x.first).sort((a, b) => a - b)[won.length >> 1] || 0;
    landed[`${name} ${kind}`] = won.length / N;
    return `${kind.slice(0, 8).padEnd(8)} ${String(Math.round(won.length / N * 100)).padStart(3)}% ${String(Math.round(t)).padStart(3)}s`;
  }).join(' | '));
}
const wrong = [['skilled marlin', .9, 1], ['skilled yokozuna', .85, 1], ['casual marlin', .7, 1], ['casual yokozuna', .55, .97], ['novice marlin', .1, .65], ['novice yokozuna', 0, .35], ['masher marlin', 0, .05], ['idle mahi', 0, .05]].filter(([k, lo, hi]) => !(landed[k] >= lo && landed[k] <= hi));
for (const [k, lo, hi] of wrong) console.log(`${k} lands ${Math.round(landed[k] * 100)}%, outside ${lo * 100} to ${hi * 100}%`);
console.log(wrong.length ? 'FAILED' : 'Fair'); process.exitCode = wrong.length ? 1 : 0;
