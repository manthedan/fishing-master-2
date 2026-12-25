/* memory.js: the memory card. It may be from an older version of the game, or half
   eaten by something, so only what makes sense is read from it. */
(FM => {
  'use strict';
  const { min, max, round, imul } = Math;
  const SAVE = 'fishing-master-2', COPY = SAVE + '-copy', SLOTS = ['now', 'weekend', 'deep'], COUNTS = { days: 'd', champ: 'c', palace: 'p' }, PLACES = ['print', 'sheet', 'talk', 'shop', 'sleep'];
  const box = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, list = v => Array.isArray(v) ? v : [];
  const num = (v, top = 1e7) => typeof v === 'number' && v > 0 ? min(v, top) : 0, whole = (v, top) => round(num(v, top)), weight = v => whole(v, 9999);

  // Every game has a number, which is the moment it began. One from before they had numbers gets it from what is in it.
  let newest = 0; FM.number = () => newest = max(Date.now(), newest + 1);
  const numbered = (o, id) => { o.id = whole(id, 1e15) || [...JSON.stringify(o)].reduce((h, c) => imul(h, 31) + c.charCodeAt(0) >>> 0, 7) + 1; return o; };

  const readCup = saved => {
    const c = box(saved), day = whole(c.day), evening = !!c.evening; if (c !== saved || !FM.DAYS[day]) return null;
    return numbered({
      day, evening, days: Array.from({ length: day + evening }, (_, i) => whole(list(c.days)[i])), stamps: Array.from(list(c.stamps).slice(0, day + 1), n => whole(n, 10)),
      money: FM.cents(num(c.money)), items: [...new Set(list(c.items))].filter(id => id !== 'shirt' && FM.SHOP.some(q => q.id === id)), tries: whole(c.tries, 99), machine: !!c.machine, won: !!c.won,
    }, c.id);
  };

  // Disc 2: the part he is in, which starts again from its beginning, and what he brought with him.
  const readDeep = saved => { const d = box(saved); if (d !== saved || !FM.PARTS.includes(d.part)) return null; const o = { part: d.part, ...Object.fromEntries(Object.entries(FM.PURSE).map(([k, top]) => [k, whole(d[k], top)])) }; if (o.part === 'cards' && o.round > 2) o.part = 'song'; if (o.part === 'count' && o.kicks > 2) o.part = 'home'; return numbered(o, d.id); }; // there are only three people to bow to, and nobody is counted four times

  // One day, as snapshot() in game.js wrote it, or nothing.
  FM.readDay = saved => {
    const deep = readDeep(box(saved).deep); if (deep) return { deep };
    const { mode, place, run: r, clock, cup: c } = box(saved), cup = readCup(c); if (box(r) !== r || c && !cup) return null;
    const catches = list(r.catches).filter(q => Object.keys(FM.SPECIES).includes(box(q).kind) && weight(q.lb)).map(q => ({ kind: q.kind, lb: weight(q.lb) }));
    const run = { points: whole(r.points), money: num(r.money), catches, lost: whole(r.lost), over: cup ? cup.evening : !!r.over };
    for (const k of ['told', 'found']) if (r[k]) run[k] = true;
    for (const k of ['till', 'coffee']) if (num(r[k])) run[k] = num(r[k], 24);
    if (run.over && (cup || typeof r.best === 'number')) run.best = whole(r.best); // there once the day has been counted
    if (!cup) numbered(run, r.id);
    return { mode: typeof mode === 'string' ? mode : '', place: PLACES.includes(place) ? place : undefined, run, clock: max(7, num(clock, 24)), cup };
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
      over: lately([...new Set(list(c.over))].filter(t => typeof t === 'string' && /^\d[\d.]{0,40}[dcpw]$/.test(t))), // see below
    };
  };

  /* What is over stays over, though another page may still have it open. `over` lists the
     last things that were finished, by their numbers: days (d), cups won (c), visits to the
     palace (p) and weekends (w). So each of them counts once, and none is offered again. */
  const KEPT = 99, order = (a, b) => parseFloat(a) - parseFloat(b) || (a < b ? -1 : 1), lately = over => over.sort(order).slice(-KEPT);
  const name = g => (g.part ? g : g.cup || g.run).id, isOver = (card, g) => card.over.includes(name(g) + (g.part ? 'p' : g.cup ? 'w' : 'd')), sweep = card => { for (const k of SLOTS) if (card[k] && isOver(card, card[k])) card[k] = null; };
  FM.finish = (card, what, kind) => {
    const t = what + kind; if (card.over.includes(t)) return; card.over.push(t);
    for (const k in COUNTS) if (COUNTS[k] === kind) card[k]++; sweep(card); card.over = lately(card.over);
  };
  // How far somebody has come in a game, so that of two copies of one game the card keeps the longer one.
  const far = g => {
    if (g.part) return FM.PARTS.indexOf(g.part) * 10 + g.round + g.kicks; const { run: r, cup: c } = g, things = r.catches.length + r.lost + (c ? c.stamps.length + c.items.length : 0);
    return (c ? c.tries * 1000 + c.day * 100 + (c.evening && 50 + (g.mode === 'harbor' && 1 + PLACES.indexOf(g.place)) + (c.won && 20)) : 0) + g.clock + things / 100;
  };
  FM.put = (card, slot, g) => { const old = card[slot]; if (!isOver(card, g) && !(old && name(old) === name(g) && far(old) > far(g))) card[slot] = g; };

  /* The game may be open on two pages, and each has the whole card in its hand. So before a
     page writes, it looks at what the other one has written since. Records: the better one.
     Counts: both. A game that was left half way: the one that has moved, and if both have,
     the one that is being written. What cannot be read changes nothing. The card is written
     twice, because a page with an older version of the game leaves out what it does not know. */
  let last = ''; // what was on it when this page last looked
  const load = key => { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b); // there may be no card in the slot
  FM.openCard = () => { const card = FM.readCard(last = load(COPY)); FM.lookAgain(card); return card; };
  FM.lookAgain = card => { // and says whether there is something in this hand that is not on the card
    const text = load(SAVE), raw = parse(text); if (!text || text === last) return false; if (!Object.keys(raw).length) return true;
    const was = FM.readCard(last), mine = FM.readCard(JSON.stringify(card)), theirs = FM.readCard(text), news = theirs.over.filter(t => !mine.over.includes(t) && !(mine.over.length === KEPT && order(t, mine.over[0]) < 0)); last = text;
    for (const k of ['best', 'pearls', 'man', 'film']) card[k] = max(mine[k], theirs[k]);
    for (const k in COUNTS) card[k] = max(theirs[k], mine[k] + news.filter(t => t.endsWith(COUNTS[k])).length);
    for (const k in theirs.fish) if (theirs.fish[k] > (card.fish[k] || 0)) { card.fish[k] = theirs.fish[k]; card.when[k] = theirs.when[k]; }
    Object.assign(card.seen, theirs.seen); card.over = [...mine.over, ...news];
    for (const k of ['shirt', 'beard']) if (k in raw && mine[k] === was[k]) card[k] = theirs[k];
    for (const k of SLOTS) { const a = mine[k], b = theirs[k], ahead = a && b && name(a) === name(b) ? far(b) - far(a) : 0; if (ahead > 0 || !ahead && same(a, was[k]) && (b || raw[k] === null)) card[k] = b; }
    sweep(card); card.over = lately(card.over); return !same(FM.readCard(JSON.stringify(card)), theirs);
  };
  FM.writeCard = card => { FM.lookAgain(card); const text = JSON.stringify(card); for (const key of [SAVE, COPY]) try { localStorage.setItem(key, text); if (key === SAVE) last = text; } catch (e) { /* plays fine without it */ } };
})(globalThis.FM ??= {});
