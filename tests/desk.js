/* What cup.js and palace.js both need: a game with a memory card in it, ways to leave
   it in a hurry and come back, and a place to write down what is wrong. */
'use strict';
const path = require('path'), { open } = require('./stand-in'), dir = path.join(__dirname, '../web'), SAVE = 'fishing-master-2', copy = o => JSON.parse(JSON.stringify(o));
let bad = 0; const check = (what, ok, saw = '') => { if (!ok) { bad++; console.log('  FAIL', what, saw); } };

// The real game with a memory card in it, past the start-up screen, at the title.
const game = async (card = {}, o = {}) => { const g = open(dir, { blind: 12, memory: { [SAVE]: JSON.stringify({ film: 1, ...card }) }, ...o }); await g.FM.boot({}); g.step(3); g.click('start'); g.step(60); g.tap('Space'); g.step(30); return g; };
const until = (g, ok, frame, limit = 60 * 60 * 20) => { for (let n = 0; n < limit; n++) { if (ok(g.FM.game)) return true; frame(); } return false; };
const kept = g => JSON.parse(g.memory[SAVE]), pickFirst = g => { g.step(30); g.tap('Space'); g.step(5); };

// Three ways to leave in a hurry. A reload gives no warning at all.
const LEAVE = { ejecting: g => { g.click('pause'); g.click('eject'); g.step(3); }, 'looking away': g => g.hide(), 'a reload': () => {} };
// Those, and a new version of the page, which is handed the moment itself. comeBack leaves in one of these ways and goes on from there.
const WAYS = Object.entries({ ...LEAVE, 'a new version of the page': null });
const comeBack = async (a, leave) => {
  if (leave) { leave(a); const b = await game(kept(a)); pickFirst(b); return b; }
  const b = open(dir, { blind: 12, memory: a.memory }); await b.FM.boot(copy(a.FM.game.snapshot())); b.step(3); b.click('start'); b.step(5); return b;
};

// All of the tests, or those with this word in their names.
const run = async (tests, only = process.argv[2]) => {
  for (const [name, f] of Object.entries(tests)) if (!only || name.includes(only)) { console.log(name); try { await f(); } catch (e) { check('stopped', false, e.stack.split('\n').slice(0, 4).join('\n')); } }
  console.log(bad ? `FAILED ${bad}` : 'All good'); process.exitCode = bad ? 1 : 0;
};
module.exports = { dir, SAVE, copy, game, until, kept, pickFirst, LEAVE, WAYS, comeBack, check, run };
