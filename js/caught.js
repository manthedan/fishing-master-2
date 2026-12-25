/* caught.js: the hour before dinner, when the guests go fishing and he is what is
   biting. Then the weighing, the bill, and the way home with a box that nobody is to open. */
(FM => {
  'use strict';
  const { V, M, clamp, mix, ease, calm, blink, smooth, shine, lights, rider, at, seaH, UP } = FM, PI = Math.PI, H = FM.HUD.prototype, spot = FM.yard, talk = FM.talkShot, { SAT } = FM.PIER;

  // Him in his chair, wherever the chair is and whichever way up. m is its foot.
  const seated = FM.seated = (w, m, pose) => { w.R.draw(w.boat.chair, { m: M.mul(m, M.move(0, 0, -.08)) }); return FM.drawFree(w.R, w.master, M.mul(m, M.move(0, .565, 0)), pose); };
  const sits = (w, x, y, z, face, pose) => seated(w, M.mul(M.move(...spot(x, y, z)), M.ry(face)), pose); // the same, outside the hotel
  // The rice ball. He will not let go of it, which is the whole of the trouble.
  const ball = (w, p, k = 2.2, face = 0) => w.R.draw(w.shore.ball, { m: M.mul(M.move(...p), M.ry(face + Math.sin(w.t * 1.1) * .5), M.scale(k)), tint: [1.2, 1.2, 1.2] });
  // The marlin in the fighting chair, with the rod in his fins. bow: how far down, in radians.
  const ARCH = -1.15, angler = (w, boat, { L = 2.5, bow = 0, turn = 0, ...o }) => {
    const m = M.mul(boat, M.move(0, FM.DECK + .52, .30), M.ry(turn), M.rx(bow - .42), M.rx(-PI / 2), M.scale(L), M.move(0, 0, .16)), bend = [.012, 5, w.t * 2.5, ARCH]; w.R.draw(w.fish.marlin, { m, tex: FM.T.marlin, bend }); w.R.draw(w.deep.tie, { m, bend });
    return FM.drawRod(w.R, w.master, w.dyn, M.mul(boat, M.move(...FM.HIPS), M.move(0, .1, -.16)), o);
  };

  // ---------- Bait ----------

  const SAY = FM.HOTEL, foot = ([x, y, z], face = 0) => [x, z, face, y], ROAD = [-.9, 0, 12.2], LAMP = { lamp: [...spot(.6, 2.3, 15), 9] }, hangs = (w, p, k, face) => { w.line(V.add(p, [.4, 9, -.3]), V.add(p, [0, .055 * k, 0]), 0); ball(w, p, k, face); };
  const LURE = [
    talk(SAY.fishing, { draw(g, w, t) { const b = Math.exp(-(((t - .5) / .3) ** 2)); FM.outside(w, { eye: [.95, 1.72, 8.0], to: [.02, 1.2, 4.4], fov: 33 }, { lamp: [...spot(.8, 2.4, 7.2), 7] }); FM.manager(w, { nod: .2 * b, lean: -.45 * b, twist: .1 }, ...foot(spot(0, .24, 4.6))); } }),
    { len: 4.6, soft: true, say: SAY.sign, draw(g, w, t) { FM.outside(w, { eye: [2.1 - t * .06, 1.15, 16.6], to: [-.3, .82, 12], fov: 40 }, LAMP); const [x, y, z] = spot(.62, 0, 12); FM.PIER.post(w, x, z, y, 1, 1.9); sits(w, ...ROAD, .12, { ...SAT, turn: .5 * smooth(t, 1.2, 1.9) }); w.honu.draw(M.mul(M.move(...spot(-2.3, .14, 13.2)), M.ry(.9)), .12, FM.T.honu, .1); } },
    { len: 4, soft: true, say: SAY.bait, step(g, w, dt, t) { if (t >= .2 && t - dt < .2) g.snd.fxPlay('bubble'); }, draw(g, w, t) { FM.outside(w, { eye: [3.1, 1.25, 14.2], to: [-.6, .86, 12.75], fov: 38 }, LAMP); const q = 1 - smooth(t, 0, 2.2); sits(w, ...ROAD, 0, { ...SAT, nod: -.35 * q }); hangs(w, spot(-.9 + Math.sin(t * 1.9) * .05, 1.36 + q * 2.6 + Math.sin(t * 2.6) * .03, 13.35 + Math.sin(t * 1.5) * .06), 2.6, 1.2); } },
    { len: 4.4, soft: true, say: SAY.trick, draw(g, w, t) { const s = Math.sin(t * 1.8); FM.outside(w, { eye: [-.74, 1.2, 14.7], to: [-.9, 1.04, 12.2], fov: 19 }, LAMP); sits(w, ...ROAD, 0, { ...SAT, turn: s * .24, nod: .02, look: t > 3.1 ? 'fierce' : 'face' }); hangs(w, spot(-.9 + s * .24, 1.08 + Math.cos(t * 3.6) * .015, 13.0), 1.25); } },
    { len: 2.7, call: 180, start(g) { g.say('man', 2); g.snd.music(null); g.snd.fxPlay('hit'); }, step(g, w, dt, t) { if (t < 1.6) for (let i = 0; i < 2; i++) w.spray(spot(-.9 + Math.random() * .9 - .45, .3 + t * t * 2.4 + Math.random(), 12.2 + Math.random() * .8 - .4), [Math.random() - .5, 1.2, Math.random() - .5], .06 + Math.random() * .12, 1, 1.3, -2); if (t >= .5 && t - dt < .5) g.snd.fxPlay('bubble'); },
      draw(g, w, t) { const up = t * t * 2.6, p = spot(-.9, 1.12 + up, 12.62); FM.outside(w, { eye: [2.2, 1.15, 17.6], to: [-.6, 1.0 + Math.min(up, 7) * .82, 12], fov: 42 }, LAMP); w.line(V.add(p, [.8, 14, -.6]), p, 0); sits(w, -.9, up, 12.2, .1, { hold: p, nod: -.3, side: Math.sin(t * 9) * .08 }); ball(w, p, 2); w.honu.draw(M.mul(M.move(...spot(-2.3, .14, 13.2)), M.ry(.9), M.rx(-.5 * smooth(t, .3, .9))), .12, FM.T.honu, .1); w.drawSpray([.55, .8, 1]); } },
  ];

  const fishing = g => FM.light(17.55 + (g.hook ? Math.min(.35, g.hook.t / 200) : 0)), MOVES = { reel: { left: [-.16, .27, .2], right: [.16, .31, .22] } };
  Object.assign(FM.Game.prototype, {
    part_tsuri() { this.hush(); this.chapter('tsuri', () => { this.snd.music('lobby'); this.enter('film', { list: LURE, skip: 'shot', end: () => this.enter('upside') }); }); },

    // ---------- The bout card, the other way round ----------
    enter_upside() { this.struck = false; this.hush(); const [a, b, c] = FM.PROFILE.yokozuna; this.tell(`Konafuji, the angler, versus the Master, the catch. Konafuji has blood type ${a}, likes ${b} and dislikes ${c}`); },
    step_upside(dt, i) { if (!this.struck && this.t > .28) { this.struck = true; this.snd.fxPlay('hit'); } if (this.t > 4.4 || i.go && this.t > .7) this.enter('caught'); },
    draw_upside() {
      const w = this.world, { t } = this, off = this.corners(t), x = -1.12 - off, p = FM.gentleman(w, x, 0, 1.05, 2.5, 1.27, { y: -1.3 }), root = M.mul(M.move(p[0] - .1, p[1] - .5, p[2] - .1), M.ry(1.05), M.scale(1.2));
      FM.drawRod(w.R, w.master, w.dyn, root, { lift: 1.25, swing: 0, load: 0, crank: 1, pull: [x, 9, 3] }); const m = M.mul(M.move(1.22 + off, -.62, 0), M.ry(-.45), M.rz(-.16 + Math.sin(t * 2) * .03), M.scale(1.12)), hold = M.at(m, [0, 1.06, .42]);
      w.line([p[0] + .4, 3, 0], hold, 0); seated(w, m, { hold, nod: -.05 }); ball(w, hold, 2.3);
      this.hud.bout(['コナ富士', 'THE ANGLER', ...FM.PROFILE.yokozuna, `ABOUT 1,480 LB`], ['名人', 'THE CATCH', ...FM.PROFILE.master, 'ONE MAN, ONE CHAIR'], t);
    },

    // ---------- The fight, the other way round ----------
    enter_caught() {
      this.hook = new FM.Caught(); this.bow = this.bowTo = this.crank = this.quiet = this.tip = this.face = 0; this.posed = 9; this.hud.quiet(); this.snd.music('caught'); this.snd.level('sea', .26); this.snd.level('engine', .1, .5);
      this.tell('You are the fish. Hold the reel to run with the line while he rests. When he winds, let go and lean away from him. When you jump, press any arrow at the very top to hold a pose.');
    },
    step_caught(dt, i) {
      const c = this.hook, w = this.world; c.step(dt, i); this.posed += dt; this.quiet -= dt; this.bow = ease(this.bow, this.bowTo, 9, dt); this.tip = ease(this.tip, -i.x * .38, 6, dt); this.face = ease(this.face, c.phase.name === 'wind' || c.phase.name === 'jump' ? 1 : 0, 7, dt); if (c.out < 0) this.crank += dt * 9;
      this.snd.level('reel', c.phase.name !== 'jump' && Math.abs(c.out) > .4 ? (c.out > 0 ? .5 : .2) : 0, clamp(Math.abs(c.out) * .2 + .4, .5, 3));
      for (const e of c.events.splice(0)) this.hookEvent(e, c, w); if (this.mode !== 'caught') return;
      const p = this.man(); if (c.phase.name !== 'jump' && Math.random() < dt * (7 + Math.abs(c.out) * 2.4)) w.splash([p.x + (Math.random() < .5 ? -.6 : .6), p.top, p.z - .1], .12 + Math.abs(c.out) * .016, 5);
    },
    hookEvent(e, c, w) {
      const { snd } = this, says = n => { if (this.quiet < 0) { this.quiet = 5; this.chat(n, true); } };
      if (e.type === 'rest') { this.bowTo = 0; if (c.t > 1) says('rest2'); this.tell('He is resting. Hold the reel and run.'); }
      if (e.type === 'wind') { says('wind2'); this.tell(`He is winding. Let go, and lean ${c.phase.dir < 0 ? 'right' : 'left'}.`); }
      if (e.type === 'jump') { snd.fxPlay('bubble'); this.tell('Up you go. Any arrow, at the very top.'); }
      if (e.type === 'leap') { this.wipe = 0; snd.fxPlay('splash', 1.3); w.splash(this.above(0).back, 1.2, 80); this.quiet = 5; this.chat('leap2', true); }
      if (e.type === 'pose') { this.posed = 0; this.bowTo = e.deg / 45; this.say(!e.deg ? 'stiff' : e.fresh ? 'pose' : 'again', 1.3, !e.deg || !e.fresh); snd.fxPlay(e.deg ? 'good' : 'rude', 3); if (e.deg) { snd.fxPlay('shutter'); this.chat('bowed2', true); this.quiet = 5; } }
      if (e.type === 'snap') { this.say('snapped', 2, true); this.chat('snap2', true); this.quiet = 6; snd.fxPlay('snap'); }
      if (e.type === 'dinner') { this.say('dinner', 2); this.chat('dinner', true); this.quiet = 9; snd.fxPlay('bell'); }
      if (e.type === 'spent') { this.bowTo = 0; says('dinner'); }
      if (e.type === 'close') { this.say('seesBoat', 1.3); snd.fxPlay('splash', 1); }
      if (e.type === 'over') { snd.level('reel', 0); this.passed('count', { p4: c.pearls, sport: c.pearls, kicks: 0, man: 204 + Math.round(this.deep.bottles / 4) }); this.enter('kickout'); } // one pound for every four bottles
    },
    above(s) { return FM.leap(FM.coverCam(M.move(0, .1, 0)), s, 1.9, { dist: 5.2, sx: 1.55, high: 3.35 }); },
    man() { const c = this.hook, a = c.x * .42, A = a * .8, D = 3.4 + c.line * .06, x = Math.sin(a) * D, z = 2.4 + Math.cos(a) * D; return { x, z, a, A, off: Math.sin(a - A) * D, top: seaH(x, z, this.world.t) }; }, // where he is, when he is not in the air. A: where the camera stands
    draw_caught(dt) {
      const w = this.world, c = this.hook, p = c.phase, light = fishing(this), { t } = w, foam = V.lerp([1, 1, 1], light.hor, .35), up = p.name === 'jump' && p.age > UP.WARN - .05; w.flow = [0, -t * 1.6];
      if (up) { // the picture on the box, with everybody in the wrong place
        const age = p.age - UP.WARN, s = clamp(age / UP.LEAP), q = this.above(s), boat = M.move(0, .1, 0), cam = FM.coverCam(boat), k = p.pose && p.pose !== 'none' ? smooth(this.posed, 0, .14) : 0, f = V.norm(V.sub(cam.to, cam.eye));
        w.begin(cam, light); w.sea(); w.drift(boat); w.drawRings(); w.drawBoat(boat, { cabin: false });
        const m = M.mul(M.move(...q.p), M.ry(Math.atan2(-f[0], -f[2]) + .3), M.rx(mix(-.75, .6, s) * (1 - k * .75)), M.rz((1 - k) * Math.sin(age * 5) * .12), M.scale(1.12), M.move(0, -.85, 0)), rest = { left: [.05, .34, .36], right: [-.05, .34, .36] };
        const pose = k ? { ...(MOVES[p.pose] || FM.masterPose(p.pose, k)), nod: -.08, look: 'fierce' } : { ...rest, nod: -.12 };
        const him = age > 0 ? seated(w, m, pose) : null, bait = him ? V.add(him.right, V.mul(M.dir(m, [.05, .1, .03]), 1)) : q.foot, b = this.bow;
        const rod = angler(w, boat, { L: 2.15, bow: b * .62, turn: .12, lift: mix(.62, .1, b), swing: .5, load: .5 - b * .35, crank: this.crank, pull: bait }); w.line(rod.tip, bait, .2 + b); if (him) ball(w, bait, 1.7); w.drawSpray(foam);
        if (p.leapt && s > .97 && !p.landed) { p.landed = true; w.splash(q.back, 1.5, 90); this.snd.fxPlay('splash', 1.4); this.bowTo = 0; }
        if (!p.pose) this.hud.posing(age - UP.APEX, c.poses, w.R.project(q.p) || [236, 150]); this.hud.captions(dt, 40, 108); return;
      }
      // From the water: he swims off towards us, eating, or turns his chair and holds on. The angler is behind him.
      const boat = w.pose(0, 0, 0), q = this.man(), { A, a } = q, shake = calm || !dt ? 0 : clamp((c.load - .95) * .12, 0, .05), j = () => (Math.random() - .5) * shake, fast = clamp(Math.abs(c.out) / 9), run = p.name === 'rest' && c.out > 2, from = (away, side, y) => [q.x + Math.sin(A) * away + Math.cos(A) * side + j(), y + j(), q.z + Math.cos(A) * away - Math.sin(A) * side];
      w.begin({ eye: from(3.7, 1.55 - q.off, 1.72 + q.top * .5), to: from(-3.2, -.42 - q.off, .52 + q.top * .5), fov: 48 }, light); w.sea(); w.drift(boat, 1.1); w.drawRings();
      const way = c.out > 0 ? -1 : 1; w.wake(Array.from({ length: 9 }, (_, i) => ({ x: q.x + Math.sin(a) * i * .5 * way, z: q.z + Math.cos(a) * i * .5 * way, w: .42 + i * .1, k: .75 * fast * (1 - i / 8), v: i * .5 - t * 3 }))); w.drawBoat(boat);
      const m = M.mul(M.move(q.x, q.top - .40 + fast * .2 + Math.sin(t * 5) * .03 * fast, q.z), M.ry(a + this.face * PI), M.rz(this.tip * (1 - 2 * this.face)), M.rx(this.face * (-.1 - c.load * .34) + (run ? .1 : 0))), row = t * 11;
      const him = seated(w, m, this.face > .5 ? { hold: M.at(m, [0, 1.02, .52]), lean: .1, nod: .04 } : { right: [-.05, .50 + Math.sin(t * 6) * .012, .24], left: run ? [.40, .02 + Math.sin(row) * .22, .22 + Math.cos(row) * .26] : [.26, .2, .22], nod: .05, turn: -.1, look: p.name === 'spent' ? 'shut' : run ? 'fierce' : 'face' });
      const bait = this.face > .5 ? M.at(m, [0, 1.02, .52]) : V.add(him.right, M.dir(m, [.03, .08, .05])); ball(w, bait, 1.9, a);
      const rod = angler(w, boat, { L: 2.8, turn: a * .5 - .85, lift: mix(.5, 1.05, c.load), swing: c.x * .4, load: c.load * .85, crank: this.crank, pull: bait }); w.line(rod.tip, bait, clamp(.6 - c.load)); w.drawSpray(foam);
      const { KEY } = FM; this.hud.hooked(c, t, { rest: `HOLD ${KEY.reel} TO SWIM OFF`, wind: `LET GO OF ${KEY.reel}. LEAN AWAY`, jump: 'GET READY TO POSE. ANY ARROW', spent: 'HE IS GOING QUIETLY' }[p.name]); this.hud.captions(dt, 104);
    },

    // ---------- The count, from underneath ----------
    part_count() { this.hush(); this.enter('kickout'); }, // each shoulder is written down as it comes up
    enter_kickout() { this.hud.quiet(); this.snd.music(null); this.snd.level('engine', .12, .5); this.down(); },
    down() { const n = this.deep.kicks; this.kick = new FM.Kick(n); this.wait = 0; this.even = false; this.chat('down2', true); this.snd.fxPlay('splash', .8); this.world.splash([-.4, .1, 5.1], .8, 40); this.tell(`He is down, ${n ? 'again' : 'and the turtle is counting'}. Press the reel before the third slap. The later the better.`); },
    step_kickout(dt, i) {
      const k = this.kick, w = this.world, { snd, deep } = this; if (k.done) this.wait += dt; else k.step(dt, i); if (Math.random() < dt * 4) w.splash([-.9 + Math.random(), .1, 5.2], .25, 5);
      for (const e of k.events.splice(0)) {
        if (e.type === 'knock') snd.fxPlay('clap'); if (e.type === 'slap') { snd.fxPlay('slap'); w.splash([2.4, .1, 5.8], .35, 14); this.tell(String(e.n)); }
        if (e.type === 'kick') { const kicks = deep.kicks + 1; this.passed(kicks > 2 ? 'home' : 'count', { kicks, p4: deep.p4 + FM.Kick.pearls(e.at) }); snd.fxPlay('kick'); w.splash([-.4, .1, 5.1], .8, 50); this.say('up', 1.4); this.tell(`Up at ${e.at.toFixed(1)}.`); }
        if (e.type === 'three') { this.passed('home'); snd.fxPlay('bell'); this.say('caught', 2.6); }
      }
      if (k.done === 'kick' && deep.kicks < 3 && this.wait > 1.9) this.down(); if (k.done === 'kick' && deep.kicks > 2 && this.wait > 1.7 && !this.even) { this.even = true; this.say('drawn', 2.4); snd.fxPlay('bell'); }
      if ((k.done === 'three' || deep.kicks > 2) && (this.wait > 4.4 || this.wait > 2 && i.go && (this.even || k.done === 'three'))) this.go();
    },
    draw_kickout(dt) {
      const w = this.world, k = this.kick, { t } = w, light = FM.light(17.95), boat = w.pose(0, 0, 0), h = seaH(-.4, 5.1, t), up = k.done === 'kick' ? smooth(this.wait, 0, .16) * (1 - (this.deep.kicks < 3 ? smooth(this.wait, 1.6, 1.9) : 0)) : 0, bob = Math.sin(t * 2.6) * .05;
      w.flow = [0, -t]; w.begin({ eye: [1.4, 2.2, 10.3], to: [.3, .36, 3.6], fov: 44 }, light); w.sea(); w.drift(boat, .5); w.drawRings(); w.drawBoat(boat);
      const m = M.mul(M.move(-.15 - up * .1, h + mix(.34, -.12, up) + Math.sin(up * PI) * .5, 5.15), M.ry(1.05 - up * .75), M.rz(bob), M.rx(-mix(1.42, .12, up))), hold = M.at(m, [0, .98, .36]); seated(w, m, { ...(up > .5 ? { left: [.3, .9, .2], right: [-.3, .9, .2], look: 'fierce' } : { left: [.24, .5, .3], right: [-.05, .34, .34], look: 'shut' }) });
      if (up < .5) ball(w, hold, 2); const rod = angler(w, boat, { L: 2.8, turn: -.8, lift: .9, swing: -.15, load: .4, crank: 0, pull: hold, bow: .15 }); w.line(rod.tip, hold, .3);
      const beat = k.when(clamp(k.next, 0, 2)) - k.t, arm = k.done ? (this.wait < .12 ? -.35 : .25) : clamp(1 - beat / (k.iv * .8)) * 1.35 * (beat > .05 ? 1 : 0) - .2; w.honu.draw(M.mul(M.move(1.55, seaH(1.55, 5.7, t) + .12, 5.7), M.ry(.12), M.rx(-.18)), arm, FM.T.honu);
      w.drawSpray(V.lerp([1, 1, 1], light.hor, .3)); this.hud.shoulders(k, this.wait); this.hud.captions(dt, k.done === 'kick' ? 36 : 84);
    },

    // ---------- Weighed, and photographed ----------
    part_home() { this.hush(); this.snd.music('lobby'); this.enter('trophy'); },
    enter_trophy() { this.wipe = 0; this.snd.fxPlay('shutter'); this.tell(`The Master, ${this.deep.man} pounds, with chair. He gets a lei and is put back. Everyone is happy.`); },
    step_trophy(dt, i) { if (this.t > 12 || i.go && this.t > 1.6) this.enter('bill'); },
    draw_trophy() {
      const w = this.world, { t } = w, x = -.62, z = 16.4, sway = Math.sin(t * 1.3) * .05; FM.outside(w, { eye: [.42, .95, 20.7], to: [.26, 1.72, 16.4], fov: 50 }, { lamp: [...spot(.4, 3.2, 19), 9] }); w.R.draw(w.deep.scale, { m: M.move(...spot(x, 0, z)) });
      const hook = M.mul(M.move(...spot(x, 2.62, z)), M.rz(sway)); w.R.draw(w.deep.rope, { m: hook }); seated(w, M.mul(hook, M.move(0, -2.02, .06), M.ry(Math.sin(t * .7) * .16 + .1)), { left: [-.16, .27, .2], right: [.16, .31, .22], lei: true, nod: .06 });
      const p = FM.gentleman(w, spot(1.42, 0, 0)[0], spot(0, 0, z + .3)[2], -.12, 2.7, 1.32, { y: spot(0, 0, 0)[1] }), mm = M.move(p[0] + .12, p[1] - .06, p[2] - .12); FM.drawRod(w.R, w.master, w.dyn, mm, { lift: 1.32, swing: .5, load: 0, crank: 1, pull: V.add(p, [0, 9, 0]) });
      w.honu.draw(M.mul(M.move(...spot(.30, .72 + Math.sin(t * 1.6) * .05, 15.3)), M.ry(.1), M.rx(-.12)), .16 + Math.sin(t * 1.6) * .16, FM.T.honu, .1); ['lau', 'humu', 'kika'].forEach((k, i) => FM.staff(w, k, spot(2.5 + i * .62, 0, 0)[0], spot(0, 0, 15.6 - i * .5)[2], -.35, .1 + Math.max(0, Math.sin(t * 2 + i)) * .1, .95, true, spot(0, 0, 0)[1]));
      this.hud.trophy(this.deep, this.t); const k = calm ? 0 : 1 - this.t * 2.6; if (k > 0) this.hud.fill(`rgba(255,255,255,${k})`);
    },

    // ---------- The bill ----------
    enter_bill() { const n = FM.purse(this.deep); this.rows = FM.bill({ ...this.deep, pearls: n }); this.total = n; this.shown = 0; this.paid = 0; this.tell(`The bill. ${this.rows.map(r => r.join(', ')).join('. ')}. Total, ${n} pearls. Paid in full. ${FM.palaceRank(n).en}.`); },
    step_bill(dt, i) {
      const n = this.rows.length; if (this.shown < n && this.t > .7 + this.shown * .42) { this.shown++; this.snd.fxPlay('coin'); }
      if (this.shown === n) { const was = this.paid; this.paid += dt; if (was < .9 && this.paid >= .9) { this.snd.fxPlay('stamp'); } }
      if (i.go && this.t > .5) { if (this.shown < n) { this.shown = n; this.t = 99; } else if (this.paid > 1.4) return this.checkout(); } if (this.paid > 14) this.checkout();
    },
    draw_bill() { this.hud.bill(this.rows, this.shown, this.total, this.paid); },
    checkout() { this.enter('film', { list: LEAVING, skip: 'shot', end: () => this.chapter('home', () => { this.snd.music('later'); this.snd.level('sea', .2); this.enter('film', { list: LATER(), skip: 'shot', end: () => this.enter('box') }); }) }); },

    // ---------- The box ----------
    enter_box() { this.cur = this.alone = 0; this.hud.quiet(); this.tell('There is the box. Open it, or open it later. Up and down to choose, reel to pick.'); },
    step_box(dt, i) { // left alone, that is LATER too
      const k = this.t > .5 ? this.pick(i, BOX, { x: 104, y: 172, w: 124, gap: 18 }) : -1; this.alone = i.y || i.at ? 0 : this.alone + dt; if (k >= 0) this.snd.fxPlay('start'); if (k >= 0 || this.alone > 45) this.openIt(k < 0 || k);
    },
    draw_box() { this.boxed(0); const h = this.hud; h.fill('#000', 0, 0, 320, 22); h.fill('#000', 0, 218, 320, 22); h.mincho(FM.HOME.box[0], 160, 148, 26, { edge: 5 }); h.menu(BOX, this.cur, 122, 176, 18, 124); },
    boxed(sat, look) { // the pier in 2298, the box on its crate, and a turtle who has seen this before
      const w = this.world, { t } = w; later(this, w, { eye: [2.15, 1.98, 9.0], to: [.18, 1.42, 4.4], fov: 37 }); w.chairAt(0, 4.15, 0); w.free(0, 4.15, 0, { ...SAT, nod: .24, ...look }); w.R.draw(w.shore.crate, { m: M.move(0, 1, 5.55) }); if (sat < .9) w.R.draw(w.deep.box, { m: M.mul(M.move(0, 1.44, 5.55), M.ry(.15), M.scale(1.25, 1.25 * (1 - sat * .7), 1.25)) });
      const hop = Math.sin(sat * PI) * .55; w.honu.draw(M.mul(M.move(mix(1.5, 0, sat), mix(1.12, 1.62, sat) + hop, mix(5.2, 5.55, sat)), M.ry(mix(-.95, 0, sat)), M.rx(-.12)), .15 + Math.sin(t * 2) * .05, FM.T.honu, .1); return w.R.project([0, 1.6, 5.55]);
    },
    // He is home, and it counts from here: the beard is for keeps.
    openIt(wait) {
      const { card, deep } = this; card.palace = (card.palace || 0) + 1; card.pearls = Math.max(card.pearls || 0, FM.purse(deep)); card.man = Math.max(card.man || 0, deep.man); this.deep = card.deep = null; card.beard = true; this.store();
      this.enter('film', { list: wait ? [SAT_ON, ...SMOKE] : SMOKE, skip: 'shot', end: () => this.enter('title') });
    },
  });
  const BOX = ['OPEN IT', 'OPEN IT LATER'];

  // ---------- The way home ----------

  const LEAVING = [
    talk(SAY.bill, { draw(g, w, t) { FM.lobby(w, { eye: [.62, 1.66, -1.2], to: [.05, 1.3, -4.55], fov: 31 }); FM.manager(w, { l: [.02, -.5, .8], r: [-.02, -.5, .8], nod: .08 }); w.R.draw(w.deep.box, { m: M.mul(M.move(.1, 1.09, -3.44), M.ry(.12)) }); } }),
    { len: 5, say: SAY.leave, step(g, w, dt, t) { if (t > 1 && Math.random() < dt * 14) w.spray(spot(-.6 + Math.random() * 1.6, 1.5 + t * t * .16, 11 + t * 1.5), [0, .9, 0], .05 + Math.random() * .1, 1, 1.5, -1); }, draw(g, w, t) {
      FM.outside(w, { eye: [2.9, 1.5, 20.6], to: [-.1, 1.5 + t * .34, 6], fov: 48 }, { lamp: [...spot(0, 3 + t * .4, 12 + t), 13] }); ['lau', 'kihikihi', 'humu', 'uhu', 'kala', 'manini'].forEach((k, i) => FM.staff(w, k, spot(-2.6 + i * 1.04 + (i > 2 ? .3 : 0), 0, 0)[0], spot(0, 0, 7.4)[2], 0, .85 * smooth(t, .4 + i * .1, 1 + i * .1), 1.15, true, spot(0, 0, 0)[1])); FM.manager(w, { lean: -.7 * smooth(t, .6, 1.2), nod: .2 }, ...foot(spot(-.02, .1, 7.2)));
      const o = rider(w, M.mul(M.move(...spot(-1.5 + t * .3, 1.5 + t * t * .2, 11.2 + t * .9)), M.ry(.85), M.rx(-.16 - t * .03)), { beat: t * 5, stroke: .42, pose: { left: [.17, .1, .4], right: [-.17, .1, .4] } }); w.R.draw(w.deep.box, { m: M.mul(o.hips, M.move(0, .02, .42), M.scale(.95)) }); w.drawSpray([.55, .8, 1]); } },
  ];

  // The same pier, a while later. The boat no longer touches the water, and nobody brings it up.
  const SHRINE = M.mul(M.move(5.35, 1, 3.3), M.ry(PI + .5)), TURN = PI + .278, CLOSE = { eye: [2.2, 2.45, 1.2], to: [2.43, 2.25, 4.73], fov: 40 };
  const later = (g, w, cam) => {
    const { t } = w; at(w, cam, FM.light(9.4)); w.birds(5, -30, 1, 5); w.drawHarbor({ stall: g.stallAt, vend: SHRINE, palms: [[-3.9, 6.5, 2.6, .9], [-7.4, -8.4, .3, 1.1], [6.4, -8, 2.5]], land: true }); w.R.draw(w.deep.shrine, { m: SHRINE });
    for (const [x, y, z, a, s] of [[-7.4, 3.5, 5.5, PI - .3, 0], [9, 5.4, 34, 1.9, 2], [-17, 7.2, 58, 2.6, 4], [-25, 7.4, -20, 1.2, 1], [-14.5, 5.2, -22, 2.1, 3]]) { const h = y + Math.sin(t * 1.1 + s) * .14; w.drawBoat(M.mul(M.move(x, h, z), M.ry(a), M.rx(Math.sin(t * .8 + s) * .015))); for (const q of [-2.2, 0, 2.2]) shine(w, [x - Math.sin(a) * q, h - .35, z - Math.cos(a) * q], 1.5, [.12, .42, .62]); } lights(w);
  };
  const counter = (g, w, light, o) => { at(w, CLOSE, light); w.drawHarbor({ stall: g.stallAt, palms: g.palms }); const [x, , z] = M.at(g.stallAt, [-.25, 0, -.1]), { t } = w; w.who('auntie', x, z, TURN + Math.sin(t * .4) * .08, { l: [.5, -.45, .75 + Math.sin(t * 2.2) * .08], r: [-.35, -.25 + Math.sin(t * 5) * .10, .9], side: Math.sin(t * .9) * .03, nod: .04, ...o }); };
  const N = FM.HOME, sitting = (w, o) => { w.chairAt(0, 4.15, 0); return w.free(0, 4.15, 0, { ...SAT, ...o }); }, carried = (w, o) => { const m = sitting(w, { left: [.17, .1, .4], right: [-.17, .1, .4], ...o }); w.R.draw(w.deep.box, { m: M.mul(M.move(0, 1.585, 4.57), M.scale(.95)) }); return m; };
  const LATER = () => [
    { len: 6, say: N.years, start(g, w) { w.splash([.2, .1, 9.4], 1.4, 80); g.snd.fxPlay('splash', 1); }, draw(g, w, t) { later(g, w, { eye: [5.2 - t * .1, 3.1, 18.2 - t * .15], to: [-1.0, 1.25, 4], fov: 44 }); w.drawRings(); const z = 9.4 - smooth(t, .2, 3.4) * 1.1; rider(w, M.mul(M.move(.2, seaH(.2, z, w.t) + .05 - (1 - smooth(t, 0, .9)) * 1.6, z), M.ry(PI)), { beat: t * 4, stroke: .3, pose: SAT }); w.drawSpray(); } },
    { len: 4.6, soft: true, say: N.shrine, step(g, w, dt, t) { if (t >= 1.6 && t - dt < 1.6) g.snd.fxPlay('coin'); for (const q of [2.3, 2.75]) if (t >= q && t - dt < q) g.snd.fxPlay('clap'); }, draw(g, w, t) { later(g, w, { eye: [4.75, 2.05, -1.1], to: [5.08, 1.66, 3.0], fov: 41 }); w.who('kenji', 4.5, 1.2, .3, { l: t > 2.1 ? [-.12, -.05, 1] : [.2, -.9, .2], r: t > 2.1 ? [.12, -.05, 1] : [-.2, -.9, .2], lean: t < 1.6 ? 0 : -.35 * smooth(t, 3, 3.5) }); } },
    talk(FM.shirt ? N.shirt : N.auntie, { draw(g, w) { counter(g, w, FM.light(9.4)); } }),
    talk(N.kenji, { draw(g, w, t) { later(g, w, { eye: [2.6, 1.95, 7.6], to: [-.42, 1.5, 4.5], fov: 34 }); carried(w, { turn: -.55 * smooth(t, .5, 1.1), nod: .12 }); w.who('kenji', -1.25, 5.0, 1.75, { l: [.12, -.95, .22], r: [-.12, -.95, .22], nod: -.12, lean: -.5 * Math.exp(-(((t - .5) / .25) ** 2)) }); } }),
    talk(N.bob, { step: FM.PIER.shutter(.7), draw(g, w, t) { later(g, w, { eye: [-.35, 1.92, 9.5], to: [.1, 1.42, 4.4], fov: 40 }); FM.PIER.turtle(w, 1.35, 1.12, 5.2, -.5, { nod: -.05 }); carried(w, { turn: .3 * smooth(t, .6, 1.2) }); FM.PIER.flash(w, FM.PIER.bob(w, -1.35, 1, 5.1, PI / 2, t), t, .7); } }),
  ];
  const SAT_ON = { len: 4.2, say: N.sat, start(g) { g.snd.music(null); }, step(g, w, dt, t) { if (t >= 1.75 && t - dt < 1.75) g.snd.fxPlay('stamp'); }, draw(g, w, t) { g.boxed(smooth(t, 1.1, 1.75), { nod: .24, turn: .3 * smooth(t, .4, .9) * (1 - smooth(t, 1.2, 1.6)) }); } };
  const SMOKE = [
    { len: 3.4, soft: true, say: N.smoke, start(g) { g.snd.music(null); g.snd.fxPlay('poof'); }, draw(g, w, t) { const p = g.boxed(0, { nod: .24 - smooth(t, .2, .8) * .3 }) || [160, 130]; g.hud.smoke(p[0], p[1], smooth(t, .15, 3.1), w.t); } },
    { len: 6.6, soft: true, say: N.time, start(g) { g.snd.music('later'); }, draw(g, w, t) { g.hud.years(t); } },
    { len: 4.6, soft: true, say: N.monday, start(g) { FM.beard = true; g.snd.music('harbor'); g.snd.level('sea', .16); }, step: FM.PIER.shutter(1.3), draw(g, w, t) { FM.PIER.harbour(g, w, { eye: [5.2, 2.5, 12.6], to: [-.2, 1.35, 4.6], fov: 38 }); FM.PIER.post(w, -1.1, 4.0); sitting(w); w.R.draw(w.shore.crate, { m: M.move(1.25, 1, 5.0) }); w.R.draw(w.deep.box, { m: M.move(1.25, 1.44, 5.0) }); FM.PIER.turtle(w, 0, 1.12, 2.8, 0); FM.PIER.flash(w, FM.PIER.bob(w, .1, -.28 + Math.sin(t * 2) * .05, 7.5, PI, t, { lean: -.05 }), t, 1.3); g.hud.smoke(160, 120, 1 - smooth(t, 0, 1.3), w.t); } },
    { len: 4.6, soft: true, say: N.beard, draw(g, w, t) { FM.PIER.harbour(g, w, { eye: [.42, 2.16, 6.7], to: [0, 2.04, 4.2], fov: 21 }); const k = smooth(t, 1.3, 1.9) * (1 - smooth(t, 3.4, 3.9)); sitting(w, { left: V.lerp(SAT.left, [.05, .50, .23], k), look: t > 2.4 && t < 2.56 ? 'shut' : 'face', nod: .1 * k }); } },
    talk(N.nice, { draw(g, w) { counter(g, w, FM.light(9.6)); } }),
    { len: 8.4, plain: true, start(g) { g.snd.music(null); g.snd.level('sea', .1); g.tell(N.end.slice(1).join(' ')); }, draw(g, w, t) { const h = g.hud; h.fill('#000'); h.mincho(N.end[0], 160, 100, 72, { alpha: smooth(t, .1, .9) }); if (t > 2) h.text(N.end[1], 160, 164, { align: 'center' }); if (t > 4.8) h.text(N.end[2], 160, 180, { align: 'center' }); } },
  ];

  // ---------- What is written over all this ----------

  H.hooked = function (c, t, hint) { // the same two bars as ever, with the names changed round
    const g = this.g, line = 1 - c.wear, red = c.load > 1, p = c.phase, min = Math.min(59, Math.floor(c.t / 66 * 60));
    this.bar(10, 18, 112, 9, line, line > .4 ? ['#ffe98a', '#f2a01e'] : ['#ff9a7a', '#d8331c'], true); this.bar(198, 18, 112, 9, c.energy / 100, ['#9be6ff', '#1f62c4']); this.text('KONAFUJI', 10, 6); this.text('THE MASTER', 310, 6, { align: 'right' }); this.text('HIS LINE', 10, 32, { col: '#ffd84a' }); this.text('BREATH', 310, 32, { align: 'right', col: '#9be6ff' });
    this.text(`${Math.round(c.line)}`, 160, 6, { s: 3, align: 'center', col: c.line < 14 ? '#ffd84a' : '#fff' }); this.text('METERS', 160, 31, { align: 'center' }); this.text(`SPORT ${Math.round(c.sport)}`, 10, 44, { col: '#fff' }); this.text(`6:${String(min).padStart(2, '0')} PM`, 310, 200, { align: 'right' }); this.text('DINNER 7:00', 310, 211, { align: 'right', col: '#a8e4ff' });
    const X = 72, Y = 203, W = 140; this.bar(X, Y, W, 10, 0, ['#000', '#000']); for (let i = 0; i < 28; i++) { const v = i / 28 * 1.35; if (v > c.load) break; this.fill(v > 1 ? '#ff3a22' : v > .8 ? '#ffc02e' : '#5fe07a', X + 1 + i * 5, Y + 1, 4, 8); } this.fill('#fff', X + W / 1.35, Y - 4, 1, 18); this.text('TENSION', X - 6, Y + 2, { align: 'right', col: red && blink(t, 10) ? '#ff6a4a' : '#fff' });
    if (red && blink(t, 8)) { g.strokeStyle = '#ff3a22'; g.lineWidth = 4; g.strokeRect(2, 2, 316, 236); } if (hint) { this.fill('rgba(8,14,40,.55)', X + W / 2 - hint.length * 3 - 4, 184, hint.length * 6 + 7, 12); this.text(hint, X + W / 2, 187, { align: 'center', col: '#ffef9a' }); }
    if (p.name === 'wind' && (calm || (t * 5 | 0) % 3)) { const d = -p.dir, x = 160 + d * 128, y = 122; this.shape([[x + d * 17, y], [x - d * 9, y - 17], [x - d * 9, y + 17]], '#0c1638'); this.shape([[x + d * 13, y], [x - d * 6, y - 12], [x - d * 6, y + 12]], '#ffd84a'); this.text('LEAN', x, y + 20, { align: 'center' }); }
  };
  H.posing = function (off, used, [x, y]) { // the ring closes on him at the top of the leap. The poses he has shown already are pale
    const g = this.g, X = clamp(x, 60, 262), Y = clamp(y, 64, 140), r = 17 + clamp(Math.abs(off)) * 60, now = Math.abs(off) < .2; for (const [way, a, b] of [['up', 0, -46], ['left', -46, 0], ['right', 46, 0], ['down', 0, 46]]) this.arrow(way, X + a, Y + b, 1.1, used.includes(way));
    g.lineWidth = 3; g.strokeStyle = now ? '#ffd84a' : '#fff'; g.beginPath(); g.arc(X, Y, off < 0 ? r : 17, 0, 7); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#d8331c'; g.beginPath(); g.arc(X, Y, 17, 0, 7); g.stroke();
    this.big('決', X, Y + 1, now ? 24 : 19, { fill: now ? ['#fff', '#ffd23a', '#ff5a3c'] : ['#fff', '#cfe6ff', '#8ab8f0'] }); this.text(now ? 'POSE!' : 'WAIT...', X, Y + 60, { align: 'center', s: 2, col: now ? '#ffd84a' : '#fff' });
  };
  H.shoulders = function (k, wait) {
    const n = Math.min(3, Math.floor(k.count + 1e-6)), at = k.done === 'kick' ? k.at : Math.min(2.9, Math.floor(k.count * 10) / 10); if (k.done !== 'kick') for (let i = 0; i < 3; i++) this.big(String(i + 1), 36 + i * 48, 32, i < n ? 42 : 30, { fill: i < n ? undefined : ['#8a94b8', '#5a648c', '#3a4468'] });
    if (k.done === 'kick') { this.big(at.toFixed(1), 232, 128, 38 + 14 * Math.exp(-wait * 6)); this.text(`+${FM.Kick.pearls(at)} PEARLS`, 232, 154, { align: 'center', col: '#ffef9a' }); }
    else if (!k.done) { if (at > 0) this.big(at.toFixed(1), 232, 128, 32, { fill: at >= 2.4 ? ['#fff', '#ffd23a', '#ff5a3c'] : ['#f2fbff', '#8fd3ff', '#2a6fe0'] }); this.text(`PRESS ${FM.KEY.reel} TO GET A SHOULDER UP BEFORE THREE`, 160, 197, { align: 'center', col: '#ffef9a' }); this.text('THE LATER, THE BETTER', 160, 209, { align: 'center', col: '#ffef9a' }); }
  };
  H.trophy = function (d, t) {
    const g = this.g; g.fillStyle = '#fff'; for (const q of [[0, 0, 320, 9], [0, 231, 320, 9], [0, 0, 9, 240], [311, 0, 9, 240]]) g.fillRect(...q); this.big('本日の大物', 218, 27, 24, { max: 160 }); this.text("TODAY'S BIG ONE", 218, 43, { align: 'center' });
    this.big(`${Math.round(d.man * clamp((t - .6) / .8))} LB`, 246, 143, 30, { max: 124 }); this.text('WITH CHAIR', 246, 161, { align: 'center' }); const rows = [['SPORT', d.sport], ['SHOULDERS UP', d.kicks], ['PEARLS', d.p4]]; if (t > 1.2) this.fill('rgba(8,14,40,.6)', 186, 172, 120, rows.length * 11 + 4); rows.forEach(([k, v], i) => { if (t > 1.2 + i * .25) { this.text(k, 190, 176 + i * 11); this.text(String(v), 302, 176 + i * 11, { align: 'right', col: '#ffd84a' }); } });
    this.text("'98  ?  ?", 20, 203, { col: '#ff8a2a', edge: '#6a1c08' }); this.fill('rgba(8,14,40,.78)', 9, 215, 302, 16); this.text('HE GETS A LEI AND IS PUT BACK. EVERYONE IS HAPPY.', 160, 220, { align: 'center', col: '#ffef9a', edge: null });
  };
  H.bill = function (rows, shown, total, paid) {
    const g = this.g, ink = { col: '#2a2230', edge: null }, dots = y => { for (let x = 48; x < 272; x += 5) this.fill('#b8ab94', x, y, 3, 1); }; this.fill('#141238'); for (let i = 0; i < 40; i++) this.fill('rgba(150,200,255,.10)', i * 83 % 320, i * 47 % 240, 2, 2); this.fill('#fbf6e6', 38, 0, 244, 226); for (let i = 0; i < 24; i++) this.shape([[38 + i * 10.17, 226], [48.17 + i * 10.17, 226], [43.1 + i * 10.17, 232]], '#fbf6e6');
    this.mincho('御会計', 160, 20, 24, { col: '#2a2230' }); this.text('HOTEL RYŪGŪ. ALL PRICES IN PEARLS', 160, 37, { align: 'center', ...ink }); dots(48); rows.slice(0, shown).forEach(([k, v], i) => { this.text(k, 48, 55 + i * 13, ink); this.text(String(v), 272, 55 + i * 13, { align: 'right', ...ink }); });
    const y = 59 + rows.length * 13; dots(y); if (paid <= 0) return; this.text('TOTAL', 48, y + 9, { s: 2, ...ink }); this.text(String(total), 272, y + 9, { s: 2, align: 'right', ...ink }); this.text('YOU HAVE', 48, y + 28, ink); this.text(String(total), 272, y + 28, { align: 'right', ...ink });
    if (paid > .9) { const k = calm ? 1 : 1 + clamp((1.05 - paid) * 6) * .8, r = FM.palaceRank(total); g.save(); g.translate(176, y + 20); g.rotate(-.18); g.scale(k, k); g.strokeStyle = '#d8331c'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.stroke(); g.restore(); this.mincho('済', 176, y + 20, 26 * k, { col: '#d8331c' }); this.mincho(r.jp, 94, y + 50, 17, { col: '#d8331c', max: 92 }); this.text(r.en, 272, y + 46, { align: 'right', ...ink, col: '#c8281e' }); }
  };
  // Smoke, out of a box at (x, y). q: 0 is none, 1 is nothing else.
  H.smoke = function (x, y, q, t) {
    if (q <= 0) return; const g = this.g; for (let i = 0; i < 54; i++) { const a = i * 2.4, d = Math.sqrt(i / 54) * 235 * q, r = (10 + i * 7 % 5 * 9) * q * 1.5 + 2, lift = (1 - i / 54) * 40 * q, k = i % 3; g.fillStyle = `rgba(${['236,240,248', '214,221,236', '250,250,252'][k]},${.55 + .4 * q})`; g.beginPath(); g.arc(x + Math.cos(a + t * .12) * d, y - lift + Math.sin(a + t * .12) * d * .8, r, 0, 7); g.fill(); } if (q > .8) this.fill(`rgba(236,240,248,${(q - .8) * 5})`);
  };
  H.years = function (t) { // three hundred of them, going back where they came from
    const g = this.g, q = smooth(t, .7, 5.2), year = Math.round(mix(2298, 1998, q)); this.fill('#ecf0f8'); for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * .1, d = 40 + i * 6.4; g.fillStyle = i % 2 ? 'rgba(205,213,232,.6)' : 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(160 + Math.cos(a) * d, 110 + Math.sin(a) * d * .7, 26 + i * 7 % 22, 0, 7); g.fill(); }
    for (let i = 0; i < 9; i++) { const a = i * .7 + q * 5.4, d = 74 + i % 3 * 26, x = 160 + Math.cos(a) * d * 1.25, y = 104 + Math.sin(a) * d * .62, r = 13 + i % 4 * 3, m = -q * (60 + i * 17); g.fillStyle = '#fff'; g.strokeStyle = '#5a648c'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); for (const [s, len] of [[m, .72], [m / 12, .46]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(s) * r * len, y - Math.cos(s) * r * len); g.stroke(); } }
    this.big(String(year), 160, 104, 54, { fill: ['#f2fbff', '#8fd3ff', '#2a6fe0'] });
  };
})(globalThis.FM ??= {});
