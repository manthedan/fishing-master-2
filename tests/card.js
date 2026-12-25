/* The memory card when the game is open on two pages, when one of them is from before
   there was a Disc 2, and when something has been chewing on it.
   Run: node tests/card.js [a word of one test] */
'use strict';
const { open, rng } = require('./stand-in'), { PEOPLE, robot } = require('./players'), { dir, SAVE, copy, game, until, kept, pickFirst, check, run } = require('./desk');
const { FM } = open(dir), COPY = SAVE + '-copy', RICH = { fish: { ahi: 120, vend: 880, mola: 700, marlin: 500, yokozuna: 1200 } }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), row = (G, name) => G.rows.findIndex(q => q[0] === name), names = G => G.rows.map(q => q[0]).join();
const deep = (part, more) => ({ part, p1: 90, bottles: 60, lent: 1, gates: 20, round: 3, cards: 2, p2: 70, song: 80, p3: 32, p4: 60, sport: 60, kicks: 0, man: 219, ...more }), day = (points, clock = 9, more) => ({ mode: 'troll', run: { points, money: 0, catches: [], lost: 0, ...more }, clock });
const pick = (g, name) => { const G = g.FM.game; check(`there is no ${name}`, row(G, name) >= 0, names(G)); g.step(30); G.cur = row(G, name); g.tap('Space'); g.step(5); };

// A browser that keeps a process for each page: what a page writes it sees at once, and the others see it a little later.
const table = (first = {}) => {
  const truth = { ...first }, seats = [];
  const sit = () => {
    const view = { ...truth }, late = new Set(), seat = { view, ear() {}, late, memory: new Proxy(view, { set(o, k, v) { o[k] = truth[k] = v; for (const s of seats) if (s !== seat) s.late.add(k); return true; } }) };
    seat.hear = () => { const keys = [...late]; late.clear(); for (const k of keys) view[k] = truth[k]; for (const k of keys) seat.ear(k); return keys.length; }; seats.push(seat); return seat;
  };
  // Until everybody has heard everything. Two pages that keep answering each other never get there.
  const settle = () => { for (let n = 0; n < 60; n++) if (!seats.filter(s => s.hear()).length) return true; return false; };
  const rise = s => seats.splice(seats.indexOf(s), 1), chew = text => { truth[SAVE] = text; for (const s of seats) s.late.add(SAVE); };
  const page = async card => { if (card) truth[SAVE] = JSON.stringify({ film: 1, ...card }); const s = sit(), g = await game({}, { memory: s.memory }); s.ear = () => g.fire('storage'); return Object.assign(g, { seat: s }); };
  return { truth, seats, sit, settle, rise, chew, page };
};

