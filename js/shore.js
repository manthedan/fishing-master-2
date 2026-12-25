/* shore.js: on dry land. The exercises before each day, the harbour after it, with
   Auntie's shop and the ranking sheet, and the ending. */
(FM => {
  'use strict';
  const { V, M, clamp, mix, calm, at } = FM, smooth = q => { q = clamp(q); return q * q * (3 - 2 * q); };
  const OTHER = { up: 'down', down: 'up', left: 'right', right: 'left' }, COUNT = ['いち', 'に', 'さん', 'し'];
  const TURN = Math.PI + .278, STALL = M.mul(M.move(3, 1, 4), M.ry(TURN)), COUNTER = M.at(STALL, [-.25, 0, -.1]), BESIDE = M.mul(M.move(5.35, 1, 3.3), M.ry(Math.PI + .5));
  const DOCK = { eye: [.6, 2.6, -4.8], to: [.55, 2.3, 4], fov: 53 }, CLOSE = { eye: [2.2, 2.45, 1.2], to: [2.43, 2.25, 4.73], fov: 40 };

  Object.assign(FM.Game.prototype, {
    stallAt: STALL, palms: [[5.6, 7, .4], [-3.9, 6.5, 2.6, .9]],

    // ---------- Morning exercises, on the pier ----------
    enter_taiso() {
      this.ex = new FM.Exercises(); this.mine = { dir: null, t: 9 }; this.tick = 0; this.over = 0; this.nap = this.inked = false;
      this.hud.quiet(); this.snd.music(null); this.snd.level('sea', .16); this.snd.level('engine', 0); this.snd.level('reel', 0); this.snd.fxPlay('rooster'); this.say('morning', 2.4); this.tell('Radio exercises. Each move is called one beat early. Press its arrow on the next beat.');
    },
    step_taiso(dt, i) {
      const ex = this.ex, { cup } = this; this.mine.t += dt;
      if (this.t > .9) { this.tick += dt; ex.step(dt, i); }
      if (this.over) {
        this.over += dt;
        if (!this.inked && this.over > .8) { this.inked = true; const n = cup.stamps[cup.day] = this.nap ? 0 : ex.hits; this.say(this.nap ? 'asleep' : n >= 7 ? 'stamp' : 'nostamp', 2.6, n < 7); this.snd.fxPlay(n >= 7 ? 'stamp' : 'rude'); this.keep(); }
        if (this.over > 3.6 || i.go && this.over > 1.5) this.enter('troll'); return;
      }
      if (i.tap && ex.t < ex.lead - ex.slop) { this.nap = ex.done = true; this.over = .5; this.hud.call = null; }
      for (const e of ex.events.splice(0)) {
        if (e.type === 'bar') { this.snd.bar(e.n, ex.iv); if (e.n) this.tell(ex.moves[e.n - 1]); if (e.n === 5) this.chat('taiso'); }
        if (e.type === 'move') { if (e.hit) { this.mine = { dir: e.dir, t: 0 }; this.snd.fxPlay('good', ex.hits % 3 + 1); } else this.snd.fxPlay('rude'); }
        if (e.type === 'over') this.over = .01;
      }
    },
    draw_taiso(dt) {
      const w = this.world, R = this.R, ex = this.ex, s = w.shore, n = ex.moves.length, m = clamp(Math.floor((this.tick - ex.lead + .3) / ex.iv), 0, n - 1), q = (this.tick - ex.when(m) + .3) / ex.iv, k = q < 0 || q > 1 ? 0 : smooth(q / .26) * (1 - smooth((q - .74) / .26));
      at(w, { eye: [0, 2.35, 6.3], to: [0, 1.72, 0], fov: 44, sun: [.35, .75, .7] }, FM.light(7.15)); w.birds(5, -30, 1, 5);
      w.drawHarbor({ stall: M.mul(M.move(-4.6, 1, -4.4), M.ry(.35)), palms: [[-7.4, -8.4, .3, 1.1], [6.4, -8, 2.5]], land: true });
      const move = ex.moves[m], all = FM.crowdPose(move, k), a = this.mine, his = FM.masterPose(a.dir || 'up', a.dir ? clamp(a.t / .12) * (1 - smooth((a.t - .5) / .3)) : 0);
      w.who('kenji', -1.3, 1.1, 0, all); w.who('auntie', 1.4, .8, 0, all); w.who('bob', 2.5, -.3, 0, FM.crowdPose(OTHER[move], k)); w.who('groom', -2.4, -.2, 0, all); w.who('bride', -3.15, -.5, 0, all); w.who('professor', .1, -1.6, 0, all);
      w.chairAt(0, 1.6, 0); w.free(0, 1.6, 0, this.nap ? { look: 'shut', nod: .42 + Math.sin(w.t * 1.6) * .03, lean: -.1 } : his);
      R.draw(s.crate, { m: M.mul(M.move(1.45, 1, 2.75), M.ry(-.3)) }); R.draw(s.radio, { m: M.mul(M.move(1.45, 1.44, 2.75), M.ry(-.3)) });
      w.honu.draw(M.mul(M.move(-1.5, 1.12, 2.95), M.ry(.4)), k * .95, FM.T.honu);
      if (this.over) { if (!this.nap) this.hud.stampCard(this.cup, this.over - .8); this.hud.captions(dt, this.nap ? 96 : 184); return; }
      if (k > .1) this.hud.big(COUNT[m % 4], 160, 40, 30, { alpha: clamp(k * 1.6) }); this.hud.lane(ex); this.hud.captions(dt, 104);
    },

    // ---------- The harbour in the evening ----------
    evening(cam, face = {}) {
      const w = this.world, t = w.t, s = w.shore, b = w.pose(-6.5, 10.5, Math.PI - .15);
      at(w, cam, FM.light(18.15), .15); w.birds(-12, 40, 3, 4); w.drawBoat(b);
      w.drawHarbor({ stall: STALL, vend: this.cup?.machine && BESIDE, palms: this.palms, strings: [[[1.1, 3.7, 3.4], [6.2, 3.6, 5.2], 8]], torches: [[.9, 6.6], [-2.6, 6.6]], lit: true });
      w.who('auntie', COUNTER[0], COUNTER[2], TURN + Math.sin(t * .4) * .08, { l: [.5, -.45, .75 + Math.sin(t * 2.2) * .08], r: [-.35, -.25 + Math.sin(t * 5) * .10, .9], side: Math.sin(t * .9) * .03, nod: .04, ...face });
      w.chairAt(.3, .9, 0); w.free(.3, .9, 0, { lean: .04, nod: -.04 });
      w.who('groom', -1.35, 5.7, 0, { side: -.1, l: [.5, -.7, .1] }); w.who('bride', -2.0, 5.75, 0, { side: .1, r: [-.4, -.8, .1] });
      const p = w.who('kenji', -4.4, 5.9, .2, { l: [.1, -.5, 1], r: [-.1, -.4, 1] }), hand = M.at(p.body, [0, 1.05, .5]), tip = V.add(hand, [.5, 1.25, 1.9]);
      for (const x of [0, .012]) w.dyn.line(V.add(hand, [x, 0, 0]), V.add(tip, [x, 0, 0]), [.75, .6, .3]); w.dyn.line(tip, [tip[0], 0, tip[2] + .2], [.9, .9, .9]); this.R.flush(w.dyn, { lines: true, kind: 2 });
      w.honu.draw(M.mul(M.move(-.75, 1.12, 1.1), M.ry(.2)), .15, FM.T.honu);
    },
    enter_harbor({ place } = {}) { // place: where he was, if he has been away
      const { cup, run } = this, best = run.catches.slice().sort((a, b) => b.lb - a.lb)[0];
      this.hud.quiet(); this.snd.music('harbor'); this.snd.level('sea', .16); this.snd.level('engine', 0); this.snd.level('reel', 0); this.sheet = cup.table(); this.tries = 0; this.print = best && FM.gyotaku ? FM.gyotaku(best.kind, best.lb, cup.today.kanji) : null;
      if (place === 'sleep') this.bed(); else if (place === 'shop') this.shop(); else if (this.print && place !== 'sheet' && place !== 'talk') { const { print } = FM.AUNTIE; this.goTo('print'); this.speak(print[best.kind] || (FM.MARKET[best.kind] ? print.mahi : print.marlin)); } else this.goTo('sheet');
    },
    goTo(place) { this.place = place; this.since = 0; this.shown = 0; this.cur = 0; this.talkTo = null; this.hud.note = null; this.keep(); },
    speak(str, who = 'AUNTIE MOMI') { this.talkTo = { who, str, t: 0 }; this.typed = false; this.tell(str); },
    step_harbor(dt, i) {
      const { cup } = this, on = i.go && this.since > .45, talk = this.talkTo; this.since += dt; if (talk) talk.t += dt;
      const read = () => { if (!on) return false; if (talk && !this.typed) { talk.t = 99; return false; } return true; }; // the first press finishes the sentence
      if (this.place === 'print' && read()) return this.goTo('sheet');
      if (this.place === 'sheet') {
        const n = this.sheet.length; if (this.shown < n && this.since > .6 + this.shown * 1.8) { const r = this.sheet[n - ++this.shown]; this.snd.fxPlay(this.shown === n ? 'bell' : 'clap'); this.hud.remark(r.say || 'THE MASTER HAS NO COMMENT. HE NEVER HAS ONE.'); this.tell(`${n - this.shown + 1}: ${r.name}, ${r.points}`); }
        if (on && this.shown < n) this.since = 99; else if (on && this.since > 1) { if (!cup.last) this.shop(); else if (cup.champion) this.enter('ending'); else { this.goTo('talk'); this.say('zannen', 2.4, true); this.snd.fxPlay('lost'); this.lines = FM.AUNTIE.zannen.slice(); this.speak(this.lines.shift()); } }
      } else if (this.place === 'talk') { if (read()) this.lines.length ? this.speak(this.lines.shift()) : this.shop(); }
      else if (this.place === 'shop') this.trade(i);
      else if (this.place === 'sleep' && (read() || this.since > 4.5)) { cup.last ? cup.again() : cup.nextDay(); this.dawn(cup); }
    },
    shop() { this.goTo('shop'); this.goods = [...FM.SHOP, { name: FM.AUNTIE.bye }]; this.speak(FM.AUNTIE.hello[this.cup.day]); },
    bed() { this.goTo('sleep'); this.speak(FM.AUNTIE.sleep); },
    trade(i) {
      const { cup, goods } = this, was = this.cur, k = this.pick(i, goods.map(r => r.name), { x: 150, y: 28, w: 164, gap: 15, twice: true }), it = goods[this.cur], { AUNTIE } = FM; if (this.since < .4) return;
      if (this.cur !== was) this.speak(it.id === 'shirt' ? 'RAYON. HIBISCUS. ONE LEFT. IT HAS BEEN ONE LEFT FOR A WHILE.' : it.say || 'THE EXERCISES ARE AT SIX THIRTY.');
      if (k < 0) return;
      if (!it.id) return this.bed();
      const how = cup.buy(it), say = { got: it.got, poor: AUNTIE.poor[this.tries % 2], have: AUNTIE.have[0] }[how];
      if (how === 'shirt') { const l = FM.SHIRT[Math.min(cup.day, 1)]; this.speak(l[this.tries++ % l.length], 'THE MASTER'); this.snd.fxPlay('coin'); return; }
      if (how === 'poor') this.tries++; this.speak(say); this.snd.fxPlay(how === 'got' ? 'cash' : 'rude'); if (how === 'got') { this.say('sold', 1.1); this.keep(); }
    },
    draw_harbor(dt) {
      const { hud, place, talkTo: talk } = this, near = place === 'shop' || place === 'sleep'; this.evening(near ? CLOSE : DOCK, near ? { l: [.55, -.35, .8] } : {});
      if (place === 'print') { const h = Math.round(166 * smooth(this.since / .6)), g = hud.g; hud.fill('rgba(8,12,30,.45)'); g.drawImage(this.print, 0, 0, 640, 440 * h / 166, 39, 5, 242, h); hud.fill('#5a3a24', 33, 2, 254, 5); hud.fill('#5a3a24', 33, 3 + h, 254, 5); }
      if (place === 'sheet') { hud.banzuke(this.sheet, this.shown, this.cup.extras().length ? 'WITH ' + this.cup.extras().map(e => e[0]).join(' AND ') : ''); if (this.shown === this.sheet.length && FM.blink(this.t, 2)) hud.text(`PRESS ${FM.KEY.reel}`, 160, 213, { align: 'center' }); }
      if (place === 'shop') hud.shop(this.cup, this.cur, this.goods);
      if (talk) this.typed = hud.speech(talk.who, talk.str, talk.t); hud.captions(dt, near ? 90 : 96, near ? 74 : 160);
    },

    // ---------- The end ----------
    enter_ending() {
      const { cup, card } = this; if (!cup.won) { cup.won = true; FM.finish(card, cup.id, 'c'); this.keep(); } // won once, however often it is watched
      this.enter_film({ list: ENDING, skip: 'shot', end: () => { FM.finish(card, cup.id, 'w'); this.store(); this.enter('title'); } });
    },
    step_ending(dt, i) { this.step_film(dt, i); }, draw_ending(dt) { this.draw_film(dt); },
  });

  // Everyone on the pier, facing the camera. pose(name, i) says what each is doing.
  const CROWD = [['kenji', -1.35, 1.0], ['bob', 2.6, -.2], ['groom', -2.45, -.1], ['bride', -3.2, -.4], ['professor', .75, -1.5], ['dancer', -1.1, -1.7], ['dancer', 3.6, -1.2]];
  const crowd = (w, pose) => CROWD.forEach(([n, x, z], i) => w.who(n, x, z, clamp(-x * .12, -.3, .3), pose(n, i)));
  const pier = (g, w, cam, { light = FM.light(17.85), him = {}, auntie = { l: [.5, -.4, .8], r: [-.5, -.4, .8] }, pose = () => ({}), shirt = true, chair = true, honu = true } = {}) => {
    at(w, cam, light); w.drawHarbor({ stall: M.mul(M.move(-4.6, 1, -4.4), M.ry(.35)), shirt: false, vend: M.mul(M.move(-6.6, 1, -3.6), M.ry(.3)), palms: [[-7.4, -8.4, .3, 1.1], [6.4, -8, 2.5]], strings: [[[-6.5, 4.3, -1.5], [6.5, 4.3, -1.5], 13]], land: true });
    if (chair) w.chairAt(0, 1.6, 0); if (him) w.free(0, 1.6, 0, him); crowd(w, pose); w.who('auntie', 1.12, 1.45, -.12, auntie); if (honu) w.honu.draw(M.mul(M.move(-1.05, 1.12, 2.7), M.ry(.35)), .15 + Math.sin(w.t * 3) * .1, FM.T.honu);
    if (shirt) w.R.draw(w.shore.shirt, { m: M.mul(M.move(.98, 1.83, 2.02), M.ry(-.12), M.rz(Math.sin(w.t * 1.4) * .03)), tex: FM.T.aloha, kind: 2 });
  };
  const cheer = (t, rate = 1.8) => (n, i) => { const k = calm ? 1 : .55 + .45 * Math.sin(t * rate * Math.PI * 2 + i * .7); return { ...FM.crowdPose('up', k), hop: k * .07 }; };
  const HOLD = { l: [.38, .0, 1], r: [-.38, .0, 1] }, WIDE = { eye: [0, 2.35, 6.4], to: [0, 1.8, 0], fov: 44 }, FACE = k => ({ eye: [.12, 1.97, 4.1 - k * .7], to: [.02, 1.98, 1.6], fov: 26 });

  // The four beats of the dance, for the dancers and for him.
  const STEPS = [{ l: [.4, .9, .35], r: [-.05, .6, .7], side: -.12, lean: 0 }, { l: [.05, .6, .7], r: [-.4, .9, .35], side: .12, lean: 0 }, { l: [-.08, .1, 1], r: [.08, .1, 1], side: 0, lean: -.14 }, { l: [.45, -.7, .5], r: [-.45, -.7, .5], side: 0, lean: .04 }];
  const HIS = [{ left: [.44, .92, .22], right: [.02, .74, .42], side: -.1, lean: 0 }, { left: [-.02, .74, .42], right: [-.44, .92, .22], side: .1, lean: 0 }, { left: [.05, .42, .5], right: [-.05, .42, .5], side: 0, lean: -.1 }, { left: [.46, .02, .3], right: [-.46, .02, .3], side: 0, lean: .03 }];
  const dance = (steps, beat) => { const a = steps[Math.floor(beat) % 4], b = steps[(Math.floor(beat) + 1) % 4], k = smooth((beat % 1 - .35) / .65), o = {}; for (const q in a) o[q] = Array.isArray(a[q]) ? V.lerp(a[q], b[q], k) : mix(a[q], b[q], k); return o; };
  const TINTS = [[1, 1, 1], [1.35, .8, .95], [.8, 1.2, 1.1], [1.3, 1.15, .8]], TOWER = [0, -2.5], RING = ['dancer', 'dancer', 'dancer', 'dancer', 'groom', 'bride', 'dancer', 'professor', 'dancer', 'auntie', 'him', 'dancer'];
  const firework = (w, u, p, c) => { // u from 0, going up, to 1, gone
    const d = w.dyn; if (u < .22) { const q = u / .22, y = mix(4, p[1], 1 - (1 - q) ** 2); d.line([p[0], y, p[2]], [p[0], y - 3, p[2]], [1, .9, .6], [.1, .05, 0]); return; }
    const v = (u - .22) / .78, r = 15 * (1 - Math.exp(-3.4 * v)), k = (1 - v) ** 1.3;
    for (let i = 0; i < 40; i++) { const y = 1 - (i + .5) / 20, a = i * 2.4, s = Math.sqrt(1 - y * y), q = f => [p[0] + Math.cos(a) * s * r * f, p[1] + y * r * f - 7 * v * v * f, p[2] + Math.sin(a) * s * r * f]; d.line(q(.72), q(1), V.mul(c, k * .15), V.mul(c, k)); }
  };
  const festival = (g, w, t, cam) => {
    at(w, cam, FM.NIGHT); const d = w.dyn, beat = t * 1.8, C = [[1, .45, .3], [.45, .8, 1], [1, .85, .35], [.75, 1, .5], [1, .55, .9]];
    for (let n = 0; n < 3; n++) { const q = t / 3.3 + n / 3 - .3, i = Math.floor(q); if (q > 0) firework(w, q - i, [((i * 37 + n * 23) % 60) - 30, 30 + (i * 17 + n * 11) % 14, -74], C[(i * 2 + n) % 5]); } w.R.flush(d, { lines: true, kind: 2, blend: 2, aff: 0 });
    const [X, Z] = TOWER, corners = [[-7.4, 3], [7.4, 3], [-7.4, -7], [7.4, -7]];
    w.drawHarbor({ stall: M.mul(M.move(-7.6, 1, -4.2), M.ry(.9)), shirt: false, vend: M.mul(M.move(7.6, 1, -4.6), M.ry(-.8)), palms: [[-9.5, -9, .3, 1.1], [9, -9.2, 2.5]], strings: corners.map(([x, z]) => [[X + Math.sign(x) * 1.5, 4.7, Z + Math.sign(z + 1) * 1.5], [x, 3.7, z], 8]), torches: [[-7.4, 3.4], [7.4, 3.4]], lit: true, land: true });
    const s = w.shore, R = w.R; R.draw(s.tower, { m: M.move(X, 1, Z) }); R.draw(s.drum, { m: M.move(X, 3.85, Z + .55) });
    const hit = q => clamp(1 - ((beat * 2 + q) % 2) * 1.1); w.who('kenji', X, Z - .15, 0, { l: [.2, .75 - hit(0) * 1.1, .8], r: [-.2, .75 - hit(1) * 1.1, .8] }, 3.66);
    const go = (name, a, r, way, i) => { const x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, face = Math.atan2(-Math.sin(a) * way, Math.cos(a) * way) - way * .35; if (name === 'him') w.free(x, z, face + .7, { ...dance(HIS, beat), stand: true, shirt: true, lei: true, turn: .7 }); // he comes past the camera, and looks at it
      else w.who(name, x, z, face, { ...dance(STEPS, beat), tint: name === 'dancer' ? TINTS[i % 4] : undefined }); };
    RING.forEach((n, i) => go(n, i / 12 * 6.283 + t * .11 + .25, 4.3, 1, i)); go('bob', 1.1 - t * .15, 5.5, -1, 0); // the wrong way round. He is having a wonderful time
  };
  const ENDING = [
    { len: 4, call: 'champion', start(g) { g.snd.music('aloha'); g.snd.level('sea', .2); g.snd.fxPlay('bell'); g.say('champion', 3.6); }, draw(g, w, t) { pier(g, w, WIDE, { pose: cheer(t), auntie: HOLD }); } },
    ...FM.AUNTIE.prize.map((str, n) => ({ len: 6.5, soft: true, talk: str, start(g) { if (n) g.snd.music(null); }, draw(g, w, t, k) { pier(g, w, n ? { eye: [1.0, 2.1, 4.8 - k * .4], to: [.98, 1.78, 1.7], fov: 37 } : { eye: [.5, 2.15, 5], to: [.55, 1.9, 1.5], fov: 36 }, { auntie: HOLD }); } })),
    { len: 5, soft: true, say: FM.ENDING.hush, draw(g, w, t, k) { pier(g, w, FACE(k), { him: { turn: smooth((t - .9) / .8) * .55, nod: .05, look: t > 3.4 && t < 3.56 ? 'shut' : 'face' }, auntie: HOLD }); } },
    { len: 2.8, call: 'wore', start(g) { g.snd.fxPlay('kiai'); g.say('wore', 2.5); g.snd.music('aloha'); }, draw(g, w, t) { pier(g, w, { eye: [.2, 2.15, 5.2 - t * .1], to: [.1, 1.85, 1.5], fov: 32 }, { him: { shirt: true }, shirt: false, pose: cheer(t, 1.4), auntie: FM.crowdPose('up', 1) }); } },
    { len: 1.5, soft: true, start(g) { g.snd.music(null); }, draw(g, w, t, k) { pier(g, w, { eye: [.5, 1.45, 3.4], to: [0, 1.45, 1.7], fov: 34 }, { him: { shirt: true, lean: -.3 * smooth(k * 1.6), left: [.24, -.02, .3], right: [-.24, -.02, .3] }, shirt: false }); } },
    { len: 4.6, call: 'stood', start(g) { g.snd.fxPlay('stand'); g.say('stood', 3); g.hud.remark(['HE STOOD UP! HE HAS LEGS! HE HAS TWO OF THEM!', 'IN THIRTY YEARS I HAVE NEVER SEEN HIS KNEES.']); }, draw(g, w, t) { const j = calm ? 0 : clamp(.5 - t) * .12; pier(g, w, { eye: [.4 + Math.sin(t * 60) * j, 1.35 + Math.cos(t * 53) * j, 5.5], to: [0, 2.2, 1.6], fov: 41 }, { him: { stand: true, shirt: true, left: [-.17, .27, .2], right: [.17, .3, .22] }, shirt: false, pose: n => ({ l: [.5, .5, .9], r: [-.5, .5, .9], lean: .16 }), auntie: { l: [.25, .75, .5], r: [-.25, .75, .5], lean: .12 } }); } },
    { len: 4.2, call: 'banzai', start(g) { g.say('banzai', 3.8); g.snd.music('aloha'); }, step(g, w, dt, t) { if (Math.floor(t / 1.3) !== Math.floor((t - dt) / 1.3)) g.snd.fxPlay('kiai'); }, draw(g, w, t) { const k = Math.abs(Math.sin(t / 1.3 * Math.PI)), up = () => ({ ...FM.crowdPose('up', k), hop: calm ? 0 : k * .12 }); pier(g, w, WIDE, { him: { stand: true, shirt: true, left: [-.17, .27, .2], right: [.17, .3, .22], nod: t > 2.8 ? smooth((t - 2.8) * 3) * .3 : 0 }, shirt: false, pose: up, auntie: up() }); } },
    { len: 38, plain: true, start(g) { g.snd.music('bon'); g.snd.level('sea', .12); }, step(g, w, dt, t) { const q = x => Math.floor(x / 1.1 - .3); if (q(t) !== q(t - dt) && q(t) % 2) g.snd.fxPlay('firework', .35); },
      draw(g, w, t, k) { const a = -.35 + k * .7, near = smooth((t - 13) / 5) * (1 - smooth((t - 26) / 5)), r = mix(12.2, 8.4, near); festival(g, w, t, { eye: [Math.sin(a) * r, mix(3.9, 2.7, near), -2.5 + Math.cos(a) * r], to: [0, mix(3.7, 2.7, near), -3], fov: 44 }); if (t < 4) g.hud.subtitle(...FM.ENDING.night, t, 4); else g.hud.credits(FM.CREDITS, t - 4); } },
    { len: 8.5, call: 'later', start(g) { g.snd.music('pau'); }, step(g, w, dt, t) { if (t > 1 && t - dt <= 1) g.say('later', 2.2); }, say: null, late: FM.ENDING.later, draw(g, w, t) {
      const up = smooth((t - 3.4) / .9), bite = t > 4.5 ? Math.abs(Math.sin((t - 4.5) * 3)) * .03 : 0; const near = smooth((t - .6) / 3); at(w, { eye: V.lerp([-3.1, 3.5, 12.6], [-2.1, 2.1, 10.7], near), to: V.lerp([.5, .75, 7.6], [.25, 1.42, 6.9], near), fov: mix(44, 35, near) }, FM.NIGHT);
      for (let i = 0; i < 3; i++) { const a = w.t * .32 + i * 2.1, x = .7 + Math.cos(a) * (1.4 + i * .3), z = 8.9 + Math.sin(a) * .9; w.R.draw(w.shore.manta, { m: M.mul(M.move(x, .1, z), M.ry(-a), M.rz(Math.sin(w.t * 1.6 + i) * .16), M.scale(1.15)), depth: false, tint: [1.5, 1.6, 1.9] }); }
      w.drawHarbor({ strings: [[[-7, 4.2, 1], [7, 4.4, 1], 13], [[-7, 4.0, -3], [7, 4.2, -3], 13]], torches: [[-3.2, 6.3], [3.4, 6.3]], lit: true, land: true });
      const m = w.free(0, 6.72, 0, { shirt: true, lei: true, nod: mix(.28, .06, up), turn: -.05, right: V.add(V.lerp([-.1, .24, .38], [-.05, .60, .30], up), [0, -bite, 0]), left: [.14, .2, .34], look: t > 4.4 ? 'shut' : 'face' }, .6);
      w.R.draw(w.shore.ball, { m: M.mul(M.move(...V.add(m.right, [.03, .07, .05])), M.scale(1.15)) }); w.honu.draw(M.mul(M.move(.98, 1.14, 6.6), M.ry(.15)), .15, FM.T.honu);
    } },
    { len: 6.5, soft: true, say: FM.ENDING.smile, start(g) { g.snd.fxPlay('shutter'); g.snd.music('aloha'); }, draw(g, w, t) {
      pier(g, w, { eye: [0, 2.3, 6.2], to: [0, 1.75, 0], fov: 42, sun: [.3, .75, .75] }, { light: FM.light(8.2), him: null, shirt: false, chair: false, honu: false, pose: (n, i) => ({ l: i % 2 ? [.35, .9, .3] : [.3, -1, .1], r: i % 2 ? [-.3, -1, .1] : [-.35, .9, .3], side: i % 2 ? .06 : -.06 }), auntie: { l: [.3, .95, .2], r: [-.5, -.7, .3] } });
      w.free(-.15, 1.5, Math.PI - .5, { stand: true, shirt: true, nod: .3, turn: .15, left: [.2, .05, .16], right: [-.2, .05, .16] }); w.honu.draw(M.mul(M.move(-1.02, 1.12, .75), M.ry(.9)), .3, FM.T.honu); // his back is to us
      const g2 = g.hud.g, k = calm ? 0 : 1 - t * 2.4; if (k > 0) { g2.fillStyle = `rgba(255,255,255,${k})`; g2.fillRect(0, 0, 320, 240); }
    } },
    { len: 4.5, soft: true, plain: true, start(g) { g.snd.music(null); }, draw(g, w, t) { g.hud.fill('#000'); const a = calm ? 1 : clamp(t * 1.5); g.hud.mincho(FM.ENDING.end[0], 160, 104, 72, { alpha: a }); if (t > 1) g.hud.text('A HUI HOU. UNTIL WE MEET AGAIN.', 160, 172, { align: 'center' }); } },
  ];
})(globalThis.FM ??= {});
