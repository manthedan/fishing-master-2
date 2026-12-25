/* The rules of the Aloha Cup, and what the memory card makes of it: the ranking
   sheet, the shop, the exercises, winning, losing, and coming back another time.
   Run: node tests/cup.js */
'use strict';
const path = require('path'), { open, rng } = require('./stand-in'), { PEOPLE, robot } = require('./players'), dir = path.join(__dirname, '..'), SAVE = 'fishing-master-2';
let bad = 0; const check = (what, ok, saw = '') => { if (!ok) { bad++; console.log('  FAIL', what, saw); } };
const { FM } = open(dir), item = id => FM.SHOP.find(q => q.id === id), copy = o => JSON.parse(JSON.stringify(o));

// The real game with a memory card in it, past the start-up screen, at the title.
const game = async (card = {}, o = {}) => { const g = open(dir, { blind: 12, memory: { [SAVE]: JSON.stringify({ film: 1, ...card }) }, ...o }); await g.FM.boot({}); g.step(3); g.click('start'); g.step(60); g.tap('Space'); g.step(30); return g; };
const until = (g, ok, frame, limit = 60 * 60 * 20) => { for (let n = 0; n < limit; n++) { if (ok(g.FM.game)) return true; frame(); } return false; };
const player = (g, o) => robot(g, PEOPLE.skilled, rng(5), o), kept = g => JSON.parse(g.memory[SAVE]);
const weekend = (points, more = {}) => { const c = new FM.Cup(); points.forEach((p, i) => { if (i) c.nextDay(); c.endDay(p, 100); }); return Object.assign(c, more); };

