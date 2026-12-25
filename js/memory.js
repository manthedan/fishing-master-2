/* memory.js: the memory card. It may be from an older version of the game, or half
   eaten by something, so only what makes sense is read from it. */
(FM => {
  'use strict';
  const SAVE = 'fishing-master-2', PLACES = ['print', 'sheet', 'talk', 'shop', 'sleep'];
  const box = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, list = v => Array.isArray(v) ? v : [];
  const num = (v, top = 1e7) => typeof v === 'number' && v > 0 ? Math.min(v, top) : 0, whole = (v, top) => Math.round(num(v, top)), weight = v => whole(v, 9999);

  const readCup = saved => {
    const c = box(saved), day = whole(c.day), evening = !!c.evening; if (c !== saved || !FM.DAYS[day]) return null;
    return {
      day, evening, days: Array.from({ length: day + evening }, (_, i) => whole(list(c.days)[i])), stamps: Array.from(list(c.stamps).slice(0, day + 1), n => whole(n, 10)),
      money: FM.cents(num(c.money)), items: [...new Set(list(c.items))].filter(id => id !== 'shirt' && FM.SHOP.some(q => q.id === id)), tries: whole(c.tries, 99), machine: !!c.machine, won: !!c.won,
    };
  };

  // Disc 2: the part he is in, which starts again from its beginning, and what he brought with him.
  const readDeep = saved => { const d = box(saved); if (d !== saved || !FM.PARTS.includes(d.part)) return null; const o = { part: d.part, ...Object.fromEntries(Object.entries(FM.PURSE).map(([k, top]) => [k, whole(d[k], top)])) }; if (o.part === 'cards' && o.round > 2) o.part = 'song'; if (o.part === 'count' && o.kicks > 2) o.part = 'home'; return o; }; // there are only three people to bow to, and nobody is counted four times

  // One day, as snapshot() in game.js wrote it, or nothing.
  FM.readDay = saved => {
    const deep = readDeep(box(saved).deep); if (deep) return { deep };
    const { mode, place, run: r, clock, cup: c } = box(saved), cup = readCup(c); if (box(r) !== r || c && !cup) return null;
    const catches = list(r.catches).filter(q => Object.keys(FM.SPECIES).includes(box(q).kind) && weight(q.lb)).map(q => ({ kind: q.kind, lb: weight(q.lb) }));
    const run = { points: whole(r.points), money: num(r.money), catches, lost: whole(r.lost), over: cup ? cup.evening : !!r.over };
    for (const k of ['told', 'found']) if (r[k]) run[k] = true;
    for (const k of ['till', 'coffee']) if (num(r[k])) run[k] = num(r[k], 24);
    if (run.over && (cup || typeof r.best === 'number')) run.best = whole(r.best); // there once the day has been counted
    return { mode: typeof mode === 'string' ? mode : '', place: PLACES.includes(place) ? place : undefined, run, clock: Math.max(7, num(clock, 24)), cup };
  };

  const parse = text => { try { return box(JSON.parse(text)); } catch (e) { return {}; } }; // it is not a memory card
  FM.readCard = text => {
    const c = parse(text), dates = [...FM.DAYS, FM.DAY_OFF].map(d => d.kanji), each = f => Object.fromEntries(Object.keys(FM.SPECIES).map(k => [k, f(k)]).filter(q => q[1])), day = v => FM.readDay({ ...box(v), deep: null }), now = day(c.now), weekend = day(c.weekend);
    return {
      best: whole(c.best), days: whole(c.days), champ: whole(c.champ), shirt: !!c.shirt, film: c.film ? 1 : 0,
      palace: whole(c.palace, 9999), pearls: whole(c.pearls, 999), beard: !!c.beard, man: whole(c.man, 999), // how often he has been to the palace, and what came of it
      fish: each(k => weight(box(c.fish)[k])), when: each(k => dates.find(d => d === box(c.when)[k])), seen: each(k => box(c.seen)[k] ? 1 : 0),
      now: now && !now.cup && !now.run.over ? now : null, // a day off that was left half way
      weekend: weekend?.cup ? weekend : null,             // the cup, wherever it was left: at sea, in the shop, in front of the ranking sheet
      deep: readDeep(c.deep),
    };
  };

  /* The game may be open on two pages, and each has the whole card in its hand. So before a
     page writes, it looks at what the other one has written since. Records: the better one.
     Counts: both. A game that was left half way: the one that has moved, and if both have,
     the one that is being written. */
  let last = ''; // what was on it when this page last looked
  const load = () => { try { return localStorage.getItem(SAVE) || ''; } catch (e) { return ''; } }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b); // there may be no card in the slot
  FM.openCard = () => FM.readCard(last = load());
  FM.lookAgain = card => {
    const text = load(), raw = parse(text); if (text === last || !Object.keys(raw).length) return;
    const was = FM.readCard(last), mine = FM.readCard(JSON.stringify(card)), theirs = FM.readCard(text); last = text;
    for (const k of ['best', 'pearls', 'man', 'film']) card[k] = Math.max(mine[k], theirs[k]);
    for (const k of ['days', 'champ', 'palace']) card[k] = mine[k] + Math.max(0, theirs[k] - was[k]);
    for (const k in theirs.fish) if (theirs.fish[k] > (card.fish[k] || 0)) { card.fish[k] = theirs.fish[k]; card.when[k] = theirs.when[k]; }
    Object.assign(card.seen, theirs.seen);
    for (const k of ['shirt', 'beard', 'now', 'weekend', 'deep']) if (k in raw && same(mine[k], was[k])) card[k] = theirs[k];
  };
  FM.writeCard = card => { FM.lookAgain(card); try { const text = JSON.stringify(card); localStorage.setItem(SAVE, text); last = text; } catch (e) { /* plays fine without it */ } };
})(globalThis.FM ??= {});
