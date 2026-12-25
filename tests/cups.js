/* Plays a great many Aloha Cups, drawing almost nothing, to see who wins them and
   how long a day takes. Fails if the cup is out of reach, or a walk in the sun.
   Run: node tests/cups.js [cups for each player] [processes] */
'use strict';
const path = require('path'), { fork } = require('child_process'), { open, rng } = require('./stand-in'), { PEOPLE, robot } = require('./players');
const dir = path.join(__dirname, '../web'), N = +process.argv[2] || 24, CREW = +process.argv[3] || 8;

// One cup, up to the third go at Sunday.
const cup = async (who, seed) => {
  const g = open(dir, { seed, blind: 30, memory: { 'fishing-master-2': '{"film":1}' } }), { FM } = g; await FM.boot({}); g.step(5); g.click('start');
  const G = FM.game, frame = robot(g, PEOPLE[who], rng(seed * 7 + 1)), days = []; let place = '', ups = 0;
  for (let n = 0; n < 60 * 60 * 200; n++) {
    frame(); const m = g.mode(), now = m === 'harbor' ? G.place : m;
    if (now === 'sheet' && place !== 'sheet') { const c = G.cup, t = c.table(); days.push({ day: c.day, points: G.run.points, best: t.find(q => !q.me).points, total: c.total, place: t.findIndex(q => q.me) + 1, money: c.money, landed: G.run.catches.length, lost: G.run.lost, mins: 0, stamps: c.stamps[c.day] }); }
    if (days.length && place !== now && (now === 'card' || now === 'ending')) days[days.length - 1].mins = (g.seconds - (ups || g.seconds)) / 60;
    if (now === 'card' && place !== 'card') ups = g.seconds;
    place = now; if (m === 'ending' || days.length === 5 && now === 'sleep') break;
  }
  return { who, seed, days, faults: [...g.faults.keys()] };
};

if (process.argv[4] === 'crew') process.on('message', async ([who, seed]) => { if (!who) return process.disconnect(); let r; try { r = await cup(who, seed); } catch (e) { r = { who, seed, days: [], faults: [e.stack.split('\n').slice(0, 3).join(' ')] }; } process.send(r); });
else (async () => {
  const jobs = Array.from({ length: N }, (_, i) => Object.keys(PEOPLE).map(who => [who, 1000 + i * 17])).flat(), got = [];
  await Promise.all(Array.from({ length: CREW }, () => new Promise(done => { const p = fork(__filename, [N, CREW, 'crew']), next = () => p.send(jobs.shift() || []); p.on('message', r => { got.push(r); next(); }).on('exit', done); next(); })));
  const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), at = (a, q) => a.slice().sort((x, y) => x - y)[Math.floor(q * (a.length - 1))] || 0; let bad = 0;
  const check = (what, x, lo, hi) => { if (!(x >= lo && x <= hi)) { bad++; console.log(`  ${what}: ${x.toFixed(2)}, outside ${lo} to ${hi}`); } }, won = {};
  for (const who in PEOPLE) {
    const mine = got.filter(q => q.who === who), first = mine.map(q => q.days[2]).filter(Boolean); won[who] = first.filter(d => d.place === 1).length / mine.length; const third = mine.filter(q => q.days.some(d => d.day === 2 && d.place === 1)).length / mine.length;
    console.log(`${who}: wins ${Math.round(won[who] * 100)}% at the first try, ${Math.round(third * 100)}% within three`);
    for (const n of [0, 1, 2]) { const d = mine.map(q => q.days[n]).filter(Boolean); console.log(`  day ${n + 1}: ${mean(d.map(q => q.mins)).toFixed(1)} min, landed ${mean(d.map(q => q.landed)).toFixed(1)}, lost ${mean(d.map(q => q.lost)).toFixed(1)}, points ${at(d.map(q => q.points), .1)} / ${at(d.map(q => q.points), .5)} / ${at(d.map(q => q.points), .9)}, total ${at(d.map(q => q.total), .5)} against ${at(d.map(q => q.best), .5)}, place ${mean(d.map(q => q.place)).toFixed(1)}, $${mean(d.map(q => q.money)).toFixed(0)}, stamps ${mean(d.map(q => q.stamps)).toFixed(1)}`); }
    won[who + ' in three'] = third;
  }
  check('skilled wins', won.skilled, .85, 1); check('casual wins', won.casual, .7, 1); check('casual wins in three', won['casual in three'], .9, 1); check('novice wins', won.novice, 0, .3); check('novice wins in three', won['novice in three'], .35, .9);
  for (const f of new Set(got.flatMap(q => q.faults))) { bad++; console.log('  ' + f); }
  console.log(bad ? 'FAILED' : 'Fair'); process.exitCode = bad ? 1 : 0;
})();