const tests = {
  'the ranking sheet'() {
    for (const pts of [[0, 0, 0], [900, 14000, 200], [16000, 3000, 9000], [15000, 16000, 20000], [40000, 40000, 40000]]) {
      const c = new FM.Cup(); let old = {};
      pts.forEach((p, i) => {
        if (i) c.nextDay(); c.endDay(p, 0); const t = c.table(), name = `${pts} on day ${i + 1}`; check(`${name}: not six on the sheet`, t.length === 6 && t.filter(r => r.me).length === 1);
        t.forEach((r, k) => { check(`${name}: out of order`, !k || t[k - 1].points >= r.points); check(`${name}: ${r.name} has the wrong rank`, r.rank === FM.BANZUKE[k]); check(`${name}: ${r.name} lost points overnight`, r.points >= (old[r.name] || 0), `${old[r.name]} to ${r.points}`); check(`${name}: ${r.name} has nothing to say`, r.me || r.say); old[r.name] = r.points; });
      });
    }
    check('a poor weekend wins the cup', !weekend([5000, 5000, 5000]).champion); check('a great weekend does not', weekend([20000, 20000, 20000]).champion);
    const top = FM.RIVALS[0].at[2], tie = weekend([14000, 16000, top - 30000]); check('a tie goes to somebody else', tie.champion && tie.table()[1].points === top, JSON.stringify(tie.table().slice(0, 2)));
    const again = weekend([12000, 12000, 6000]), first = again.table()[0].points; again.again(); again.endDay(6000, 0); check('Auntie does not ease off the second time', again.table()[0].points < first && again.tries === 1);
  },
  'extras count on the last evening only'() {
    const c = weekend([9000, 9000]); c.stamps = [10, 9]; c.items.push('gift'); check('early', c.total === 18000 && !c.extras().length); c.nextDay(); c.stamps[2] = 8; check('before the day is fished', !c.extras().length); c.endDay(9000, 0); check('late', c.total === 29000 && c.extras().length === 2, c.total);
    c.stamps[1] = 6; check('a card with a hole in it pays', c.total === 28000);
  },
  'the shop'() {
    const c = weekend([9000]); c.money = 100; check('cannot buy', c.buy(item('line')) === 'got' && c.money === 45); check('sold him two', c.buy(item('line')) === 'have' && c.money === 45); check('sold on credit', c.buy(item('reel')) === 'poor' && c.money === 45); check('sold him the shirt', c.buy(item('shirt')) === 'shirt' && c.money === 45 && !c.has('shirt'));
    c.buy(item('ice')); c.nextDay(); check('the ice does nothing', c.gear().spirit === 60); check('the line does nothing', c.gear().wear < 1); c.endDay(1, 0); check('the ice keeps overnight', !c.has('ice') && c.has('line')); c.nextDay(); c.stamps[c.day] = 7; check('the stamp does nothing', c.gear().spirit === 40);
    for (const q of FM.SHOP) check(`${q.id} costs more than a day can earn`, q.price <= 100, q.price);
  },
  'morning exercises'() {
    const run = (press, r = rng(3)) => { const ex = new FM.Exercises(r); for (let n = 0; !ex.done && n < 3000; n++) ex.step(1 / 60, press(ex) || { x: 0, y: 0 }); return ex; }, dirs = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const good = run(ex => Math.abs(ex.t - ex.when(ex.k)) < .05 && dirs[ex.moves[ex.k]]); check('perfect form is not perfect', good.hits === 10, good.hits); check('nothing pressed is something', run(() => 0).hits === 0);
    check('holding one key passes', run(() => dirs.up).hits < 3); let flip = 0; check('hitting everything passes', run(() => Object.values(dirs)[flip++ >> 1 & 3]).hits < 7);
    const ex = run(ex => ex.t > ex.when(ex.k) + .2 && dirs[ex.moves[ex.k]]); check('a little late does not count', ex.hits === 10, ex.hits); check('the same move twice running', ex.moves.every((m, i) => m !== ex.moves[i - 1]));
  },
  'a shy fish'() {
    const reel = on => { const f = new FM.Fight('mola', 700, rng(2)); while (!f.over && f.t < 200) f.step(1 / 60, { x: 0, y: 0, reel: on(f), kiai: false }); return f; };
    check('he does not mind being reeled in', reel(() => true).over === 'startled'); let rest = false; const calm = reel(f => { if (f.wear > .7) rest = true; if (f.wear < .1) rest = false; return !rest; }); check('he cannot be landed', calm.over === 'alongside'); check('it is over too soon', calm.t > 15 && calm.t < 80, calm.t);
  },
  'time that does not pass'() {
    for (const kind of Object.keys(FM.SPECIES)) { const f = new FM.Fight(kind, 400, rng(4)); for (let i = 0; i < 400; i++) f.step(i % 3 ? 1 / 60 : 0, { x: 0, y: i % 40 < 20 ? 1 : -1, reel: i % 90 < 50, kiai: false }); check(`${kind} breaks on a frame of no length`, [f.load, f.line, f.rod, f.x, f.depth, f.stam].every(Number.isFinite)); }
  },
  async 'a day left half way'() {
    const g = await game(), G = g.FM.game, go = player(g); check('no title', G.mode === 'title' && G.rows[0][0] === 'THE ALOHA CUP', G.mode); check('the day never got going', until(g, G => G.mode === 'troll' && G.run.catches.length === 1, go)); const { points } = G.run, { clock } = G;
    const b = await game(kept(g)), B = b.FM.game; check('it is not offered', B.rows[0][0] === 'CONTINUE FRIDAY', B.rows.map(r => r[0]).join()); b.step(30); b.tap('Space'); b.step(5); check('it did not go on where it was', B.mode === 'troll' && B.cup.day === 0 && B.run.points === points && B.clock >= clock, `${B.mode} ${B.run?.points} ${B.clock}`);
    b.click('pause'); b.click('eject'); b.step(5); check('ejecting lost it', kept(b).now?.run.points === points);
    b.click('start'); b.step(60); b.tap('Space'); b.step(40); const off = player(b, { title: 'DAY OFF' }); check('no day off', until(b, G => G.mode === 'troll' && G.run?.catches.length === 1 && !G.cup, off)); check('a day off wiped out the cup', kept(b).now?.cup && kept(b).now.run.points === points);
    check('the day off never ended', until(b, G => G.mode === 'title', off)); check('a day off used up the cup', kept(b).now?.cup && B.rows[0][0] === 'CONTINUE FRIDAY'); check('the day off was not counted', B.card.days === 1);
  },
  async 'an evening, and the morning after'() {
    const c = weekend([12000]); c.stamps = [9]; const a = await game({ cup: copy(c) }), A = a.FM.game; check('the evening is not offered', A.rows[0][0] === 'CONTINUE FRIDAY NIGHT', A.rows[0][0]); a.step(30); a.tap('Space'); a.step(5); check('not in the harbour', A.mode === 'harbor');
    const go = player(a); check('no shop', until(a, G => G.place === 'shop', go)); check('stuck in the shop', until(a, G => G.mode === 'card', go)); check('nothing was bought', A.cup.items.length > 0 && A.cup.money < 100, A.cup.money); check('it is still Friday', A.cup.day === 1 && !A.cup.evening); const saved = kept(a); check('the memory card slept in', saved.cup.day === 1 && !saved.now);
    const b = await game(saved), B = b.FM.game; check('the morning is not offered', B.rows[0][0] === 'CONTINUE SATURDAY', B.rows[0][0]); b.step(30); b.tap('Space'); b.step(5); check('Saturday does not start', B.mode === 'card' && B.cup.day === 1 && B.cup.items.length === A.cup.items.length);
  },
  async 'losing, and trying again'() {
    const g = await game({ cup: copy(weekend([5000, 5000, 5000])) }), G = g.FM.game, go = player(g, { slow: true }); g.step(30); g.tap('Space'); g.step(5); check('nobody consoles him', until(g, G => G.place === 'talk', go)); check('no new Sunday', until(g, G => G.mode === 'card', go));
    check('the wrong day', G.cup.day === 2 && G.cup.days.length === 2 && G.cup.tries === 1 && !G.cup.evening, JSON.stringify(G.cup)); check('the card does not say so', G.title === g.FM.TITLE_AGAIN); check('Sunday counts twice', G.cup.total === 10000, G.cup.total);
  },
  async 'winning'() {
    const c = weekend([20000, 20000, 20000]), g = await game({ cup: copy(c) }), G = g.FM.game, go = player(g); g.step(30); g.tap('Space'); g.step(5); check('no ending', until(g, G => G.mode === 'ending', go)); check('it did not count', G.card.champ === 1 && kept(g).champ === 1);
    const b = await game(kept(g)), B = b.FM.game, watch = player(b, { slow: true }); b.step(30); b.tap('Space'); check('the ending is gone after a reload', until(b, G => G.mode === 'ending', watch)); check('it counts twice', B.card.champ === 1, B.card.champ); const from = b.seconds; check('the ending does not end', until(b, G => G.mode === 'title', watch)); check('the ending is too long or too short', b.seconds - from > 60 && b.seconds - from < 130, b.seconds - from);
    check('the cup is still going', !kept(b).cup && B.rows[0][0] === 'THE ALOHA CUP'); check('no shirt to wear', B.rows.some(r => r[0] === 'SHIRT OFF')); const row = B.rows.findIndex(r => r[0] === 'SHIRT OFF'); b.step(60); b.parts.screen.fire('pointerdown', { clientX: 200, clientY: 129 + row * 17 + 8 }); b.step(3); check('the shirt stays off', b.FM.shirt && kept(b).shirt && B.mode === 'title');
    check('nothing broke', !b.faults.size, [...b.faults.keys()].join('; '));
  },
  async 'by finger'() {
    const c = weekend([12000]); c.money = 45; const g = await game({ cup: copy(c) }), G = g.FM.game, tap = (x, y) => { g.parts.screen.fire('pointerdown', { clientX: x, clientY: y }); g.step(3); }; g.step(30); tap(200, 137); check('the title takes no fingers', G.mode === 'harbor', G.mode);
    g.step(60); tap(160, 120); check('a tap does not turn the page', G.shown > 0 || G.place === 'sheet'); g.step(60); tap(160, 120); g.step(90); tap(160, 120); g.step(60); check('no shop', G.place === 'shop', G.place);
    const line = FM.SHOP.findIndex(q => q.id === 'finder'); tap(200, 28 + line * 15 + 7); check('one tap buys', G.cur === line && !G.cup.items.length); g.step(20); tap(200, 28 + line * 15 + 7); check('two taps do not', G.cup.has('finder') && G.cup.money === 5, G.cup.money); tap(40, 60); check('a tap outside the list buys something', G.cup.items.length === 1 && G.place === 'shop');
  },
  async 'a memory card from the first version'() {
    const old = { best: 23178, days: 4, fish: { mahi: 41, yokozuna: 1201 }, now: { mode: 'fight', run: { points: 900, catches: [{ kind: 'mahi', lb: 30 }], lost: 1 }, clock: 12 } }, g = await game(old), G = g.FM.game; check('the day is not offered', G.rows[0][0] === 'CONTINUE DAY OFF', G.rows[0][0]); g.step(30); g.tap('Space'); g.step(5); check('it does not go on', G.mode === 'troll' && G.run.points === 900 && G.run.money === 0 && G.card.best === 23178);
    check('nothing broke', !g.faults.size, [...g.faults.keys()].join('; '));
  },
  async 'saving a print'() {
    const g = await game({ fish: { ahi: 120 } }), saved = [], { FM: F, W, parts } = g; g.click('pause'); g.click('eject'); const list = [], make = W.document.createElement; parts.prints.append = e => list.push(e); W.document.createElement = t => { const e = make(t); e.append = x => { e.first = x; }; return e; }; F.showPrints({ ahi: 121 }, {}); check('no print', list.length === 1); list[0].first.onclick(); check('it does not open', parts.print.open && /121 lb/.test(parts.about.textContent), parts.about.textContent);
    W.claude = { use: async n => ({ save: async o => { saved.push([n, o.filename]); } }) }; await F.savePrint(); check('not saved', saved.join() === 'downloads,gyotaku-ahi-121lb.png' && parts.saved.textContent === 'Saved.', saved.join()); W.claude = { use: async () => ({ save: async () => { throw new Error('no'); } }) }; await F.savePrint(); check('a refusal is not mentioned', parts.saved.textContent === 'Not saved.'); W.claude = { use: async () => null }; await F.savePrint(); check('no way to save, and no word about it', /Press and hold/.test(parts.saved.textContent));
  },
};
(async () => {
  for (const [name, f] of Object.entries(tests)) { console.log(name); try { await f(); } catch (e) { check('stopped', false, e.stack.split('\n').slice(0, 4).join('\n')); } }
  console.log(bad ? `FAILED ${bad}` : 'All good'); process.exitCode = bad ? 1 : 0;
})();