const tests = {
  'four thousand things to write down, on two pages at once'() {
    const r = rng(8), n = top => 1 + Math.floor(r() * top), T = table(), want = { days: 0, champ: 0, palace: 0, best: 0, pearls: 0, man: 0 }, fish = {}, over = new Set(), KIND = { d: 'days', c: 'champ', p: 'palace' }; let id = 0, ends = 0;
    const sit = () => { const s = T.sit(), { FM: F } = open(dir, { memory: s.memory }), card = F.openCard(); return Object.assign(s, { F, card, ear: () => { if (F.lookAgain(card)) F.writeCard(card); } }); }, two = [sit(), sit()];
    const begin = { now: () => day(0, 7, { id: ++id }), weekend: () => ({ ...day(0, 7), cup: { ...copy(new FM.Cup()), id: ++id } }), deep: () => ({ ...deep('ride'), id: ++id }) };
    const agree = k => {
      if (!T.settle()) return check(`after ${k} things they never stop writing`, false); const truth = FM.readCard(T.truth[SAVE]), bare = c => ({ ...FM.readCard(JSON.stringify(c)), over: 0 });
      for (const [i, s] of two.entries()) if (!same(bare(s.card), { ...truth, over: 0 })) return check(`after ${k} things page ${i} and the card do not agree`, false, `${JSON.stringify(bare(s.card))} and ${JSON.stringify(truth)}`);
      for (const q in want) if (truth[q] !== want[q]) return check(`after ${k} things: ${q}`, false, `${truth[q]}, and not ${want[q]}`); for (const q in fish) if (truth.fish[q] !== fish[q]) return check(`after ${k} things: ${q}`, false, `${truth.fish[q]}, and not ${fish[q]}`);
      const { now, weekend, deep: d } = truth; if (now && over.has(now.run.id + 'd') || weekend && over.has(weekend.cup.id + 'w') || d && over.has(d.id + 'p')) return check(`after ${k} things something that is over is offered again`, false, JSON.stringify(truth)); return true;
    };
    for (let k = 0; k < 4000; k++) {
      const { F, card } = two[r() * 2 | 0], slot = ['now', 'weekend', 'deep'][r() * 3 | 0], g = card[slot] && copy(card[slot]), top = (o, q, v) => { o[q] = Math.max(o[q] || 0, v); }, end = (what, kind) => { if (KIND[kind] && !over.has(what + kind)) want[KIND[kind]]++; over.add(what + kind); F.finish(card, what, kind); ends++; };
      [() => F.put(card, slot, begin[slot]()), () => { if (!g) return; if (g.part) g.part = FM.PARTS[Math.min(7, FM.PARTS.indexOf(g.part) + 1)]; else g.clock = Math.min(17, g.clock + r()); F.put(card, slot, g); }, () => { if (g) slot === 'now' ? end(g.run.id, 'd') : slot === 'deep' ? end(g.id, 'p') : r() < .6 ? end(`${g.cup.id}.${n(3)}.0`, 'd') : (end(g.cup.id, 'c'), end(g.cup.id, 'w')); },
        () => { const q = n(20000); top(card, 'best', q); top(want, 'best', q); }, () => { const q = n(500), m = 200 + n(40); top(card, 'pearls', q); top(want, 'pearls', q); top(card, 'man', m); top(want, 'man', m); }, () => { const q = ['ahi', 'mahi', 'ono', 'marlin'][r() * 4 | 0], lb = n(900); top(card.fish, q, lb); top(fish, q, lb); }, () => { card.shirt = !card.shirt; }][r() * 7 | 0]();
      F.writeCard(card); if (r() < .4) two[r() * 2 | 0].hear(); if (r() < .05 && !agree(k)) return;
      if (r() < .01) { if (!agree(k)) return; const i = r() * 2 | 0; T.rise(two[i]); two[i] = sit(); } // one of them is closed, and opened again
      if (r() < .01) { if (!agree(k)) return; T.chew(['vend', '{', '[]', 'null', '{"deep":{"part":"attic"}}', '{"now":7,"weekend":"x","days":"many","fish":[],"over":{"a":1}}', '{"over":[1,null,"x"]}'][r() * 7 | 0]); if (!agree(k)) return; }
      if (r() < .01) { if (!agree(k)) return; T.chew(''); T.settle(); F.writeCard(card); if (!agree(k)) return; } // somebody has thrown it away
    }
    agree(4000); check('nothing was ever finished', ends > 300, ends);
  },
  async 'two people finish a day at the same moment'() {
    const T = table(), a = await T.page(RICH), b = await T.page(), A = a.FM.game, B = b.FM.game; for (const [g, points] of [[a, 500], [b, 1000]]) { const G = g.FM.game; G.dawn(null); G.enter('troll'); g.step(3); G.run.points = points; }
    T.settle(); for (const G of [A, B]) { G.enter('fight', { kind: 'yokozuna', lb: 1100 }); G.fight.end('snap'); } a.step(20); b.step(20); check('they never settle', T.settle()); const c = JSON.parse(T.truth[SAVE]); check('one of the two days is gone', c.days === 2 && c.best === 1000 && A.card.days === 2 && B.card.days === 2 && !c.now, JSON.stringify(c));
  },
  async 'one goes on where the other left off'() {
    const T = table(), a = await T.page({ ...RICH, deep: deep('count', { kicks: 1 }) }), b = await T.page(), A = a.FM.game, B = b.FM.game; pick(b, 'CONTINUE DISC 2'); B.kick.t = 3; B.kick.step(.01, { tap: true }); b.step(3); check('no second shoulder', B.deep.kicks === 2, B.deep.kicks); T.settle(); pick(a, 'CONTINUE DISC 2'); check('the second shoulder is down again', A.deep.kicks === 2 && kept(a).deep.kicks === 2, `${A.deep.kicks} ${kept(a).deep.kicks}`);
    // It is over there before anybody here has heard of it.
    const c = await T.page(), C = c.FM.game; check('no visit to go on with', row(C, 'CONTINUE DISC 2') === 0); check('he does not get home', until(b, G => G.mode === 'title' && G.card.palace, robot(b, PEOPLE.casual, rng(4), {}))); c.seat.view[SAVE] = T.truth[SAVE]; pick(c, 'CONTINUE DISC 2'); check('he can still go down', C.mode === 'title' && row(C, 'CONTINUE DISC 2') < 0 && row(C, 'BEARD ON') > 0, `${C.mode} ${names(C)}`);
  },
  async 'a day that is over on one page, and goes on on the other'() {
    for (const id of [{}, { id: 77 }]) {
      const T = table(), a = await T.page({ ...RICH, days: 4, now: day(900, 9, id) }), b = await T.page(), A = a.FM.game, B = b.FM.game; pick(a, 'CONTINUE DAY OFF'); pick(b, 'CONTINUE DAY OFF'); T.settle(); check('they are not at sea', A.mode === 'troll' && B.mode === 'troll', `${A.mode} ${B.mode}`); const over = (g, G) => { G.enter('fight', { kind: 'yokozuna', lb: 1100 }); G.fight.end('snap'); g.step(20); };
      over(a, A); T.settle(); b.step(60); b.hide(); b.click('pause'); b.step(60); b.fire('blur'); T.settle(); let c = kept(a); check('a day that has been counted is offered again', c.days === 5 && !c.now && !B.card.now, JSON.stringify(c)); b.click('pause'); over(b, B); T.settle(); c = kept(a); check('it counts twice', c.days === 5 && B.card.days === 5 && !c.now, c.days);
      B.enter('title'); pick(b, 'DAY OFF'); T.settle(); check('the next one is not a new one', kept(a).now?.run.id > 1e12, JSON.stringify(kept(a).now)); A.enter('title'); check('and is not offered', row(A, 'CONTINUE DAY OFF') === 0, names(A));
    }
  },
  async 'an older copy of the same cup'() {
    const fri = new FM.Cup(); fri.endDay(9000, 50); const T = table(), f = await T.page({ ...RICH, weekend: { mode: 'harbor', place: 'sleep', run: { points: 9000, money: 50, catches: [], lost: 0, over: true, best: 0 }, clock: 17.5, cup: copy(fri) } }), g = await T.page(), F = f.FM.game, G = g.FM.game; pickFirst(f); pickFirst(g); T.settle();
    check('there is no Saturday', until(g, G => G.mode === 'troll' && G.cup.day === 1 && G.t > 3, robot(g, PEOPLE.casual, rng(6), {}), 60 * 400), G.mode); g.hide(); T.settle(); const at = kept(g).weekend; f.step(30); for (let i = 0; i < 3; i++) { f.hide(); f.fire('pagehide'); T.settle(); } let c = kept(f).weekend; check('it is Friday again', same(FM.readDay(c), FM.readDay(at)) && c.cup.day === 1 && c.mode === 'troll', `${JSON.stringify(c)} and not ${JSON.stringify(at)}`);
    f.click('pause'); check('the older one never catches up', until(f, G => G.mode === 'troll' && G.clock > at.clock + 1, robot(f, PEOPLE.casual, rng(7), {}), 60 * 600), F.mode); f.hide(); T.settle(); c = kept(g).weekend; check('and then it is not kept', c.clock > at.clock && c.cup.id === at.cup.id, JSON.stringify(c));
  },
  async 'two pages, and he goes home on one of them'() {
    const home = g => until(g, G => G.mode === 'title' && G.card.palace > 0, robot(g, PEOPLE.casual, rng(4), {})), T = table(), a = await T.page({ ...RICH, days: 4, deep: deep('home', { kicks: 2 }) }), A = a.FM.game, b = await T.page(); pickFirst(b); check('he does not get home', home(b)); T.settle(); a.hide(); let c = kept(a); check('the page behind it takes it all back', c.palace === 1 && c.beard && !c.deep && c.man >= 204 && c.days === 4 && c.fish.vend === 880, JSON.stringify(c)); a.click('pause'); a.step(3); T.settle(); check('the page behind it does not know', row(A, 'CONTINUE DISC 2') < 0 && row(A, 'BEARD ON') > 0 && a.FM.beard, names(A));
    // One of them hears nothing of the other for a while, as a page does that has been put to sleep, and writes first.
    const V = table(), x = await V.page({ ...RICH, days: 4, deep: deep('home', { kicks: 2 }) }), y = await V.page(); pickFirst(y); check('he does not get home on time', home(y)); x.hide(); check('it never ends', V.settle()); for (const g of [x, y]) { c = kept(g); check('the page that slept takes it all back', c.palace === 1 && !c.deep && c.man >= 204 && c.pearls === 252 && c.days === 4 && g.FM.game.card.palace === 1, JSON.stringify(c)); }
    // One stands still in the song, and is looked at now and then. Then he finishes that same visit there too.
    const U = table(), d = await U.page({ ...RICH, deep: deep('song') }), D = d.FM.game; pickFirst(d); d.step(400); d.hide(); const e = await U.page(); pickFirst(e); check('he does not get home from the song', home(e)); U.settle(); for (let i = 0; i < 3; i++) { d.hide(); d.fire('pagehide'); U.settle(); } c = kept(d); check('a visit that is over is offered again', c.palace === 1 && !c.deep, JSON.stringify(c)); d.click('pause'); check('the first page cannot go on', !D.paused && until(d, G => G.mode === 'title', robot(d, PEOPLE.casual, rng(5), {}))); check('one visit counts twice', kept(d).palace === 1, kept(d).palace);
  },
  async 'the shirt on two titles'() {
    const T = table(), a = await T.page({ ...RICH, champ: 1, shirt: true, palace: 1, beard: true }), b = await T.page(), A = a.FM.game, B = b.FM.game; check('he does not wear it', a.FM.shirt && row(A, 'SHIRT ON') > 0 && row(A, 'BEARD ON') > 0, names(A)); pick(b, 'SHIRT ON'); pick(b, 'BEARD ON'); T.settle(); check('he still has it on over here', !a.FM.shirt && !a.FM.beard && row(A, 'SHIRT OFF') > 0 && row(A, 'BEARD OFF') > 0, names(A)); pick(a, 'SHIRT OFF'); T.settle(); check('it does not go back on', a.FM.shirt && b.FM.shirt && kept(b).shirt && row(B, 'SHIRT ON') > 0, names(B));
    a.click('pause'); a.click('eject'); pick(b, 'BEARD OFF'); T.settle(); check('the cover does not know', A.mode === 'cover' && a.FM.beard, A.mode);
  },
  async 'a page with the older game on it'() { // it knows nothing of a Disc 2, and writes only what it knows
    const T = table(), h = await T.page({ ...RICH, best: 4000, days: 4, champ: 1, palace: 2, pearls: 300, man: 230, beard: true, deep: deep('song') }), older = more => { const { best, days, champ, shirt, film, fish, when, seen, now, weekend } = kept(h); T.chew(JSON.stringify({ best, days, champ, shirt, film, fish, when, seen, now, weekend, ...more })); }, whole = c => c.palace === 2 && c.pearls === 300 && c.man === 230 && c.beard && c.deep?.part === 'song' && c.champ === 1;
    h.hide(); older({ days: 5, best: 5000 }); T.settle(); let c = JSON.parse(T.truth[SAVE]); check('an older page takes the palace off the card', whole(c) && c.best === 5000 && c.days === 5, JSON.stringify(c));
    T.rise(h.seat); older({ days: 3, best: 100, fish: { ahi: 200 }, now: day(300) }); check('the older page wrote something else', !('palace' in JSON.parse(T.truth[SAVE]))); const n = await T.page(), N = n.FM.game; check('nobody is there, and it is gone', whole(N.card) && N.card.days === 5 && N.card.best === 5000 && N.card.fish.ahi === 200 && N.card.fish.vend === 880 && N.card.now?.run.points === 300, JSON.stringify(N.card)); n.hide(); check('and it is not written down', whole(kept(n)), JSON.stringify(kept(n)));
  },
  async 'something has been chewing on it'() {
    const T = table(), a = await T.page({ ...RICH, days: 4, champ: 1, deep: deep('count', { kicks: 2 }), now: day(700) }), good = () => { const c = JSON.parse(T.truth[SAVE]); return c.deep?.kicks === 2 && c.now?.run.points === 700 && c.days === 4 && c.fish.vend === 880; }; a.hide(); check('it is not good to begin with', good());
    for (const text of ['{"deep":{"part":"attic"}}', '{"now":3,"deep":[]}', '{"days":"many","fish":null,"over":"all"}', 'vend', '[1]', '{}']) { T.chew(text); T.settle(); check(`${text} was believed`, good(), T.truth[SAVE]); a.fire('blur'); check(`${text} is still there`, good(), T.truth[SAVE]); }
    T.rise(a.seat); T.chew('{"deep":{"part":"at'); const b = await T.page(); check('the second copy is no use', row(b.FM.game, 'CONTINUE DISC 2') >= 0 && b.FM.game.card.days === 4, names(b.FM.game)); const c = FM.readCard(T.truth[COPY]); check('there is no second copy', c.days === 4 && c.deep.kicks === 2);
    // A card that only one page has ever seen is read as it stands.
    const r = rng(3); for (let i = 0; i < 300; i++) { const text = JSON.stringify({ film: 1, best: r() * 9000 | 0, days: 2 + r() * 9 | 0, champ: 1 + r() * 3 | 0, shirt: r() < .5, beard: r() < .5, palace: r() * 3 | 0, man: 210, fish: { ahi: 1 + r() * 200 | 0 }, seen: { ahi: 1 }, over: r() < .5 ? ['7d', '8.0.0d', '8c'] : undefined, now: r() < .5 ? day(5) : null, deep: r() < .5 ? deep('hotel') : null }), { FM: F } = open(dir, { memory: { [SAVE]: text } }); if (!same(F.openCard(), F.readCard(text))) { check('the first look changes the card', false, `${JSON.stringify(F.openCard())} from ${text}`); break; } }
  },
  async 'no room, and no card'() {
    const full = await game({}, { memory: new Proxy({ [SAVE]: JSON.stringify({ film: 1, ...RICH, deep: deep('home') }) }, { set() { throw new Error('QuotaExceededError'); } }) }), F = full.FM.game; pickFirst(full); check('a full card stops him', until(full, G => G.mode === 'title', robot(full, PEOPLE.casual, rng(4), {})) && F.card.palace === 1 && row(F, 'BEARD ON') > 0 && row(F, 'CONTINUE DISC 2') < 0, names(F)); full.fire('storage'); full.hide(); check('he forgets it again', F.card.palace === 1);
    const none = await game({}, { memory: new Proxy({}, { get() { throw new Error('SecurityError'); }, set() { throw new Error('SecurityError'); } }) }), N = none.FM.game; none.fire('storage'); check('it does not start without one', N.mode === 'title' || N.mode === 'film', N.mode);
  },
};
run(tests);
