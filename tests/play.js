/* Plays the whole game with the real keys: three people, three days each, all the
   way to the end of the Aloha Cup, and then Disc 2. Each plays in a process of their own.
   Run: node tests/play.js [seed] */
'use strict';
const path = require('path'), { fork } = require('child_process'), { open, rng } = require('./stand-in'), { PEOPLE, robot } = require('./players');
const seed = +process.argv[2] || 11, me = process.argv[3], NAMES = Object.keys(PEOPLE), dir = path.join(__dirname, '../web');

const play = async () => {
  const g = open(dir, { seed }), { FM, note } = g, r = rng(seed + NAMES.indexOf(me)), shown = new Set(), heard = new Set(), { say, remark } = FM.HUD.prototype, out = [];
  FM.HUD.prototype.say = function (name, ...a) { if (!FM.CALLS[name]) note('no such caption: ' + name); shown.add(name); return say.call(this, name, ...a); };
  FM.HUD.prototype.remark = function (s) { heard.add(String(s)); return remark.call(this, s); };
  try {
    await FM.boot({}); if (g.parts.trouble?.textContent) throw new Error('did not start');
    g.step(500); g.click('start'); if (g.mode() !== 'boot') note('start did not start');
    const G = FM.game, slow = me === 'skilled', secs = {}, start = g.seconds; let days = 0, was = '', tested = false, moved = 0;
    const once = f => { // in the middle of the first real fight
      if (tested || f.t < 6 || f.over) return; tested = true; g.tap('KeyE'); if (f.drag !== 4) note('more drag did nothing');
      g.tap('KeyP'); g.step(40); if (!G.paused) note('pause did not pause'); g.tap('KeyP'); if (G.paused) note('resume did not resume'); g.tap('KeyM'); g.tap('KeyM');
    };
    // One of them watches everything. The others skip, and the last has three fights cut short and sleeps in on Saturday.
    const frame = robot(g, me === 'casual' ? { ...PEOPLE.casual, beat: .16 } : PEOPLE[me], r, { slow, cut: me === 'novice' ? ['hook', 'spool', 'snap'] : [], fought: once });
    for (let n = 0; ; n++) {
      if (me === 'novice' && g.mode() === 'taiso' && G.cup.day === 1 && G.t > 1.2 && !G.nap && !G.over) g.tap('Space');
      frame(); const m = g.mode(), now = m + (m === 'harbor' ? ' ' + G.place : ''); secs[m] = (secs[m] || 0) + 1 / 60;
      if (now !== was) {
        moved = n; was = now;
        if (now === 'harbor sheet') { days++; const c = G.cup; out.push(`  ${c.today.en}: ${G.run.points} points, landed ${G.run.catches.length}, lost ${G.run.lost}, stamps ${c.stamps.join('/')}, $${c.money.toFixed(2)}, place ${c.table().findIndex(q => q.me) + 1}`); }
      }
      if (n - moved > 60 * 60 * 14) { note(`stood still in ${now}`); break; }
      if (m === 'title' && days || days === 6) break; // the end, or three goes at Sunday
    }
    out.unshift(`${me}: ${((g.seconds - start) / 60).toFixed(0)} min, ${G.card.champ ? 'won the Aloha Cup' : 'did not win'}. Seconds in each part: ${Object.entries(secs).map(([a, b]) => `${a} ${Math.round(b)}`).join(', ')}`);
    if (g.mode() === 'title') { // and down to the hotel, in the shirt if it was won
      const down = robot(g, PEOPLE[me], r, { slow, title: 'DISC 2' }), from = g.seconds, before = JSON.stringify([G.card.days, G.card.fish, G.card.champ]); let deep = null; for (let n = 0; n < 60 * 60 * 25 && !(G.card.palace && g.mode() === 'title'); n++) { down(); deep = G.deep || deep; }
      if (!G.card.palace) note(`Disc 2 did not end, and stands in ${g.mode()}`); if (JSON.stringify([G.card.days, G.card.fish, G.card.champ]) !== before) note('Disc 2 changed what Disc 1 had written down'); out.push(`  Disc 2: ${((g.seconds - from) / 60).toFixed(1)} min, ${G.card.pearls} pearls, ${FM.palaceRank(G.card.pearls).en}, cards ${deep.cards} of 3, song ${deep.song}, sport ${deep.sport}, shoulders up ${deep.kicks}, ${G.card.man} lb`);
    }
    if (slow) { // the title, left alone, plays the film again. Then a day off
      if (g.mode() !== 'title') note('the end did not lead to the title, but to ' + g.mode());
      for (const k of ['Space', 'ArrowUp', 'ArrowDown']) g.key(k, false); g.step(60 * 27); if (g.mode() !== 'film') note('nobody was there, and the film did not start'); g.step(60); g.tap('Space'); g.step(30); if (g.mode() !== 'title') note('the film could not be skipped');
      const off = robot(g, PEOPLE.skilled, r, { title: 'DAY OFF' }); for (let n = 0; n < 60 * 90; n++) off(); if (!G.run || G.cup) note('there was no day off, but ' + g.mode());
    }
    g.pads.push({ buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === 5 })), axes: [.8, 0] }); g.step(120); g.pads.length = 0;
    g.click('pause'); g.step(); g.click('eject'); g.step(120); if (g.mode() !== 'cover') note('eject did not go back to the cover');
    g.click('turn'); g.step(60); g.click('start'); g.step(20); if (g.mode() !== 'boot' || G.paused) note('the second start failed');
  } catch (e) { note(`STOPPED in ${g.mode()} after ${g.seconds.toFixed(0)} s: ${e.stack.split('\n').slice(0, 5).join('\n')}`); }
  process.send({ out, shown: [...shown], heard: [...heard], faults: [...g.faults], frames: g.frames }, () => process.disconnect());
};

const all = async () => {
  const one = name => new Promise(done => { let said; fork(__filename, [seed, name]).on('message', m => { said = m; }).on('exit', c => done(said || { out: [`${name} stopped with ${c}`], shown: [], heard: [], faults: [[`${name} said nothing`, 1]], frames: 0 })); });
  const got = await Promise.all(NAMES.map(one)), { FM } = open(dir), shown = new Set(got.flatMap(q => q.shown)), heard = new Set(got.flatMap(q => q.heard)), faults = new Map();
  for (const q of got) { console.log(q.out.join('\n')); for (const [k, n] of q.faults) faults.set(k, (faults.get(k) || 0) + n); }
  console.log(`${got.reduce((a, q) => a + q.frames, 0)} frames. Never shown this time: ${[...Object.keys(FM.CALLS).filter(k => !shown.has(k)), ...Object.keys(FM.ANALYSIS).filter(k => !FM.ANALYSIS[k].some(s => heard.has(String(s))))].join(', ') || 'nothing'}`);
  for (const [k, n] of [...faults].sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(6), k);
  console.log(faults.size ? `FAILED with ${faults.size} faults` : 'No faults'); process.exitCode = faults.size ? 1 : 0;
};
if (me) play(); else all();
