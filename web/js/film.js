/* film.js: what is watched more than played. The start-up screen, the opening
   film, the title, the card before each day, the bout card, and the faces they
   pull in the middle of a fight. shore.js adds the harbour and the ending. */
(FM => {
  'use strict';
  const { V, M, clamp, mix, ease, calm } = FM, D2R = Math.PI / 180;
  const NO_HANDS = { x: 0, y: 0, reel: false, kiai: false, tap: false, bow: false, less: false, more: false, hit: {}, at: null, go: false };

  // ---------- The understudy ----------

  /* Plays short scenes with the real rules and models while the real game waits:
     its own fight and its own screen, but no sound and no memory card. */
  FM.understudy = game => Object.assign(Object.create(game), {
    hud: new FM.HUD(document.createElement('canvas')), snd: new Proxy({}, { get: () => () => 0 }), card: FM.readCard(''), cup: null, deep: null, cut: null, wipe: 0, nod: false, troll: null,
    run: { points: 4210, money: 0, catches: [{ kind: 'mahi', lb: 41 }, { kind: 'ono', lb: 60 }], lost: 0 }, clock: 10.4, tell() {}, store() {}, keep() {}, showCard() {}, enter(mode, o) { FM.Game.prototype.enter.call(this, mode, o); this.wipe = 0; },
  });
  const phase = (name, age, dir = 1) => ({ name, t: 9, len: 9, age, dir, since: 0, sidestep: 0, leapt: true });
  // Each sets one up. The opening film, the back of the case and the tests all use them.
  FM.SCENES = {
    run(u) { u.enter('fight', { kind: 'marlin', lb: 520 }); Object.assign(u.fight, { line: 46, x: .3, load: .93, pullNow: .95, rod: .75, stam: 58, wear: .22, t: 40, drag: 4, kiai: 72, depth: 1, phase: phase('run', 1.2) }); u.fishHead = [-.8, 0, .6]; return { x: -1, y: 1 }; },
    bow(u) { u.enter('fight', { kind: 'marlin', lb: 610 }); Object.assign(u.fight, { stam: 40, phase: { ...phase('jump', FM.JUMP.WARN + FM.JUMP.APEX * .82), judged: true } }); u.bow = 1; u.bowTo = 1; u.nod = true; return {}; },
    slap(u) { FM.SCENES.run(u); u.fight.sp = FM.SPECIES.marlin; u.enter('count'); u.count.t = u.count.when(1) - .2; u.count.next = 1; u.count.beat = 1; u.count.hits = [.03]; return {}; },
    vend(u) { u.enter('fight', { kind: 'vend', lb: 880 }); Object.assign(u.fight, { line: 17, x: -.15, load: .74, pullNow: .8, t: 12, kiai: 30 }); return { reel: true }; },
    taiso(u) { u.cup = new FM.Cup(); u.enter('taiso'); u.t = 9; u.tick = u.ex.t = u.ex.when(3) + .06; u.ex.k = 3; u.ex.moves[2] = 'left'; u.ex.moves[3] = 'up'; u.ex.marks = [true, true, true]; u.mine = { dir: 'up', t: .12 }; return {}; },
    photo(u) { u.enter('fight', { kind: 'marlin', lb: 612 }); u.fight.points = 900; u.count = { hits: [.03, .05, .1] }; u.land(); u.enter('photo'); u.t = 4; return {}; },
  };
  FM.playScene = (u, name) => { u.hands = { ...NO_HANDS, ...FM.SCENES[name](u) }; return u; };
  FM.stepScene = (u, dt) => { u.t += dt; u['step_' + u.mode](dt, u.hands); };
  FM.drawScene = (u, dt) => { u.hud.clear(); u['draw_' + u.mode](dt); };

  // ---------- Films ----------

  /* A shot: len, its length in seconds; say, a caption [Japanese, English], or late, one
     for its second half; talk, something Auntie says, or whoever who is; call: big captions may show, over the lanterns or as far down as it says;
     plain: nothing at all. start(g, w) runs once, step(g, w, dt, t) and
     draw(g, w, t, k, dt) every frame, with k from 0 to 1. soft: no drum on the cut. */
  const at = (w, cam, L, flow = 0) => { w.flow = [0, -w.t * flow]; w.begin(cam, L); w.sea(); };
  FM.at = at;
  const cutTo = name => ({
    len: .56, start(g) { const u = g.extra = FM.understudy(g); u.size(320, 240); FM.playScene(u, name); },
    draw(g, w, t, k, dt) { if (dt) FM.stepScene(g.extra, dt); if (g.extra.mode !== 'lost') FM.drawScene(g.extra, dt); },
  });
  const OPENING = [
    { len: 4.3, draw(g, w, t) { at(w, { eye: [0, 1.1, -2 * t], to: [0, 2.6, -60 - 2 * t], fov: 46 }, FM.DAWN); w.birds(-9, -46 - 2 * t, 1, 5); } },
    { len: 3.7, draw(g, w, t) { at(w, { eye: [-6 + t, 21, 76], to: [0, 3, 0], fov: 34 }, FM.light(8.6)); const b = w.pose(0, 0, .6); w.drift(M.mul(b, M.ry(.6))); w.drawBoat(b); w.drawMaster(b, { lift: .8, load: .1, pull: [0, 0, 30] }); } },
    { len: 4, draw(g, w, t, k) { const b = M.move(0, .1, 0); at(w, { eye: [.3, 1.92, 2.5 - .8 * k], to: [0, 1.87, .4], fov: 24, sun: [.5, .55, .8] }, FM.light(9)); w.drawBoat(b, { cabin: true }); w.drawMaster(b, { lift: -.1, swing: .5, load: 0, pull: [2, 0, 5], look: t > 2.2 && t < 2.36 ? 'shut' : 'face' }); } },
    { len: 3.4, draw(g, w, t, k) {
      at(w, { eye: [0, .7, 6], to: [0, 4.2, -8], fov: 62 }, FM.light(8)); const q = clamp(k * 1.25 - .1), a = q * Math.PI, p = [mix(5.6, -5.6, q), -1 + Math.sin(a) * 6, -7 + q * 5];
      w.drawFish('marlin', w.fishAt(p, [-1, Math.cos(a) * 1.5, .4], 4.6, -.3), { arch: -.4, speed: 9 }); if (q > 0 && q < 1 && Math.random() < .6) w.spray(p, [Math.random() - .5, 1, Math.random() - .5], .3, 1, .9); w.drawSpray([1, .95, .85]);
    } },
    ...['run', 'bow', 'slap', 'taiso'].map(cutTo),
    { len: .56, draw(g, w) { at(w, { eye: [2.2, 2.7, -.6], to: [2.6, 2.7, 4], fov: 46, sun: [-.3, .6, -.8] }, FM.light(16.8)); w.drawHarbor({ stall: g.stallAt, palms: g.palms }); } },
    { len: .7, draw(g, w) { g.closeUp('fierce', 11); } },
    { len: 4.2, draw(g, w, t, k) { const b = M.move(0, .1 + Math.sin(t) * .02, 0); at(w, { eye: [.5 - k * .3, 1.92, -2.7], to: [0, 1.72, 4], fov: 40 }, FM.light(17.75)); w.drawBoat(b, { cabin: false }); w.drawMaster(b, { lift: .75, swing: .5, load: 0, lean: .02, pull: [9, 0, 30] }); w.birds(-6, 26, 1, 5); } },
    { len: .8, soft: true, plain: true, draw(g) { g.hud.fill('#000'); } },
  ];
  [0, 1, 2, 3, , , , , , , 4].forEach((n, i) => { OPENING[i].say = FM.OPENING[n]; });

  const WAIT = 26; // seconds before the title screen gives up on you and plays the film again
  Object.assign(FM.Game.prototype, {
    enter_film({ list, end, skip = 'all' }) { this.reel = { list, end, skip, n: -1, age: 0 }; this.hud.quiet(); this.nextShot(); },
    nextShot() {
      const r = this.reel, s = r.list[++r.n]; this.t = 0; r.shot = s; if (!s) return r.end();
      this.world.drops.length = this.world.rings.length = 0; if (!s.soft) this.snd.fxPlay('cut'); if (s.say || s.talk) this.tell(s.talk || s.say[1]); s.start?.(this, this.world);
    },
    step_film(dt, i) {
      const r = this.reel, s = r.shot; r.age += dt; s.step?.(this, this.world, dt, this.t);
      if (i.go && r.age > .4) return r.skip === 'all' ? r.end() : this.nextShot();
      if (this.t > s.len * (calm && s.len < 1 ? 2 : 1)) this.nextShot();
    },
    draw_film(dt) { const s = this.reel.shot; if (!s) return; s.draw(this, this.world, this.t, clamp(this.t / s.len), dt); if (s.talk) this.hud.speech(s.who || 'AUNTIE MOMI', s.talk, this.t); else if (s.late && this.t > 4.6) this.hud.subtitle(...s.late, this.t - 4.6, s.len - 4.6); else if (!s.plain && !s.call) this.hud.subtitle(s.say?.[0], s.say?.[1], this.t, s.len);
      if (s.call) this.hud.captions(dt, typeof s.call === 'number' ? s.call : 30); // clear of the faces
    },

    // ---------- Start-up ----------
    enter_boot() { this.snd.fxPlay('boot'); this.rung = false; this.tell('Sea Computer Entertainment'); },
    step_boot(dt, i) {
      if (!this.rung && this.t > 1.8) { this.rung = true; this.snd.fxPlay('chime'); }
      if (this.t > 3.7 || i.go && this.t > .5) this.card.film ? this.enter('title') : this.opening();
    },
    draw_boot() { this.hud.boot(this.t); },
    opening() { this.snd.music('title'); this.snd.level('sea', .24); this.enter('film', { list: OPENING, end: () => { if (!this.card.film) { this.card.film = 1; this.store(); } this.enter('title'); } }); },

    // ---------- Title ----------
    enter_title() {
      this.cup = this.run = this.deep = null; this.kept = ''; FM.lookAgain(this.card); this.dress(); this.idle = 0; this.cur = 0; this.leapT = this.sure = 0; this.rows = this.choices(); this.hud.quiet(); this.snd.music('title'); this.snd.level('sea', .2); this.snd.level('engine', 0); this.snd.level('reel', 0);
      this.tell(`Fishing Master II. Up and down to choose, reel to pick. ${this.rows.map(r => r[0]).join('. ')}`);
    },
    choices() {
      const { now, weekend, champ, deep } = this.card, rows = [], fresh = (name, old, go) => rows.push([this.sure && this.cur === rows.length ? 'THROW THE OLD ONE BACK?' : name, () => this.anew(old, go)]);
      if (weekend) rows.push([`CONTINUE ${FM.DAYS[weekend.cup.day].en}${weekend.cup.evening ? ' NIGHT' : ''}`, () => this.goOn('weekend')]);
      if (now) rows.push(['CONTINUE DAY OFF', () => this.goOn('now')]);
      if (deep) rows.push(['CONTINUE DISC 2', () => this.goOn('deep')]);
      fresh(weekend ? 'NEW ALOHA CUP' : 'THE ALOHA CUP', weekend, () => this.dawn(new FM.Cup())); fresh(now ? 'NEW DAY OFF' : 'DAY OFF', now, () => this.dawn(null)); fresh(deep ? 'NEW DISC 2' : 'DISC 2', deep, () => this.dive({ part: 'change' }));
      for (const [name, has] of [['shirt', champ], ['beard', this.card.palace]]) if (has) rows.push([`${name.toUpperCase()} ${FM[name] ? 'ON' : 'OFF'}`, () => { this.card[name] = FM[name] = !FM[name]; this.store(); this.rows = this.choices(); this.tell(this.rows[this.cur][0]); }]);
      return rows;
    },
    goOn(slot) { FM.lookAgain(this.card); const g = this.card[slot]; if (!g) this.enter('title'); else if (g.part) this.dive(copy(g)); else this.resume(copy(g)); }, // from where it is now, for another page may have moved it
    anew(old, go) { // the new one writes over the old one, so it asks, and a double tap is not an answer
      if (!old || this.sure && this.t > this.sure + .4) return go();
      if (!this.sure) { this.sure = this.t; this.rows = this.choices(); this.tell('Throw the old one back? Press again to start a new one.'); }
    },
    step_title(dt, i) {
      this.idle = i.go || i.x || i.y ? 0 : this.idle + dt; if (this.idle > WAIT) return this.opening();
      const was = this.cur, [y, gap] = this.spread(), k = this.t > .35 ? this.pick(i, this.rows.map(r => r[0]), { x: 158, y: y - 4, w: 162, gap }) : -1; if (this.sure && this.cur !== was) { this.sure = 0; this.rows = this.choices(); } if (k >= 0) { this.snd.fxPlay('start'); this.rows[k][1](); }
    },
    spread() { const n = this.rows.length; return n < 6 ? [133, 17] : [127, Math.floor(98 / n)]; }, // the more he has started, the closer they stand
    draw_title() {
      const w = this.world, t = w.t, b = M.move(0, .1 + Math.sin(t * .8) * .03, 0); at(w, { eye: [-.95, 1.98, -2.35], to: [-1.02, 1.86, 6], fov: 45 }, FM.light(17.35), .6);
      const q = this.t % 7 / 1.7; if (q < 1) { const a = q * Math.PI, p = [-21 - q * 9, -1.5 + Math.sin(a) * 7, 46]; w.drawFish('marlin', w.fishAt(p, [-1, Math.cos(a) * 1.4, .1], 7), { arch: -.4 }); if (q > .04) this.splashed = false; } else if (q < 1.1 && !this.splashed) { this.splashed = true; w.splash([-30, 0, 46], 3, 40); }
      w.birds(4, 40, 2, 6); w.drawRings(); w.drawBoat(b, { cabin: false }); w.drawMaster(b, { lift: .8, swing: .55, load: .05, lean: .02 + Math.sin(t * 1.1) * .008, pull: [14, 0, 30] }); w.drawSpray([1, .8, .7]);
      this.hud.logo(203, 52, .46); this.hud.menu(this.rows.map(r => r[0]), this.cur, 174, ...this.spread(), 156); this.hud.text('(C) 1998 SEA COMPUTER ENTERTAINMENT', 160, 229, { align: 'center' });
    },

    // ---------- The card before each day ----------
    enter_card() { this.keep(); this.hud.quiet(); this.snd.music(null); for (const l of ['sea', 'reel', 'engine']) this.snd.level(l, 0); this.snd.fxPlay('cut'); this.title = this.cup ? this.cup.tries ? FM.TITLE_AGAIN : FM.TITLES[this.cup.day] : FM.TITLE_OFF; this.tell(this.title.en.join('. ')); },
    step_card(dt, i) { if (this.t > 2.9 || i.go && this.t > .5) this.enter(this.cup ? 'taiso' : 'troll'); },
    draw_card() { this.hud.dayCard(this.title, this.t); },

    // ---------- The bout card ----------
    enter_vs(o) { this.bout = o; this.card.seen[o.kind] = 1; this.struck = false; this.hud.quiet(); this.snd.music(null); this.snd.level('engine', .1, .5); const [a, b, c] = FM.PROFILE[o.kind]; this.tell(`The Master versus ${FM.SPECIES[o.kind].name}. Blood type: ${a}. Likes: ${b}. Dislikes: ${c}`); },
    step_vs(dt, i) { if (!this.struck && this.t > .28) { this.struck = true; this.snd.fxPlay('hit'); } if (this.t > 3.7 || i.go && this.t > .7) this.enter('fight', this.bout); },
    corners(t) { // the red one, the blue one and the speed lines. Gives how far off the screen the two of them still are
      const w = this.world, R = this.R, d = w.dyn, off = calm ? 0 : (1 - clamp(t / .22)) * 4, cam = { eye: [0, 0, 6], to: [0, 0, 0], fov: 30 };
      w.cam = { ...cam, f: [0, 0, -1], right: [1, 0, 0], up: [0, 1, 0] };
      R.begin({ ...cam, near: .1, far: 60, fov: cam.fov * D2R, sun: [.25, .7, 1], sunC: [.95, .88, .76], amb: [.52, .52, .60], fog: [900, 1000], fogC: [.05, .07, .2], time: w.t });
      const flat = { kind: 2, aff: 0, depth: false }, dark = c => c.map(x => x * .45), red = [.86, .2, .11], blue = [.12, .38, .80];
      d.quad([-4 - off, 3, -2], [.55 - off, 3, -2], [-.55 - off, -3, -2], [-4 - off, -3, -2], [0, 0, 1, 1], red, dark(red)); d.quad([.62 + off, 3, -2], [4 + off, 3, -2], [4 + off, -3, -2], [-.48 + off, -3, -2], [0, 0, 1, 1], blue, dark(blue));
      for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, y = 1.45 - i * .24, q = calm ? .4 : (t * (1.6 + i % 3 * .5) + i * .37) % 1, x = s * (3.6 - q * 3.1); d.tri([x + s * off, y, -1.9], [x + s * (1.5 + off), y + .035, -1.9], [x + s * (1.5 + off), y - .035, -1.9], s < 0 ? [1, .62, .4] : [.55, .8, 1]); }
      R.flush(d, flat); return off;
    },
    draw_vs() {
      const w = this.world, { kind, lb } = this.bout, sp = FM.SPECIES[kind], t = this.t, off = this.corners(t);
      FM.drawFree(this.R, w.master, M.mul(M.move(-1.12 - off, -1.0, 0), M.ry(.3), M.scale(2.5)), { left: [-.16, .27, .2], right: [.16, .31, .22], nod: .04, lean: Math.sin(t * 2) * .01 });
      const len = kind === 'vend' ? 1.62 : kind === 'mola' ? 1.5 : 2.2; w.drawCatch(sp.model, [1.2 + off, kind === 'vend' ? 0 : .5, 0], kind === 'vend' ? [-.35, 0, 1] : [-1, .12, .42], len, { speed: 6, swim: .7 });
      this.hud.versus(kind, lb, t);
    },

    // ---------- Faces ----------
    // His eyes, and nothing else. The fish has the last word, if he has any rank.
    closeUp(look, fov) {
      const w = this.world, b = M.move(0, .1, 0); at(w, { eye: [.16, 1.93, 1.75], to: [0, 1.905, .45], fov, sun: [.4, .5, .9] }, FM.light(this.clock || 11));
      w.drawBoat(b, { cabin: true }); w.drawMaster(b, { lift: -.2, swing: .6, load: 0, pull: [3, 0, 5], look, lean: .02 });
    },
    stepCut(dt) { const c = this.cut; c.t += dt; if (c.t > (c.who === 'him' ? 1.1 : .9)) { this.cut = c.who === 'him' && this.fight.sp.boss ? { who: 'fish', t: 0 } : null; if (this.cut) this.chat('stare', true); } },
    drawCut(dt) { const c = this.cut; if (c.who === 'him') { this.closeUp('fierce', 10 - c.t * .8); this.hud.panels(c.t); } else this.hud.fishEye(c.t); this.hud.captions(dt, 178); },
  });
  const copy = o => JSON.parse(JSON.stringify(o));
})(globalThis.FM ??= {});
