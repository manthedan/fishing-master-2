/* Simulated people for the tests. Each looks at the game and says what to press.
   react: seconds to notice, least and extra. lean, bow, winds: how often they
   lean from a pull, bow to a jump, and reel in a surge. sway: how far off the
   bow is, in seconds. beat: how far off each slap of the count is. slip: how often
   they press the wrong arrow in the exercises. nerve: how long they reel at a shy
   fish. buys: what they want from the shop, in order. */
'use strict';
const bell = exports.bell = r => (r() + r() + r() - 1.5) / .5;
const PEOPLE = exports.PEOPLE = {
  skilled: { react: [.25, .15], lean: 1, bow: 1, sway: .11, winds: .8, pump: true, kiai: true, beat: .06, jumpy: 0, slip: .02, nerve: .7, buys: ['reel', 'geta', 'line', 'ice', 'gift', 'lure', 'finder'] },
  casual: { react: [.4, .45], lean: .75, bow: .85, sway: .2, winds: .5, pump: false, kiai: true, beat: .1, jumpy: .1, slip: .08, nerve: .85, buys: ['finder', 'ice', 'lure', 'line', 'gift'] },
  novice: { react: [.45, .5], lean: 0, bow: .6, sway: .28, winds: .6, pump: false, kiai: false, beat: .13, jumpy: .3, slip: .2, nerve: .93, buys: ['ice', 'gift'] },
};

// One fight. Gives a function from the fight, once a frame, to what is held.
const fighter = exports.fighter = (FM, who, r) => {
  const { WARN, APEX } = FM.JUMP, slow = () => who.react[0] + r() * who.react[1];
  let seen = null, old = 'run', late = 0, leans = false, bows = false, off = 0, winds = false, red = 0, side = 0, turned = 0, rests = false;
  return f => {
    const p = f.phase;
    if (p !== seen) { old = seen ? seen.name : 'run'; seen = p; side = p.dir; late = slow(); leans = r() < who.lean; bows = r() < who.bow; off = bell(r) * who.sway; winds = r() < who.winds; }
    if (p.dir !== side) { if (!turned) turned = p.age + slow(); if (p.age > turned) { side = p.dir; turned = 0; } } else turned = 0; // he sidestepped, and it takes a moment to see it
    const now = p.age > late ? p.name : old, i = { x: 0, y: 0, reel: false, kiai: who.kiai && f.kiai >= 100 };
    red = f.load > 1 ? red + 1 / 60 : 0;
    if (f.sp.shy) { if (f.wear > who.nerve + bell(r) * .02) rests = true; else if (f.wear < .15) rests = false; i.reel = !rests; return i; }
    if (p.name === 'jump') { if (bows && p.age - WARN > APEX + off) i.y = -1; return i; }
    if (leans && p.age > late && (now === 'run' || now === 'surge')) i.x = -side;
    i.reel = (now === 'rest' || now === 'surge' && winds || f.kiaiOn > 0) && red < who.react[0];
    if (who.pump && now === 'rest') i.y = Math.sin(f.t * 3.5) > 0 ? 1 : -1;
    return i;
  };
};

/* The whole game, from the start-up screen on, with the real keys. Each call plays
   one frame. slow: reads everything and skips nothing. title: the row to pick there.
   cut: ways to lose the first few fights by force. */
