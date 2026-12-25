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
  const readDeep = saved => { const d = box(saved); if (d !== saved || !FM.PARTS.includes(d.part)) return null; const o = { part: d.part, ...Object.fromEntries(Object.entries(FM.PURSE).map(([k, top]) => [k, whole(d[k], top)])) }; if (o.part === 'cards' && o.round > 2) o.part = 'song'; return o; }; // there are only three people to bow to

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

  const load = () => { try { return localStorage.getItem(SAVE); } catch (e) { return ''; } }; // there may be no card in the slot
  FM.readCard = (text = load()) => {
    let c = {}; try { c = box(JSON.parse(text)); } catch (e) { /* it is not a memory card */ }
    const dates = [...FM.DAYS, FM.DAY_OFF].map(d => d.kanji), each = f => Object.fromEntries(Object.keys(FM.SPECIES).map(k => [k, f(k)]).filter(q => q[1])), now = FM.readDay(c.now), weekend = FM.readDay(c.weekend);
    return {
      best: whole(c.best), days: whole(c.days), champ: whole(c.champ), shirt: !!c.shirt, film: c.film ? 1 : 0,
      palace: whole(c.palace, 9999), pearls: whole(c.pearls, 999), beard: !!c.beard, man: whole(c.man, 999), // how often he has been to the palace, and what came of it
      fish: each(k => weight(box(c.fish)[k])), when: each(k => dates.find(d => d === box(c.when)[k])), seen: each(k => box(c.seen)[k] ? 1 : 0),
      now: now && !now.cup && !now.run.over ? now : null, // a day off that was left half way
      weekend: weekend?.cup ? weekend : null,             // the cup, wherever it was left: at sea, in the shop, in front of the ranking sheet
      deep: readDeep(c.deep),
    };
  };
  FM.writeCard = card => { try { localStorage.setItem(SAVE, JSON.stringify(card)); } catch (e) { /* plays fine without it */ } };
})(globalThis.FM ??= {});
