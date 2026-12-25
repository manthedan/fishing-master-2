/* Disc 2: the rules of the ride, the cards, the song, the fishing and the count, what
   it is worth, and what the memory card makes of it. Three people see all of it, and
   the plug is pulled in every part. Run: node tests/palace.js [a word of one test] */
'use strict';
const { open, rng } = require('./stand-in'), { PEOPLE, palace, robot } = require('./players'), { dir, SAVE, copy, game, until, kept, pickFirst, LEAVE, WAYS, comeBack, check, run } = require('./desk');
const { FM } = open(dir), H = 1 / 60, BOSSES = ['komusubi', 'ozeki', 'yokozuna'], row = (G, name) => G.rows.findIndex(q => q[0] === name), flat = o => JSON.stringify(o && Object.fromEntries(Object.entries(o).sort())); // in one order, whoever wrote it
const RICH = { fish: { ahi: 120, vend: 880, mola: 700, marlin: 500, yokozuna: 1200 } }, zero = Object.fromEntries(Object.keys(FM.PURSE).map(k => [k, 0]));
// What a man has on him at the start of each part.
const POCKETS = { change: {}, ride: {}, hotel: { p1: 90, bottles: 60, lent: 1, gates: 20 }, cards: { p1: 90, bottles: 60, lent: 1, gates: 20, round: 1, cards: 1, p2: 30 }, song: { p1: 90, bottles: 60, lent: 1, gates: 20, round: 3, cards: 2, p2: 70 }, tsuri: { p1: 90, bottles: 60, lent: 1, gates: 20, round: 3, cards: 2, p2: 70, song: 80, p3: 32 }, count: { p1: 90, bottles: 60, lent: 1, gates: 20, round: 3, cards: 2, p2: 70, song: 80, p3: 32, p4: 74, sport: 60, kicks: 1, man: 219 }, home: { p1: 90, bottles: 60, lent: 1, gates: 20, round: 3, cards: 2, p2: 70, song: 80, p3: 32, p4: 88, sport: 60, kicks: 2, man: 219 } };
const FIRST = { change: 'insert', ride: 'ride', hotel: 'chapter', cards: 'meishi', song: 'film', tsuri: 'chapter', count: 'kickout', home: 'trophy' }, deep = part => ({ ...zero, ...POCKETS[part], part });

