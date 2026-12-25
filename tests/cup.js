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
// The memory card as it is in the harbour, after the last of those days.
const ashore = (c, catches = []) => ({ weekend: { mode: 'harbor', run: { points: 0, money: 0, catches, lost: 0, over: true, best: 0 }, clock: 17.5, cup: copy(c) } });
const pickFirst = g => { g.step(30); g.tap('Space'); g.step(5); };
// Three ways to leave in a hurry. A reload gives no warning at all.
const LEAVE = { ejecting: g => { g.click('pause'); g.click('eject'); g.step(3); }, 'looking away': g => g.hide(), 'a reload': () => {} };
// Those, and a new version of the page, which is handed the moment itself. comeBack leaves in one of these ways and goes on from there.
const WAYS = Object.entries({ ...LEAVE, 'a new version of the page': null });
const comeBack = async (a, leave) => {
  if (leave) { leave(a); const b = await game(kept(a)); pickFirst(b); return b; }
  const b = open(dir, { blind: 12, memory: a.memory }); await b.FM.boot(copy(a.FM.game.snapshot())); b.step(3); b.click('start'); b.step(5); return b;
};
const land = G => { G.enter('count'); Object.assign(G.count, { hits: [.03, .05, .1], done: 'win' }); G.land(); G.enter('photo'); }; // three good slaps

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
    const r = rng(8), kinds = Object.keys(FM.MARKET); for (let n = 0; n < 300; n++) { const d = weekend([0]); d.money = 0; let sum = 0, cents = 0; for (let i = 0; i < 6; i++) { const k = kinds[r() * 4 | 0], lb = 18 + Math.floor(r() * 90); sum += lb * FM.MARKET[k]; cents += Math.round(lb * FM.MARKET[k] * 100); } d.endDay(0, sum); if (d.money !== cents / 100) { check('money that is not in cents', false, d.money); break; } }
    const d = weekend([0]); d.money = 0; d.endDay(0, 49.999999999999986); check('fifty dollars do not buy a fifty dollar lure', d.buy(item('lure')) === 'got' && d.money === 0, d.money);
  },
  'every line of the commentary fits'() {
    for (const l of [...Object.values(FM.ANALYSIS).flat(2), ...FM.RIVALS.flatMap(q => q.say)]) check(`too long: ${l}`, l.length <= 48, l.length);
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
    b.click('pause'); b.click('eject'); b.step(5); check('ejecting lost it', kept(b).weekend?.run.points === points);
    b.click('start'); b.step(60); b.tap('Space'); b.step(40); const off = player(b, { title: 'DAY OFF' }); check('no day off', until(b, G => G.mode === 'troll' && G.run?.catches.length === 1 && !G.cup, off)); check('a day off wiped out the cup', kept(b).weekend?.run.points === points && kept(b).now?.run.catches.length === 1);
    b.click('pause'); b.click('eject'); b.step(5); b.click('start'); until(b, G => G.mode === 'title' && G.t > .5, () => b.step()); check('not both of them are offered', B.rows.map(r => r[0]).join() === 'CONTINUE FRIDAY,CONTINUE DAY OFF,NEW ALOHA CUP,NEW DAY OFF', B.rows.map(r => r[0]).join()); const back = player(b, { title: 'CONTINUE DAY OFF' }); check('the day off does not go on', until(b, G => G.mode === 'troll', back) && !B.cup && B.run.catches.length === 1);
    check('the day off never ended', until(b, G => G.mode === 'title', off)); check('a day off used up the cup', kept(b).weekend?.cup && !kept(b).now && B.rows[0][0] === 'CONTINUE FRIDAY'); check('the day off was not counted', B.card.days === 1);
  },
  async 'the last fish of the day'() {
    for (const how of ['landed', 'lost']) for (const [name, leave] of Object.entries(LEAVE)) {
      const what = `${how}, then ${name}`, a = await game(), A = a.FM.game; A.dawn(new a.FM.Cup()); A.enter('troll'); a.step(3); Object.assign(A.run, { points: 5000, money: 40.35, catches: [{ kind: 'mahi', lb: 41 }] }); A.clock = 17; A.enter('fight', { kind: 'komusubi', lb: 600 }); a.step(3);
      if (how === 'landed') land(A); else A.fight.end('snap'); a.step(20); check(`${what}: not there`, A.mode === (how === 'landed' ? 'photo' : 'lost'), A.mode); const { points } = A.run; leave(a);
      const b = await game(kept(a)), B = b.FM.game; check(`${what}: the evening is not offered`, B.rows[0][0] === 'CONTINUE FRIDAY NIGHT', B.rows[0][0]); pickFirst(b); check(`${what}: the points are not shown`, B.mode === 'pau' && B.run.points === points, B.mode); check(`${what}: the day does not count once`, B.card.days === 1 && B.card.best === points && B.cup.days.join() === `${points}` && B.cup.money === 40.35, JSON.stringify([B.card.days, B.card.best, B.cup]));
      const go = player(b); check(`${what}: no print in the harbour`, until(b, G => G.mode === 'harbor', go) && B.place === 'print', B.place); check(`${what}: it is never Saturday`, until(b, G => G.mode === 'card', go) && B.cup.day === 1 && B.card.days === 1);
    }
    const off = await game(), O = off.FM.game; O.dawn(null); O.enter('troll'); off.step(3); O.run.points = 700; O.enter('fight', { kind: 'yokozuna', lb: 1100 }); O.fight.end('snap'); off.step(20); check('a day off that is over counts, and is not offered again', O.card.days === 1 && kept(off).best === 700 && !kept(off).now);
  },
  async 'any other fish'() {
    for (const how of ['landed', 'lost']) for (const [name, leave] of Object.entries(LEAVE)) {
      const what = `${how}, then ${name}`, a = await game(), A = a.FM.game; A.dawn(new a.FM.Cup()); A.enter('troll'); a.step(3); A.clock = 10; A.enter('fight', { kind: 'ahi', lb: 120 }); a.step(3); if (how === 'landed') land(A); else A.fight.end('hook'); a.step(20); leave(a);
      const b = await game(kept(a)), B = b.FM.game; pickFirst(b); const { catches, lost } = B.run; check(`${what}: forgotten`, B.mode === 'troll' && catches.length + lost === 1 && (how === 'lost') === !B.run.points, `${B.mode} ${JSON.stringify(B.run)}`); check(`${what}: he took no time`, B.clock >= 10 + b.FM.PER_FISH && B.clock < 11.2, B.clock);
    }
  },
  async 'between the third beat and the photograph'() {
    const slaps = g => { const G = g.FM.game; G.enter('count'); const c = G.count; for (let k = 0; k < 3; k++) { while (c.t + 1 / 60 < c.when(k)) g.step(); g.tap('Space'); } return c; };
    for (const [name, leave] of WAYS) for (const [kind, lb, hour] of [['ahi', 120, 10], ['komusubi', 600, 17]]) {
      const what = `${kind}, then ${name}`, a = await game(), A = a.FM.game; A.dawn(new a.FM.Cup()); A.enter('troll'); a.step(3); A.clock = hour; A.enter('fight', { kind, lb }); const c = slaps(a); a.step(60);
      check(`${what}: he is not landed`, A.mode === 'count' && c.done === 'win', `${A.mode} ${c.done}`); const b = await comeBack(a, leave), B = b.FM.game, boss = hour === 17; check(`${what}: the game said that he won, and forgot it`, B.run.catches.length === 1 && B.run.points > 0 && B.card.fish[kind] === lb && B.mode === (boss ? 'pau' : 'troll') && B.card.days === +boss, `${B.mode} ${JSON.stringify(B.run)}`); check(`${what}: he took no time`, boss || B.clock >= hour + b.FM.PER_FISH && B.clock < hour + 1.2, B.clock);
    }
    const g = await game(), G = g.FM.game; G.dawn(new g.FM.Cup()); G.enter('troll'); g.step(3); G.enter('fight', { kind: 'ahi', lb: 120 }); G.enter('count'); g.step(20); const b = await comeBack(g, null); check('he is landed before the count', b.FM.game.mode === 'troll' && !b.FM.game.run.catches.length);
    for (const again of [false, true]) { if (again) { g.click('pause'); g.click('eject'); g.click('start'); g.step(5); G.dawn(new g.FM.Cup()); G.enter('troll'); g.step(3); } G.enter('fight', { kind: 'ahi', lb: 120 }); slaps(g); check('he wins before the time', !/win/i.test(g.parts.cue.textContent), g.parts.cue.textContent); g.step(60); check(`${again ? 'after an eject, the next' : 'a'} win goes by without a word`, /win/i.test(g.parts.cue.textContent), g.parts.cue.textContent); }
  },
  async 'a stamp for the exercises'() {
    const arrows = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
    for (const [name, leave] of WAYS) {
      const a = await game(), A = a.FM.game; A.dawn(new a.FM.Cup()); A.enter('taiso'); const { ex } = A; for (let k = 0; k < 10; k++) { while (ex.t + 1 / 60 < ex.when(k)) a.step(); a.tap(arrows[ex.moves[k]]); if (k === 4 && !leave) { const h = await comeBack(a, null); check('half of the exercises are as good as all of them', h.FM.game.mode === 'card' && !h.FM.game.cup.stamps.length, h.FM.game.mode); } } until(a, G => G.inked, () => a.step(), 300); check('no stamp', A.mode === 'taiso' && A.cup.stamps.join() === '10', A.cup.stamps.join());
      const B = (await comeBack(a, leave)).FM.game; check(`${name}: he has to do them again`, B.mode === 'troll' && B.cup.stamps.join() === '10' && B.gear().spirit === 40, `${B.mode} ${B.cup.stamps}`);
    }
    const c = weekend([5000, 5000, 5000]); c.stamps = [10, 9, 8]; c.again(); check('the stamp of a Sunday that never was', c.stamps.join() === '10,9', c.stamps.join()); const g = await game({ weekend: { mode: 'card', run: {}, clock: 7, cup: copy(c) } }); pickFirst(g); check('no exercises on the new Sunday', g.FM.game.mode === 'card', g.FM.game.mode);
  },
  async 'a reload at sea, with no warning'() {
    const a = await game(), A = a.FM.game; A.dawn(new a.FM.Cup()); A.enter('troll'); check('it is never half past nine', until(a, G => G.clock > 9.5, () => { A.troll.schools.length = 0; a.step(); }, 60 * 40) && A.mode === 'troll'); const B = (await comeBack(a, LEAVE['a reload'])).FM.game; check('it is seven in the morning again', B.mode === 'troll' && B.clock >= 9 && B.clock <= 9.6, B.clock);
  },
  async 'half way to bed'() {
    for (const [name, leave] of WAYS) { const a = await game(ashore(weekend([12000]))), A = a.FM.game; pickFirst(a); A.shop(); a.step(30); a.tap('ArrowUp'); a.tap('Space'); check('he does not go to bed', A.place === 'sleep', A.place); const b = await comeBack(a, leave), B = b.FM.game; check(`${name}: he is up again`, B.mode === 'harbor' && B.place === 'sleep', `${B.mode} ${B.place}`); b.step(60 * 5); check(`${name}: he never wakes up`, B.mode === 'card' && B.cup.day === 1, B.mode); }
  },
  async 'half way through the shopping'() {
    for (const [name, leave] of WAYS) {
      const c = weekend([12000]), a = await game(ashore(c, [{ kind: 'ahi', lb: 120 }])), A = a.FM.game; pickFirst(a); check('no print first', A.place === 'print', A.place); A.shop(); a.step(30); A.cur = FM.SHOP.findIndex(q => q.id === 'finder'); a.tap('Space'); a.step(10); check('he cannot buy it', A.cup.has('finder') && A.cup.money === 60, A.cup.money); const B = (await comeBack(a, leave)).FM.game;
      check(`${name}: not in the shop`, B.mode === 'harbor' && B.place === 'shop', `${B.mode} ${B.place}`); check(`${name}: the money is back and the finder is gone`, B.cup.has('finder') && B.cup.money === 60, B.cup.money);
    }
  },
  async 'a damaged memory card'() {
    const cards = ['', '{', 'null', '7', '[]', '{"fish":null}', '{"fish":[41]}', '{"fish":{"mahi":"big","whale":9,"ahi":-3,"ono":1e99,"ulua":55},"when":{"ulua":"yesterday"},"seen":3}', '{"best":"a lot","days":-4,"champ":"yes","shirt":7}', '{"cup":{"day":9}}', '{"now":5}', '{"now":{"run":5}}', '{"now":{"mode":"attic","run":{"points":null,"catches":7,"lost":"two"},"clock":"noon"}}',
      '{"weekend":{"run":{},"cup":{"day":9}}}', '{"weekend":{"run":{"points":1},"cup":null}}', '{"weekend":{"run":{},"cup":{}}}', '{"weekend":{"mode":"harbor","place":"attic","run":{"catches":[null,{"kind":"whale","lb":4},{"kind":"ono","lb":60}]},"cup":{"day":1,"evening":true,"money":"lots","items":["yacht","shirt","finder"],"stamps":7,"days":null}}}', '{"weekend":{"mode":"ending","run":{"over":false},"cup":{"day":2,"evening":false,"days":[1,2,3,4,5,6]}}}',
      '{"now":{"run":{},"mode":{"toString":null}}}', '{"now":{"mode":"troll","run":{"catches":[{"kind":{"toString":null},"lb":2},{"kind":"toString","lb":2}]}}}', '{"weekend":{"mode":"harbor","place":"shop","run":{"catches":[{"kind":["vend"],"lb":880}]},"cup":{"day":0,"evening":true,"stamps":[9,9,9]}}}'];
    for (const text of cards) {
      const g = open(dir, { blind: 2, memory: { [SAVE]: text } }), broken = []; g.W.console = { error: e => broken.push(e.message) }; await g.FM.boot({}); const G = g.FM.game; if (!G) { check(`${text} stops the game`, false, broken.join()); continue; }
      g.step(3); g.click('turn'); g.step(3); g.click('start'); g.step(60); g.tap('Space'); g.step(30); if (G.mode === 'film') { g.tap('Space'); g.step(30); } check(`${text}: no title`, G.mode === 'title', G.mode); const first = G.rows[0][0]; g.tap('Space'); g.step(400); check(`${text}: ${first} goes nowhere`, G.mode !== 'title' && !broken.length); check(`${text}: something broke`, !g.faults.size, [...g.faults.keys()].join('; ')); G.eject(); g.step(3); check(`${text}: the card is not mended`, !!JSON.parse(g.memory[SAVE]).fish);
    }
    const { fish, best, champ } = FM.readCard(cards[7]); check('a good fish is thrown out with the bad', JSON.stringify(fish) === '{"ono":9999,"ulua":55}' && best === 0 && champ === 0, JSON.stringify(fish)); const { weekend: w } = FM.readCard(cards[16]); check('a good evening is thrown out with the bad', w.cup.items.join() === 'finder' && w.cup.days.join() === '0,0' && w.run.catches.length === 1 && w.run.over && w.run.best === 0, JSON.stringify(w));
  },
  async 'a memory card with toothmarks'() { // bites taken out of a good card, anywhere, a few at a time
    const r = rng(21), JUNK = [null, {}, [], '', 'vend', -1, 0, 3, 7.5, 1e99, true, false, { toString: null }, ['vend'], [null], { kind: ['vend'], lb: 5 }], c = weekend([12000, 9000]); Object.assign(c, { stamps: [10, 8], items: ['finder', 'line'], machine: true });
    const run = { points: 900, money: 12.5, catches: [{ kind: 'mahi', lb: 30 }, { kind: 'vend', lb: 880 }], lost: 1, over: false, told: true, found: true, till: 12, coffee: 2 }, good = { best: 12000, days: 3, champ: 1, shirt: true, film: 1, fish: { mahi: 41, vend: 880 }, when: { mahi: FM.DAYS[0].kanji }, seen: { mahi: 1 }, now: { mode: 'troll', run, clock: 12 }, weekend: { mode: 'harbor', place: 'shop', run: { ...run, over: true, best: 4 }, clock: 17.5, cup: copy(c) } };
    const bitten = () => { const card = copy(good); for (let n = 1 + r() * 3 | 0; n--;) { const at = [], walk = v => { if (v && typeof v === 'object') for (const k of Object.keys(v)) { at.push([v, k]); walk(v[k]); } }; walk(card); const [v, k] = at[r() * at.length | 0]; v[k] = copy(JUNK[r() * JUNK.length | 0]); } return JSON.stringify(card); };
    for (let n = 0; n < 5000; n++) { const text = bitten(); let a, b; try { a = JSON.stringify(FM.readCard(text)); b = JSON.stringify(FM.readCard(a)); } catch (e) { check(`cannot be read: ${text}`, false, e.message); break; } if (a !== b) { check(`does not hold still: ${text}`, false, `${a} and ${b}`); break; } }
    for (let n = 0; n < 25; n++) {
      const text = bitten(), g = open(dir, { blind: 2, memory: { [SAVE]: text } }), broken = []; g.W.console = { error: e => broken.push(e.message) }; await g.FM.boot({}); const G = g.FM.game; if (!G) { check(`${text} stops the game`, false, broken.join()); break; }
      try { g.step(2); g.click('start'); until(g, G => G.mode === 'title' && G.t > .5, () => { if (G.mode === 'film') g.tap('Space'); g.step(); }, 900); g.tap('Space'); g.step(200); if (G.mode === 'harbor') for (const p of ['print', 'sheet', 'shop', 'sleep']) { if (p !== 'print' || G.print) G.goTo(p); if (p === 'shop') G.shop(); g.step(40); } } catch (e) { check(`${text} breaks it`, false, e.stack.split('\n').slice(0, 3).join('\n')); break; } check(`${text}: something broke`, G.mode !== 'title' && !g.faults.size, `${G.mode} ${[...g.faults.keys()].join('; ')}`);
    }
  },
  async 'a card in good order is read as it was written'() {
    const g = await game(), G = g.FM.game, go = player(g), same = o => JSON.stringify(o, Object.keys(o).sort()), seen = new Set(); let n = 0; const ok = until(g, G => { const at = G.mode + (G.mode === 'harbor' ? G.place : ''); if (!seen.has(at)) { seen.add(at); G.keep(); const a = kept(g), b = copy(g.FM.readCard(JSON.stringify(a))); for (const k of ['now', 'weekend']) if (a[k]) { n++; for (const q of ['run', 'cup']) { const x = a[k][q], y = b[k]?.[q]; if (x) for (const f of Object.keys(x)) check(`${at}: ${k}.${q}.${f} changed`, JSON.stringify(x[f]) === JSON.stringify(y?.[f]) || f === 'over' && !!x[f] === y?.[f], `${JSON.stringify(x[f])} to ${JSON.stringify(y?.[f])}`); } } } return G.mode === 'card' && G.cup?.day === 1; }, go); check('Friday never ended', ok && n > 8, n);
  },
  async 'nothing moves while it is paused'() {
    const g = await game({}, { blind: 0 }), G = g.FM.game, w = G.world; G.opening(); until(g, G => G.reel.n === 3 && G.t > 1.2, () => g.step()); let n = w.drops.length; g.tap('KeyP'); g.step(400); check('the marlin in the film goes on splashing', n > 0 && w.drops.length <= n + 6, `${n} to ${w.drops.length}`); g.tap('KeyP'); g.step(200);
    G.dawn(new g.FM.Cup({ day: 1, days: [9000] })); G.enter('troll'); G.troll.spawn(0, 'vend'); g.step(120); g.tap('KeyP'); n = w.drops.length; g.step(1200); check('the machine goes on bubbling', w.drops.length === n, `${n} to ${w.drops.length}`); g.tap('KeyP'); let up = 0; for (let i = 0; i < 300; i++) { g.step(); up = Math.max(up, w.drops.length); } check('it has stopped bubbling for good', up > 0);
  },
  async 'turning the case over in the dark'() {
    const g = open(dir); await g.FM.boot({}); g.step(3); let taken = 0; const { takeStills } = g.FM; g.FM.takeStills = G => { taken++; return takeStills(G); }; g.parts.gl.fire('webglcontextlost'); g.step(3); g.click('turn'); g.step(3); check('it took pictures of nothing', taken === 0); g.parts.gl.fire('webglcontextrestored'); g.step(3); check('the pictures never came', taken === 1 && g.parts.still0.width === 320, `${taken} ${g.parts.still0.width}`); g.click('turn'); g.click('turn'); g.step(3); check('it takes them every time', taken === 1);
    const b = open(dir); await b.FM.boot({}); b.step(3); b.parts.gl.fire('webglcontextlost'); b.parts.gl.fire('webglcontextrestored'); b.step(3); check('pictures nobody asked for', b.parts.still0?.width !== 320); b.click('turn'); check('no pictures', b.parts.still0.width === 320);
    const c = open(dir); await c.FM.boot({}); c.step(3); let out = false, shots = 0; c.parts.gl.solid.isContextLost = () => out; const { drawScene } = c.FM; c.FM.drawScene = (...q) => { if (++shots === 2) out = true; return drawScene(...q); }; c.click('turn'); check('it hangs up pictures of nothing', shots === 4 && c.parts.still0?.width !== 320); c.parts.gl.fire('webglcontextlost'); c.step(3); out = false; c.parts.gl.fire('webglcontextrestored'); c.step(3); check('the pictures it missed never came', shots === 8 && c.parts.still0.width === 320, shots);
  },
  async 'the exercises, read aloud'() {
    const g = await game(), G = g.FM.game; G.dawn(new g.FM.Cup()); G.enter('taiso'); const said = []; let was = ''; const first = g.parts.cue.textContent; until(g, G => G.over, () => { g.step(); const c = g.parts.cue.textContent; if (c !== was) { was = c; said.push([c, G.ex.t]); } }); const calls = said.filter(q => ['up', 'down', 'left', 'right'].includes(q[0]));
    check('it does not say how it works', /one beat early/.test(first), first); check('not every move is called', calls.map(q => q[0]).join() === G.ex.moves.join(), calls.map(q => q[0]).join()); calls.forEach(([c, t], k) => check(`${c}, move ${k + 1}, is not called one beat early`, Math.abs(G.ex.when(k) - G.ex.iv - t) < .05, G.ex.when(k) - t));
  },
  async 'time to read the ranking sheet'() {
    const g = await game(ashore(weekend([12000])), { blind: 0 }), G = g.FM.game; pickFirst(g); const read = new Map(); until(g, G => G.shown === 6 && G.since > 14, () => { g.step(); const n = G.hud.note; if (n) read.set(n.str, n.t); }, 1200); check('not everybody is introduced', read.size === 6, read.size); for (const [str, t] of read) check(`gone before it can be read: ${str}`, t > str.length / 42 + .5, t);
  },
  async 'an evening, and the morning after'() {
    const c = weekend([12000]); c.stamps = [9]; const a = await game(ashore(c)), A = a.FM.game; check('the evening is not offered', A.rows[0][0] === 'CONTINUE FRIDAY NIGHT', A.rows[0][0]); a.step(30); a.tap('Space'); a.step(5); check('not in the harbour', A.mode === 'harbor');
    const go = player(a); check('no shop', until(a, G => G.place === 'shop', go)); check('stuck in the shop', until(a, G => G.mode === 'card', go)); check('nothing was bought', A.cup.items.length > 0 && A.cup.money < 100, A.cup.money); check('it is still Friday', A.cup.day === 1 && !A.cup.evening); const saved = kept(a); check('the memory card slept in', saved.weekend.cup.day === 1 && !saved.now);
    const b = await game(saved), B = b.FM.game; check('the morning is not offered', B.rows[0][0] === 'CONTINUE SATURDAY', B.rows[0][0]); b.step(30); b.tap('Space'); b.step(5); check('Saturday does not start', B.mode === 'card' && B.cup.day === 1 && B.cup.items.length === A.cup.items.length);
  },
  async 'losing, and trying again'() {
    const g = await game(ashore(weekend([5000, 5000, 5000]))), G = g.FM.game, go = player(g, { slow: true }); g.step(30); g.tap('Space'); g.step(5); check('nobody consoles him', until(g, G => G.place === 'talk', go)); check('no new Sunday', until(g, G => G.mode === 'card', go));
    check('the wrong day', G.cup.day === 2 && G.cup.days.length === 2 && G.cup.tries === 1 && !G.cup.evening, JSON.stringify(G.cup)); check('the card does not say so', G.title === g.FM.TITLE_AGAIN); check('Sunday counts twice', G.cup.total === 10000, G.cup.total);
  },
  async 'a new cup in place of an old one'() {
    const g = await game(ashore(weekend([12000]))), G = g.FM.game, row = () => G.rows[1][0]; g.step(30); g.tap('ArrowDown'); check('the second row is not a new cup', G.cur === 1 && row() === 'NEW ALOHA CUP', row());
    g.tap('Space'); g.step(3); check('it does not ask', G.mode === 'title' && row() === 'THROW THE OLD ONE BACK?', `${G.mode} ${row()}`); g.tap('Space'); check('a double tap is an answer', G.mode === 'title'); g.step(30); g.tap('ArrowUp'); check('looking away does not take it back', row() === 'NEW ALOHA CUP', row()); check('the old cup is gone', kept(g).weekend.cup.days[0] === 12000);
    g.tap('ArrowDown'); g.tap('Space'); g.step(30); g.tap('Space'); g.step(3); check('no new cup', G.mode === 'card' && G.cup.day === 0 && !G.cup.days.length, G.mode); const b = await game(), B = b.FM.game; b.step(30); b.tap('Space'); b.step(3); check('it asks when there is nothing to lose', B.mode === 'card', B.mode);
    const off = await game({ ...ashore(weekend([12000])), now: { mode: 'troll', run: { points: 400 }, clock: 9 } }), O = off.FM.game, last = () => O.rows[O.rows.length - 1][0]; off.step(30); off.tap('ArrowUp'); check('no new day off', last() === 'NEW DAY OFF' && O.cur === O.rows.length - 1, last()); off.tap('Space'); check('a day off is thrown back without a word', O.mode === 'title' && last() === 'THROW THE OLD ONE BACK?' && O.rows[2][0] === 'NEW ALOHA CUP', O.rows.map(r => r[0]).join()); off.step(30); off.tap('Space'); off.step(3); check('no new day off', O.mode === 'card' && !O.cup && O.run.points === 0 && kept(off).weekend.cup.days[0] === 12000);
  },
  async 'winning'() {
    const c = weekend([20000, 20000, 20000]), g = await game(ashore(c)), G = g.FM.game, go = player(g); g.step(30); g.tap('Space'); g.step(5); check('no ending', until(g, G => G.mode === 'ending', go)); check('it did not count', G.card.champ === 1 && kept(g).champ === 1);
    const b = await game(kept(g)), B = b.FM.game, watch = player(b, { slow: true }); b.step(30); b.tap('Space'); check('the ending is gone after a reload', until(b, G => G.mode === 'ending', watch)); check('it counts twice', B.card.champ === 1, B.card.champ); const from = b.seconds; check('the ending does not end', until(b, G => G.mode === 'title', watch)); check('the ending is too long or too short', b.seconds - from > 60 && b.seconds - from < 130, b.seconds - from);
    check('the cup is still going', !kept(b).weekend && B.rows[0][0] === 'THE ALOHA CUP'); check('no shirt to wear', B.rows.some(r => r[0] === 'SHIRT OFF')); const row = B.rows.findIndex(r => r[0] === 'SHIRT OFF'); b.step(60); b.parts.screen.fire('pointerdown', { clientX: 200, clientY: 129 + row * 17 + 8 }); b.step(3); check('the shirt stays off', b.FM.shirt && kept(b).shirt && B.mode === 'title');
    check('nothing broke', !b.faults.size, [...b.faults.keys()].join('; '));
  },
  async 'by finger'() {
    const c = weekend([12000]); c.money = 45; const g = await game(ashore(c)), G = g.FM.game, tap = (x, y) => { g.parts.screen.fire('pointerdown', { clientX: x, clientY: y }); g.step(3); }; g.step(30); tap(200, 137); check('the title takes no fingers', G.mode === 'harbor', G.mode);
    g.step(50); check('the sheet is in a hurry', G.place === 'sheet' && G.shown < 2, G.shown); tap(160, 120); g.step(8); check('a tap does not show the rest of the sheet', G.shown === 6, G.shown); g.step(60); tap(160, 120); g.step(60); check('no shop', G.place === 'shop', G.place);
    const line = FM.SHOP.findIndex(q => q.id === 'finder'); tap(200, 28 + line * 15 + 7); check('one tap buys', G.cur === line && !G.cup.items.length); g.step(20); tap(200, 28 + line * 15 + 7); check('two taps do not', G.cup.has('finder') && G.cup.money === 5, G.cup.money); tap(40, 60); check('a tap outside the list buys something', G.cup.items.length === 1 && G.place === 'shop');
  },
  async 'a memory card from the first version'() {
    const old = { best: 23178, days: 4, fish: { mahi: 41, yokozuna: 1201 }, now: { mode: 'fight', run: { points: 900, catches: [{ kind: 'mahi', lb: 30 }], lost: 1 }, clock: 12 } }, g = await game(old), G = g.FM.game; check('the day is not offered', G.rows[0][0] === 'CONTINUE DAY OFF', G.rows[0][0]); g.step(30); g.tap('Space'); g.step(5); check('it does not go on', G.mode === 'troll' && G.run.points === 900 && G.run.money === 0 && G.card.best === 23178);
    check('nothing broke', !g.faults.size, [...g.faults.keys()].join('; '));
  },
  async 'saving a print'() {
    const g = await game({ fish: { ahi: 120 } }), saved = [], { FM: F, W, parts } = g; g.click('pause'); g.click('eject'); const list = [], make = W.document.createElement; parts.prints.append = e => list.push(e); W.document.createElement = t => { const e = make(t); e.append = x => { e.first = x; }; return e; }; F.showPrints({ ahi: 121 }, {}); check('no print', list.length === 1); list[0].first.onclick(); check('it does not open', parts.print.open && /121 lb/.test(parts.about.textContent), parts.about.textContent);
    W.claude = { use: async n => ({ save: async o => { saved.push([n, o.filename]); } }) }; await F.savePrint(); check('not saved', saved.join() === 'downloads,gyotaku-ahi-121lb.png' && parts.saved.textContent === 'Saved.', saved.join()); parts.print.close(); list[0].first.onclick(); check('the next print is saved already', parts.saved.textContent === '', parts.saved.textContent); let done; W.claude = { use: async () => ({ save: () => new Promise(r => { done = r; }) }) }; const slow = F.savePrint(); while (!done) await null; list[0].first.onclick(); done(); await slow; check('news of the last print on the next one', parts.saved.textContent === '', parts.saved.textContent); W.claude = { use: async () => ({ save: async () => { throw new Error('no'); } }) }; await F.savePrint(); check('a refusal is not mentioned', parts.saved.textContent === 'Not saved.'); W.claude = { use: async () => null }; await F.savePrint(); check('no way to save, and no word about it', /Press and hold/.test(parts.saved.textContent));
  },
};
(async () => {
  for (const [name, f] of Object.entries(tests)) { console.log(name); try { await f(); } catch (e) { check('stopped', false, e.stack.split('\n').slice(0, 4).join('\n')); } }
  console.log(bad ? `FAILED ${bad}` : 'All good'); process.exitCode = bad ? 1 : 0;
})();
