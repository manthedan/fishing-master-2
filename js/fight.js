/* fight.js: the rules of the game, with no drawing in them.
   Troll finds a fish, Strike sets the hook, Fight brings it to the boat and
   Count lands it. Each has step(dt, input) and leaves notes in `events`. */
(FM => {
  'use strict';
  const { clamp, mix, ease } = FM;

  // lb: weight range. len: metres per cube root of a pound. pull, run, stam: strength, speed, stamina.
  FM.SPECIES = {
    mahi: { name: 'MAHIMAHI', jp: 'シイラ', model: 'mahi', lb: [18, 60], len: .39, pull: .66, run: 7, stam: 46, jump: .7, dive: .1, line: [70, 90], mult: 20, iv: .95 },
    ono: { name: 'ONO', jp: 'カマスサワラ', model: 'ono', lb: [25, 90], len: .46, pull: .74, run: 13, stam: 50, jump: .1, dive: .2, line: [85, 110], mult: 14, iv: .88 },
    ahi: { name: 'ʻAHI', jp: 'キハダマグロ', model: 'ahi', lb: [90, 230], len: .30, pull: .84, run: 9, stam: 78, jump: 0, dive: 1.3, line: [95, 125], mult: 8, iv: .85 },
    ulua: { name: 'ULUA', jp: 'ロウニンアジ', model: 'ulua', lb: [40, 130], len: .30, pull: .88, run: 7, stam: 72, jump: 0, dive: 1, line: [65, 85], mult: 12, iv: .86 },
    marlin: { name: 'AʻU, BLUE MARLIN', jp: 'クロカジキ', model: 'marlin', lb: [180, 640], len: .42, pull: .92, run: 13, stam: 108, jump: 1.2, dive: .5, line: [150, 190], mult: 5, iv: .8 },
    // Neither of these fights. A shy one leaves if you reel for too long at a time. dead: the weight on the line. tow: how slowly it comes.
    mola: { name: 'MOLA, THE SUNFISH', jp: 'マンボウ', model: 'mola', lb: [420, 980], len: .19, pull: .9, run: 0, stam: 60, jump: 0, dive: 0, line: [42, 52], mult: 3.5, iv: 1.05, calm: true, shy: true, dead: .22, tow: .36 },
    vend: { name: 'VENDING MACHINE', jp: '自動販売機', model: 'vend', lb: [880, 880], len: .191, pull: .9, run: 0, stam: 60, jump: 0, dive: 0, line: [36, 36], mult: 1, iv: .95, calm: true, dead: .44, tow: .27 },
    // The evening fish, ranked as in sumo. henka: how often he sidesteps in mid-run.
    komusubi: { name: 'SHIOMUSUBI', title: 'THE KOMUSUBI', jp: '小結 塩むすび', model: 'marlin', lb: [520, 690], len: .42, pull: .92, run: 13, stam: 112, jump: 1.6, dive: .3, line: [150, 175], mult: 5, iv: .82, boss: true },
    ozeki: { name: 'HONMAGURO', title: 'THE ŌZEKI', jp: '大関 本マグロ', model: 'marlin', lb: [760, 980], len: .42, pull: .95, run: 13.5, stam: 134, jump: 1.1, dive: .8, line: [175, 205], mult: 5, iv: .77, boss: true, henka: .45 },
    yokozuna: { name: 'KONAFUJI', title: 'THE YOKOZUNA', jp: '横綱 コナ富士', model: 'marlin', lb: [1010, 1460], len: .42, pull: 1, run: 14, stam: 160, jump: 1.5, dive: .6, line: [205, 235], mult: 5, iv: .72, boss: true, henka: .25 },
  };
  FM.WATERS = { mahi: .34, ono: .24, ahi: .22, marlin: .2 };
  FM.RECORD_LB = 1376; // heaviest Pacific blue marlin on the record books, caught off Kona in 1982

  FM.fishLength = (kind, lb) => FM.SPECIES[kind].len * Math.cbrt(lb);
  FM.rollWeight = (kind, rand, heavy) => { const [a, b] = FM.SPECIES[kind].lb; return Math.round(mix(a, b, rand() ** (heavy ? .8 : 1.5))); };

  // reel: metres a second on an easy line. saw: extra load from a sideways pull he
  // does not lean against, in a surge and in a run. mend: how fast a worn line recovers.
  const TUNE = FM.TUNE = { reel: 6, saw: { surge: .62, run: .1 }, mend: .024 };
  const BOAT_SIDE = 7, SPOOL = 420, MANNERS = 1500; // the most that bowing can earn on one fish

  // ---------- Trolling ----------

  FM.Troll = class {
    constructor(rand = Math.random, waters = FM.WATERS) {
      Object.assign(this, { rand, waters, x: 0, z: 0, head: 0, speed: 8, schools: [], over: 0, target: null, events: [], big: false });
      for (let i = 0; i < 3; i++) this.spawn(i);
    }
    // head 0 points the bow at -z. Turning right adds to it.
    dir(h = this.head) { return [Math.sin(h), -Math.cos(h)]; }
    lure() { const [dx, dz] = this.dir(); return [this.x - dx * 20, this.z - dz * 20]; }

    spawn(i, kind) {
      const r = this.rand, a = this.head + (kind ? (r() - .5) * .7 : (i - 1) * .62 + (r() - .5) * .3), d = kind ? 170 : mix(95, 165, r()), [dx, dz] = this.dir(a);
      this.schools[i] = { kind: kind || this.pick(r()), x: this.x + dx * d, z: this.z + dz * d, turn: r() * 6.28 };
    }
    pick(k) { const w = Object.entries(this.waters); k *= w.reduce((a, b) => a + b[1], 0); return (w.find(([, q]) => (k -= q) <= 0) || w[0])[0]; }
    callBoss(kind = 'yokozuna') { this.big = kind; this.schools = []; this.spawn(0, kind); }

    step(dt, input) {
      this.speed = ease(this.speed, input.reel ? 17 : 8, 1.6, dt);
      this.head += input.x * dt * .62;
      const [dx, dz] = this.dir();
      this.x += dx * this.speed * dt; this.z += dz * this.speed * dt;
      const [lx, lz] = this.lure();
      let near = null;
      this.schools.forEach((s, i) => {
        s.turn += dt * .8;
        const far = Math.hypot(s.x - this.x, s.z - this.z), behind = (s.x - this.x) * dx + (s.z - this.z) * dz < -60;
        if (Math.hypot(s.x - lx, s.z - lz) < 17) near = s;
        else if (far > 260 || behind && far > 90) this.spawn(i, FM.SPECIES[s.kind].boss || s.kind === 'vend' ? s.kind : undefined); // those two wait for him
      });
      if (near && this.speed > 11) { if (this.target !== 'fast') { this.target = 'fast'; this.events.push({ type: 'tooFast' }); } this.over = 0; return; }
      this.target = near;
      this.over = near ? this.over + dt : 0;
      if (this.over > .7) { this.over = 0; this.schools.splice(this.schools.indexOf(near), 1); if (!this.big) this.spawn(this.schools.length); this.events.push({ type: 'bite', kind: near.kind }); }
    }
  };

  // ---------- The strike ----------

  FM.Strike = class {
    constructor(kind, rand = Math.random) {
      Object.assign(this, { kind, rand, t: 0, chances: 2, state: 'follow', events: [], done: null, held: true });
      this.window = FM.SPECIES[kind].boss ? .62 : .78;
      this.plan(2.1);
    }
    plan(lead) { this.at = this.t + lead + this.rand() * 1.8; this.feint = this.t + lead * .55; this.state = 'follow'; }

    // How close the fish is to the lure: 0 far behind, 1 on it.
    closeness() {
      const feint = .72 * Math.exp(-(((this.t - this.feint) / .32) ** 2)), bite = clamp(1 - (this.at - this.t) / .4);
      return this.state === 'bite' ? 1 : Math.max(feint, bite, clamp(this.t / 2) * .3);
    }
    step(dt, input) {
      if (this.done) return;
      this.t += dt;
      const press = input.tap ?? (input.reel && !this.held); this.held = input.reel;
      if (this.state === 'follow' && this.t >= this.at) { this.state = 'bite'; this.events.push({ type: 'bite' }); }
      if (press) {
        if (this.state === 'bite') { this.done = 'hooked'; this.perfect = this.t - this.at < .3; this.events.push({ type: 'hooked', perfect: this.perfect }); }
        else this.miss('early');
      } else if (this.state === 'bite' && this.t > this.at + this.window) this.miss('late');
    }
    miss(why) {
      if (--this.chances) { this.events.push({ type: why }); this.plan(1.5); }
      else { this.done = 'gone'; this.events.push({ type: 'gone' }); }
    }
  };

  // ---------- The fight ----------

  const WARN = .85, APEX = 1.0, LEAP = 2.1; // seconds: rising, top of the jump, whole jump
  FM.JUMP = { WARN, APEX, LEAP };

  FM.Fight = class {
    // gear: what Auntie's shop changes. wear, reel and lean multiply; spirit is where the gauge starts.
    constructor(kind, lb, rand = Math.random, perfect = false, gear = {}) {
      const sp = FM.SPECIES[kind];
      Object.assign(this, {
        kind, lb, rand, sp, t: 0, line: mix(...sp.line, rand()), stam: kind === 'vend' ? 0 : perfect ? 90 : 100, pullNow: .5, load: .5, wear: 0, slack: 0,
        rod: .2, swing: 0, x: 0, depth: 3, drag: 3, out: 0, kiaiOn: 0, bows: [], rude: 0, points: 0, events: [], over: null, last: 'run', y0: 0, kicks: 0,
        gear: { wear: 1, reel: 1, lean: 1, spirit: 25, ...gear },
      });
      this.kiai = this.gear.spirit;
      if (sp.calm) this.set('rest', 4); else this.set('run', 3.2);
    }
    set(name, t) {
      const sidestep = (name === 'run' || name === 'surge') && this.rand() < (this.sp.henka || 0) ? .9 + this.rand() * .5 : 0;
      this.phase = { name, t: Math.max(t, sidestep && sidestep + 1.4), len: t, age: 0, sidestep, since: 0, dir: this.x > .5 ? -1 : this.x < -.5 ? 1 : this.rand() < .5 ? -1 : 1 };
      this.events.push({ type: name });
    }

    next() {
      const r = this.rand, sp = this.sp, tired = 1 - this.stam / 100, last = this.phase.name;
      if (sp.calm) return this.set('rest', 4);
      if (['run', 'dive', 'jump'].includes(last)) return r() < .72 ? this.set('rest', 3 + r() * 1.6 + tired * 1.6) : this.set('surge', 2 + r());
      const w = { run: .95 - .6 * tired, surge: .5, dive: sp.dive * .6, jump: sp.jump * (.95 - .55 * tired), rest: last === 'rest' ? 0 : .5 + tired };
      let k = r() * Object.values(w).reduce((a, b) => a + b, 0);
      for (const n in w) if ((k -= w[n]) <= 0) return n === 'jump' ? this.set('jump', WARN + LEAP) : this.set(n, n === 'rest' ? 3 + tired * 1.5 : 2 + r() * 1.6);
    }

    step(dt, input) {
      if (this.over || !(dt > 0)) return;
      const p = this.phase, sp = this.sp, vigour = .5 + .5 * this.stam / 100, was = this.rod;
      this.t += dt; p.t -= dt; p.age += dt;
      if (p.sidestep && p.age > p.sidestep) { p.sidestep = 0; p.since = p.age; p.dir *= -1; this.events.push({ type: 'henka' }); }

      // His hands: y raises or lowers the rod, x swings it.
      this.rod = input.y ? clamp(this.rod + input.y * 2.8 * dt, -1, 1) : ease(this.rod, .15, 1.1, dt);
      this.swing = ease(this.swing, input.x, 5, dt);
      const raise = Math.max(0, this.rod - was) / dt, wind = Math.max(0, was - this.rod) / dt;
      if (this.kiaiOn > 0) this.kiaiOn -= dt;
      if (input.kiai && this.kiai >= 100) { this.kiai = 0; this.kiaiOn = 5; this.events.push({ type: 'kiai' }); }

      // What the fish is doing.
      const leaping = p.name === 'jump' && p.age > WARN, hard = p.name === 'run' || p.name === 'dive' || p.name === 'surge';
      const want = { run: 1, dive: .88, surge: .66, jump: .5, rest: .2 }[p.name] * sp.pull * (p.name === 'rest' ? 1 : vigour);
      this.pullNow = ease(this.pullNow, want, 4, dt);
      const side = p.name === 'run' ? .34 : p.name === 'surge' ? .5 : 0;
      this.x = clamp(this.x + (hard && side ? p.dir * side * vigour : -this.x * .25) * dt, -1, 1);
      this.depth = ease(this.depth, p.name === 'dive' ? 42 : p.name === 'jump' ? 0 : p.name === 'rest' ? 4 : 2, p.name === 'jump' ? 4 : 1.1, dt);
      const counter = side ? clamp(-this.swing * p.dir, -1, 1) : 0;
      const saw = side ? TUNE.saw[p.name] * sp.pull * vigour * clamp((p.age - p.since) / .9) * (1 - Math.max(0, counter)) : 0; // builds, so there is time to lean

      // Load on the line. 1 is what it can take.
      const grip = .52 + .16 * this.drag, F = this.pullNow, calm = this.kiaiOn > 0 ? .62 : 1;
      let load = F * grip * (.8 + .2 * this.rod) + (input.reel ? .16 + .34 * F + (sp.dead || 0) : 0) + .05 * raise - .1 * counter * F + saw;
      if (this.rod < -.3) load *= .55;
      this.load = ease(this.load, load * calm, 6, dt);

      // Line out and line in. Lowering the rod while reeling is pump-and-wind, the quick way.
      const give = { run: 1, dive: .6, surge: .4, jump: .25, rest: 0 }[p.name] * sp.run * vigour * (1.5 - grip * .78);
      const take = input.reel ? TUNE.reel * this.gear.reel * (sp.tow || 1) * clamp(1.15 - F * .95, .08, 1) * (1 + .22 * wind) * (this.kiaiOn > 0 ? 1.8 : 1) : 0;
      this.out = give - take;
      this.line = Math.max(1, this.line + this.out * dt);

      // Tiring him out, and wearing the line.
      this.stam = clamp(this.stam - dt * (100 / sp.stam) * (this.load * 2.1 + Math.max(0, counter) * 2 * this.gear.lean + (hard ? (grip - .68) * 1.4 : 0)), 0, 100);
      if (sp.shy) this.wear = Math.max(0, this.wear + dt * (input.reel ? .34 : -.5)); // his nerves, not the line
      else if (this.load > 1) this.wear += dt * (.2 + (this.load - 1) * 1.5) * this.gear.wear; else if (this.load < .75) this.wear = Math.max(0, this.wear - TUNE.mend * dt);
      this.slack = this.load < .1 && !leaping ? this.slack + dt : Math.max(0, this.slack - dt * 2);
      this.kiai = clamp(this.kiai + dt * (Math.max(0, counter) * 7 + (p.name === 'rest' && input.reel ? 2.5 : 0)), 0, 100);

      if (p.name === 'jump') this.jump(p, input);
      this.y0 = input.y;

      if (this.wear >= 1) return this.end(sp.shy ? 'startled' : 'snap');
      if (this.slack > 2.4) return this.end('hook');
      if (this.line > SPOOL) return this.end('spool');
      if (this.line <= BOAT_SIDE && p.name !== 'jump') {
        if (this.stam > 36 && !sp.calm) { this.stam -= 6; this.set('run', 3 + this.rand()); this.events.push({ type: 'seesBoat' }); this.line = 9; }
        else return this.end('alongside');
      }
      if (p === this.phase && p.t <= 0) this.next();
    }

    /* Bow to the fish: when a marlin is in the air a tight line breaks, so you
       dip the rod towards it. Here the depth of the bow depends on timing. */
    jump(p, input) {
      const t = p.age - WARN;
      if (!p.leapt && t >= 0) { p.leapt = true; this.events.push({ type: 'leap' }); }
      if (p.judged || t < -.2) return;
      const off = Math.abs(t - APEX);
      if (input.bow ?? (input.y < 0 && !(this.y0 < 0))) this.judge(p, off < .17 ? 45 : off < .36 ? 30 : off < .65 ? 15 : 0);
      else if (t > APEX + .65) this.judge(p, 0);
    }
    judge(p, deg) {
      p.judged = true; p.deg = deg;
      const [stam, kiai, pts] = { 45: [15, 42, 300], 30: [10, 26, 200], 15: [5, 12, 100], 0: [-4, 0, 0] }[deg];
      this.stam = clamp(this.stam - stam * Math.min(1, 100 / this.sp.stam + .1), 0, 100); this.kiai = clamp(this.kiai + kiai, 0, 100); this.points = Math.min(MANNERS, this.points + pts);
      if (deg) this.bows.push(deg); else { this.rude++; this.wear += .34; this.load = 1.3; }
      this.events.push({ type: 'bow', deg });
    }
    end(how) { this.over = how; this.events.push({ type: 'over', how }); }

    // He got a shoulder up. The fight goes on, but he is tired now.
    kickOut(beat) { this.kicks++; this.over = null; this.line = 24 + beat * 5; this.stam = clamp(this.stam + 10, 0, 42); this.wear = Math.max(0, this.wear - .15); if (this.sp.calm) this.set('rest', 4); else this.set('run', 2.4); }
  };

  // ---------- The three-count ----------

  /* Two knocks set the time, then the referee slaps the water three times, always
     on the beat. The player presses along with the slaps. */
  FM.Count = class {
    constructor(kind, kicks = 0) {
      Object.assign(this, { t: 0, beat: 0, next: -2, hits: [], done: null, events: [], held: true, iv: FM.SPECIES[kind].iv, slop: .17 + .04 * kicks, lead: 1.5 });
    }
    when(k) { return this.lead + this.iv * (k + 1); }
    step(dt, input) {
      if (this.done) return;
      this.t += dt;
      const press = input.tap ?? (input.reel && !this.held), at = this.when(this.beat); this.held = input.reel;
      if (this.next < 3 && this.t >= this.when(this.next)) this.sound();
      if (press && this.t > this.when(-1) + this.iv * .5) { // tapping along with the knocks does no harm
        const off = this.t - at;
        if (Math.abs(off) <= this.slop) {
          this.hits.push(Math.abs(off)); this.beat++; this.events.push({ type: 'count', n: this.beat, just: Math.abs(off) < .06 });
          if (this.beat === 3) { this.done = 'win'; if (this.next < 3) this.sound(); }
        } else this.kick();
      } else if (this.t > at + this.slop) this.kick();
    }
    sound() { this.events.push({ type: this.next < 0 ? 'knock' : 'slap' }); this.next++; }
    kick() { this.done = 'kick'; this.events.push({ type: 'kick', at: ['1', '2', '2.9'][this.beat] }); }
  };

  // ---------- Points ----------

  FM.scoreCatch = (fight, count) => {
    const fish = Math.round(fight.lb * fight.sp.mult), bows = fight.points;
    const clean = fight.kicks ? 0 : 500, just = count.hits.filter(h => h < .06).length * 100, record = fight.lb > FM.RECORD_LB ? 2000 : 0, change = fight.kind === 'vend' ? 120 : 0;
    return { fish, bows, clean, just, record, change, total: fish + bows + clean + just + record + change };
  };
  FM.RANKS = [
    { min: 0, jp: '見習い', en: 'APPRENTICE', stamp: 'もうすこし', say: 'KEEP TRYING' },
    { min: 4000, jp: '船頭', en: 'BOATMAN', stamp: 'がんばりました', say: 'YOU TRIED HARD' },
    { min: 9000, jp: '達人', en: 'EXPERT', stamp: 'よくできました', say: 'WELL DONE' },
    { min: 15000, jp: '名人', en: 'FISHING MASTER', stamp: 'たいへんよくできました', say: 'VERY WELL DONE' },
    { min: 22000, jp: '名人II', en: 'FISHING MASTER II', stamp: 'たいへんよくできました', say: 'VERY WELL DONE' },
  ];
  FM.rankFor = pts => FM.RANKS.filter(r => pts >= r.min).pop();
})(globalThis.FM ??= {});
