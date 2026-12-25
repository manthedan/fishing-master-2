/* Pulls the plug. A robot plays whole cups and days off while the disc is ejected,
   the page is hidden, reloaded or replaced, and the graphics go out, over and over.
   He has to come back to where he was, with nothing lost and nothing counted twice.
   Run: node tests/plug.js [how many] [first seed] */
'use strict';
const path = require('path'), dir = path.join(__dirname, '../web'), { open, rng } = require('./stand-in'), { PEOPLE, robot } = require('./players'), SAVE = 'fishing-master-2', AWAY = ['cover', 'boot', 'film', 'title'], copy = o => JSON.parse(JSON.stringify(o));
const HOW = ['ejected', 'hidden, then reloaded', 'reloaded', 'a new version', 'hidden, then on', 'the graphics out']; // the first three go by way of the title, the last two stay where they are
let bad = 0, pulled = 0; const seen = {}, fault = (...a) => { bad++; console.log('  FAIL', ...a); };

const landed = G => G.mode === 'count' && G.count.done === 'win', stamped = G => G.mode === 'taiso' && G.inked, where = G => G.mode + (G.mode === 'harbor' ? ' ' + G.place : landed(G) ? ' won' : stamped(G) ? ' stamped' : '');
const flat = v => JSON.stringify(v, (k, o) => o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).sort()) : o); // in one order, whoever wrote it
const state = G => copy({ cup: G.cup, points: G.run.points, money: G.run.money, catches: G.run.catches, lost: G.run.lost, days: G.card.days, best: G.card.best, champ: G.card.champ, fish: G.card.fish, when: G.card.when });
// Where he should be when he comes back.
const back = G => { const m = G.mode; return G.run.over ? m === 'harbor' ? G.place === 'talk' ? 'harbor sheet' : where(G) : m === 'ending' ? 'harbor sheet' : 'pau' : m === 'card' || m === 'taiso' && !stamped(G) ? 'card' : 'troll'; };

const play = async seed => {
  const r = rng(seed * 101 + 7), who = PEOPLE[seed % 2 ? 'casual' : 'skilled'], off = seed % 3 === 0, fresh = async (memory, saved = {}) => { const g = open(dir, { blind: 30, memory, seed: seed * 7 + pulled }); await g.FM.boot(copy(saved)); g.step(3); return g; }, hands = g => robot(g, who, rng(seed * 999 + pulled), { title: off ? 'DAY OFF' : null });
  let g = await fresh({ [SAVE]: JSON.stringify({ film: 1 }) }), go = hands(g), left = null, over = false, ended = 0, was = '', cut = 1e9, last = 0; const log = []; g.click('start');
  const compare = (how, old, now) => { for (const k of Object.keys(old)) if (flat(old[k]) !== flat(now[k])) fault(`${seed}, ${how}: ${k} was ${flat(old[k])} and is ${flat(now[k])}`); };
  for (let n = 0; n < 60 * 60 * 300; n++) {
    go(); const G = g.FM.game; if (g.faults.size) return fault(`${seed}: ${[...g.faults.keys()].join('; ')}`);
    if (G.mode === 'title' && (off ? G.card.days > 1 : G.card.champ && !G.card.weekend)) { if (G.card.days !== ended) fault(`${seed}: ${G.card.days} days counted, and ${ended} fished`); if (G.card.champ > 1) fault(`${seed}: won ${G.card.champ} times`); return ended; }
    if (AWAY.includes(G.mode) || !G.run) continue;
    if (left) {
      const at = where(G), { how, clock, to, hot } = left; compare(how, left.was, state(G)); if (at !== to) fault(`${seed}, ${how}: he comes back to ${at} and not to ${to}`); const gone = G.clock - clock; if (!G.run.over && (gone > .02 || gone < (hot ? -.001 : -1.02))) fault(`${seed}, ${how}: it was ${clock.toFixed(2)} and is ${G.clock.toFixed(2)}`); left = null; was = at;
    }
    if (G.run.over && !over) ended++; over = !!G.run.over;
    const at = where(G); if (at !== was) { was = at; if (r() < (/troll|fight|strike/.test(at) ? .12 : .35)) cut = n + 60 * r() * (/won|stamped|sleep/.test(at) ? 1.5 : 4); else if (cut < n) cut = n + 60 * r() * 240; } // often soon after something begins, and otherwise any time
    if (n !== Math.ceil(cut) && n - last < 60 * 200) continue; last = n; pulled++;
    const how = `${HOW[r() * HOW.length | 0]} in ${at}`, stays = /^(hidden, then on|the graphics)/.test(how), done = G.run.over && !G.cup, then = state(G); seen[how] = (seen[how] || 0) + 1; log.push(how);
    if (stays) { const { clock } = G; if (how.startsWith('hidden')) g.hide(); else { g.parts.gl.fire('webglcontextlost'); g.step(9); g.parts.gl.fire('webglcontextrestored'); } g.step(5); compare(how, then, state(G)); if (where(G) !== at || G.clock !== clock) fault(`${seed}, ${how}: it went on by itself, to ${where(G)}`); G.pause(false); continue; }
    left = { how, was: then, clock: G.clock + (!G.run.over && /photo|lost|won/.test(at) ? g.FM.PER_FISH : 0), to: back(G), hot: !how.startsWith('reloaded') };
    if (how.startsWith('ejected')) { g.click('pause'); g.click('eject'); g.step(3); } else { if (how.startsWith('hidden')) g.hide(); g = await fresh(g.memory, how.startsWith('a new') ? G.snapshot() : {}); }
    if (done && !how.startsWith('a new')) { left = null; over = false; } // a day off that is over is not offered again
    for (const k of Object.keys(g.held)) g.key(k, false); g.click('start'); go = hands(g);
  }
  fault(`${seed}: it never ended. The last of it: ${log.slice(-6).join(', ')}`);
};
(async () => {
  const many = +process.argv[2] || 3, from = +process.argv[3] || 1;
  for (let s = from; s < from + many; s++) { const n = pulled, days = await play(s); console.log(`${s}: ${s % 3 ? 'a cup' : 'days off'}, ${days} days, the plug pulled ${pulled - n} times`); }
  console.log(Object.entries(seen).sort().map(([k, n]) => `${k} ${n}`).join('. ')); console.log(bad ? `FAILED ${bad}` : 'Nothing lost, nothing counted twice'); process.exitCode = bad ? 1 : 0;
})();
