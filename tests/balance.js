/* How often each kind of player lands each fish, and how long it takes. Fails if
   the game stops rewarding skill, or if one of the odd catches comes in too fast. Run: node tests/balance.js [fights per cell] */
'use strict';
const path = require('path'), { open, rng } = require('./stand-in'), { PEOPLE, fighter, bell } = require('./players');
const { FM } = open(path.join(__dirname, '../web')), N = +process.argv[2] || 60, H = 1 / 60;
const still = reel => () => ({ x: 0, y: 0, reel, kiai: false });
const crowd = { ...PEOPLE, masher: { beat: .4 }, idle: { beat: 9 } }, landed = {}, took = {};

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
    landed[`${name} ${kind}`] = won.length / N; took[`${name} ${kind}`] = t;
    return `${kind.slice(0, 8).padEnd(8)} ${String(Math.round(won.length / N * 100)).padStart(3)}% ${String(Math.round(t)).padStart(3)}s`;
  }).join(' | '));
}
const out = (all, ranges) => Object.entries(ranges).filter(([k, [lo, hi]]) => !(all[k] >= lo && all[k] <= hi));
const wrong = out(landed, {
  'skilled marlin': [.9, 1], 'skilled ozeki': [.85, 1], 'skilled yokozuna': [.85, 1], 'casual marlin': [.7, 1], 'casual mola': [.8, 1], 'casual komusubi': [.7, 1], 'casual ozeki': [.6, 1], 'casual yokozuna': [.55, .97],
  'novice ulua': [.4, .95], 'novice marlin': [.1, .65], 'novice komusubi': [.2, .75], 'novice ozeki': [0, .45], 'novice yokozuna': [0, .35], 'novice vend': [.95, 1], 'masher marlin': [0, .05], 'masher mola': [0, .05], 'idle mahi': [0, .05], 'idle vend': [0, .05],
}), slow = out(took, { 'skilled mahi': [12, 45], 'skilled yokozuna': [50, 130], 'casual mola': [20, 60], 'casual vend': [10, 40], 'casual yokozuna': [70, 200] });
for (const [k, [lo, hi]] of wrong) console.log(`${k} lands ${Math.round(landed[k] * 100)}%, outside ${lo * 100} to ${hi * 100}%`);
for (const [k, [lo, hi]] of slow) console.log(`${k} takes ${Math.round(took[k])} s, outside ${lo} to ${hi} s`);
console.log(wrong.length || slow.length ? 'FAILED' : 'Fair'); process.exitCode = wrong.length || slow.length ? 1 : 0;