// One of the games by the rules alone, with press() from palace() in players.js. An arrow or the reel counts as pressed once.
const go = (o, press, max = 60 * 400) => {
  let was = {}, n = 0; for (; !o.done && !o.over && n < max; n++) { const i = { x: 0, y: 0, reel: false, ...press(o) }; o.step(H, { ...i, tap: i.reel && !was.reel, hit: { left: i.x < 0 && !(was.x < 0), right: i.x > 0 && !(was.x > 0), up: i.y < 0 && !(was.y < 0), down: i.y > 0 && !(was.y > 0) } }); was = i; o.events.length = 0; for (const [k, v] of Object.entries(o)) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${k} broke`); } return o;
};
const hold = on => { const f = () => ({ reel: on }); return { ride: f, cards: f, song: f, caught: f, kick: f }; }, wild = r => { const f = () => ({ x: [-1, 0, 1][r() * 3 | 0], y: [-1, 0, 1][r() * 3 | 0], reel: r() < .5 }); return { ride: f, cards: f, song: f, caught: f, kick: f }; };
const PERFECT = {
  ride(q) { const b = q.bubbles.find(b => b.s > q.s); return b ? { x: Math.max(-1, Math.min(1, (b.x - q.x) * 3)), y: Math.max(-1, Math.min(1, (q.y - b.y) * 3)) } : {}; }, cards: c => ({ reel: c.state === 'mine' && c.mine > c.his - c.win * .2 }), song: k => { const w = k.word; return { reel: !!w && k.t >= w.at && k.t <= w.end, x: w?.long && k.t > w.long ? Math.sign(Math.sin(k.t * 12)) : 0 }; },
  caught(c) { const p = c.phase; if (p.name === 'rest') return { reel: c.energy > 30 }; if (p.name === 'wind') return { x: -p.dir }; if (p.name === 'jump' && !p.pose && p.age - FM.UP.WARN >= FM.UP.APEX) return [{ y: -1 }, { x: -1 }, { x: 1 }, { y: 1 }][c.poses.length % 4]; return {}; }, kick: k => ({ reel: k.count >= 2.9 }),
};
// All of it, and what it is worth.
const visit = (me, r) => {
  const ride = go(new FM.Ride(r), me.ride), duels = BOSSES.map(who => go(new FM.Cards(who, r), me.cards)), sing = go(new FM.Karaoke(), me.song), hook = go(new FM.Caught(r), me.caught), ups = []; for (let f = 0; f < 3; f++) { const k = go(new FM.Kick(f), me.kick); if (k.done !== 'kick') break; ups.push(k.at); }
  const p1 = ride.pearls, p2 = duels.reduce((a, c) => a + c.pearls, 0), p3 = Math.round(sing.score * .4), p4 = hook.pearls + ups.reduce((a, q) => a + FM.Kick.pearls(q), 0); return { ride, duels, sing, hook, ups, p1, p2, p3, p4, sum: p1 + p2 + p3 + p4 };
};
const touch = (g, x, y) => { g.parts.screen.fire('pointerdown', { clientX: x, clientY: y }); g.step(3); g.parts.screen.fire('pointerup', {}); g.step(3); };
const middle = a => a.slice().sort((x, y) => x - y)[a.length >> 1];

const tests = {
  'nobody leaves empty-handed, and nobody leaves with more than there is'() {
    const crowd = { nobody: hold(false), 'somebody asleep on the reel': hold(true), perfect: PERFECT }; for (let s = 0; s < 40; s++) crowd[`a cat on the pad, ${s}`] = wild(rng(s));
    for (const [name, me] of Object.entries(crowd)) for (let s = 0; s < (name === 'perfect' ? 30 : 3); s++) {
      const v = visit(me, rng(s * 31 + 2)), { ride, sing, hook } = v; check(`${name}: the ride`, ride.done && ride.t > 50 && ride.t < 130 && ride.pearls >= 0 && ride.pearls <= FM.PURSE.p1 && ride.bottles <= FM.PURSE.bottles && ride.lent < 20, `${ride.t} s, ${ride.pearls} pearls, ${ride.lent} breaths`);
      v.duels.forEach(c => check(`${name}: ${c.who} is still bowing`, c.done && c.t < 60 && c.pearls >= 0, `${c.done} ${c.t}`)); check(`${name}: too much for a bow`, v.p2 <= FM.PURSE.p2, v.p2); check(`${name}: the song`, sing.done && sing.score >= 3 && sing.score <= 100, sing.score); check(`${name}: the fishing`, hook.over && hook.t > 20 && hook.t < 90 && hook.pearls >= 0 && hook.pearls <= FM.PURSE.sport, `${hook.t} ${hook.pearls}`); check(`${name}: too much for a catch`, v.p4 <= FM.PURSE.p4, v.p4);
      if (name === 'perfect') { check('a man cannot get all the ramune', ride.bottles >= 135, ride.bottles); check('he cannot bow', v.duels.every(c => c.done === 'deep' && !c.faults)); check('he cannot sing', sing.score === 100, sing.score); check('he cannot strike four poses', hook.poses.length === 4 && hook.pearls >= 80, `${hook.poses} ${hook.pearls}`); check('he cannot get up at 2.9', v.ups.join() === '2.9,2.9,2.9', v.ups.join()); }
      if (name === 'nobody') { check('doing nothing is a success', FM.palaceRank(v.sum).en === 'A GUEST' && sing.score < 10 && v.duels.every(c => c.done === 'rude') && !v.ups.length, v.sum); check('the turtle lends no air', ride.lent > 0 || ride.bottles > 40); }
    }
  },
  'it is fair'() {
    const RANK = { skilled: ['MASTER OF THE PALACE'], casual: ['ALMOST FAMILY'], novice: ['A REGULAR', 'ALMOST FAMILY'] }, got = {};
    for (const [name, who] of Object.entries(PEOPLE)) { const all = Array.from({ length: 40 }, (_, s) => { const r = rng(s * 77 + 5); return visit(palace(FM, who, r), r); }), sum = middle(all.map(v => v.sum)); got[name] = sum; console.log(`  ${name}: ${sum} pearls, ${FM.palaceRank(sum).en}. ${['p1', 'p2', 'p3', 'p4'].map(k => middle(all.map(v => v[k]))).join(' + ')}`); check(`${name} is the wrong rank`, RANK[name].includes(FM.palaceRank(sum).en), sum); check(`${name} jumps too seldom`, name === 'novice' || middle(all.map(v => v.hook.bows.length)) >= 4); }
    check('skill is not worth having', got.skilled > got.casual + 60 && got.casual > got.novice + 60, JSON.stringify(got));
  },
  'the way down'() {
    for (let s = 0; s < 60; s++) {
      const q = new FM.Ride(rng(s)); for (const b of q.bubbles) { const [wide, top] = FM.room(b.s); check(`seed ${s}: a bubble in the rock`, Math.abs(b.x) < wide && b.y < top && b.y > -2.1, `${b.s} ${b.x} ${b.y}`); }
      for (const j of q.jellies) { const [wide] = FM.room(j.s); check(`seed ${s}: no way round what stings`, Math.min(wide - j.x, wide + j.x) < 1.15 || wide * 2 > 2.3 + 1, `${j.s} ${j.x}`); for (const b of q.bubbles) if (Math.abs(b.s - j.s) < .5) check(`seed ${s}: a bubble inside something that stings`, Math.hypot(b.x - j.x, b.y - j.y) > .5, `${j.s}`); }
    }
    const rich = new FM.Ride(rng(3)); let toll = 0; while (!rich.done) { rich.step(H, PERFECT.ride(rich).x === undefined ? { x: 0, y: 0 } : { x: 0, y: 0, ...PERFECT.ride(rich) }); for (const e of rich.events.splice(0)) if (e.type === 'toll') toll++; } check('the eel takes more than one pearl, or none', toll === 1, toll); check('not everybody is met', rich.seen === FM.SIGHTS.length, rich.seen);
  },
  'the words of the song'() {
    const { words, lines, len, morae } = FM.SONG; words.forEach((w, i) => { check(`word ${i} is no word`, w.end > w.at + .3, w.end - w.at); check(`word ${i} begins before the last is over`, !i || w.at >= words[i - 1].end); }); check('not one syllable after another', morae.every((m, i) => !i || m.at >= morae[i - 1].at + morae[i - 1].len - 1e-6)); check('a line with nothing to sing', lines.every(l => l.words.length === l.jp.length && l.sung.length === l.jp.length)); check('it stops before he does', len > words[words.length - 1].end + 1); check('too long for one song', len < 75, len);
    const straight = go(new FM.Karaoke(), k => ({ reel: PERFECT.song(k).reel })); check('a flat voice is a perfect voice', straight.score >= 80 && straight.score < 90, straight.score);
  },
  'the bill comes to what he has'() {
    const r = rng(4), n = top => Math.round(r() * top); for (let i = 0; i < 3000; i++) {
      const d = Object.fromEntries(Object.entries(FM.PURSE).map(([k, top]) => [k, r() < .2 ? 0 : n(top)])), pearls = FM.purse(d), rows = FM.bill({ ...d, pearls }); check('it does not add up', rows.reduce((a, q) => a + q[1], 0) === pearls, JSON.stringify(d)); check('something has a price below nothing', rows.slice(0, -1).every(q => q[1] >= 0)); check('it does not fit the paper', rows.length <= 8 && rows.every(q => q[0].length <= 34), rows.map(q => q[0]).join()); if (pearls !== FM.purse(d)) break;
    }
    for (const [i, q] of FM.PALACE_RANKS.entries()) check(`nobody is ${q.en}`, FM.palaceRank(q.min).en === q.en && (!i || q.min > FM.PALACE_RANKS[i - 1].min));
  },
  async 'three people see all of it'() {
    for (const [name, calm] of [['skilled'], ['casual'], ['novice', true]]) {
      const slow = name === 'skilled', g = await game(RICH, { blind: 0, seed: 5, calm }), G = g.FM.game, press = robot(g, PEOPLE[name], rng(9), { slow, title: 'DISC 2' }), seen = new Set(), said = new Set(), from = g.seconds, { say } = g.FM.HUD.prototype; g.FM.HUD.prototype.say = function (n, ...a) { check(`no such caption: ${n}`, g.FM.CALLS[n]); return say.call(this, n, ...a); };
      const home = until(g, G => { seen.add(G.mode); said.add(g.parts.cue.textContent); return G.mode === 'title' && G.card.palace; }, press), min = (g.seconds - from) / 60, c = kept(g); check(`${name} never came home`, home, G.mode); check(`${name}: ${min.toFixed(1)} minutes`, slow ? min > 6 && min < 13 : min > 3 && min < 8); console.log(`  ${name}: ${min.toFixed(1)} minutes, ${c.pearls} pearls, ${c.man} pounds`);
      check(`${name} did not see it all`, ['insert', 'chapter', 'film', 'ride', 'guests', 'meishi', 'song', 'upside', 'caught', 'kickout', 'trophy', 'bill', 'box'].every(m => seen.has(m)), [...seen].join()); check(`${name}: it does not count`, c.palace === 1 && c.beard && !c.deep && c.pearls > 100 && c.man >= 204, JSON.stringify(c)); check(`${name}: no beard`, g.FM.beard && row(G, 'BEARD ON') > 0, G.rows.map(q => q[0]).join());
      check(`${name}: it is not read aloud`, said.size > 60, said.size); check(`${name}: something broke`, !g.faults.size, [...g.faults].map(q => q.join(' ')).join('; '));
    }
  },
  async 'leaving in every part, in every way'() {
    for (const [name, leave] of WAYS) {
      let a = await game(RICH, { blind: 30 }), n = 0, home = false; const been = new Set(), hands = g => robot(g, PEOPLE.casual, rng(++n), { title: g.FM.game.card.deep ? 'CONTINUE DISC 2' : 'DISC 2' }), where = G => `${G.mode}${G.mode === 'meishi' ? G.deep.round : ''}${G.mode === 'film' ? ` ${G.deep?.part} ${G.reel.n}` : ''}${G.mode === 'chapter' ? ' ' + G.deep.part : ''}${G.mode === 'kickout' && G.deep.part === 'count' ? G.deep.kicks : ''}${G.mode === 'ride' && G.ride.done || G.mode === 'meishi' && G.duel.done || G.mode === 'song' && G.scored || G.mode === 'kickout' && G.deep.part === 'home' ? ' over' : ''}`;
      for (let press = hands(a), at = '', since = 0; !home; ) {
        const G = a.FM.game; if (!until(a, G => { const now = where(G); since = now === at ? since + 1 : 0; at = now; home = G.mode === 'title' && G.card.palace > 0; return home || since > 14 && G.deep && !been.has(at); }, press, 60 * 600)) { check(`${name}: stuck in ${at}`, false); break; }
        if (home) break; been.add(at); const old = copy(G.deep), want = old.part === 'cards' && !old.round ? 'film' : FIRST[old.part], b = await comeBack(a, leave), B = b.FM.game; check(`${name}, ${at}: not where he was`, B.mode === want, `${B.mode}, and not ${want}`); check(`${name}, ${at}: something is lost, or counted twice`, flat(B.deep) === flat(old), `${flat(old)} is ${flat(B.deep)}`); check(`${name}, ${at}: the card says something else`, flat(kept(b).deep) === flat(old), flat(kept(b).deep)); check(`${name}, ${at}: it broke`, !a.faults.size, [...a.faults.keys()].join('; ')); a = b; press = hands(a); since = 0;
      }
      const c = kept(a); check(`${name}: home, and not once`, c.palace === 1 && !c.deep && c.pearls > 100, JSON.stringify(c)); console.log(`  ${name}: ${been.size} times`); if (!home) break;
    }
  },
  async 'what else is on the card'() {
    const cup = new FM.Cup(); cup.endDay(12000, 50); const run = { points: 400, money: 0, catches: [], lost: 0 }, card = { ...RICH, champ: 1, palace: 2, beard: true, pearls: 500, man: 230, weekend: { mode: 'harbor', run: { ...run, over: true, best: 0 }, clock: 17.5, cup: copy(cup) }, now: { mode: 'troll', run, clock: 9 }, deep: deep('song') };
    const g = await game(card, { blind: 0 }), G = g.FM.game, names = () => G.rows.map(q => q[0]).join(); check('not everything is offered', names() === 'CONTINUE FRIDAY NIGHT,CONTINUE DAY OFF,CONTINUE DISC 2,NEW ALOHA CUP,NEW DAY OFF,NEW DISC 2,SHIRT OFF,BEARD ON', names()); g.step(120); check('it does not fit the title', !g.faults.size, [...g.faults.keys()].join('; '));
    const pick = name => { const [y, gap] = G.spread(); g.parts.screen.fire('pointerdown', { clientX: 220, clientY: y + row(G, name) * gap + 4 }); g.step(3); g.parts.screen.fire('pointerup', {}); g.step(3); }; pick('NEW DISC 2'); check('it does not ask', G.mode === 'title' && names().includes('THROW THE OLD ONE BACK?'), `${G.mode} ${names()}`); check('the old one is gone', kept(g).deep.part === 'song'); pick('BEARD ON'); check('he cannot shave', !g.FM.beard && !kept(g).beard && names().includes('NEW DISC 2,SHIRT OFF,BEARD OFF'), names()); pick('BEARD OFF'); check('it does not grow back', g.FM.beard && kept(g).beard);
    pick('CONTINUE DISC 2'); check('a finger does not find it', G.mode === 'film' && G.deep.part === 'song', G.mode); const press = robot(g, PEOPLE.casual, rng(3), {}); check('he never came home', until(g, G => G.mode === 'title' && G.card.palace === 3, press)); const c = kept(g); check('the weekend and the day off are gone', c.weekend.cup.days[0] === 12000 && c.now.run.points === 400 && !c.deep, JSON.stringify(c)); check('a worse visit takes the place of a better one', c.pearls === 500 && c.man === 230, `${c.pearls} ${c.man}`);
    const n = await game({ ...RICH, deep: deep('home') }), N = n.FM.game; n.step(30); n.tap('ArrowUp'); check('no new disc', N.rows[N.cur][0] === 'NEW DISC 2', N.rows[N.cur][0]); n.tap('Space'); n.step(40); n.tap('Space'); n.step(3); check('the new one has something of the old one in it', N.mode === 'insert' && FM.purse(N.deep) === 0 && kept(n).deep.part === 'change', `${N.mode} ${JSON.stringify(N.deep)}`);
  },
  async 'a damaged memory card'() {
    const JUNK = [null, {}, [], '', 'vend', -1, 0, 3, 7.5, 1e99, true, { toString: null }, ['home'], 'attic'], r = rng(12), open2 = async d => { const g = await game({ ...RICH, deep: d }), G = g.FM.game; return [g, G]; };
    for (const d of [null, 7, [], 'home', { part: 'attic' }, { part: ['home'] }, { part: { toString: null } }]) { const [, G] = await open2(d); check(`${JSON.stringify(d)} is offered`, row(G, 'CONTINUE DISC 2') < 0); }
    for (const part of FM.PARTS) for (const more of [{}, { round: 3, cards: 9, kicks: 3, p1: 'a lot', man: -4 }, { round: 1e9, kicks: 1e9, p1: 1e9, p2: 1e9, p3: 1e9, p4: 1e9, bottles: 1e9, lent: 1e9, song: 1e9, man: 1e9 }]) { const [g, G] = await open2({ part, ...more }); pickFirst(g); g.step(400); for (let i = 0; i < 6; i++) { g.tap('Space'); g.step(60); } check(`${part} with ${JSON.stringify(more)} goes nowhere`, G.mode !== 'title' && G.deep && !g.faults.size, `${G.mode} ${[...g.faults.keys()].join('; ')}`); }
    for (const card of [{ now: { deep: { part: 'ride' } } }, { weekend: { deep: deep('song') } }, { now: { deep: deep('home'), run: { points: 5 } }, weekend: { deep: 1, cup: {} } }]) { const g = await game({ ...RICH, ...card }), G = g.FM.game; check(`${JSON.stringify(card)}: it does not start`, G?.mode === 'title' && row(G, 'CONTINUE DISC 2') < 0, G?.mode); }
    for (let n = 0; n < 4000; n++) { const card = { ...RICH, palace: 2, beard: true, pearls: 300, man: 240, deep: deep(FM.PARTS[n % FM.PARTS.length]) }, at = r() < .7 ? card.deep : card, keys = Object.keys(at); for (let i = 0; i < 3; i++) at[keys[r() * keys.length | 0]] = JUNK[r() * JUNK.length | 0]; const text = JSON.stringify(card); let a, b; try { a = JSON.stringify(FM.readCard(text)); b = JSON.stringify(FM.readCard(a)); } catch (e) { check(`cannot be read: ${text}`, false, e.message); break; } if (a !== b) { check(`does not hold still: ${text}`, false, `${a} and ${b}`); break; } }
  },
  async 'three requests for a disc'() {
    const g = await game(RICH, { blind: 0 }), G = g.FM.game; g.step(30); G.cur = row(G, 'DISC 2'); g.tap('Space'); g.step(60); check('it does not ask for the disc', G.mode === 'insert' && /insert/i.test(g.parts.cue.textContent), G.mode); const lines = [g.parts.cue.textContent]; for (let i = 0; i < 2; i++) { g.tap('Space'); g.step(40); lines.push(g.parts.cue.textContent); check('it takes the first answer', !G.swapAt); } check('it says the same thing again', new Set(lines).size === 3, lines.join()); touch(g, 160, 170); check('a finger on the picture is no answer', G.swapAt > 0); check('it does not go on', until(g, G => G.mode === 'chapter', () => g.step(), 400));
    const b = await game({ ...RICH, deep: deep('change') }), B = b.FM.game; pickFirst(b); b.step(60); b.click('pause'); b.click('swap'); check('a disc is changed while it is paused', !B.swapAt); b.click('pause'); b.step(5); b.click('swap'); check('the button does nothing', B.swapAt > 0);
  },
  async 'nothing moves while it is paused'() {
    for (const [part, mode] of [['ride', 'ride'], ['cards', 'meishi'], ['song', 'song'], ['tsuri', 'caught'], ['tsuri', 'kickout'], ['count', 'kickout']]) {
      const g = await game({ ...RICH, deep: deep(part) }, { blind: 4 }), G = g.FM.game; pickFirst(g); const press = robot(g, PEOPLE.casual, rng(2), {}); until(g, G => G.mode === mode && G.t > 2, press, 60 * 200); for (const k of Object.keys(g.held)) g.key(k, false); const now = () => JSON.stringify([G.t, G.ride?.s, G.duel?.t, G.sing?.t, G.hook?.t, G.kick?.t]); check(`${mode}: not there`, G.mode === mode, G.mode); g.click('pause'); const was = now(); g.step(200); check(`${mode} goes on in the break`, G.paused && now() === was, `${was} ${now()}`); g.hide(); g.click('pause'); g.step(20); check(`${mode} does not go on after it`, !G.paused && now() !== was);
    }
  },
  async 'the one that did not get away'() {
    const g = await game({ ...RICH, palace: 1, man: 231, beard: true }), { FM: F, W, parts } = g, G = F.game, list = [], make = W.document.createElement; parts.prints.append = e => list.push(e); W.document.createElement = t => { const e = make(t); e.append = x => { e.first = x; }; return e; };
    G.card.man = 232; g.click('pause'); g.click('eject'); check('he is not among the fish', list.length === Object.keys(RICH.fish).length + 1, list.length); list[list.length - 1].first.onclick(); check('nothing about him', parts.print.open && /Master, with chair, 232 lb, 1\.83 m/.test(parts.about.textContent), parts.about.textContent); parts.print.close();
    const l = await game(RICH), L = l.FM.game, all = []; l.parts.prints.append = e => all.push(e); l.parts.gl.fire('webglcontextlost', { preventDefault() {} }); L.card.man = 231; l.click('eject'); check('he sits for it in the dark', L.dark && !all.length, all.length); l.parts.gl.fire('webglcontextrestored', {}); check('the light is back, and he is not', !L.dark && all.length === Object.keys(RICH.fish).length + 1, all.length);
    const b = await game({ ...RICH, palace: 1, man: 231 }), B = b.FM.game; b.parts.gl.solid.isContextLost = () => true; check('he sits for it while the graphics are out', !b.FM.inkMan(B) || b.FM.inkMan(B) === b.FM.inkMan(B)); check('fish that nobody has caught', !(await game({ palace: 1, man: 231 })).parts.album.hidden);
  },
  async 'left alone'() {
    const g = await game({ ...RICH, deep: deep('home') }, { blind: 30 }), G = g.FM.game, modes = new Set(); pickFirst(g); check('the box never came', until(g, G => { modes.add(G.mode); return G.mode === 'box'; }, () => g.step(), 60 * 200), [...modes].join()); g.step(60 * 40); g.tap('ArrowDown'); g.step(60 * 40); check('he does not get the time he asked for', G.mode === 'box'); g.step(60 * 6); check('the box waits for ever', G.mode === 'film' && kept(g).palace === 1, G.mode); check('nobody comes home', until(g, G => G.mode === 'title', () => g.step(), 60 * 90));
    const b = await game({ ...RICH, deep: deep('home') }, { blind: 30 }), B = b.FM.game; pickFirst(b); until(b, G => G.mode === 'box', () => b.step(), 60 * 200); b.fire('blur'); b.step(60 * 60); check('it opens while he is somewhere else', B.paused && B.mode === 'box' && !kept(b).palace, B.mode);
  },
  async 'the disc comes out while he sings'() {
    const g = await game({ ...RICH, deep: deep('song') }, { blind: 4 }), G = g.FM.game, { sing, guide } = G.snd, led = [], told = []; let voice = null; pickFirst(g); G.snd.sing = (note, say, on, shake) => { voice = on && note ? note : null; return sing.call(G.snd, note, say, on, shake); }; G.snd.guide = (note, wait, len, shake) => { led.push([G.sing.t + wait, note, len, shake]); return guide.call(G.snd, note, wait, len, shake); };
    const press = robot(g, PEOPLE.skilled, rng(2), { slow: true }), ear = more => G => { const s = g.parts.cue.textContent; if (told[told.length - 1] !== s) told.push(s); return G.mode === 'song' && more(G); };
    // A break, just before the whistle that is already on its way.
    until(g, ear(G => G.sing.k > 2 && G.snd.booked?.t > G.snd.ctx.currentTime + .05), press, 60 * 60); const n = led.length; g.click('pause'); g.step(150); g.hide(); check('it whistles in the break', led.length === n && !G.snd.booked, led.length - n); g.click('pause'); const [a, b] = led.splice(n - 1); check('the whistle is lost in the break', b && Math.abs(a[0] - b[0]) < .02 && a[1] === b[1] && a[2] === b[2], JSON.stringify([a, b])); led.push(a);
    until(g, ear(G => G.sing.k > 7 && voice && !(G.snd.booked?.t > G.snd.ctx.currentTime)), press, 60 * 60); check('he has no voice', voice); g.click('pause'); g.click('eject'); g.step(5); check('he sings on in his box', G.mode === 'cover' && !voice, voice);
    const { morae, lines } = FM.SONG; check('the whistle has another tune', led.length > 20 && led.every((q, i) => Math.abs(q[0] - morae[i].at) < .02 && q[1] === morae[i].note && q[2] === morae[i].len && !!q[3] === morae[i].long), led.length); check('nobody says what is coming', lines.slice(0, 2).every(l => told.some(s => s.toLowerCase().includes(l.en.toLowerCase()))) && told.includes('Shake it.'), told.join(' / '));
  },
  async 'by finger'() {
    const g = await game({ ...RICH, deep: deep('ride') }, { blind: 4 }), G = g.FM.game; pickFirst(g); g.step(30); const x = G.ride.x, key = g.pad('ArrowRight') || g.pad('right'); check('there is no pad to steer by', key); if (key) { key.fire('pointerdown', { pointerId: 1 }); g.step(40); check('the pad does not steer', G.ride.x > x + .5, `${x} ${G.ride.x}`); key.fire('pointerup', { pointerId: 1 }); }
    const b = await game({ ...RICH, deep: deep('home') }, { blind: 4 }), B = b.FM.game, tap = (x, y) => { b.parts.screen.fire('pointerdown', { clientX: x, clientY: y }); b.step(3); b.parts.screen.fire('pointerup', {}); b.step(3); }; pickFirst(b); check('the box never came', until(b, G => G.mode === 'box', () => { b.step(20); if (B.mode !== 'box') tap(20, 20); }, 600)); b.step(60); tap(20, 60); check('a tap beside the box opens it', B.mode === 'box'); tap(160, 176 + 18 + 4); check('two rows, and a finger finds neither', B.cur === 1 || B.mode === 'film', `${B.cur} ${B.mode}`); if (B.mode === 'box') { b.step(20); tap(160, 176 + 18 + 4); } check('it stays shut', B.mode === 'film' && kept(b).palace === 1, B.mode);
  },
};
run(tests);
