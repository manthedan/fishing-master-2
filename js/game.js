/* game.js: runs the day. Each part of the game is a mode with enter_, step_ and
   draw_ methods. Out at sea: troll, strike, fight, count, photo, lost, pau. The
   cover is here too. film.js and shore.js add what happens before and after. */
(FM => {
  'use strict';
  const { V, M, clamp, mix, ease, seaH } = FM;
  const { WARN, APEX, LEAP } = FM.JUMP;
  const $ = id => document.getElementById(id);
  // The cover: deep summer blue, hard sun, the marlin hanging clear of the rod.
  const COVER_LIGHT = { top: [.08, .13, .44], mid: [.16, .27, .66], hor: [.50, .66, .92], sunC: [.98, .88, .72], amb: [.47, .48, .58], sea: [.74, .80, .95] };
  const COVER_LEAP = { dist: 15, sx: 2.2, high: 5.4, lift: .5 };
  const NAMES = FM.NAMES = { mahi: 'Mahimahi', ono: 'Ono', ahi: 'ʻAhi', ulua: 'Ulua', marlin: 'Aʻu, blue marlin', mola: 'Mola, unaware', vend: 'Vending machine', komusubi: 'Shiomusubi, komusubi', ozeki: 'Honmaguro, ōzeki', yokozuna: 'Konafuji, yokozuna' };
  const SUNSET = 2.8; // seconds to look at it before the points come up
  const calm = FM.calm, copy = o => JSON.parse(JSON.stringify(o));
  const CUT = ['cover', 'boot', 'film', 'card', 'vs', 'ending', 'insert', 'chapter', 'upside']; // these start with a hard cut, the rest with a wipe

  FM.Game = class {
    constructor(saved = {}) {
      this.hud = new FM.HUD($('hud')); this.snd = new FM.Sound(); this.input = new FM.Input(); this.build();
      this.paused = false; this.wipe = 0; this.cur = 0; this.cup = this.run = this.deep = null; this.saved = FM.readDay(saved); this.card = FM.openCard();
      this.dress(); this.listen(); this.showCard(); this.enter('cover');
      if (this.saved) $('start').textContent = this.saved.deep ? 'Continue Disc 2' : 'Continue the day';
    }

    // The renderer and every model in it. Done again if the graphics are lost and come back.
    build() { const t = this.world?.t || 0; this.R = new FM.Renderer($('gl')); this.R.snap = calm ? 0 : 1; this.world = new FM.World(this.R); this.world.t = t; this.dark = false; }
    enter(mode, o = {}) { this.mode = mode; this.t = 0; this.done = false; this.wipe = calm || CUT.includes(mode) ? 0 : 1; $('swap').hidden = mode !== 'insert'; (this['enter_' + mode] || (() => {})).call(this, o); }
    get day() { return this.cup ? this.cup.today : FM.DAY_OFF; }
    size(w, h) { this.R.size(w, h); this.hud.size(w, h); }

    frame(dt) {
      if (this.dark) { this.hud.outage(); return; }
      this.input.poll();
      if (this.input.fresh.has('pause')) this.pause(); // Start on a gamepad
      this.world.paused = this.paused; // some of the spray is made while drawing
      if (this.paused) this.input.rest();
      else {
        const i = this.input.read();
        this.t += dt; this.wipe = Math.max(0, this.wipe - dt * 3.4);
        this.world.step(dt);
        this['step_' + this.mode](dt, i);
      }
      this.hud.clear();
      this['draw_' + this.mode](this.paused ? 0 : dt);
      const g = this.hud.g, W = this.hud.canvas.width, H = this.hud.canvas.height;
      if (this.wipe > 0) { // venetian wipe between scenes
        g.fillStyle = '#0c1638'; for (let y = 0; y < H; y += 16) g.fillRect(0, y, W, 16 * clamp(this.wipe));
      }
      if (this.paused) { g.fillStyle = 'rgba(8,14,40,.6)'; g.fillRect(0, 0, W, H); this.hud.big('休憩中', W / 2, 104, 44); this.hud.text('PAUSED. ' + FM.KEY.resume, W / 2, 138, { align: 'center' }); }
    }

    say(name, hold, cool) { this.hud.say(name, hold, cool); this.tell(FM.CALLS[name]?.[1]); }
    // The same cues in words on the page, for a screen reader.
    tell(words) { const c = $('cue'); if (words && c.textContent !== words) c.textContent = words; }
    chat(name, always) { if (always || !this.hud.note) this.hud.comment(name); }
    // A list on the screen: up and down, then the reel, or a finger on the row. Gives the row chosen, or -1.
    pick(i, rows, { x, y, w, gap, twice = false }) {
      const n = rows.length, was = this.cur, k = i.at && i.at[0] > x && i.at[0] < x + w ? Math.floor((i.at[1] - y) / gap) : -1, on = k >= 0 && k < n;
      this.cur = on ? k : (this.cur + i.hit.down - i.hit.up + n) % n;
      if (this.cur !== was) { this.snd.fxPlay('ui'); this.tell(rows[this.cur]); }
      return i.tap || on && (!twice || k === was) ? this.cur : -1;
    }

    // ---------- The cover ----------
    enter_cover() { this.size(370, 415); this.leapT = .33; this.hud.quiet(); this.snd.music(null); this.snd.sing(null); for (const l of ['sea', 'reel', 'engine']) this.snd.level(l, 0); }
    step_cover(dt) {
      const w = this.world, was = this.leapT;
      this.leapT = (was + dt / 8) % 1;
      const u = clamp(this.leapT / .84), q = 2 * u - 1;
      this.leapS = .5 + .5 * Math.sign(q) * Math.abs(q) ** 2.4;          // hangs at the top, as covers do
      const at = FM.leap(FM.coverCam(M.move(0, .1, 0), FM.COVER), this.leapS, 4, COVER_LEAP);
      if (this.leapT < was || (was < .84 && this.leapT >= .84)) w.splash(at.back, 1.6, 80);
      if (this.leapT < .84 && Math.random() < dt * 34) w.splash(at.back, .5 + Math.random() * .7, 5);
      if (Math.random() < dt * .8) w.splash([4.35, .1, .5], .6, 26);
    }
    draw_cover() {
      const w = this.world, L = { ...FM.light(10.6), ...COVER_LIGHT }, boat = M.mul(M.move(0, .1 + Math.sin(w.t * .8) * .035, 0), M.rz(Math.sin(w.t * .6) * .012)), cam = FM.coverCam(M.move(0, .1, 0), FM.COVER);
      w.flow = [0, -w.t * 1.6];
      w.begin({ ...cam, sun: [-.66, .62, .34] }, L); w.sea(); w.drift(boat); w.drawRings();
      const at = FM.leap(cam, this.leapS, 4, COVER_LEAP), fish = w.fishAt(at.p, at.head, 4.1, .15);
      if (this.leapT < .84) w.drawFish('marlin', fish, { swim: .9, arch: -.55, speed: 5 });
      w.drawBoat(boat, { cabin: false });
      const mouth = V.mad(at.p, at.head, 1.35), k = Math.sin(w.t * 1.3), lift = .4 + k * .02, swing = .9;
      const hips = M.mul(boat, M.move(...FM.HIPS)), along = M.dir(hips, [Math.sin(swing) * Math.cos(lift), Math.sin(lift), Math.cos(swing) * Math.cos(lift)]);
      const rightHand = V.mad(M.at(hips, [0, .07, .19]), along, .1); // on the grip, so that the reel shows
      const m = w.drawMaster(boat, { shirt: false, lift, swing, twist: -.25, turn: .22, nod: -.1, lean: .02 + k * .015, load: .5, crank: 2.2, rightHand, pull: this.leapT < .84 ? mouth : at.foot });
      w.line(m.tip, this.leapT < .84 ? mouth : at.foot, .25); w.drawSpray();
    }

    // ---------- Days ----------
    dawn(cup) { this.cup = cup; this.run = { points: 0, money: 0, catches: [], lost: 0 }; (cup || this.run).id ||= FM.number(); this.clock = 7; this.troll = null; this.enter('card'); }
    gear() { return { ...this.cup?.gear(), ...this.run.coffee && { spirit: 100 } }; }
    // What it takes to come back to this moment: after a new version of the page, an ejected disc, or a phone that ran out of memory.
    snapshot() {
      const { mode, place, run, clock, cup } = this; if (mode === 'cover') return this.saved || {}; if (this.deep) return copy({ deep: this.deep }); if (!run || ['boot', 'film', 'title'].includes(mode)) return {};
      return copy({ mode: mode === 'count' && this.count.done === 'win' ? 'photo' : mode, place, run, clock, cup }); // after the third beat he is landed, photographed or not
    }
    // On the memory card, a day off, the cup and Disc 2 have a place each, so none writes over another. A game that has
    // not moved since the last time is not put there again: another page may have gone on with it.
    keep() {
      const { card } = this, now = this.snapshot(), text = JSON.stringify(now); FM.lookAgain(card);
      if (text !== this.kept) { this.kept = text; if (now.deep && this.deep) FM.put(card, 'deep', now.deep); if (now.run && (now.cup || !now.run.over)) FM.put(card, now.cup ? 'weekend' : 'now', now); }
      this.store();
    }
    // At every fish, landed or lost. The last one ends the day, which counts once, and at once, in case the page goes away.
    settle() {
      const { run: r, card, cup } = this;
      if (r.over && r.best === undefined) { r.best = card.best; card.best = Math.max(r.best, r.points); FM.finish(card, cup ? `${cup.id}.${cup.day}.${cup.tries}` : r.id, 'd'); if (cup) cup.endDay(r.points, r.money); }
      this.keep();
    }
    resume({ mode, place, run, clock = 7, cup, deep }) {
      if (deep) return this.dive(deep);
      this.cup = cup ? new FM.Cup(cup) : null; this.run = { points: 0, money: 0, catches: [], lost: 0, ...run }; this.clock = clock; this.troll = null;
      if (this.cup?.evening && (mode === 'harbor' || mode === 'ending')) return this.enter('harbor', { place });
      if (this.run.over) return this.enter('pau');
      if (mode === 'photo' || mode === 'lost') this.clock += FM.PER_FISH; // that fish has had his time
      this.enter((mode === 'card' || mode === 'taiso') && this.cup?.stamps[this.cup.day] === undefined ? 'card' : 'troll'); // nobody does the exercises twice
    }

    // ---------- Trolling ----------
    enter_troll() {
      if (!this.troll) { this.troll = new FM.Troll(Math.random, this.day.waters); if (this.clock === 7) this.say('aloha', 2.4); }
      this.troll.events.length = 0; this.trail = []; this.camHead = this.troll.head; this.talk = 5; this.pod = null; this.keep();
      this.snd.music(this.troll.big ? 'strike' : 'aloha'); this.snd.level('sea', .22); this.snd.level('reel', 0);
      if (this.run.coffee === 1) { this.run.coffee = 2; this.say('coffee', 2.8); this.snd.fxPlay('can'); }
    }
    step_troll(dt, i) {
      const tr = this.troll, w = this.world, { day, run } = this; tr.step(dt, i);
      const c = this.clock = Math.min(this.clock + dt / FM.HOUR, tr.big ? 17.5 : 24), till = run.till ?? c, past = h => till < h && c >= h; run.till = c; // a fish takes a while, and what happened meanwhile still counts
      if (Math.floor(c) > Math.floor(till)) this.keep(); // on the hour, in case the page goes without a word
      if (!tr.big && c > 16.6) { tr.callBoss(day.boss); this.say(day.boss, 2.8); this.chat(day.boss, true); this.snd.music('strike'); this.snd.fxPlay('clap'); }
      if (!tr.big && !run.found && c > day.find && !tr.schools.some(s => s.kind === 'vend')) { // it waits for him, all day if it has to
        tr.spawn(0, 'vend'); if (!run.told) { run.told = true; this.say('vend', 2.6, true); this.chat('vend', true); }
      }
      if (past(9) || past(12.6)) { this.pod = { t: 0, side: Math.random() < .5 ? -1 : 1 }; this.chat('dolphins', true); }
      if (past(day.rain)) { this.say('fox', 3, true); this.chat('fox', true); }
      if (past(this.bowAt - .5)) this.chat('rainbow', true);
      if ((this.talk -= dt) < 0) { this.talk = 9 + Math.random() * 5; this.chat(tr.big ? 'sunset' : 'troll'); }
      this.camHead = ease(this.camHead, tr.head, 2.2, dt); this.snd.level('engine', .5 + tr.speed * .03, .7 + tr.speed * .05);
      const [dx, dz] = tr.dir(), sx = tr.x - dx * 2.7, sz = tr.z - dz * 2.7;
      this.dist = (this.dist || 0) + tr.speed * dt;
      if (!this.trail.length || this.dist - this.trail[0].d > 1.4) { this.trail.unshift({ x: sx, z: sz, d: this.dist }); this.trail.length = Math.min(this.trail.length, 40); }
      if (tr.speed > 10) for (const s of [-1, 1]) w.spray([tr.x + dx * 6 - dz * s * 1.5, .5, tr.z + dz * 6 + dx * s * 1.5], [-dz * s * 3 + dx * 5, 2.5 + Math.random() * 2, dx * s * 3 + dz * 5], .7, 1, .6);
      if (this.pod && (this.pod.t += dt) > 7) this.pod = null;
      for (const e of tr.events.splice(0)) {
        if (e.type === 'tooFast') this.say('tooFast', 1.4, true);
        if (e.type === 'bite') { this.enter('strike', e); return; }
      }
    }
    get bowAt() { return this.day.rain ? this.day.rain + 1.9 : 15.7; } // when the rainbow is brightest
    draw_troll(dt) {
      const w = this.world, tr = this.troll, L = FM.light(this.clock), [cx, cz] = tr.dir(this.camHead), boat = w.pose(tr.x, tr.z, tr.head), { rain } = this.day;
      const cam = { eye: [tr.x - cx * 13.5, 6.1, tr.z - cz * 13.5], to: [tr.x + cx * 9, 2.6, tr.z + cz * 9], fov: 52, rainbow: Math.exp(-(((this.clock - this.bowAt) / .7) ** 2)) };
      w.flow = [0, 0]; w.begin(cam, L); w.sea();
      const last = this.trail.length, head = { x: M.at(boat, [0, 0, 2.6])[0], z: M.at(boat, [0, 0, 2.6])[2], d: this.dist };
      if (last > 1) w.wake([head, ...this.trail].map((p, i) => ({ x: p.x, z: p.z, w: 1 + i * .13, k: .85 * (1 - i / last), v: p.d })));
      w.drawRings();
      for (const s of tr.schools) {
        const sp = FM.SPECIES[s.kind];
        if (s.kind === 'vend') w.glow(s.x, s.z);
        if (sp.model !== 'marlin') continue;
        const a = s.turn, p = [s.x + Math.cos(a) * 6, 0, s.z + Math.sin(a) * 6], big = FM.fishLength(s.kind, sp.boss ? sp.lb[1] * .86 : 400) * 1.3; p[1] = seaH(p[0], p[2], w.t) - big * .1;
        w.drawFish('marlin', w.fishAt(p, [-Math.sin(a), 0, Math.cos(a)], big));
      }
      if (this.pod) for (let i = 0; i < 4; i++) {
        const q = (this.pod.t * .62 + i * .23) % 1, s = this.pod.side, side = s * (3.6 + i * 1.15), f = 1.5 + i * 2.6 + (q - .5) * 5, [dx, dz] = tr.dir(), y = -.5 + Math.sin(q * Math.PI) * 2.3, pitch = Math.cos(q * Math.PI) * .9;
        w.drawFish('dolphin', w.fishAt([tr.x + dx * f - dz * side, y, tr.z + dz * f + dx * side], [dx * Math.cos(pitch), Math.sin(pitch), dz * Math.cos(pitch)], 2.1, i === 1 ? q * 12 : 0), { swim: .3 });
      }
      w.drawBoat(boat);
      const [lx, lz] = tr.lure(), m = w.drawMaster(boat, { lift: .75, load: .2, pull: [lx, 0, lz] });
      w.line(m.tip, [lx, seaH(lx, lz, w.t), lz], .4);
      for (const s of tr.schools) if (s.kind !== 'vend') w.birds(s.x, s.z, s.turn * .1, FM.SPECIES[s.kind].boss ? 18 : s.kind === 'marlin' ? 11 : 7);
      w.drawSpray(V.lerp([1, 1, 1], L.hor, .3)); if (rain) w.rain(clamp((this.clock - rain) * 8) * clamp((rain + 1.2 - this.clock) * 8));
      this.hud.troll(tr, this.clock, this.run.points, w.t, this.cup?.has('finder'));
      if (this.clock < 8 && !tr.big && !this.run.catches.length && !this.run.lost) this.hud.text(`STEER TO THE BIRDS. HOLD ${FM.KEY.reel} FOR SPEED`, 160, 206, { align: 'center', col: '#ffef9a' });
      this.hud.captions(dt, 104);
    }

    // ---------- Under water, watching the lure ----------
    enter_strike(e) { this.strike = new FM.Strike(e.kind); this.lb = FM.rollWeight(e.kind, Math.random, this.cup?.has('lure')); this.wait = 0; this.snd.music('strike'); this.snd.level('engine', .25, .8); this.say('raised', 1.3, true); this.chat('strike', true); }
    step_strike(dt, i) {
      const s = this.strike, w = this.world; s.step(dt, i);
      if (Math.random() < dt * 26) w.spray([(Math.random() - .5) * .3, .1, .35], [0, .7 + Math.random() * .6, 1.6 + Math.random()], .12 + Math.random() * .16, 1, 1.4, -.5);
      for (const e of s.events.splice(0)) {
        if (e.type === 'bite') { this.say('bite', .8); this.snd.fxPlay('hit'); }
        if (e.type === 'early' || e.type === 'late') { this.say(e.type, 1.3, true); this.snd.fxPlay('rude'); }
        if (e.type === 'hooked') { this.say(e.perfect ? 'perfect' : 'hooked', 1.8); this.snd.fxPlay('splash', 1); this.snd.fxPlay('start'); this.done = true; }
        if (e.type === 'gone') { this.say('gone', 2, true); this.chat('gone', true); this.snd.fxPlay('lost'); this.done = true; }
      }
      if (this.done && (this.wait += dt) > (s.done === 'hooked' ? .85 : 2)) {
        const { boss } = FM.SPECIES[s.kind];
        if (s.done === 'hooked') this.enter(boss || !this.card.seen[s.kind] ? 'vs' : 'fight', { kind: s.kind, lb: this.lb, perfect: s.perfect });
        else { if (boss) this.troll.callBoss(s.kind); this.enter('troll'); }
      }
    }
    draw_strike(dt) {
      const w = this.world, s = this.strike, sp = FM.SPECIES[s.kind], len = FM.fishLength(s.kind, this.lb), R = this.R, t = w.t, far = Math.max(1, len / 2.5);
      const deep = [.02, .17, .38], cam = { eye: [4.3 * far, .35, .9 * far], to: [0, .1, .95 * far], fov: 50 };
      w.cam = { ...cam, f: [-1, 0, 0], right: [0, 0, -1], up: [0, 1, 0] };
      R.begin({ ...cam, eye: cam.eye, near: .1, far: 90, fov: 50 * Math.PI / 180, sun: [.35, 1, .2], sunC: [.75, .95, 1], amb: [.42, .62, .8], fog: [4, 30], fogC: deep, time: t });
      const d = w.dyn; // light through the surface, then shafts of it
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = -26 + i * 5, z = -18 + j * 5; d.quad([x, 3.1, z], [x + 5, 3.1, z], [x + 5, 3.1, z + 5], [x, 3.1, z + 5], [i * .5 + t * .1, j * .5 + t * .7, i * .5 + .5 + t * .1, j * .5 + .5 + t * .7], [.35, .8, 1]); }
      R.flush(d, { tex: FM.T.sea, kind: 2, aff: 0, tint: [1.6, 1.5, 1.2] });
      for (let i = 0; i < 9; i++) { const z = -8.5 + i * 2 + Math.sin(t * .4 + i * 2) * .5, x = -6 - i % 3 * 2, q = .3 + (i * 7 % 5) * .13; d.quad([x, 3.1, z], [x, 3.1, z + q], [x, -5, z + q + 2.6], [x, -5, z + 1.9], [0, 0, 1, 1], [.05, .12, .15], [0, 0, 0]); }
      R.flush(d, { kind: 2, blend: 2, aff: 0 });
      const c = this.done && s.done === 'gone' ? Math.max(0, 1 - this.wait) * .3 : s.closeness(), gap = len * .47 + (1 - c) * (4.5 + len), wob = Math.sin(t * 3) * .1 * (1 - c);
      if (!(this.done && s.done === 'hooked')) R.draw(w.lure, { m: M.mul(M.move(0, Math.sin(t * 5) * .05, 0), M.ry(Math.PI), M.rz(t * 3), M.scale(.55)) });
      w.line([0, 0, -.2], [-.4, 1.6, -9], 0);
      const pull = this.done && s.done === 'hooked' ? this.wait * 6 : 0;
      w.drawCatch(sp.model, [-.05 + pull * .3, wob - pull * .15, gap + pull], s.kind === 'vend' ? [1, 0, -.3] : this.done && s.done === 'gone' ? [-.6, -.3, 1] : pull ? [.5, -.1, 1] : [0, .04 * Math.sin(t * 2), -1], len, { speed: 7 + c * 9 });
      w.drawSpray([.7, .95, 1]);
      this.hud.text(s.chances > 1 ? 'WAIT FOR THE BITE' : 'LAST CHANCE', 160, 12, { align: 'center', s: 2, col: s.chances > 1 ? '#fff' : '#ff9a7a' }); this.hud.text(`THEN PRESS ${FM.KEY.reel}`, 160, 32, { align: 'center', col: '#a8e4ff' }); this.hud.captions(dt, 176);
    }

    // ---------- The fight ----------
    enter_fight(o) {
      if (o.kind) { this.fight = new FM.Fight(o.kind, o.lb, Math.random, o.perfect, this.gear()); this.fishHead = [0, 0, 1]; }
      this.bow = 0; this.bowTo = 0; this.crank = 0; this.quiet = 0; this.cut = null;
      const { sp } = this.fight; this.snd.music(sp.boss ? 'yokozuna' : sp.shy ? 'pau' : 'fight'); this.snd.level('engine', .16, .6); this.snd.level('sea', .26); // softly, for the one who has not noticed
    }
    step_fight(dt, i) {
      if (this.cut) return this.stepCut(dt);
      const f = this.fight, w = this.world, drag = clamp(f.drag + i.more - i.less, 1, 5); f.step(dt, i);
      if (drag !== f.drag) { f.drag = drag; this.snd.fxPlay('ui'); this.tell(`Drag ${drag} of 5`); }
      if (i.reel) this.crank += dt * 12;
      this.snd.level('reel', f.phase.name !== 'jump' && Math.abs(f.out) > .4 ? (f.out > 0 ? .5 : .2) : 0, clamp(Math.abs(f.out) * .2 + .4, .5, 3));
      this.quiet -= dt; this.bow = ease(this.bow, this.bowTo, 9, dt);
      if (f.kiaiOn > 0) for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28; w.spray([Math.cos(a) * .7, 1 + Math.random(), .4 + Math.sin(a) * .7], [-Math.sin(a) * 1.6, 2.2, Math.cos(a) * 1.6], .085, 3, .9, -1); }
      for (const e of f.events.splice(0)) this.fightEvent(e, f, w);
      const at = this.fishSpot();
      if (at.y > -.7 && f.phase.name !== 'jump' && Math.random() < dt * (4 + f.pullNow * 14)) w.splash([at.p[0], at.top, at.p[2]], .35 + f.pullNow * .4, 5);
    }
    fightEvent(e, f, w) {
      const talk = n => { if (this.quiet < 0) { this.quiet = 5; this.chat(n, true); } };
      if (e.type === 'rest' && f.sp.calm) { talk(f.sp.shy ? 'mola' : 'machine'); this.tell(f.sp.shy ? 'He has not noticed. Reel a little, then rest.' : 'It is not fighting. Reel.'); }
      else if (e.type === 'run' || e.type === 'surge' || e.type === 'rest') { talk(e.type); this.tell(e.type === 'rest' ? 'He is resting. Reel!' : `He pulls ${f.phase.dir < 0 ? 'left. Lean right' : 'right. Lean left'}${e.type === 'run' ? ', and do not reel.' : '.'}`); }
      if (e.type === 'henka') { this.say('henka', 1.3, true); this.chat('henka', true); this.quiet = 5; this.snd.fxPlay('clap'); this.tell(`He sidestepped. Lean ${f.phase.dir < 0 ? 'right' : 'left'}.`); }
      if (e.type === 'dive') { this.say('dive', 1.2, true); talk('dive'); }
      if (e.type === 'jump') { this.say('warn', .9, true); this.chat('warn', true); this.quiet = 5; }
      if (e.type === 'leap') { this.wipe = 0; this.snd.fxPlay('splash', 1.3); w.splash(this.stage(0).back, 1.2, 80); }
      if (e.type === 'bow') {
        const back = e.deg === 45 && (f.sp.boss || Math.random() < .3), n = 'bow' + e.deg; this.nod = back;
        this.say(n, 1.3, e.deg === 15); this.chat(back ? 'returned' : f.points === 1500 ? 'enough' : n, true); this.quiet = 5; this.snd.fxPlay(e.deg ? 'bow' : 'rude'); this.bowTo = e.deg / 45;
      }
      if (e.type === 'kiai') { this.say('kiai', 1.1); this.chat('kiai', true); this.snd.fxPlay('kiai'); this.cut = { who: 'him', t: 0 }; }
      if (e.type === 'seesBoat') { this.say('seesBoat', 1.3); this.chat('seesBoat', true); this.quiet = 5; }
      if (e.type === 'over') { this.snd.level('reel', 0); if (e.how === 'alongside') this.enter('count'); else this.enter('lost', e); }
    }
    leaping() { const p = this.fight.phase; return p.name === 'jump' && p.age > WARN - .05; }
    stage(s) { const L = FM.fishLength(this.fight.kind, this.fight.lb), dist = 5.5 + L * 1.25; return FM.leap(FM.coverCam(M.move(0, .1, 0)), s, L, { dist, sx: dist * .275, high: 1.7 + L * .55, nod: this.nod ? Math.exp(-(((s - .62) / .13) ** 2)) * .9 : 0 }); }
    fishSpot() { // where the fish is when it is not in the air
      const f = this.fight, a = f.x * .62, D = f.line + 3.5, x = -Math.sin(a) * D, z = 2 + Math.cos(a) * D, top = seaH(x, z, this.world.t), y = f.sp.calm ? -.1 : -clamp(f.depth * .17, .12, 7);
      return { p: [x, top + y, z], y, top, a };
    }
    // Where the hook is. In the machine it is in the coin slot.
    mouth(p, head, len) { return this.fight.kind === 'vend' ? V.add(p, [head[0] * len * .22, len * .34, head[2] * len * .22]) : V.mad(p, head, len * .33); }
    draw_fight(dt) {
      if (this.cut) return this.drawCut(dt);
      const w = this.world, f = this.fight, p = f.phase, L = FM.light(this.clock), len = FM.fishLength(f.kind, f.lb), t = w.t;
      w.flow = [0, -t * 1.8];
      if (this.leaping()) { // cut to the cover shot, so he can bow properly
        const age = p.age - WARN, s = clamp(age / LEAP), at = this.stage(s), boat = M.move(0, .1, 0);
        w.begin(FM.coverCam(boat), L); w.sea(); w.drift(boat); w.drawRings();
        if (age > 0) w.drawFish(f.sp.model, w.fishAt(at.p, at.head, len, Math.sin(age * 9) * .3), { swim: 1.6, arch: -.45, speed: 13 });
        w.drawBoat(boat, { cabin: false });
        const b = this.bow, mouth = age > 0 ? V.mad(at.p, at.head, len * .33) : at.foot;
        const m = w.drawMaster(boat, { lift: mix(.62, .02, b), swing: .5, twist: mix(-.2, 0, b), turn: mix(.2, 0, b), nod: b * .45, lean: .06 - b * .82, load: .5 - b * .35, crank: this.crank, pull: mouth });
        w.line(m.tip, mouth, .2 + b); w.drawSpray(V.lerp([1, 1, 1], L.hor, .35));
        if (p.leapt && s > .97 && !p.landed) { p.landed = true; w.splash(at.back, 1.4, 90); this.snd.fxPlay('splash', 1.4); this.bowTo = 0; if (this.nod) this.say('returned', 1.7); }
        if (!p.judged) this.hud.bowing(age - APEX);
      } else {
        this.nod = false; this.bowTo = 0;
        const boat = w.pose(0, 0, 0), at = this.fishSpot(), y = boat[13], shake = calm || !dt ? 0 : clamp((f.load - .95) * .12, 0, .05), j = () => (Math.random() - .5) * shake;
        const cam = { eye: [.78 + j(), 2.62 + y + j(), -1.85], to: [-Math.sin(at.a) * 3.2, 1.35 + y, 5 + j()], fov: 54 };
        const want = { run: [-p.dir * .8, 0, .7], surge: [-p.dir, 0, .25], dive: [0, -.7, .7], rest: [Math.sin(t * .7) * .6, 0, -.8], jump: [-.4, .5, .3] }[p.name];
        this.fishHead = V.norm(V.lerp(this.fishHead, want, clamp(dt * 3)));
        w.begin(cam, L); w.sea(); w.drift(boat, 1.3);
        w.drawRings(); w.drawCatch(f.sp.model, at.p, this.fishHead, len, { speed: 6 + f.pullNow * 9 }); w.drawBoat(boat, { cabin: false });
        const mouth = this.mouth(at.p, this.fishHead, len), m = w.drawMaster(boat, { lift: mix(.2, 1.12, (f.rod + 1) / 2), swing: -f.swing * .55, lean: .02 + f.rod * .2, turn: -at.a * .6, nod: .05 - f.rod * .1, load: f.load * .85, crank: this.crank, pull: mouth });
        w.line(m.tip, mouth, clamp(.7 - f.load)); w.drawSpray(V.lerp([1, 1, 1], L.hor, .35));
        const novice = this.run.catches.length + this.run.lost < 2;
        this.hud.fight(f, t, f.sp.shy ? FM.KEY.soft : novice ? { run: 'LET HIM RUN. DO NOT REEL', dive: 'LET HIM RUN. DO NOT REEL', rest: FM.KEY.hold, surge: 'LEAN AWAY FROM HIM', jump: FM.KEY.bow }[p.name] : '');
      }
      if (this.leaping()) this.hud.captions(dt, 40, 108); else this.hud.captions(dt, 104);
    }

    // ---------- The three-count ----------
    enter_count() { this.count = new FM.Count(this.fight.kind, this.fight.kicks); this.wait = 0; this.told = false; this.chat('count', true); this.snd.music(null); this.snd.level('engine', .12, .5); this.hud.call = null; }
    step_count(dt, i) {
      const c = this.count, w = this.world; c.step(dt, i);
      if (Math.random() < dt * 5) w.splash([-.6 + Math.random(), .1, 5.2], .3, 5);
      for (const e of c.events.splice(0)) {
        if (e.type === 'knock') this.snd.fxPlay('clap');
        if (e.type === 'slap') { this.snd.fxPlay('slap'); w.splash([2.4, .1, 5.8], .35, 14); }
        if (e.type === 'count') { this.say('count' + e.n, .6); this.snd.fxPlay('good', e.n); if (e.n === 3) { this.done = true; this.snd.fxPlay('bell'); this.land(); } }
        if (e.type === 'kick') { this.say('kick' + e.at, 1.6); this.chat('kick', true); this.snd.fxPlay('kick'); w.splash([-.7, .1, 4.9], .7, 44); this.done = true; }
      }
      if (!this.done) return;
      this.wait += dt;
      if (c.done === 'win' && this.wait > .8 && !this.told) { this.told = true; this.say('win', 1.4); this.snd.fxPlay('bell'); }
      if (this.wait > (c.done === 'win' ? 2.3 : 1.5)) { if (c.done === 'win') this.enter('photo'); else { this.fight.kickOut(c.beat); this.enter('fight'); } }
    }
    // The third beat lands him, and the memory card has him at once. The photograph can wait.
    land() {
      const f = this.fight, { run, card, cup } = this, s = FM.scoreCatch(f, this.count), money = cup ? f.lb * (FM.MARKET[f.kind] || 0) : 0;
      this.shot = { kind: f.kind, sp: f.sp, lb: f.lb, metres: FM.fishLength(f.kind, f.lb), score: s, money, date: this.day.date };
      run.points += s.total; run.money += money; run.catches.push({ kind: f.kind, lb: f.lb }); run.over = !!f.sp.boss; if (f.kind === 'vend') { run.found = true; run.coffee = 1; if (cup) cup.machine = true; }
      if (f.lb > (card.fish[f.kind] || 0)) { card.fish[f.kind] = f.lb; card.when[f.kind] = this.day.kanji; } this.settle();
    }
    draw_count(dt) {
      const w = this.world, f = this.fight, c = this.count, t = w.t, L = FM.light(this.clock), boat = w.pose(0, 0, 0), len = clamp(FM.fishLength(f.kind, f.lb), 1.3, 3.5);
      const kick = c.done === 'kick' ? this.wait : 0, h = seaH(-.4, 5.1, t), flop = Math.sin(t * 11) * .12;
      w.flow = [0, -t]; w.begin({ eye: [1.5, 2.2, 10.2], to: [.2, .75, 3.6], fov: 46 }, L); w.sea(); w.drift(boat, .5); w.drawRings(); w.drawBoat(boat);
      const p = [-.7 - kick * 2, h + .06 + Math.sin(Math.min(kick * 2, 3.14)) * 1.6, 5.1 + kick * 1.5], head = V.norm([-1, .08 + kick * .3, .25]);
      w.drawCatch(f.sp.model, p, f.kind === 'vend' ? [.35, 0, 1] : head, len, { roll: 1.05 + flop + kick * 5, swim: .8 + kick, speed: 10 });
      const mouth = this.mouth(p, head, len), m = w.drawMaster(boat, { lift: .8, swing: -.15, lean: -.3, nod: .3, load: .45, crank: 0, pull: mouth }); w.line(m.tip, mouth, .1);
      const beat = c.when(clamp(c.next, 0, 2)) - c.t, up = c.done ? (this.wait < .12 ? -.35 : .25) : clamp(1 - beat / (c.iv * .8)) * 1.35 * (beat > .05 ? 1 : 0) - .2;
      w.honu.draw(M.mul(M.move(1.45, seaH(1.45, 5.7, t) + .12, 5.7), M.ry(.12), M.rx(-.18)), up, FM.T.honu);
      w.drawSpray(V.lerp([1, 1, 1], L.hor, .3)); if (!c.done) this.hud.count(c, t); this.hud.captions(dt, 84);
    }

    // ---------- The commemorative photograph ----------
    enter_photo() {
      const { kind, sp, lb, score } = this.shot; this.tell(`${sp.name}, ${lb} pounds, ${score.total} points. ${FM.CAUGHT[kind]}`);
      this.wipe = 0; this.snd.fxPlay('shutter'); this.snd.music('aloha'); this.snd.level('engine', 0); this.hud.quiet();
    }
    step_photo(dt, i) { if (Math.random() < dt * 9) this.world.spray([(Math.random() - .3) * 4, 3.4, .9 + Math.random()], [.3, -.5, 0], .07, 3, 4, .12); if (i.go && this.t > 1.8) this.afterFish(); }
    afterFish() { this.fight.sp.boss ? this.enter('pau') : (this.clock += FM.PER_FISH, this.enter('troll')); }
    draw_photo() {
      const w = this.world, c = this.shot, t = w.t, L = FM.light(11), boat = M.move(0, .06, 0), d = w.dyn;
      w.flow = [0, -t]; w.begin({ eye: [.55, 1.95, 3.9], to: [.55, 1.86, 0], fov: 45, sun: [.4, .7, .8] }, L); w.sea(); w.drawBoat(boat, { cabin: false });
      for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) {
        const q = (a, b) => [-2.6 + a * .64, 4.15 - b * 1.14, -1.35 + Math.sin(t * 2 + a * .8 + b) * .07], k = .86 + .12 * Math.sin(t * 2 + i * .8 + j);
        d.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), [i / 10, j / 3, (i + 1) / 10, (j + 1) / 3], [k, k, k]);
      }
      this.R.flush(d, { tex: FM.T.flag, kind: 2 });
      const stands = c.kind === 'vend', len = clamp(c.metres, 1.25, c.kind === 'mola' ? 1.4 : 2.3); // the machine is on the deck beside him
      const m = w.drawCatch(c.sp.model, stands ? [1.3, FM.DECK + .06 + len * .3, 1] : [.9, 2.2, .85], stands ? [-.22, 0, 1] : [1, .05, .14], len, { roll: stands ? 0 : Math.sin(t * 1.4) * .1, swim: .25, speed: 3, still: true }); w.drawLei(m, c.sp.model);
      w.drawMaster(boat, { lift: 1.22, swing: -.55, twist: .1, turn: .06, lean: .06, load: 0, crank: 1, lei: true, pull: [-3, 6, 3] }); w.drawSpray();
      this.hud.photo(c, this.t);
      const g = this.hud.g, k = calm ? 0 : 1 - this.t * 2.6; if (k > 0) { g.fillStyle = `rgba(255,255,255,${k})`; g.fillRect(0, 0, 320, 240); }
      if (this.t > 2.6 && FM.blink(this.t, 2)) this.hud.text(`PRESS ${FM.KEY.reel}`, 160, 232, { align: 'center', col: '#0c1638', edge: null });
    }

    // ---------- The one that got away ----------
    enter_lost(e) { this.run.lost++; this.run.over = !!this.fight.sp.boss; this.settle(); this.say(e.how, 2.6, true); this.chat(e.how, true); this.snd.music(null); this.snd.fxPlay('snap'); this.snd.fxPlay('lost'); this.lies = FM.LOST(this.fight.lb); }
    step_lost(dt, i) { if (this.t > 1.8 && i.go || this.t > 6) this.afterFish(); }
    draw_lost(dt) {
      const w = this.world, L = FM.light(this.clock), boat = w.pose(0, 0, 0), y = boat[13], s = (this.t * .45) % 1, len = FM.fishLength(this.fight.kind, this.fight.lb);
      w.begin({ eye: [.78, 2.62 + y, -1.85], to: [-.3, 1.35 + y, 5], fov: 54 }, L); w.sea(); w.drift(boat, .4); w.drawRings();
      if (this.t < 2.2) { const a = s * Math.PI; w.drawCatch(this.fight.sp.model, [2 + s * 7, Math.sin(a) * 2.6 - .5, 26 + s * 9], [.6, Math.cos(a) * .9, .7], len); }
      w.drawBoat(boat, { cabin: false }); w.drawMaster(boat, { lift: .5, lean: -.12, nod: .2, load: 0, crank: this.crank, pull: [0, 0, 4] }); w.drawSpray();
      if (this.t > 1.3) { this.hud.text(this.lies[0], 160, 162, { align: 'center' }); if (this.t > 2.3) this.hud.text(this.lies[1], 160, 176, { align: 'center', s: 1, col: '#ffd84a' }); }
      this.hud.captions(dt, 96);
    }

    // ---------- Pau hana ----------
    enter_pau() {
      const { run: r, cup } = this; r.over = true; this.settle();
      this.next = cup ? 'TO GO ASHORE' : 'WHEN READY'; this.snd.music('pau'); this.snd.level('engine', 0); this.snd.level('sea', .3); this.stamped = false; this.hud.note = null; this.say('pau', SUNSET);
      this.tell(`The day is done. ${r.points} points. ${FM.rankFor(r.points).en}. Press ${FM.KEY.reel} ${this.next}.`.toLowerCase());
    }
    step_pau(dt, i) { const t = this.t - SUNSET; if (!this.stamped && t > 1.72) { this.stamped = true; this.snd.fxPlay('stamp'); } if (i.go && t > 2.4) { this.snd.fxPlay('start'); this.enter(this.cup ? 'harbor' : 'title'); } }
    draw_pau(dt) {
      const w = this.world, L = FM.light(17.9), boat = w.pose(0, 0, .5); w.flow = [0, 0];
      w.begin({ eye: [3.5, 2.6, -19], to: [-1.4, 3.6, 0], fov: 46 }, L); w.sea(); w.drawBoat(boat); w.drawMaster(boat, { lift: .8, load: 0, lei: true, pull: [0, 3, 9] }); w.birds(-6, 14, 1, 5);
      if (this.t < SUNSET) this.hud.captions(dt, 52); else this.hud.results(this.run, this.run.best, this.t - SUNSET, this.next);
    }

    // ---------- Buttons, keys and the page round the picture ----------
    start() {
      if (this.mode !== 'cover') return;
      if (document.body.classList.contains('turned')) FM.turnCase(this, false);
      const s = $('screen'), a = s.getBoundingClientRect();
      document.body.classList.add('playing'); $('tv').prepend(s); $('start').blur();
      const b = s.getBoundingClientRect();
      if (!calm && s.animate) s.animate([{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
      this.snd.start(); this.snd.fxPlay('start'); this.size(320, 240);
      const { saved } = this; this.saved = null; saved ? this.resume(saved) : this.enter('boot');
      window.scrollTo(0, 0); s.focus({ preventScroll: true });
    }
    eject() { this.keep(); this.cup = this.run = this.deep = null; document.body.classList.remove('playing'); $('art').prepend($('screen')); this.hold(false); $('start').textContent = 'Start fishing'; this.showCard(); this.enter('cover'); $('start').focus(); }
    pause(on = !this.paused) { if (this.mode === 'cover' || this.dark && !on) return; this.hold(on); this.tell(on ? 'Paused' : 'Playing'); }
    hold(on) { this.paused = on; this.input.rest(); this.snd.mute(on || this.quietPlease); this.snd.hold(on); if (!on) this.snd.wake(); this.label('pause', on ? 'Resume' : 'Pause'); }
    label(act, words) { for (const b of document.querySelectorAll(`[data-act=${act}]`)) b.textContent = words; }
    mute() { this.quietPlease = !this.quietPlease; this.snd.mute(this.quietPlease || this.paused); this.label('mute', this.quietPlease ? 'Unmute' : 'Mute'); }
    store() { FM.writeCard(this.card); }
    dress() { FM.shirt = this.card.shirt; FM.beard = this.card.beard; }
    look() { // another page has written on the card
      if (FM.lookAgain(this.card)) this.store(); if (this.mode !== 'cover' && this.mode !== 'title') return;
      this.dress(); if (this.mode === 'cover') this.showCard(); else if (this.choices().map(r => r[0]).join() !== this.rows.map(r => r[0]).join()) this.enter('title');
    }
    showCard() {
      const c = this.card, cup = c.weekend?.cup, rows = Object.keys(NAMES).filter(k => c.fish[k]).map(k => [NAMES[k], `${c.fish[k].toLocaleString('en-US')} lb`]);
      const list = $('card'); list.textContent = '';
      const add = (k, v) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; list.append(a, b); };
      add('Best day', c.best ? `${c.best.toLocaleString('en-US')} points` : 'No full day yet');
      if (c.champ) add('Aloha Cup', c.champ > 1 ? `Won ${c.champ} times` : 'Won'); else if (cup) add('Aloha Cup', `${FM.DAYS[cup.day].en[0]}${FM.DAYS[cup.day].en.slice(1).toLowerCase()} ${cup.evening ? 'evening' : c.weekend.clock < 12 ? 'morning' : 'afternoon'}`);
      if (c.palace) add('Dragon Palace', c.pearls ? `${c.pearls} pearls` : 'Been'); else if (c.deep) add('Dragon Palace', 'On his way');
      rows.forEach(r => add(...r)); FM.showPrints(c.fish, c.when, c.man && FM.inkMan(this) ? c.man : 0);
    }
    listen() {
      const act = { start: () => this.start(), eject: () => this.eject(), mute: () => this.mute(), pause: () => this.pause(), turn: () => FM.turnCase(this), save: () => FM.savePrint(), shut: () => $('print').close(), swap: () => this.swap() }, inp = this.input;
      document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { act[b.dataset.act](); if (this.mode !== 'cover') b.blur(); } });
      addEventListener('keydown', e => {
        const k = FM.KEYS[e.code]; if (!k || this.mode === 'cover' || e.ctrlKey || e.metaKey || e.altKey) return;
        if (k === 'reel' && e.target.closest?.('button')) return; // Space and Enter still press a focused button
        e.preventDefault(); if (e.repeat) return;
        this.snd.wake();
        if (k === 'pause') this.pause(); else if (k === 'mute') this.mute(); else inp.press('key ' + e.code, k);
      });
      addEventListener('keyup', e => inp.release('key ' + e.code));
      const pads = [...document.querySelectorAll('[data-key]')];
      for (const b of pads) {
        b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } this.snd.wake(); inp.press('touch ' + e.pointerId, b.dataset.key); });
        for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => inp.release('touch ' + e.pointerId));
        b.addEventListener('contextmenu', e => e.preventDefault());
      }
      $('screen').addEventListener('pointerdown', e => { if (this.mode === 'cover' || this.paused) return; const b = $('screen').getBoundingClientRect(); this.snd.wake(); inp.point((e.clientX - b.left) / b.width * 320, (e.clientY - b.top) / b.height * 240); });
      inp.changed = () => { for (const b of pads) b.classList.toggle('down', inp.held(b.dataset.key)); };
      // Nothing is lost by looking away from a menu, so only the rest of the game stops for it. A hidden page always stops.
      const away = gone => { inp.forget(); this.keep(); if (gone || !['boot', 'title', 'harbor', 'pau', 'photo', 'insert', 'chapter', 'guests', 'trophy', 'bill'].includes(this.mode)) this.pause(true); };
      addEventListener('blur', () => away(false)); document.addEventListener('visibilitychange', () => { if (document.hidden) away(true); }); addEventListener('pagehide', () => away(true)); // older Safaris only say the second
      addEventListener('storage', () => this.look());
      // Without its graphics the game stands still, and it waits for the player before it goes on.
      $('gl').addEventListener('webglcontextlost', e => { e.preventDefault(); this.pause(true); this.dark = true; this.tell('The picture went out. The game is paused.'); });
      $('gl').addEventListener('webglcontextrestored', () => { this.build(); FM.fillStills(this); if (this.mode === 'cover') this.showCard(); this.tell('The picture is back. The game is paused.'); });
    }
  };

  // ---------- Boot ----------
  FM.boot = async saved => {
    const letters = FM.LETTERS.poster;
    let late = false; // wait a moment for the lettering, then start without it
    const faces = Promise.resolve(FM.fonts).then(() => Promise.all([document.fonts.load(`30px ${FM.JPFONT}`, letters), document.fonts.load('italic 700 12px Jost')])).catch(() => 0);
    Promise.resolve(FM.fonts).then(() => { document.fonts.load(`900 30px ${FM.MINCHO}`, FM.LETTERS.film); document.fonts.load(`30px ${FM.BRUSH}`, FM.LETTERS.brush); document.fonts.load('900 30px Cinzel'); }).catch(() => 0); // wanted a little later
    await Promise.race([faces, new Promise(r => setTimeout(() => { late = true; r(); }, 2500))]);
    try {
      const game = FM.game = new FM.Game(saved || {});
      if (late) faces.then(() => FM.makeArt(game.R)); // repaint the flag and the stern
      let last = performance.now();
      const loop = now => { const dt = Math.min(.05, (now - last) / 1000); if (dt > 0) { last = now; if (!game.still) game.frame(dt); } requestAnimationFrame(loop); }; // some browsers round their clocks, so two frames can share a time
      game.frame(1 / 60); requestAnimationFrame(loop); document.body.classList.add('ready');
      try { window.claude?.hot?.snapshot(() => game.snapshot()); } catch (e) { /* only there on claude.ai */ }
    } catch (e) {
      console.error(e); $('art').classList.add('broken'); $('trouble').textContent = e.name === 'NoWebGL' ? 'This game draws in WebGL, and this browser has it switched off. Turn on hardware acceleration, or try another browser.' : 'Something in the game broke before it could start. Reload the page. If that does not help, try another browser.';
    }
  };
})(globalThis.FM ??= {});
