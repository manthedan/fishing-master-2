/* palace.js: the Hotel Ryugu, from the front door to the microphone: the welcome, the
   guest book, three business cards and one song. caught.js has the hour before dinner. */
(FM => {
  'use strict';
  const { V, M, clamp, mix, ease, calm, blink, WAY, smooth, under, shine, pool, lights, rider, flat, at, talkShot: talk } = FM, PI = Math.PI, H = FM.HUD.prototype;

  // ---------- The rooms ----------

  // Outside, measured from the front step: z is how far down the road.
  const YARD = WAY.y(WAY.end) - WAY.gap(WAY.end) + .1, spot = FM.yard = (x, y, z) => [x, YARD + y, -(WAY.end + 6) + z], EVENING = { fogC: [.09, .035, .20], fog: [14, 120], sunC: [.38, .24, .50], amb: [.36, .27, .47], sun: [.3, .8, .6] };
  FM.outside = (w, { eye, to, fov }, { lamp, doors } = {}) => { under(w, { eye: spot(...eye), to: spot(...to), fov }, EVENING, lamp || [...spot(0, 3, 4), 12], [1.3, .9, .5]); w.deep.bed(922, { ahead: 60, t: w.t }); FM.hotelFront(w, M.move(...spot(0, 0, 0)), { doors }); };

  const INSIDE = { sunC: [.62, .54, .46], amb: [.66, .60, .57], fog: [900, 1000], fogC: [.03, .04, .09], sun: [.35, .8, .6] };
  // Somebody is always going past the window.
  const windows = (w, x, z0, z1) => { const { t } = w, KIND = ['lau', 'nehu', 'kihikihi', 'uu', 'manini', 'kika']; for (const s of x) for (let i = 0; i < 6; i++) { const way = i % 2 ? 1 : -1, len = z1 - z0 + 4, q = ((t * (.5 + i * .13) + i * 3.7) % len) - 2; flat(w, KIND[i], [s, 1.25 + (i * 7 % 5) * .55 + Math.sin(t + i) * .1, way > 0 ? z0 + q : z1 - q], [0, 0, way], .5 + i % 3 * .25, i * 2, [.55, .75, 1]); } w.R.flush(w.dyn, { tex: FM.T.reef, kind: 2 }); };
  const room = (w, r, floor, tint) => { const { R } = w, T = FM.T; R.draw(r.floor, { tex: T[floor], tint }); R.draw(r.wall, { tex: T.wall, tint }); R.draw(r.trim, { tint }); R.draw(r.glass, { kind: 2, tint }); };
  const lobby = (w, cam) => {
    const { R, deep: D, t } = w, T = FM.T; under(w, cam, INSIDE); room(w, D.lobby, 'carpet'); windows(w, [-7.88], -5.4, 7.4); R.draw(D.desk.wood, { m: M.move(0, 0, -3.6) }); R.draw(D.desk.keys, { m: M.move(0, 0, -3.6), tex: T.keys }); R.draw(D.trophy, { m: M.mul(M.move(4.6, 2.4, -5.96), M.scale(1.3)) });
    // The time in Kona, in Tokyo, and here.
    [[21, 40], [16, 40], null].forEach((c, i) => { const x = -1.9 + i * 1.9, m = M.mul(M.move(x, 3.5, -5.94), M.scale(.86)), min = c ? c[1] + t / 60 : t * 60, hr = c ? c[0] + min / 60 : min / 60; R.draw(D.dial, { m, tex: T.clock, kind: 2 }); for (const [a, len, wide] of [[min / 60, .36, .022], [hr / 12, .24, .034]]) { const s = Math.sin(a * 2 * PI), k = Math.cos(a * 2 * PI); w.dyn.quad([s * len - k * wide, k * len + s * wide, .02], [s * len + k * wide, k * len - s * wide, .02], [k * wide, -s * wide, .02], [-k * wide, s * wide, .02], [0, 0, 1, 1], [.1, .07, .07]); } R.flush(w.dyn, { m, kind: 2, aff: 0 }); });
  };
  // Someone who swims, standing up for the occasion. bow: forward, in radians.
  const stand = (x, y, z, face, bow, L) => M.mul(M.move(x, y, z), M.ry(face), M.rx(bow), M.rx(-PI / 2), M.scale(L), M.move(0, 0, .5));
  const staff = (w, kind, x, z, face, bow, L, hat, y = 0) => { const m = stand(x, y, z, face, bow, L), { R, deep: D } = w; R.draw(D.swim[kind], { m, tex: FM.T.reef, bend: [.02, 5, w.t * 3 + x, 0], tint: [1.15, 1.12, 1.08] }); if (hat) R.draw(D.cushion, { m: M.mul(m, M.move(0, .13, .36), M.rx(.55), M.scale(.42, .8, .42)), tint: [1.2, .5, 1.1] }); return m; };
  // A marlin in a necktie. y: how high he is holding his card. Returns where the card is.
  const FIN = .51, BELLY = .115, guest = FM.gentleman = (w, x, z, face, L, y, o = {}) => {
    const r = Math.hypot(FIN, BELLY) * L, bow = Math.max(0, Math.acos(clamp(y / r)) - Math.atan(BELLY / FIN)), m = stand(x, o.y || 0, z, face, bow, L); w.drawFish('marlin', m, { swim: .25, speed: 3, arch: 0, ...o }); w.R.draw(w.deep.tie, { m }); return M.at(m, [0, -BELLY - .012, .01]);
  };
  const hall = FM.hall = (w, cam, { L = INSIDE, tint, crowd = 1, wave = 0 } = {}) => { // the big room, laid for dinner
    const { R, deep: D, t } = w; under(w, cam, L); room(w, D.hall, 'tatami', tint); windows(w, [-5.88, 5.88], -4.4, 10.4); R.draw(D.stage, { tint }); R.draw(D.screen, { tex: FM.T.gold, tint });
    if (crowd) [['lau', -4.4, .4], ['kala', -4.5, 1.9], ['uhu', -4.4, 3.4], ['humu', -4.5, 4.9], ['kika', 4.4, .4], ['manini', 4.5, 1.9], ['kihikihi', 4.4, 3.4], ['uu', 4.5, 4.9]].forEach(([k, x, z], i) => { const s = Math.sign(-x); R.draw(D.cushion, { m: M.move(x, 0, z), tint }); R.draw(D.tray, { m: M.mul(M.move(x + s * .85, 0, z), M.ry(s * PI / 2)), tint }); staff(w, k, x, z, s * PI / 2, .08 + Math.sin(t * 1.5 + i * 1.3) * .03, .95, false, .1); });
    for (let i = 0; i < 6; i++) R.draw(w.shore.lamp, { m: M.mul(M.move(-4.5 + i * 1.8, 3.95 + Math.sin(t + i) * .02, -1.2), M.scale(.95)), tex: FM.T.lamp, kind: 2, tint: V.mul([1, .92, .84], (tint?.[0] ?? 1) * .5 + .5) });
  };
  const manager = (w, o = {}, x = 0, z = -4.55, face = 0, y = 0) => FM.drawFolk(w.R, w.deep.otohime, M.mul(M.move(x, y, z), M.ry(face)), { l: [-.03, -.72, .62], r: [.03, -.72, .62], ...o }); // hands folded
  const master = (w, x, z, face, pose, y = 0) => { w.chairAt(x, z, face, y); return w.free(x, z, face, pose, y); }, SAT = { left: [.26, .2, .22], right: [-.26, .2, .22] };

  Object.assign(FM, { lobby, manager, staff });

  // ---------- Welcome ----------

  const DESK = { eye: [.55, 1.62, -1.0], to: [0, 1.38, -4.55], fov: 31 }, lines = FM.HOTEL, speak = (words, cam = DESK, o = {}) => talk(words, { draw(g, w, t) { lobby(w, cam); manager(w, { nod: .12 * Math.exp(-(((t - .5) / .3) ** 2)) * 2, lean: -.5 * Math.exp(-(((t - .5) / .3) ** 2)) }); }, ...o }), GATE = ['lau', 'kihikihi', 'humu', 'uhu', 'kala', 'mask', 'manini', 'kika', 'hinalea', 'uu'];
  const WELCOME = [
    { len: 5.4, say: lines.front, start(g) { g.snd.music('lobby'); }, draw(g, w, t) { const m = M.mul(M.move(...spot(-.4, 1.1, 21 - t * 1.9)), M.ry(PI + .05)); FM.outside(w, { eye: [-3.3, 1.7 + t * .16, 29 - t * .7], to: [.9, 8.3 - t * .12, 0], fov: 54 }, { lamp: [...(g.lampAt || spot(0, 2, 20)), 12] }); g.lampAt = rider(w, m, { beat: t * 5, rod: true, sway: Math.sin(t * 1.6) * .3 }).lamp; shine(w, g.lampAt, 1.5, [.4, .26, .12]); lights(w); } },
    { len: 4, soft: true, say: lines.party, draw(g, w, t) { FM.outside(w, { eye: [-1 + t * .25, 1.6, 8.6], to: [.1, 1.32, 1], fov: 44 }); [-2.55, -1.72, 1.72, 2.55].forEach((x, i) => { const p = spot(x, 1.72, 2.2); w.dyn.quad(V.add(p, [-.37, 1.48, 0]), V.add(p, [.37, 1.48, 0]), V.add(p, [.37, -1.48, 0]), V.add(p, [-.37, -1.48, 0]), [i / 4, 0, (i + 1) / 4, 1], [1.05, 1.05, 1.05]); }); w.R.flush(w.dyn, { tex: FM.T.party, kind: 2, aff: 0 }); } },
    { len: 4.6, say: lines.staff, start(g) { g.snd.fxPlay('desk'); }, draw(g, w, t) { lobby(w, { eye: [.35, 1.72, -2.4], to: [0, 1.05, 4.5], fov: 50 }); GATE.forEach((k, i) => { const s = i % 2 ? 1 : -1, z = 5.2 - (i >> 1) * 1.35; staff(w, k, s * 1.75, z, -s * PI / 2, .95 * smooth(t, .3 + (i >> 1) * .22, .9 + (i >> 1) * .22), 1.15, true); }); rider(w, M.mul(M.move(0, .42 + Math.sin(t * 2) * .03, 7.2 - t * .95), M.ry(PI)), { beat: t * 4, stroke: .3, pose: SAT }); } },
    { len: 3.6, soft: true, say: lines.slippers, draw(g, w, t) { lobby(w, { eye: [1.5, .72, 3.5], to: [.12, .08, 1.3], fov: 44 }); const { R, deep: D } = w; master(w, -.62, .9, .25, SAT); R.draw(D.slippers, { m: M.mul(M.move(-.35, .01, 1.95), M.ry(.25), M.scale(1.25)) }); for (const [x, z, a] of [[.38, 1.86, -.2], [.92, 1.62, .35]]) R.draw(D.slippers, { m: M.mul(M.move(x, .01, z), M.ry(a), M.scale(1.25)) }); w.honu.draw(M.mul(M.move(.72, .13, .95), M.ry(.12), M.rx(.12 + Math.sin(t * 2) * .02)), .1, FM.T.honu); } },
    speak(lines.hello),
    { len: 3.4, soft: true, say: lines.silence, draw(g, w, t) { lobby(w, { eye: [.75, 1.32, 5.1], to: [.12, 1.12, 1.6], fov: 33 }); master(w, -.62, 1.6, 0, { ...SAT, turn: .85 * smooth(t, .7, 1.3), nod: .06 }); const m = staff(w, 'humu', .92, 1.75, -.35 - .5 * smooth(t, 1.7, 2.1), .04, 1.15, true); w.R.draw(w.shore.crate, { m: M.mul(M.move(1.75, 0, 1.4), M.scale(.62)) }); } },
    speak(lines.dinner, { eye: [.2, 1.55, -2.2], to: [0, 1.43, -4.55], fov: 27 }),
    { len: 4, soft: true, say: lines.clocks, draw(g, w) { lobby(w, { eye: [0, 2.9, .9], to: [0, 3.05, -5.9], fov: 40 }); ['KONA', 'TOKYO', 'RYŪGŪ'].forEach((s, i) => { const p = w.R.project([-1.9 + i * 1.9, 2.88, -5.9]); if (p) g.hud.text(s, p[0], p[1], { align: 'center' }); }); } },
    talk(lines.guest, { draw(g, w, t) { const { R, deep: D } = w; lobby(w, { eye: [4.0 - t * .04, 1.62, -2.1], to: [4.15, 1.12, -4.4], fov: 32 }); R.draw(D.tray, { m: M.mul(M.move(4.2, 0, -4.45), M.scale(1.7, 3.45, 1.5)) }); R.draw(D.cushion, { m: M.mul(M.move(4.2, .95, -4.45), M.scale(1.1, .8, 1.1)) }); R.draw(D.slippers, { m: M.mul(M.move(4.2, 1.03, -4.42), M.ry(-.3), M.rx(.25), M.scale(1.3)), tint: [1.3, 2.6, 1.6] }); } }),
    talk(lines.robe, { draw(g, w, t) { lobby(w, { eye: [.35, 1.3, 4.6], to: [0, 1.1, 1.6], fov: 32 }); master(w, 0, 1.6, 0, { ...SAT, turn: t > 3.4 && t < 5 ? .12 * Math.sin((t - 3.4) * 4) : 0 }); } }),
    speak(lines.book),
  ];

  const film = (g, list, then) => g.enter('film', { list, skip: 'shot', end: then });
  Object.assign(FM.Game.prototype, {
    part_hotel() { this.chapter('hotel', () => film(this, WELCOME, () => this.enter('guests'))); },
    part_cards() { this.hush(); this.snd.music('lobby'); if (this.deep.round) this.enter('meishi'); else film(this, [talk(lines.cards, { draw(g, w, t) { hall(w, { eye: [.6, 1.7, 2.4], to: [0, 1.5, -2.6], fov: 34 }); manager(w, { lean: -.4 * Math.exp(-(((t - .5) / .3) ** 2)) }, 0, -2.2, 0, .32); } })], () => this.enter('meishi')); },
    part_song() { this.hush(); film(this, [talk(lines.song, { draw(g, w, t) { hall(w, { eye: [-.5, 1.7, 1.6], to: [.3, 1.55, -2.6], fov: 34 }); w.R.draw(w.deep.machine, { m: M.move(1.5, .32, -2.7) }); manager(w, { twist: .25, l: [.8, .2, .5] }, 0, -2.2, 0, .32); } })], () => this.enter('song')); },

    // ---------- The guest book ----------
    enter_guests() { const f = this.card.fish; this.snd.music('lobby'); this.entries = Object.keys(FM.REVIEWS).filter(k => f[k]); this.page = 0; this.leaf(); },
    leaf() { this.t = 0; this.snd.fxPlay('cut'); this.tell('Guest book. ' + (this.entries.length ? this.entries.slice(this.page * 4, this.page * 4 + 4).map(k => `${FM.SPECIES[k].name}: ${FM.REVIEWS[k][0]}`).join(' ') : FM.NO_REVIEWS.join(' '))); },
    step_guests(dt, i) { if (this.t > 14 || i.go && this.t > .6) { if (++this.page * 4 < this.entries.length) this.leaf(); else { this.passed('cards'); this.go(); } } },
    draw_guests() { this.hud.guestBook(this.entries.slice(this.page * 4, this.page * 4 + 4), this.page + 1, Math.max(1, Math.ceil(this.entries.length / 4)), this.t); },

    // ---------- Business cards ----------
    enter_meishi() { const who = ['komusubi', 'ozeki', 'yokozuna'][this.deep.round]; this.duel = new FM.Cards(who); this.wait = 0; this.word = null; this.hud.quiet(); this.say('card', 1.6); this.tell(`Business cards with ${FM.SPECIES[who].name}. Hold the reel to lower your card. Let go when it is just below his.`); },
    step_meishi(dt, i) {
      const c = this.duel, { snd } = this; if (this.t > 1.5) c.step(dt, i); if (this.word) this.word.t += dt;
      for (const e of c.events.splice(0)) {
        if (e.type === 'turn') this.tell('Your turn. Hold, and let go just below his card.');
        if (e.type === 'good') { snd.fxPlay('bow'); snd.fxPlay('good', Math.min(3, e.k)); if (e.just) this.say('just', .8); this.tell(e.just ? 'Exactly lower.' : 'Lower. Good.'); }
        if (e.type === 'fault') { snd.fxPlay('rude'); this.word = { str: FM.MANNERS[e.why], t: 0 }; this.tell(FM.MANNERS[e.why]); }
        if (e.type === 'over') { const d = this.deep, ok = e.how === 'deep', last = d.round === 2; this.say(ok ? 'traded' : 'rude2', 2, !ok); snd.fxPlay(ok ? 'bell' : 'lost'); this.word = { str: FM.MANNERS[e.how], t: 0 }; this.passed(last ? 'song' : 'cards', { round: d.round + 1, cards: d.cards + (ok ? 1 : 0), p2: d.p2 + c.pearls }); }
      }
      if (c.done && ((this.wait += dt) > 7 || this.wait > 2.6 && i.go)) { if (this.deep.part === 'cards') this.enter('meishi'); else this.go(); }
    },
    draw_meishi(dt) {
      const w = this.world, { R } = w, c = this.duel, y = h => .08 + h * 1.17, L = { komusubi: 2.3, ozeki: 2.45, yokozuna: 2.6 }[c.who], a = calm ? 1 : smooth(this.t, 0, 1.2), up = c.done === 'deep' ? smooth(this.wait, .6, 1.8) : 0, mine = mix(c.mine, .82, up), his = mix(c.his, .95, up);
      hall(w, { eye: [.52, mix(1.9, 1.22, a), mix(7.4, 5.7, a)], to: [.52, 1.12, 0], fov: 36 });
      const hold = [mix(-.24, -.52, mine), y(mine), 0], card = guest(w, 2.42, -.2, -PI / 2 + .42, L, y(his)); if (c.k || c.state !== 'his') hold[1] = y(mine);
      master(w, -1.08, 0, PI / 2, { hold, lean: -(1 - mine) * 1.22 - .02, nod: -.1 + (1 - mine) * .1, look: c.done === 'rude' ? 'shut' : 'face' });
      for (const [p, tilt] of [[hold, .5], [V.add(card, [-.1, 0, 0]), -.5]]) { const q = (u, v) => V.add(p, [u * .1 * Math.cos(tilt), u * .1 * Math.sin(tilt), v * .075]); w.dyn.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), [0, 0, 1, 1], [1.25, 1.25, 1.2], [1.05, 1.05, 1], [0, 1, 0]); const f = (u, v) => V.add(p, [u * .09, v * .052, .08]); w.dyn.quad(f(-1, 1), f(1, 1), f(1, -1), f(-1, -1), [0, 0, 1, 1], [1.25, 1.25, 1.2]); }
      R.flush(w.dyn, { aff: 0, kind: 2 });
      const line = h => R.project([0, y(h), .1])?.[1] ?? 0; this.hud.duel(c, { his: line(c.his), low: line(c.his - c.win), mine: line(c.mine) }, this.t, this.deep.round); if (this.word && this.word.t < 2.4 && !this.hud.call) this.hud.text(this.word.str, 160, 196, { align: 'center', col: '#ffef9a' });
      if (c.done && this.wait > 2.2) this.hud.twoCards(c.who, this.wait - 2.2); this.hud.captions(dt, 87);
    },
  });

  H.star = function (x, y, r, col) { this.shape(Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5 - PI / 2, q = i % 2 ? r * .44 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), col); };
  H.guestBook = function (rows, page, pages, t) {
    const g = this.g, ink = '#2a1a16'; this.fill('#4a1626'); for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) if ((i + j) % 2) this.fill('#571d2f', i * 28 - 8, j * 28 - 6, 28, 28); this.fill('#d9c79a', 13, 13, 298, 218); this.fill('#f4ecd6', 10, 10, 298, 216); g.strokeStyle = '#b8402e'; g.lineWidth = 1; g.strokeRect(14.5, 14.5, 289, 207);
    this.mincho('御宿帳', 26, 34, 25, { align: 'left', col: ink }); this.text('GUEST BOOK', 112, 24, { s: 2, col: ink, edge: null }); this.text('WHAT OUR GUESTS SAY ABOUT YOU', 112, 41, { col: '#8a4a36', edge: null }); this.fill('#b8402e', 22, 52, 275, 1);
    if (!rows.length) { FM.NO_REVIEWS.forEach((s, i) => this.text(s, 159, 110 + i * 16, { align: 'center', col: ink, edge: null })); }
    rows.forEach((k, i) => {
      const y = 62 + i * 38, age = calm ? 9 : t - .25 - i * .55, sp = FM.SPECIES[k], [str, stars] = FM.REVIEWS[k]; if (age < 0) return; this.text((sp.title || sp.name).replace(/^AʻU, /, ''), 46, y, { col: '#a03322', edge: null }); for (let q = 0; q < 5; q++) this.star(250 + q * 11, y + 3, 5, q < stars ? '#d99a1e' : '#d8ccb0'); this.text(str.slice(0, Math.floor(age * 40)), 46, y + 13, { col: ink, edge: null }); this.fill('#cfc1a0', 22, y + 28, 275, 1);
      g.fillStyle = ink; g.beginPath(); g.ellipse(33, y + 9, 9, k === 'mola' ? 8 : 4, -.2, 0, 7); g.fill(); this.shape(k === 'vend' ? [[26, y], [40, y], [40, y + 18], [26, y + 18]] : [[26, y + 10], [20, y + 5], [21, y + 16]], ink); // signed, in the only way he could
    });
    if (pages > 1) this.text(`${page} / ${pages}`, 294, 212, { align: 'right', col: '#8a4a36', edge: null }); if (t > 1.5 && blink(t, 2)) this.text(`PRESS ${FM.KEY.reel}`, 159, 212, { align: 'center', col: '#a03322', edge: null });
  };
  // Whose card is where: a dotted line at his, and under it the inch and a half that is polite.
  H.duel = function (c, q, t, round) {
    const g = this.g, sp = FM.SPECIES[c.who], on = c.state === 'mine' && !c.done; this.big('名人', 40, 18, 24); this.text('THE MASTER', 12, 34); this.big(sp.jp, 312, 18, 22, { max: 130, align: 'right', fill: ['#f2fbff', '#8fd3ff', '#2a6fe0'] }); this.text(sp.title || sp.name, 310, 34, { align: 'right' });
    if (!c.done && t > 1.4) {
      if (c.state !== 'his') { this.fill(on ? 'rgba(125,245,160,.42)' : 'rgba(125,245,160,.2)', 86, q.his, 150, Math.max(3, q.low - q.his)); }
      g.fillStyle = '#fff'; for (let x = 20; x < 300; x += 8) g.fillRect(x, Math.round(q.his) - 1, 4, 1); this.text('HIS CARD', 300, q.his - 10, { align: 'right', col: '#a8e4ff' });
      this.shape([[48, q.mine], [38, q.mine - 5], [38, q.mine + 5]], '#ffd84a'); this.text('YOURS', 35, q.mine - 3, { align: 'right', col: '#ffd84a' });
      this.text(on ? c.low ? 'LET GO JUST BELOW HIS' : `HOLD ${FM.KEY.reel} TO LOWER YOUR CARD` : c.state === 'his' ? c.k ? 'NOW HE LOWERS HIS' : 'HE HOLDS OUT HIS CARD' : c.state === 'back' ? 'ONCE MORE' : '', 160, 210, { align: 'center', col: on ? '#ffef9a' : '#fff' }); if (on) this.bar(110, 224, 100, 3, 1 - c.age / c.wait, ['#fff', '#ffd84a']);
    }
    for (let i = 0; i < 3; i++) { g.globalAlpha = i < 3 - c.faults ? 1 : .22; this.flower(18 + i * 15, 52, .17, ''); g.globalAlpha = 1; } this.text('HIS PATIENCE', 66, 49, { col: '#ffb3a0' });
    c.dips.forEach((_, i) => { g.fillStyle = '#0c1638'; g.beginPath(); g.arc(306 - i * 13, 52, 5, 0, 7); g.fill(); g.fillStyle = c.marks[c.dips.length - 1 - i] ? c.marks[c.dips.length - 1 - i] > 1 ? '#ffd84a' : '#7df5a0' : '#55618c'; g.beginPath(); g.arc(306 - i * 13, 52, 3.4, 0, 7); g.fill(); });
  };
  H.twoCards = function (who, t) { // his has one word on it. It is enough
    const g = this.g, k = calm ? 1 : smooth(t, 0, .4), put = (x, y, a, W, fn) => { g.save(); g.translate(x, y + (1 - k) * 200); g.rotate(a); this.fill('rgba(0,0,0,.35)', 3 - W / 2, -38, W, 84); this.fill('#fbfaf4', -W / 2, -42, W, 84); fn(); g.restore(); }, [jp, a, b] = FM.CARDS[who], ink = '#1a1a22'; this.fill(`rgba(6,10,30,${.6 * k})`);
    put(72, 112, -.05, 112, () => { this.mincho('名人', 0, 0, 34, { col: ink }); }); put(222, 118, .04, 166, () => { g.fillStyle = '#1f62c4'; g.beginPath(); g.arc(-73, -29, 5, 0, 7); g.fill(); this.text(a, 6, -32, { col: '#1f4a8c', edge: null, align: 'center' }); this.mincho(jp, 0, 1, Math.min(32, 140 / [...jp].length), { col: ink }); if (b) this.text(b, 0, 26, { col: ink, edge: null, align: 'center' }); });
    this.text('YOURS', 72, 164, { align: 'center' }); this.text('HIS', 222, 170, { align: 'center' }); if (t > .6 && blink(t, 2)) this.text(`PRESS ${FM.KEY.reel}`, 160, 206, { align: 'center', col: '#ffef9a' });
  };

  // ---------- One song ----------

  const SONG = FM.SONG, DIM = { sunC: [.50, .40, .45], amb: [.55, .46, .56], fog: [900, 1000], fogC: [.02, .02, .06], sun: [.3, .8, .7] }, SHADE = [.42, .36, .50], STAGE = [0, -2.55], TONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, step = n => TONE[n[0]] + 12 * n.slice(-1);
  const SHOTS = [ // the intro, one for each line, and the bow
    t => ({ eye: [mix(-2.6, .4, smooth(t, 0, 6)), 2.3, 7.6 - t * .12], to: [0, 1.25, -2.6], fov: 40 }), t => ({ eye: [1.25 - t * .03, 1.6, .7], to: [.1, 1.42, -2.55], fov: 33 }), null, t => ({ eye: [.42, 1.72, -.75 - t * .03], to: [0, 1.62, -2.55], fov: 25 }), t => ({ eye: [-1.45 + t * .08, 2.0, -4.0], to: [.35, 1.15, 2.6], fov: 46 }), t => ({ eye: [0, 1.9, 6.4 + t * .1], to: [0, 1.35, -2.6], fov: 37 }),
  ];
  // The song for somebody who only listens. Before each line: what it says, and which of its words are shaken. Then the moment for that.
  const CUES = SONG.lines.flatMap(({ from, en, words }, n) => {
    const end = words.length - 1, long = words.flatMap((w, i) => w.long ? [i === end ? 'the last' : ['the first', 'the second', 'the third'][i]] : []), before = n ? SONG.lines[n - 1].words : [];
    return [[Math.max(from - 3, (before[before.length - 1]?.long || 0) + .5), `${end + 1} words, shake ${long.join(' and ')}. ${en.toLowerCase().replace(/^\w|(?<=\. )\w|k(?=ona)/g, s => s.toUpperCase())}.`], ...words.filter(w => w.long).map((w, i) => [w.long - .1, i ? 'And shake it.' : 'Shake it.'])];
  });
  Object.assign(FM.Game.prototype, {
    enter_song() { this.sing = new FM.Karaoke(); this.scored = null; this.fist = this.led = this.cued = 0; this.hud.quiet(); this.snd.level('sea', 0); this.snd.music('jihanki'); this.tell('Karaoke. A whistle plays him the tune. Hold the reel while it sounds, and let go when it stops. Where it shakes, press left and right by turns.'); },
    step_song(dt, i) {
      const k = this.sing, { snd } = this; if (this.scored) return this.applause(dt, i);
      const real = snd.where(); if (real > 0 && Math.abs(real - k.t) < 1) dt = Math.max(0, dt + clamp((real - k.t) * .12, -dt * .5, dt * .5)); // the picture follows the band
      k.step(dt, i); this.fist = ease(this.fist, k.wave / 4, 8, dt); const m = k.mora; snd.sing(m?.note, m?.say, k.on && !!m, k.wave);
      for (let q; (q = SONG.morae[this.led]) && q.at < k.t + .12; this.led++) snd.guide(q.note, q.at - k.t, q.len, q.long && SONG.beat * .7); while (CUES[this.cued]?.[0] < k.t) this.tell(CUES[this.cued++][1]);
      for (const e of k.events.splice(0)) {
        if (e.type === 'sour') snd.fxPlay('rude'); if (e.type === 'shake') snd.fxPlay('good', Math.min(3, e.n)); if (e.type === 'over') { snd.sing(null); snd.fxPlay('roll'); this.scored = { n: k.score, t: 0 }; this.passed('tsuri', { song: k.score, p3: Math.round(k.score * .4) }); }
      }
    },
    applause(dt, i) { const s = this.scored, was = s.t; s.t += dt; if (was < 1.7 && s.t >= 1.7) { this.snd.music(null); this.snd.fxPlay('bell'); this.tell(`${s.n} points. ${FM.verdict(s.n)}`); } if (s.t > 9 || s.t > 2.6 && i.go) this.go(); },
    draw_song() {
      const w = this.world, { R, deep: D, t } = w, k = this.sing, T = k.t, line = SONG.lines.findIndex(l => T < l.to + .5), n = this.scored || line < 0 ? 5 : T < SONG.lines[0].from - .6 ? 0 : 1 + line, since = n && n < 5 ? T - (n > 1 ? SONG.lines[n - 2].to + .5 : SONG.lines[0].from - .6) : n ? T - SONG.lines[3].to : T, cam = SHOTS[n];
      if (!cam) this.video(w, since); else {
        hall(w, cam(since), { L: DIM, tint: SHADE }); const on = k.on && k.mora, beat = Math.sin(T / SONG.beat * PI), x = STAGE[0], z = STAGE[1], shake = calm ? 0 : Math.sin(t * 34) * .02 * this.fist, end = n === 5 ? smooth(since, .4, 1.4) : 0;
        master(w, x, z, 0, { right: [-.07, .60 - end * .3, .24], left: V.lerp([.26, .2, .3], [.30, .44 + shake, .36], this.fist), lean: (on ? .06 : 0) - end * .75, side: Math.sin(T / SONG.beat * PI / 2) * .05, nod: on ? -.12 : .06, turn: .06, look: on || end ? 'shut' : 'face' }, .32);
        const hips = M.move(x, .32 + .565, z), at = M.at(M.mul(hips, M.rx(-((on ? .06 : 0) - end * .75))), [-.045, .56 - end * .3, .26]); R.draw(D.mic, { m: M.mul(M.move(...at), M.rx(-.62)) }); R.draw(D.machine, { m: M.mul(M.move(2.5, .32, -3.1), M.ry(-.3)) }); R.draw(D.ball, { m: M.mul(M.move(0, 3.75, 1.2), M.ry(t * .5)) });
        if (n === 4 || n === 5) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) guest(w, s * (1.5 + i * 1.25), 3.4 + i * 1.3, PI, 2.1, 1.0, { swim: .2 }); // the three gentlemen, and one who came for the food
        // Mirror ball, spotlight, and small lights in the audience.
        for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * .32, r = 1.2 + (i * 7 % 11) * .46, c = [[.5, .16, .34], [.14, .34, .5], [.46, .38, .12]][i % 3]; pool(w, [Math.cos(a) * r, .03, 1.6 + Math.sin(a) * r * 1.2], .34, c); shine(w, [Math.cos(a) * 5.2, 1.7 + (i * 5 % 7) * .34, clamp(1 + Math.sin(a) * 5, -3.9, 9)], .26, V.mul(c, .8)); }
        pool(w, [x, .345, z], 1.35, [.42, .36, .26]); shine(w, [0, 3.75, 1.2], .8, [.3, .3, .36]); if (n === 4) for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, sw = Math.sin(T / SONG.beat * PI / 2) * .16; shine(w, [s * (.5 + i * .34) + sw, 1.25 + (i * 5 % 3) * .1, 2.6 + (i >> 1) * .5], .2, i % 3 ? [.2, .7, .9] : [.9, .3, .6]); } lights(w);
      }
      if (this.scored) this.hud.score(this.scored); else this.hud.karaoke(k, t, line);
    },
    video(w, t) { // every karaoke film has somebody walking in the rain. Here it is only the machine
      const L = FM.light(18.4), dim = { ...L, sunC: V.mul(L.sunC, .35), amb: V.mul(L.amb, .5) }; at(w, { eye: [2.9 - t * .12, 1.75, 5.2], to: [.25, 1.78, .2], fov: 36 }, FM.NIGHT || dim); w.drawHarbor({ palms: [[-7.4, -8.4, .3, 1.1]], strings: [], land: true, lit: false, vend: M.move(-.1, 1, 0) }); pool(w, [-.1, 1.02, .9], 1.7, [.20, .24, .28]); shine(w, [-.1, 1.9, .5], 1.9, [.10, .13, .17]); lights(w); w.rain(1);
    },
  });
  FM.verdict = n => FM.VERDICTS.find(([min]) => n >= min)[1];

  H.karaoke = function (k, t, n) {
    const g = this.g, T = k.t, l = SONG.lines[n]; this.fill('rgba(0,0,0,.35)', 0, 0, 320, 13); this.text('LONGING FOR A VENDING MACHINE', 6, 3, { col: '#ffb3d0', edge: null }); this.text(`WORD ${Math.min(k.k + 1, SONG.words.length)} OF ${SONG.words.length}`, 314, 3, { align: 'right', edge: null });
    if (T < 5) { this.mincho('自販機恋歌', 160, 116, 40, { alpha: smooth(T, .6, 1.4) * (1 - smooth(T, 4.2, 4.9)) }); if (T > 1.4 && T < 4.4) this.text('WORDS: A MACKEREL. MUSIC: HIS WIFE.', 160, 144, { align: 'center' }); return; }
    if (!l || T < l.from - 2.6) return;
    // The tune, going by.
    const X = 20, W = 280, Y = 56, from = l.from - .4, span = l.to - l.from + .8, px = s => X + (s - from) / span * W; this.fill('rgba(10,12,40,.62)', X - 8, 17, W + 16, 46); for (let i = 1; i < 4; i++) this.fill('rgba(255,255,255,.10)', X - 8, 17 + i * 11, W + 16, 1);
    for (const w of l.words) for (const m of w.morae) { const y = Y - (step(m.note) - step('E3')) * 2.45, a = px(m.at), b = px(m.at + m.len) - 1.5, got = clamp((T - m.at) / m.len) * (b - a), here = w.n === k.k && k.on; this.fill('#0c1638', a - 1, y - 1, b - a + 2, 6); this.fill(w.n < k.k ? k.marks[w.n] > .7 ? '#ffd84a' : '#7a86b4' : '#cfe0ff', a, y, b - a, 4); if (w.n === k.k && got > 0) this.fill(here ? '#ff5aa0' : '#8a94b8', a, y, got, 4); }
    if (T > from) { this.fill('#fff', px(T), 18, 1, 44); if (k.on) { g.fillStyle = '#ff5aa0'; g.beginPath(); g.arc(px(T), k.mora ? Y - (step(k.mora.note) - step('E3')) * 2.45 + 2 : 60, 4, 0, 7); g.fill(); } } else { const c = Math.ceil((from - T) / SONG.beat); if (c < 5) for (let i = 0; i < c; i++) { g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(X + 4 + i * 12, 88, 4, 0, 7); g.fill(); } }
    // The words, coloured in as they are sung.
    const gap = 9, total = l.jp.reduce((a, s) => a + [...s].length, 0), size = Math.min(27, (300 - gap * (l.jp.length - 1)) / total); let x = 160 - (total * size + gap * (l.jp.length - 1)) / 2;
    l.words.forEach((w, i) => { const wide = [...l.jp[i]].length * size, q = clamp((T - w.at) / (w.end - w.at)), mid = x + wide / 2; g.lineJoin = 'round'; for (const [col, a, b] of [['#fff', q, 1], ['#ff5aa0', 0, q]]) if (b > a) { g.save(); g.beginPath(); g.rect(x - 3 + (wide + 6) * a, 168, (wide + 6) * (b - a), 40); g.clip(); this.mincho(l.jp[i], mid, 188, size, { col, edge: 5 }); g.restore(); } this.text(l.sung[i], mid, 206, { align: 'center', col: w.n === k.k ? '#ffd84a' : '#fff' }); x += wide + gap; });
    this.text(l.en, 160, 222, { align: 'center', col: '#a8e4ff' }); const w = k.word; if (w && w.line === n) { const on = T > w.at - .1 && T < w.end, shake = w.long && T > w.long && T < w.end; this.text(shake ? 'SHAKE IT! ← → ← →' : on ? `HOLD ${FM.KEY.reel}` : T > from ? 'BREATHE' : `HOLD ${FM.KEY.reel} FOR AS LONG AS EACH WORD LASTS`, 160, 71, { align: 'center', col: shake ? '#ff9ac4' : '#ffef9a' }); if (shake && !calm) { this.arrow('left', 26, 128, 1.1, Math.sin(t * 16) < 0); this.arrow('right', 294, 128, 1.1, Math.sin(t * 16) >= 0); } }
  };
  H.score = function ({ n, t }) { const roll = t < 1.7 && !calm, show = roll ? Math.floor(t * 37) * 17 % 101 : n; this.fill('rgba(8,6,26,.62)', 40, 54, 240, 112); this.text('YOUR SCORE', 160, 64, { align: 'center', col: '#a8e4ff' }); this.big(`${show}`, 160, 104, 62, { fill: n > 65 || roll ? undefined : ['#f2fbff', '#8fd3ff', '#2a6fe0'] }); if (!roll) { this.text(FM.verdict(n), 160, 146, { align: 'center', col: '#ffef9a' }); if (t > 2.6 && blink(t, 2)) this.text(`PRESS ${FM.KEY.reel}`, 160, 206, { align: 'center' }); } };
})(globalThis.FM ??= {});