exports.robot = (g, who, r, { slow = false, title = null, cut = [], fought = () => {} } = {}) => {
  const { FM } = g, CODES = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
  let fight, press, strike, lag, count, off, beat, move = -1, wrong = false, fights = 0, idle = 0, looked = 0, day = -1, ways = cut.slice();
  return () => {
    const G = FM.game, m = G.mode, i = { x: 0, y: 0, reel: false, kiai: false }, tap = (ok = true) => { if (ok) i.reel = !g.held.Space; };
    const go = (row, rows) => { if (idle-- > 0) return; idle = 5; if (G.cur === row) tap(); else i.y = (row - G.cur + rows) % rows <= rows / 2 ? 1 : -1; }; // down or up a list, one row at a time
    if (m === 'boot') tap(!slow && G.t > .8);
    else if (m === 'film') tap(!slow && G.t > .5);
    else if (m === 'title') { if (G.t > .6) go(Math.max(0, G.rows.findIndex(q => q[0] === title)), G.rows.length); }
    else if (m === 'card') tap(!slow && G.t > 1);
    else if (m === 'vs') tap(!slow && G.t > 1.2);
    else if (m === 'taiso') {
      const ex = G.ex; if (G.over) tap(G.over > 2.4 && !slow); else {
        if (ex.k !== move) { move = ex.k; off = bell(r) * who.beat; wrong = r() < who.slip; }
        const at = ex.t - ex.when(ex.k) - off, way = ex.moves[ex.k]; if (way && at > 0 && at < .06) { const w = wrong ? ['up', 'right', 'down', 'left'].find(d => d !== way) : way; if (w === 'left' || w === 'right') i.x = w === 'left' ? -1 : 1; else i.y = w === 'up' ? -1 : 1; }
      }
    } else if (m === 'troll') {
      const tr = G.troll, far = s => Math.hypot(s.x - tr.x, s.z - tr.z), s = tr.schools.slice().sort((a, b) => far(a) - far(b))[0];
      if (s) { const [dx, dz] = tr.dir(), rx = s.x - tr.x, rz = s.z - tr.z, side = dx * rz - dz * rx; if (Math.abs(side) > 3 && dx * rx + dz * rz > -5) i.x = Math.sign(side); i.reel = far(s) > (who.jumpy ? 25 : 60); }
    } else if (m === 'strike') {
      const s = G.strike; if (s !== strike) { strike = s; lag = .3 + r() * .2; }
      i.reel = s.state === 'bite' ? s.t > s.at + lag : r() < who.jumpy / 60;
    } else if (m === 'fight') {
      if (G.fight !== fight) { fight = G.fight; press = fighter(FM, who, r); if (ways.length) fight.end(ways.shift()); fights++; }
      Object.assign(i, press(fight)); fought(fight, fights);
    } else if (m === 'count') {
      const c = G.count; if (c !== count) { count = c; beat = -1; } if (c.beat !== beat) { beat = c.beat; off = bell(r) * who.beat; }
      tap(c.t > c.when(c.beat) + off);
    } else if (m === 'photo' || m === 'lost') tap(G.t > (slow ? 3.4 : 2.4));
    else if (m === 'pau') tap(G.t > (slow ? 8 : 6));
    else if (m === 'harbor') {
      const { place, since } = G, read = slow ? G.typed && G.talkTo?.t > 3 : since > 1.2;
      if (place === 'print' || place === 'talk') tap(read);
      else if (place === 'sheet') tap(since > (slow ? 8 : 1.4) && (idle = (idle + 1) % 20) === 0);
      else if (place === 'sleep') tap(!slow && since > .8);
      else if (since > 1) {
        if (G.cup.day !== day) { day = G.cup.day; looked = 0; }
        const want = who.buys.map(id => FM.SHOP.findIndex(q => q.id === id)).find(k => !G.cup.has(FM.SHOP[k].id) && FM.SHOP[k].price <= G.cup.money), shirt = FM.SHOP.length - 1, look = slow && looked < 3; // then a look at the shirt
        if (look && idle <= 0 && G.cur === shirt && want === undefined) looked++;
        go(want ?? (look ? shirt : FM.SHOP.length), G.goods.length);
      }
    } else if (m === 'ending') tap(!slow && G.t > .6);
    for (const [d, on] of [['left', i.x < 0], ['right', i.x > 0], ['up', i.y < 0], ['down', i.y > 0]]) g.key(CODES[d], on);
    g.key('Space', i.reel); g.key('KeyF', i.kiai); g.step();
  };
};
