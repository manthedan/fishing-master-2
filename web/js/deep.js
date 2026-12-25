/* deep.js: the rules of Disc 2, with no drawing in them. Ride is the way down on
   the turtle, Cards the business cards, Karaoke the song, Caught the fishing (he is
   the fish) and Kick the count. Each has step(dt, input) and leaves notes in `events`. */
(FM => {
  'use strict';
  const { clamp, mix, ease } = FM, S = (a, b, s) => { const q = clamp((s - a) / (b - a)); return q * q * (3 - 2 * q); };
  FM.smooth = (q, a = 0, b = 1) => S(a, b, q);

  /* The parts, in order. The memory card keeps the part he is in, and what each one before
     it was worth, so that doing a part again never counts it twice. p1 to p4 are pearls:
     for the ride, the cards, the song and the fishing. */
  FM.PARTS = ['change', 'ride', 'hotel', 'cards', 'song', 'tsuri', 'count', 'home'];
  FM.PURSE = { p1: 400, p2: 200, p3: 100, p4: 200, bottles: 200, lent: 99, gates: 27, round: 3, cards: 3, song: 100, sport: 90, kicks: 3, man: 999 }; // and the most there can be of each
  FM.purse = d => (d.p1 || 0) + (d.p2 || 0) + (d.p3 || 0) + (d.p4 || 0);

  // ---------- The way down ----------

  /* It starts under the pier at z = 0 and runs to -z. s is metres along it. x and y
     are the middle of it, gap is how far below that the sea bed lies, and left and
     right are how high the banks stand on either side. */
  const WAY = FM.WAY = {
    len: 880, end: 968,
    x: s => (7 * Math.sin(s / 52) + 3 * Math.sin(s / 21)) * (1 - S(700, 800, s)),
    y: s => -4.6 - 6 * S(20, 300, s) - 46 * S(318, 446, s) - 20 * S(470, 800, s),
    gap: s => 3.7 + 7 * S(318, 390, s) + 13 * S(400, 440, s) - 18.6 * S(490, 536, s) - .5 * S(690, 710, s),
    left: s => 4.6 + 24 * S(322, 372, s) - 23 * S(496, 536, s) - 3.2 * S(690, 712, s),
    right: s => 4.6 - 16 * S(322, 392, s) + 17 * S(496, 536, s) - 3.2 * S(690, 712, s),
    at: (s, x = 0, y = 0) => [WAY.x(s) + x, WAY.y(s) + y, -s],
  };
  // Who is met on the way, and where. The lava tube comes out over the drop.
  FM.SIGHTS = [[60, 'lau'], [102, 'manini'], [144, 'humu'], [186, 'kihikihi'], [226, 'uhu'], [266, 'hee'], [372, 'manta'], [430, 'kohola'], [494, 'uu'], [704, 'puhi'], [788, 'vend']];
  FM.TUBE = [288, 330]; FM.TOLL = 712;
  FM.GATES = Array.from({ length: 27 }, (_, i) => 548 + i * 5.2);
  FM.LAMPS = Array.from({ length: 11 }, (_, i) => 706 + i * 17);
  const AIR = { bubble: 4, drain: 3.2, hurry: 3, jelly: 9, lent: 45 };

  // How far he can go to the side, and up: less in the lava tube, less under the gates.
  FM.room = s => { const tube = S(278, 290, s) * (1 - S(328, 340, s)), gates = S(530, 546, s) * (1 - S(684, 694, s)); return [5 - 2.2 * tube - 1.7 * gates, 3.1 - 1.7 * tube - 1.4 * gates]; };

  FM.Ride = class {
    constructor(rand = Math.random) {
      Object.assign(this, { rand, t: 0, s: 0, x: 0, y: 0, vx: 0, vy: 0, speed: 6, air: 100, pearls: 0, run: 0, bottles: 0, lent: 0, gates: 0, stun: 0, seen: 0, gate: 0, zone: -1, events: [], done: false, bubbles: [], jellies: [] });
      // Rows of bubbles, seven to a row, each row drifting from one place to another.
      const from = [0, 0]; for (let s = 34, row = 0; s < 850; s += 41, row++) {
        const to = [(rand() - .5) * 8.4, mix(-1.5, 2.6, rand())], swing = (rand() - .5) * 2.6;
        for (let k = 0; k < 7; k++) { const q = k / 6, at = s + k * 3.1, [wide, top] = FM.room(at), w = Math.min(4.4, wide - (wide < 4 ? 1.3 : .4)); this.bubbles.push({ s: at, x: clamp(mix(from[0], to[0], q) + Math.sin(q * Math.PI) * swing, -w, w), y: clamp(mix(from[1], to[1], q), -1.7, top - .3), row, k }); }
        from[0] = to[0]; from[1] = to[1];
      }
      // Jellyfish drift in the gaps, more of them the deeper it gets. There is always a way round.
      for (let s = 108; s < 690; s += mix(33, 17, clamp(s / 620))) {
        if (s > 276 && s < 340) continue; const b = this.near(s), away = b.x > .6 ? -1 : b.x < -.6 ? 1 : rand() < .5 ? -1 : 1, tight = s > 540;
        this.jellies.push({ s: tight ? s + 2.6 - (s - 548) % 5.2 : s, x: clamp(b.x + away * mix(2.4, 4, rand()), tight ? -2.6 : -4.6, tight ? 2.6 : 4.6), y: clamp(b.y + (rand() - .5) * 2.4, -1.4, tight ? 1.4 : 2.4), f: rand() * 6 });
      }
    }
    near(s) { return this.bubbles.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a); }
    float(j) { return j.y + Math.sin(this.t * 1.1 + j.f) * .45; }
    note(type, o) { this.events.push({ type, ...o }); }

    step(dt, input) {
      if (this.done || !(dt > 0)) return;
      this.t += dt; this.stun = Math.max(0, this.stun - dt);
      const free = this.stun ? 0 : 1, fast = input.reel && free;
      this.speed = ease(this.speed, this.stun ? 5 : fast ? 16 : 10.5, 2.4, dt);
      this.vx = ease(this.vx, input.x * 7 * free, 5.5, dt); this.vy = ease(this.vy, -input.y * 5.4 * free, 5.5, dt);
      const [wide, top] = FM.room(this.s), home = S(830, 875, this.s), aim = (v, d, lo, hi) => ease(v, clamp(v, lo, hi), 9, d) * (1 - home * d * 4);
      this.x = aim(clamp(this.x + this.vx * dt, -5, 5), dt, -wide, wide); this.y = aim(clamp(this.y + this.vy * dt, -2.1, 3.1), dt, -2.1, top);
      const was = this.s; this.s += this.speed * dt; const past = s => was < s && this.s >= s;

      this.air -= (AIR.drain + (fast ? AIR.hurry : 0)) * dt;
      for (const b of this.bubbles) if (past(b.s)) {
        const got = Math.hypot(b.x - this.x, b.y - this.y) < 1.35; if (!got) { this.run = 0; continue; }
        b.got = true; this.run++; this.bottles++; this.pearls++; this.air = Math.min(100, this.air + AIR.bubble); this.note('pop', { b, n: this.run });
        if (b.k === 6 && this.run >= 7) { this.pearls += 5; this.note('row'); }
      }
      for (const j of this.jellies) if (past(j.s) && Math.hypot(j.x - this.x, this.float(j) - this.y) < 1.15) { j.hit = true; this.stun = .8; this.run = 0; this.air -= AIR.jelly; this.note('zap', { j }); }
      while (past(FM.GATES[this.gate])) {
        const a = Math.abs(this.x), n = ++this.gate; if (a < 2.25) { this.gates++; this.pearls++; this.note('gate', { n }); } else if (a < 3.05) { this.stun = .45; this.speed = 4; this.vx = -Math.sign(this.x) * 5; this.note('bonk'); }
        if (n === FM.GATES.length) { if (this.gates === n) this.pearls += 20; this.note('gates', { all: this.gates === n }); }
      }
      if (past(FM.TOLL) && this.pearls) { this.pearls--; this.note('toll'); }
      if (this.air <= 0) { this.air = AIR.lent; this.lent++; this.note('lent'); }
      if (this.seen < FM.SIGHTS.length && this.s > FM.SIGHTS[this.seen][0] - 18) this.note('sight', { kind: FM.SIGHTS[this.seen++][1] });
      const zone = this.s > 700 ? 3 : this.s > 526 ? 2 : this.s > 330 ? 1 : 0; if (zone !== this.zone) { this.zone = zone; this.note('zone', { zone }); }
      if (this.s >= WAY.len) { this.s = WAY.len; this.done = true; this.note('arrive'); }
    }
  };

  // ---------- Business cards ----------

  /* The junior man holds his card lower than the other's, and here nobody will admit
     to being the senior one. 1 is the height of the chest and 0 is the floor. */
  const DUEL = { komusubi: { dips: [.70, .44, .20], win: .125, speed: .36, wait: 6 }, ozeki: { dips: [.76, .54, .33, .14], win: .105, speed: .42, wait: 5 }, yokozuna: { dips: [.80, .62, .44, .27, .11], win: .09, speed: .47, wait: 4.4, sway: .022 } };
  FM.Cards = class {
    constructor(who, rand = Math.random) { Object.assign(this, { who, rand, ...DUEL[who], t: 0, k: 0, his: 1, mine: 1, state: 'his', age: 0, from: 1, faults: 0, marks: [], pearls: 0, low: false, events: [], done: null }); this.aim = this.dips[0]; }
    set(state) { this.state = state; this.age = 0; }
    step(dt, input) {
      if (this.done || !(dt > 0)) return; this.t += dt; this.age += dt;
      if (this.state === 'his') { this.his = mix(this.from, this.aim, S(0, .6, this.age)); if (this.age > .7) { this.set('mine'); this.low = false; this.events.push({ type: 'turn' }); } }
      else if (this.state === 'mine') {
        this.his = this.aim + (this.sway || 0) * Math.sin(this.t * 2.2) * (this.k ? 1 : 0);
        if (input.reel) { this.low = true; this.mine = Math.max(0, this.mine - this.speed * dt); if (!this.mine) this.fault('floor'); } else if (this.low) this.offer();
        if (this.state === 'mine' && this.age > this.wait) this.fault('slow');
      } else if (this.state === 'back') { this.mine = ease(this.mine, this.aim + .2, 6, dt); if (this.age > .8) { this.low = false; if (!input.reel) this.set('mine'); else if (this.age > 4) this.fault('slow'); } }
      else if (this.state === 'held' && this.age > .75) { if (this.k === this.dips.length) this.end('deep'); else { this.from = this.his; this.aim = this.dips[this.k]; this.set('his'); this.events.push({ type: 'lower', k: this.k }); } }
    }
    offer() { // he has let go: here is his card
      const under = this.his - this.mine; this.low = false;
      if (under < 0) return this.fault('high', true); if (under > this.win) return this.fault('humble');
      const just = under < this.win * .4; this.marks.push(just ? 2 : 1); this.pearls += just ? 8 : 5; this.k++; this.set('held'); this.events.push({ type: 'good', just, k: this.k });
    }
    fault(why, stay) { this.faults++; this.events.push({ type: 'fault', why }); if (this.faults >= 3) this.end('rude'); else if (!stay) this.set('back'); }
    end(how) { this.done = how; if (how === 'deep') this.pearls += this.faults ? 5 : 15; this.events.push({ type: 'over', how }); }
  };

  // ---------- One song ----------

  /* Longing for a Vending Machine. Each word is held for as long as it is sung. The
     tune is [syllable, note, beats]; '-' is a breath, and ~ shakes, as enka has to. */
  const LINES = [
    { jp: ['コナの', '夜霧に', 'ひとり', '椅子'], en: 'ALONE IN THE NIGHT MIST OF KONA, A CHAIR', sung: ['KONA NO', 'YOGIRI NI', 'HITORI', 'ISU'],
      notes: ['ko A3 .5,na A3 .5,no C4 1', 'yo B3 .5,gi A3 .5,ri F3 .25,ni E3 .75', 'hi E3 .5,to F3 .5,ri A3 1', 'i B3 .5,su A3 1.5~'] },
    { jp: ['立てぬ', '男の', '背に', '涙'], en: 'ON THE BACK OF A MAN WHO WILL NOT STAND, TEARS', sung: ['TATENU', 'OTOKO NO', 'SE NI', 'NAMIDA'], rest: 4,
      notes: ['ta C4 .5,te C4 .5,nu E4 1', 'o C4 .5,to B3 .5,ko A3 .5,no B3 .5', 'se B3 .5,ni C4 1', 'na B3 .5,mi F3 .5,da E3 1.5~'] },
    { jp: ['ああ', '自販機よ', '自販機よ'], en: 'AH, VENDING MACHINE. OH, VENDING MACHINE', sung: ['AA', 'JIHANKI YO', 'JIHANKI YO'], rest: 4,
      notes: ['a E4 3~,- - 1', 'ji C4 .5,ha E4 .75,n E4 .25,ki C4 .5,yo B3 1,- - 1', 'ji C4 .5,ha F4 .75,n F4 .25,ki E4 .5,yo C4 2~'] },
    { jp: ['今夜も', 'お前だけ', '明るい'], en: 'TONIGHT AGAIN, ONLY YOU ARE LIT', sung: ['KONYA MO', 'OMAE DAKE', 'AKARUI'], rest: 0,
      notes: ['ko C4 .5,n C4 .25,ya B3 .25,mo A3 1', '- - .5,o F3 .25,ma A3 .25,e A3 .5,da B3 .5,ke C4 1', '- - .5,a E4 .5,ka C4 .5,ru B3 .5,i A3 3~'] },
  ];
  const BPM = 76, beat = 60 / BPM, INTRO = 8;
  FM.SONG = (() => { // the same thing in seconds
    let b = INTRO; const lines = [], words = [], morae = [];
    LINES.forEach((l, n) => {
      b += l.rest || 0; const line = { n, jp: l.jp, en: l.en, sung: l.sung, from: b * beat, words: [] };
      l.notes.forEach((str, k) => {
        const parts = str.split(',').map(q => { const [say, note, len] = q.split(' '), it = { say, note, at: b * beat, len: parseFloat(len) * beat, long: len.endsWith('~') }; b += parseFloat(len); return it; }).filter(q => q.say !== '-'), last = parts[parts.length - 1];
        const w = { n: words.length, line: n, k, at: parts[0].at, end: last.at + last.len - .14, long: last.long && last.at + beat * .7, morae: parts }; w.shakes = w.long ? Math.min(4, Math.floor((w.end - w.long) / .23)) : 0; words.push(w); line.words.push(w); morae.push(...parts);
      });
      line.to = b * beat; lines.push(line);
    });
    return { bpm: BPM, beat, lines, words, morae, len: (b + 4) * beat };
  })();

  FM.Karaoke = class {
    constructor() { Object.assign(this, { t: 0, k: 0, on: false, sour: 0, astray: 0, wave: 0, side: 0, sung: FM.SONG.words.map(() => 0), shook: 0, marks: [], events: [], done: false }); }
    get word() { return FM.SONG.words[this.k]; }
    get mora() { const m = FM.SONG.morae; let q = null; for (const n of m) { if (n.at > this.t) break; q = n; } return q && this.t < q.at + q.len ? q : null; }
    step(dt, input) {
      if (this.done || !(dt > 0)) return; this.t += dt;
      const w = this.word, was = this.on, inside = w && this.t >= w.at - .12 && this.t <= w.end + .12; this.on = !!input.reel;
      if (this.on && w && this.t >= w.at && this.t <= w.end) this.sung[this.k] += dt;
      if (this.on !== was) this.events.push({ type: this.on ? 'voice' : 'breath', inside });
      if (this.on && !inside) { this.astray += dt; if (this.astray > .3) { this.astray = 0; this.sour++; this.events.push({ type: 'sour' }); } } else this.astray = 0;
      if (this.on && w?.long && this.t > w.long && this.t < w.end && input.x && input.x !== this.side) { this.side = input.x; if (this.wave < w.shakes) { this.wave++; this.shook++; this.events.push({ type: 'shake', n: this.wave }); } }
      if (w && this.t > w.end + .12) { const q = clamp(this.sung[this.k] / (w.end - w.at)); this.marks.push(q); this.events.push({ type: 'word', q, n: this.k }); this.k++; this.wave = 0; this.side = 0; }
      if (this.t >= FM.SONG.len) { this.done = true; this.events.push({ type: 'over' }); }
    }
    get score() { // the machine is generous, but it is still a machine
      const { words } = FM.SONG, shakes = words.reduce((a, w) => a + w.shakes, 0), held = words.reduce((a, w, i) => a + Math.min(1, clamp(this.sung[i] / (w.end - w.at)) / .92) * (w.end - w.at), 0) / words.reduce((a, w) => a + w.end - w.at, 0);
      return Math.round(clamp(held * 86 + this.shook / shakes * 14 - this.sour * 2, 3, 100));
    }
  };

  // ---------- The Master on the line ----------

  /* The other way round: the marlin winds, and he is what is on the end. While his
     host rests he swims off with the line. While his host winds he leans away. When
     he jumps, he holds a pose at the very top, and it is the fish who has to bow. */
  const POSE = ['up', 'left', 'right', 'down'], UP = { WARN: 1, APEX: 1.1, LEAP: 2.3 }; FM.UP = UP;
  FM.Caught = class {
    constructor(rand = Math.random) { Object.assign(this, { rand, t: 0, line: 46, energy: 100, wear: 0, load: .4, out: 0, x: 0, sport: 0, far: 46, snaps: 0, bows: [], poses: [], winds: 0, jumps: 0, events: [], over: null }); this.set('rest', 3.4); }
    set(name, t) { this.phase = { name, t, len: t, age: 0, dir: this.rand() < .5 ? -1 : 1 }; if (name === 'wind') this.winds++; if (name === 'jump') this.jumps++; this.events.push({ type: name }); }
    next() { const was = this.phase.name, r = this.rand; if (this.energy <= 0) return this.set('spent', 99); if (was === 'rest') return this.set('wind', 3 + r() * 1.2); if (was === 'wind' && this.winds % 3) return this.set('jump', UP.WARN + UP.LEAP); this.set('rest', 2.6 + r() * .8); }
    step(dt, input) {
      if (this.over || !(dt > 0)) return; const p = this.phase, name = p.name; this.t += dt; p.t -= dt; p.age += dt;
      const run = !!input.reel, lean = name === 'wind' ? clamp(-input.x * p.dir, -1, 1) : 0; this.x = ease(this.x, clamp((name === 'wind' ? p.dir * .55 : 0) + input.x * .5, -1, 1), 2.4, dt);
      const vigour = .45 + .55 * this.energy / 100;
      let load = .3, out = 0;
      if (name === 'rest') { load = run ? .72 : .18; out = run ? 9.5 * vigour : .8; this.energy += (run ? -4.4 : 4) * dt; if (run) this.sport += 5 * dt; }
      if (name === 'wind') { load = .74 + (run ? .48 : 0) - .1 * Math.max(0, lean); out = -(run ? 2.4 : 7) + Math.max(0, lean) * 4.6; this.energy -= (run ? 9 : 1.4) * dt; if (lean > 0) this.sport += 7 * dt; }
      if (name === 'jump') { load = .5; this.jump(p, input); }
      if (name === 'spent') { load = .5; out = -13; }
      this.load = ease(this.load, load, 5, dt); this.out = out; this.line = clamp(this.line + out * dt, 1, 160); this.far = Math.max(this.far, this.line); this.energy = clamp(this.energy - dt * .5, 0, 100);
      if (this.load > 1) this.wear += dt * .42; else this.wear = Math.max(0, this.wear - dt * .06);
      if (this.wear >= 1) { this.wear = 0; this.snaps++; this.sport = Math.max(0, this.sport - 15); this.events.push({ type: 'snap' }); this.set('rest', 3); return; }
      if (this.t > 66 && name !== 'jump' && name !== 'spent') { this.energy = 0; this.events.push({ type: 'dinner' }); this.set('spent', 99); return; }
      if (this.line <= 7 && name !== 'jump') { if (this.jumps > 3 || name === 'spent') return this.end(); this.line = 12; this.events.push({ type: 'close' }); return this.next(); } // he has seen the boat, and jumps if it is time to
      if (p === this.phase && p.t <= 0) this.next();
    }
    jump(p, input) {
      const t = p.age - UP.WARN; if (!p.leapt && t >= 0) { p.leapt = true; this.events.push({ type: 'leap' }); }
      if (p.pose || t < .15) return; const { up, down, left, right } = input.hit || {}, way = up ? 'up' : left ? 'left' : right ? 'right' : down ? 'down' : input.tap ? 'reel' : null, off = Math.abs(t - UP.APEX);
      if (!way && t < UP.APEX + .7) return;
      const deg = !way ? 0 : off < .2 ? 45 : off < .4 ? 30 : off < .75 ? 15 : 0, fresh = way && !this.poses.includes(way); p.pose = way || 'none'; p.deg = deg; if (deg) { this.bows.push(deg); if (fresh) this.poses.push(way); }
      this.sport += deg + (deg && fresh ? 10 : 0); this.energy = clamp(this.energy + (deg ? 6 : 0), 0, 100); this.events.push({ type: 'pose', way: p.pose, deg, fresh });
    }
    end() { this.over = 'alongside'; this.events.push({ type: 'over' }); }
    get pearls() { return Math.round(Math.min(90, this.sport / 5)); }
  };
  FM.POSES = POSE;

  // ---------- Getting a shoulder up ----------

  /* The same count as ever, with him underneath it. Three slaps and he is caught, so
     he gets up before the third. The later the better: a crowd remembers a 2.9. */
  FM.Kick = class {
    constructor(fall = 0) { Object.assign(this, { t: 0, fall, iv: [1, .84, .7][fall] || .7, lead: 1.5, next: -2, at: 0, events: [], done: null }); }
    when(k) { return this.lead + this.iv * (k + 1); }
    get count() { return Math.max(0, (this.t - this.when(0)) / this.iv + 1); }
    step(dt, input) {
      if (this.done || !(dt > 0)) return; const was = this.t; this.t += dt;
      if (input.tap && was > this.when(-1)) { const c = Math.floor(clamp(this.count, 0, 2.99) * 10) / 10; this.at = c; this.done = 'kick'; this.events.push({ type: 'kick', at: c }); return; }
      while (this.next < 3 && this.t >= this.when(this.next)) { this.events.push(this.next < 0 ? { type: 'knock' } : { type: 'slap', n: this.next + 1 }); this.next++; }
      if (this.next === 3) { this.done = 'three'; this.events.push({ type: 'three' }); }
    }
    static pearls(at) { return at >= 2.9 ? 30 : at >= 2.7 ? 20 : at >= 2.4 ? 14 : at >= 2 ? 9 : at > 0 ? 4 : 0; }
  };

  // ---------- The bill ----------

  // Pearls, for everything. It always comes to exactly what he has, so nobody is embarrassed.
  FM.bill = d => {
    const rows = [['ONE ROOM, SEA VIEW ON ALL SIDES', 30], [`RAMUNE, ${d.bottles} BOTTLES`, d.bottles], [d.lent ? `AIR, BORROWED FROM TURTLE, ${d.lent}X` : 'AIR', d.lent ? d.lent * 5 : 0], [`BUSINESS CARDS, ${d.cards} OF 3`, d.cards * 5], [`ONE SONG, ${d.song} POINTS`, 20], ['BEING FISHED FOR', d.sport ? 40 : 0], ['CARPET, WHERE HE WAS PINNED', 5]].filter(r => r[1] || r[0] === 'AIR');
    const sum = rows.reduce((a, r) => a + r[1], 0); rows.push(d.pearls >= sum ? ['TIP, WHICH HE LEFT WITHOUT A WORD', d.pearls - sum] : ['DISCOUNT, FOR A GOOD BOW', d.pearls - sum]); return rows;
  };
  FM.PALACE_RANKS = [{ min: 0, jp: 'お客様', en: 'A GUEST' }, { min: 150, jp: '常連様', en: 'A REGULAR' }, { min: 280, jp: '若旦那', en: 'ALMOST FAMILY' }, { min: 420, jp: '竜宮名人', en: 'MASTER OF THE PALACE' }];
  FM.palaceRank = n => FM.PALACE_RANKS.filter(r => n >= r.min).pop();
})(globalThis.FM ??= {});
