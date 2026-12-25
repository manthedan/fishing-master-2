/* sound.js: every sound is made here, nothing is recorded.
   Ukulele and steel guitar while the boat cruises; shamisen, taiko and brass
   once something is on the line. */
(FM => {
  'use strict';
  const { abs, min, max, floor, round, sqrt, exp } = Math;

  const freq = n => { // 'F#4' to hertz
    const [, l, s, o] = /^([A-G])(#?)(\d)$/.exec(n);
    return 440 * 2 ** (({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[l] + (s ? 1 : 0)) / 12 + (o - 4));
  };

  // Eighth notes, bars split by '|'. 'E5:3' holds for three, '.' waits, '+' stacks a chord.
  const C6 = 'G4+C4+E4+A4', F6 = 'A4+C4+F4+D5', D7 = 'A4+D4+F#4+C5', G7 = 'G4+D4+F4+B4';
  const strum = c => `${c} . ${c} ${c} . ${c} ${c} ${c}`;
  const SONGS = {
    aloha: {
      bpm: 112, parts: [
        ['uke', [C6, C6, F6, C6, D7, G7, C6, G7].map(strum).join('|'), .34],
        ['bass', 'C2:3 . . . G2:3 . . .|C2:3 . . . A2:3 . . .|F2:3 . . . C2:3 . . .|C2:3 . . . G2:3 . . .|D2:3 . . . A2:3 . . .|G2:3 . . . D2:3 . . .|C2:3 . . . G2:3 . . .|G2:3 . . . B2:3 . . .', .5],
        ['steel', 'E5:3 . . G5 A5:4 . . .|G5:3 . . E5 C5:4 . . .|D5:3 . . F5 A5:4 . . .|G5:6 . . . . . E5 D5|F#5:3 . . A5 C6:4 . . .|B5:3 . . A5 G5:4 . . .|E5:3 . . D5 C5:4 . . .|. . G4 A4 C5 D5 E5 G5', .2],
        ['hat', 'x . x x . x x x', .1]],
    },
    strike: { bpm: 96, parts: [['bass', 'A1:4 . . . . . . .|A1:4 . . . C2 . B1 .', .5], ['ka', '. . x . . . x x', .16], ['flute', '. . . . . . . .|E5:6 . . . . . . .|. . . . . . . .|D5:4 . . . C5:3 . . .', .1]] },
    fight: {
      bpm: 154, parts: [
        ['don', 'x . . x . . x .|x . . x . x x x', .6], ['ka', '. . x . x . . x', .22], ['hat', 'x x x x x x x x', .07],
        ['bass', 'A1 A2 A1 A1 A2 A1 G1 A1|G1 G2 G1 G1 G2 G1 F1 G1|F1 F2 F1 F1 F2 F1 E1 F1|E1 E2 E1 E1 E2 E1 G1 G1|A1 A2 A1 A1 A2 A1 G1 A1|G1 G2 G1 G1 G2 G1 F1 G1|F1 F2 F1 F1 G1 G2 G1 G1|A1 A2 A1 A1 E1 E1 G1 G1', .5],
        ['sham', 'A3 A3 C4 A3 D4 A3 E4 D4|G3 G3 B3 G3 D4 G3 E4 D4|A3 A3 C4 A3 D4 A3 E4 G4|E4 E4 D4 E4 B3 D4 E4 G4', .34],
        ['brass', 'A3+C4+E4:2 . . . . . A3+C4+E4 .|G3+B3+D4:2 . . . . . G3+B3+D4 .|F3+A3+C4:2 . . . . . F3+A3+C4 .|E3+G3+B3:4 . . . E3+G3+B3 . E3+G3+B3 .', .13],
        ['flute', 'A4:2 . C5 D5 E5:4 . . .|G5:2 . E5 D5 E5:4 . . .|A5:2 . G5 E5 D5:2 . C5 D5|E5:6 . . . . . D5 C5|A4:2 . C5 D5 E5:4 . . .|G5:2 . A5 B5 C6:4 . . .|B5:2 . A5 G5 E5:2 . G5 D5|A4:7 . . . . . . .', .17]],
    },
  };
  SONGS.yokozuna = { bpm: 166, shift: 2, parts: SONGS.fight.parts };
  SONGS.pau = { bpm: 84, parts: SONGS.aloha.parts.slice(0, 3) };
  const pick = (...c) => c.map(q => { const [a, b, d, e] = q.split('+'); return `${a} ${b} ${d} ${e} ${d} ${b} ${d} ${e}`; }).join('|'), off = (...c) => c.map(q => `. ${q} . ${q} . ${q} . ${q}`).join('|');
  Object.assign(SONGS, {
    // The opening screen: a man, his back, a sunset. Very serious.
    title: {
      bpm: 78, parts: [
        ['uke', pick('A3+E4+A4+C5', 'F3+C4+A4+C5', 'G3+D4+G4+B4', 'C4+E4+G4+C5', 'F3+C4+A4+C5', 'G3+D4+G4+B4', 'A3+E4+A4+C5', 'E3+B3+G4+B4'), .26],
        ['bass', 'A1:7 . . . . . . .|F1:7 . . . . . . .|G1:7 . . . . . . .|C2:7 . . . . . . .|F1:7 . . . . . . .|G1:7 . . . . . . .|A1:7 . . . . . . .|E1:7 . . . . . . .', .45],
        ['steel', 'E5:5 . . . . D5 C5 D5|C5:3 . . A4 C5:4 . . .|D5:5 . . . . E5 G5 E5|E5:7 . . . . . . .|A5:5 . . . . G5 E5 G5|D5:3 . . B4 D5:4 . . .|E5:3 . . D5 C5 B4 A4:2 .|B4:7 . . . . . . .', .19],
        ['don', 'x . . . . . . .|. . . . . . x .', .5]],
    },
    // Auntie's shop, after work.
    harbor: {
      bpm: 102, parts: [
        ['uke', [F6, D7, G7, C6, F6, D7, G7, C6].map(strum).join('|'), .3],
        ['bass', 'F2:3 . . . C2:3 . . .|D2:3 . . . A2:3 . . .|G2:3 . . . D2:3 . . .|C2:3 . . . E2 G2 A2 G2', .46],
        ['flute', 'A4:3 . . C5 D5:2 . C5 .|A4:3 . . F#4 A4:4 . . .|B4:3 . . D5 F5:2 . D5 .|C5:6 . . . . . . .|F5:3 . . D5 C5:2 . A4 .|C5:3 . . A4 F#4:4 . . .|G4 A4 B4 D5 F5:2 . E5 .|C5:6 . . . . . . .', .12],
        ['hat', '. x . x . x . x', .06]],
    },
    // The Bon dance: a big drum, a flute, and somebody has brought a ukulele.
    bon: {
      bpm: 108, parts: [
        ['don', 'x . . x x . x .|x . . x x . x x', .75], ['ka', '. . x . . . x .|. . x . . x . x', .26], ['uke', off('G4+D4+G4+B4', 'G4+D4+G4+B4', 'G4+C4+E4+G4', 'A4+D4+F#4+A4'), .24], ['bass', 'G1:2 . D2:2 . G1:2 . D2:2 .|G1:2 . D2:2 . G1:2 . B1:2 .|C2:2 . G1:2 . C2:2 . G1:2 .|D2:2 . A1:2 . D2 D2 E2 F#2', .46],
        ['sham', 'G3 G3 B3 D4 E4 D4 B3 D4|G3 G3 B3 D4 E4 G4 E4 D4|E4 E4 G4 E4 D4 E4 D4 B3|A3 A3 B3 D4 E4 D4 B3 A3', .3],
        ['flute', 'D5:2 . E5 D5 B4:2 . A4 .|G4:2 . A4 B4 D5:4 . . .|E5:2 . G5 E5 D5:2 . B4 .|A4:6 . . . . . . .|D5:2 . E5 G5 A5:2 . G5 .|E5:2 . D5 B4 D5:4 . . .|E5 D5 B4 A4 G4:2 . A4 .|G4:6 . . . . . . .', .17]],
    },
  });

  // ---------- Disc 2 ----------

  // Going down: the old scale of the southern islands (C E F G B) on a Hawaiian steel guitar.
  const DOWN = ['C4+E4+G4+B4', 'C4+E4+G4+B4', 'F3+C4+E4+G4', 'F3+C4+E4+G4', 'C4+E4+G4+B4', 'E3+B3+E4+G4', 'F3+C4+E4+G4', 'G3+B3+F4+G4'], TUNE = 'E5:5 . . . . F5 G5:2 .|B5:5 . . . . G5 F5:2 .|G5:6 . . . . . F5 E5|C5:7 . . . . . . .|E5:3 . . F5 G5:4 . . .|B5:3 . . C6 B5:4 . . .|G5:3 . . F5 E5:2 . F5 .|E5:7 . . . . . . .';
  const half = (...c) => c.map(q => { const [a, b = a] = q.split('/'); return `. ${a} . ${a} . ${b} . ${b}`; }).join('|'), Am = 'A3+C4+E4', Dm = 'A3+D4+F4', E7 = 'G#3+B3+D4', Fj = 'A3+C4+F4', REST = '. . . . . . . .', rests = n => Array(n).fill(REST).join('|');
  Object.assign(SONGS, {
    down: { bpm: 92, parts: [ // the deeper he gets, the more of the band can be heard
      ['uke', pick(...DOWN), .28], ['bass', 'C2:7 . . . . . . .|C2:4 . . . G1:3 . . .|F1:7 . . . . . . .|F1:4 . . . C2:3 . . .|C2:7 . . . . . . .|E1:7 . . . . . . .|F1:7 . . . . . . .|G1:4 . . . G1:3 . . .', .42], ['steel', TUNE, .17],
      ['flute', '. . . . . . C6 B5|G5:7 . . . . . . .|. . . . . . E6 C6|B5:7 . . . . . . .|. . . . . . G5 B5|C6:7 . . . . . . .|. . . . B5:2 . G5 F5|G5:7 . . . . . . .', .08], ['don', 'x . . . . . x .|x . . x . . . .', .34], ['hat', '. . x . . . x x', .09]] },
    // The lobby. It has been the same tape since they opened.
    lobby: { bpm: 104, parts: [['keys', 'A4 . C5 D5 . F5 D5 .|C5 . A4 F#4 . A4 C5:2 .|B4 . D5 F5 . D5 B4 .|C5:3 . . E5 C5 A4 G4 .|A4 . C5 D5 . F5 A5 .|F#5 . D5 C5 . A4 F#4 .|G4 . B4 D5 . F5 E5 D5|C5:5 . . . . . . .', .15], ['keys', off('F3+C4', 'D3+C4', 'G3+B3', 'C3+A3', 'F3+C4', 'D3+C4', 'G3+B3', 'C3+A3'), .08], ['bass', 'F2:2 . . C2 F2:2 . C2 .|D2:2 . . A1 D2:2 . A1 .|G1:2 . . D2 G1:2 . D2 .|C2:2 . . G1 C2:2 . G1 .', .34], ['ka', 'x . . x . . x .|. . x . x . . .', .05], ['hat', 'x x x x x x x x', .035]] },
    // Longing for a Vending Machine, without the voice. The voice is his business.
    jihanki: { bpm: 76, parts: [
      ['bass', 'A1:3 . . A1 E2:3 . . .|E1:3 . . E1 B1:3 . . .|A1:3 . . . D2:3 . . .|E1:3 . . . A1:3 . . .|A1:3 . . A1 G1:3 . . .|A1:3 . . . E1:3 . . .|F1:3 . . . E1:3 . . .|E1:3 . . E1 G#1:3 . . .|A1:3 . . . A1:3 . . .|A1:3 . . . E1:3 . . .|F1:3 . . . A1:3 . . .|A1:3 . . . D2:3 . . .|E1:3 . . . E1 . A1:2 .|A1:3 . . . E1:3 . . .|A1:7 . . . . . . .|' + rests(5), .48],
      ['keys', half(Am, E7, `${Am}/${Dm}`, `${E7}/${Am}`, Am, `${Am}/${E7}`, `${Fj}/${E7}`, E7, Am, `${Am}/${E7}`, `${Fj}/${Am}`, `${Am}/${Dm}`, `${E7}/${Am}`, `${Am}/${E7}`) + '|A3+C4+E4+A4:6 . . . . . . .|' + rests(5), .11],
      ['sham', 'A4 E4 A4 C5 B4 A4 F4 E4|E4 F4 A4 B4 C5 B4 A4 E4|' + rests(2) + '|A4 C5 B4 A4 F4 E4 F4 A4|' + rests(2) + '|B4 . B4 C5 B4 A4 F4 E4|' + rests(5) + '|. . . . C5 B4 F4 E4|A4 . . . . . . .|' + rests(5), .2],
      ['steel', 'E5:3 . . D5 C5:2 . B4 .|B4:3 . . C5 A4:4 . . .|' + rests(2) + '|E5:3 . . C5 B4:3 . . .|' + rests(2) + '|E5:7 . . . . . . .|' + rests(5) + '|. . . . . . . .|A4:6 . . . . . . .|' + rests(5), .1],
      ['brass', rests(7) + '|G#3+B3+D4:7 . . . . . . .|A3+C4+E4:6 . . . . . . .|' + rests(2) + '|A3+C4+E4:2 . . . A3+D4+F4:2 . . .|G#3+B3+D4:3 . . . . . A3+C4+E4:6 .|' + rests(7), .05], ['don', 'x . . . x . . .', .16], ['hat', '. . x . . . x .', .05]] },
    // Being fished for, and three hundred years later.
    caught: { bpm: 146, shift: 5, parts: SONGS.fight.parts }, later: { bpm: 60, parts: [['keys', TUNE, .6], ['uke', pick(...DOWN), .4]] },
  });
  const MOUTH = { a: [730, 1090, 2440], i: [280, 2200, 2900], u: [320, 900, 2240], e: [530, 1800, 2480], o: [500, 840, 2400], n: [260, 980, 2200] }; // vowels, as three resonances

  // The piano on the radio, one bar to a move: two bars to get ready, then ten.
  const EXERCISE = [
    ['C5 F5 A5 C6', 'D6:2 . C6 .', 'A5 . C6 A5', 'G5 . F5 .', 'D5 . F5 D5', 'C5:2 . . C5', 'A5 . C6 A5', 'G5 . D6 .', 'C6 A5 G5 F5', 'G5:2 . . .', 'D5 F5 A5 G5', 'F5:2 . F6 .'],
    ['F3 A3+C4 C3 A3+C4', 'A#2 D4+F4 F3 D4+F4', 'F3 A3+C4 C3 A3+C4', 'C3 A#3+E4 G2 A#3+E4', 'A#2 D4+F4 F3 D4+F4', 'F3 A3+C4 C3 A3+C4', 'F3 A3+C4 C3 A3+C4', 'G2 A#3+D4 D3 A#3+D4', 'F3 A3+C4 C3 A3+C4', 'C3 A#3+E4 G2 A#3+E4', 'C3 A#3+E4 G2 A#3+E4', 'F3 A3+C4 F2 .'],
  ];

  // A dial turned by hand: where it stands at first, and where it has got to by when. A stop with `ear` is reached evenly to the ear, and not by the numbers.
  const turn = (dial, [v, t], ...stops) => { dial.setValueAtTime(v, t); for (const [v, t, ear] of stops) dial[ear ? 'exponentialRampToValueAtTime' : 'linearRampToValueAtTime'](v, t); };
  const rand = () => Math.random() * 2 - 1;

  FM.Sound = class {
    constructor() { this.ctx = null; this.muted = false; this.playing = this.wanted = null; this.plucks = {}; this.levels = {}; }
    get now() { return this.ctx.currentTime; }

    // Browsers only allow sound after a click or key press, so this waits for one.
    start() {
      if (this.ctx) return this.wake();
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      const c = this.ctx = new C(), press = c.createDynamicsCompressor(), sr = c.sampleRate; c.resume();
      press.connect(c.destination); this.out = this.gain(this.muted ? 0 : .8, press); this.fx = this.gain(.8, this.out);
      this.noise = this.tape(sr, 2, d => { for (let i = 0; i < d.length; i++) d[i] = rand(); });
      const clicks = this.tape(sr, 1, d => { for (let i = 0; i < 30; i++) for (let j = 0; j < 160; j++) d[floor(i * sr / 30) + j] = rand() * exp(-j / 26); });
      this.loops = { sea: this.loop(this.noise, 'lowpass', 420), reel: this.loop(clicks, 'highpass', 1400), engine: this.loop(this.noise, 'lowpass', 90) };
      const set = this.levels; this.levels = {}; setInterval(() => this.tick(), 40); this.music(this.wanted, set);
    }
    // A phone call or the lock button can stop the sound. The next key or tap starts it again.
    wake() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume()?.catch?.(() => 0); }

    // ---------- The parts of a sound, each with its settings and the part it leads to ----------
    gain(vol, to) { const g = this.ctx.createGain(); g.gain.value = vol; if (to) g.connect(to); return g; }
    swell(to, ...stops) { const g = this.gain(1, to); turn(g.gain, ...stops); return g; }
    env(t, dur, vol, attack = .008, to = this.band) { return this.swell(to, [.0001, t], [vol, t + attack], [vol, t + max(attack, dur * .7)], [.0008, t + dur + .06, true]); }
    filter(type, hz, to, q = 1) { const f = this.ctx.createBiquadFilter(); f.type = type; if (Array.isArray(hz)) turn(f.frequency, ...hz); else f.frequency.value = hz; f.Q.value = q; f.connect(to); return f; } // hz may be on the move
    tape(sr, seconds, fill) { const b = this.ctx.createBuffer(1, sr * seconds, sr); fill(b.getChannelData(0)); return b; }
    source(tape, to, loop = false) { const s = this.ctx.createBufferSource(); s.buffer = tape; s.loop = loop; s.connect(to); return s; }
    osc(type, f, t, dur, to, ...stops) { const o = this.ctx.createOscillator(); o.type = type; turn(o.frequency, [f, t], ...stops); o.connect(to); o.start(t); o.stop(t + dur + .1); return o; }
    tremble(hz, by, from, until) { const v = this.ctx.createOscillator(), g = this.gain(by); v.frequency.value = hz; v.connect(g); v.start(from); if (until) v.stop(until); return g; }
    hiss(t, dur, vol, type, hz, to = this.fx, end = hz) {
      const s = this.source(this.noise, this.filter(type, [[hz, t], [end, t + dur, true]], this.swell(to, [vol, t], [.0008, t + dur, true])), true);
      s.start(t, Math.random()); s.stop(t + dur + .02);
    }

    loop(tape, type, hz) { const g = this.gain(0, this.fx), s = this.source(tape, this.filter(type, hz, g), true); s.start(); return { s, g }; }
    level(name, vol, rate = 1) {
      const was = this.levels[name]; // called every frame, so only real changes go through
      if (this.ctx && was && abs(was[0] - vol) < .01 && abs(was[1] - rate) < .01) return;
      this.levels[name] = [vol, rate];
      if (!this.ctx) return;
      const { s, g } = this.loops[name]; g.gain.setTargetAtTime(vol, this.now, .06); s.playbackRate.setTargetAtTime(rate, this.now, .06);
    }
    mute(on) { this.muted = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : .8, this.now, .03); }

    // ---------- The band ----------
    music(name, loud = {}) { // and how loud the sea, the reel and the engine are with it
      this.wanted = name; if (this.ctx && this.playing !== name) this.play(name);
      for (const l in loud) this.level(l, ...[loud[l]].flat());
    }
    play(name) {
      this.playing = name; this.step = 0; this.next = this.now + .08; this.last = 0; this.layers = 99;
      const s = SONGS[name]; this.channel();
      this.score = s && { bar: 30 / s.bpm, shift: 2 ** ((s.shift || 0) / 12), parts: s.parts.map(([inst, str, vol]) => ({ inst, vol, notes: str.split('|').join(' ').split(/\s+/) })) };
    }
    channel(vol = .55, to = this.out) { // each song has its own, so the last one stops ringing when it is over
      const old = this.band; if (old) { old.gain.setTargetAtTime(0, this.now, .05); setTimeout(() => old.disconnect(), 600); }
      this.band = this.gain(vol, to);
    }
    // One bar of the exercises, now, from a small radio.
    bar(n, len) {
      if (!this.ctx) return; if (!n) this.channel(1.1, this.filter('bandpass', 1250, this.out, .45));
      const t = this.now + .01, step = len / 4; EXERCISE.forEach((hand, h) => (hand[n] || '').split(' ').forEach((sign, k) => this.read('keys', sign, t + k * step, step, h ? .16 : .3)));
    }
    layer(n) { this.layers = n; } // how many of the players are playing
    hold(on) { // the band waits while the game is paused, and so does a whistle that was just about to start
      this.held = on; if (!this.ctx) return; const t = this.now, w = this.booked; this.booked = null;
      if (on) { if (w?.t > t) { w.o.stop(t); this.due = [w.note, w.t - t, w.len, w.shake]; } return; }
      if (this.next !== undefined) this.next = max(this.next, t + .05); if (this.due) this.guide(...this.due); this.due = null;
    }
    where() { return this.ctx && this.score ? this.step * this.score.bar - (this.next - this.now) : null; } // seconds into the song
    tick() {
      if (!this.score || this.held) return;
      if (this.next < this.now - .5) this.next = this.now + .05; // the tab was asleep
      const { parts, bar, shift } = this.score; for (; this.next < this.now + .16; this.step++, this.next += bar) for (const { inst, notes, vol } of parts.slice(0, this.layers)) this.read(inst, notes[this.step % notes.length], this.next, bar, vol, .011, shift);
    }
    // One sign in the music, for one of the players.
    read(inst, sign, t, step, vol, strum = 0, shift = 1) {
      if (!sign || sign === '.') return; const [names, len = 1] = sign.split(':');
      if (names === 'x') this.drum(inst, t, vol, this.band); else names.split('+').forEach((n, i) => this[inst](freq(n) * shift, t + i * strum, len * step, vol));
    }

    // ---------- The players ----------

    // A plucked string: a burst of noise going round a delay line, losing its edge. The loop is a whole number of samples; the rate puts it in tune.
    string(f, t, dur, vol, bright) {
      const sr = 22050, N = round(sr / f - .5), s = this.source(this.plucks[f.toFixed(1) + bright] ||= this.tape(sr, .8, d => {
        let lp = 0; for (let i = 0; i < d.length; i++) d[i] = i < N ? lp += (rand() - lp) * (bright ? .95 : .45) : (d[i - N] * .5 + d[max(0, i - N - 1)] * .5) * (bright ? .991 : .985);
      }), this.env(t, dur, vol, .002)); s.playbackRate.value = f * (N + .5) / sr; s.start(t); s.stop(t + .7);
    }
    uke(f, t, dur, vol) { this.string(f, t, .4, vol, false); }
    sham(f, t, dur, vol) { this.string(f, t, .22, vol, true); }
    keys(f, t, dur, vol) { // struck, then left to fade
      this.osc('triangle', f, t, dur + .4, this.swell(this.band, [.0001, t], [vol, t + .004], [.0008, t + dur + .5, true]));
      this.osc('sine', f * 2.003, t, dur + .4, this.env(t, .12, vol * .5, .003)); this.hiss(t, .012, vol * .5, 'highpass', 2600, this.band);
    }
    bass(f, t, dur, vol) { this.osc('triangle', f, t, dur, this.env(t, dur, vol)); }
    steel(f, t, dur, vol) { // slides into every note, as a steel guitar does
      const g = this.env(t, dur, vol, .05), from = this.last || f * .94; this.last = f;
      for (const [type, m] of [['triangle', 1], ['sine', 2]]) this.tremble(5.4, f * m * .008, t + .16, t + dur + .1).connect(this.osc(type, from * m, t, dur, g, [f * m, t + .11, true]).frequency);
    }
    flute(f, t, dur, vol) {
      this.osc('sine', f * .95, t, dur, this.env(t, dur, vol, .04), [f, t + .07, true]);
      this.osc('triangle', f * 2, t, dur, this.env(t, dur, vol * .25, .05)); this.hiss(t, dur, vol * .3, 'bandpass', f * 2, this.band);
    }
    brass(f, t, dur, vol) {
      const q = this.filter('lowpass', [[500, t], [2600, t + .05], [900, t + dur]], this.env(t, dur, vol, .015));
      for (const m of [1, 1.006]) this.osc('sawtooth', f * m, t, dur, q);
    }
    drum(kind, t, vol, to = this.fx) {
      if (kind === 'hat') this.hiss(t, .05, vol, 'highpass', 7000, to);
      else if (kind === 'ka') { this.hiss(t, .04, vol, 'bandpass', 2200, to); this.osc('square', 820, t, .04, this.env(t, .03, vol * .8, .001, to)); }
      else { this.osc('sine', 150, t, .34, this.env(t, .26, vol, .002, to), [48, t + .2, true]); this.hiss(t, .05, vol * .4, 'lowpass', 900, to); }
    }

    // ---------- His voice ----------

    // Two saws and a mouth. Called every frame: sings `note` on a vowel while `on`, and shakes it if asked.
    sing(note, say = 'a', on = false, shake = 0) {
      const key = on && note ? `${note} ${say} ${shake}` : ''; if (!this.ctx || (this.sung || '') === key) return;
      const t = this.now, was = this.sung; this.sung = key;
      if (!this.mouth) {
        const g = this.gain(0, this.out), q = MOUTH.a.map((hz, i) => this.filter('bandpass', hz, this.gain([1.1, .62, .3][i], g), [5, 9, 11][i])), body = this.filter('lowpass', 420, this.gain(.3, g)), a = this.tremble(5.6, 0);
        const saws = [1, 1.004].map(m => { const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 220 * m; a.connect(o.frequency); for (const f of [...q, body]) o.connect(f); o.start(); return { o, m }; }); this.mouth = { g, a, q, saws };
      }
      const { g, a, q, saws } = this.mouth; if (!key) { g.gain.setTargetAtTime(0, t, .05); return; }
      const f = freq(note), shape = MOUTH[/[aiueo]$/.exec(say)?.[0] || 'n']; for (const { o, m } of saws) o.frequency.setTargetAtTime(f * m, t, was ? .04 : .015); q.forEach((x, i) => x.frequency.setTargetAtTime(shape[i], t, .03));
      a.gain.cancelScheduledValues(t); a.gain.setTargetAtTime(shake ? f * .05 : 0, t, .03); if (!shake) a.gain.setTargetAtTime(f * .014, t + .35, .2); g.gain.setTargetAtTime(say === 'n' ? .2 : .42, t, .03);
      if (/^[ksthjg]/.test(say) && (was || '').split(' ')[1] !== say) this.hiss(t, .05, .09, 'bandpass', say[0] === 's' ? 5200 : 2600, this.out);
    }

    // The tune as it should go, whistled softly an octave above him. It shakes where he has to.
    guide(note, wait, len, shake) {
      if (!this.ctx) return; const t = this.now + max(.005, wait), f = freq(note) * 2;
      const o = this.osc('triangle', f, t, len, this.swell(this.band, [.0001, t], [.2, t + .03], [.2, t + len - .1], [.0001, t + len - .03]));
      this.booked = { o, t, note, len, shake }; if (shake) this.tremble(4.4, f * .05, t + shake, t + len + .1).connect(o.frequency);
    }

    // ---------- Effects ----------
    fxPlay(name, size = 1) {
      if (!this.ctx) return;
      const t = this.now + .005, tone = (type, f, at, dur, vol, to) => this.osc(type, f, t + at, dur, this.env(t + at, dur, vol, .004, this.fx), ...to ? [[to, t + at + dur, true]] : []);
      const air = (at, dur, vol, type, hz, to) => this.hiss(t + at, dur, vol, type, hz, this.fx, to), don = (vol, at = 0) => this.drum('don', t + at, vol), ka = (vol, at = 0) => this.drum('ka', t + at, vol);
      const bell = at => [[1, .3], [2.76, .2], [5.4, .12], [8.9, .06]].forEach(([m, v]) => tone('sine', 620 * m, at, .5 / sqrt(m), v)), scale = steps => 2 ** (steps / 12);
      ({
        splash: () => { air(0, .5 + size * .7, .5 * size, 'lowpass', 2600, 260); air(.06, .9 * size, .16 * size, 'highpass', 3000); don(.4 * size); },
        hit: () => { don(1); [0, .07, .14].forEach((a, i) => tone('square', 440 * 1.5 ** i, a, .1, .12)); },
        ui: () => tone('square', 990, 0, .05, .08), start: () => { tone('square', 660, 0, .08, .1); tone('square', 1320, .08, .22, .1); },
        bow: () => { tone('sine', 1180, 0, .5, .12); air(0, .25, .14, 'bandpass', 500, 1500); }, // one soft chime
        rude: () => tone('sawtooth', 190, 0, .5, .16, 70),
        kiai: () => { don(1.1); tone('sawtooth', 110, 0, .7, .2, 440); air(0, .8, .25, 'bandpass', 400, 3600); },
        slap: () => { don(1.1); air(0, .16, .5, 'bandpass', 1500); }, clap: () => ka(.7), good: () => tone('triangle', [523, 659, 784][size - 1], 0, .2, .16),
        bell: () => [0, .2, .4].forEach(bell), kick: () => { air(0, .4, .4, 'bandpass', 700, 2600); tone('square', 220, 0, .2, .12, 520); },
        snap: () => { tone('triangle', 1900, 0, .3, .3, 180); air(0, .06, .5, 'highpass', 3500); },
        lost: () => [392, 370, 349, 330].forEach((f, i) => tone('triangle', f, .35 + i * .22, i === 3 ? .7 : .2, .2)),
        // A conch shell, then a wave.
        boot: () => {
          air(0, 2.4, .2, 'lowpass', 300, 1500);
          for (const [m, v] of [[1, .2], [2, .09], [3, .05]]) this.osc('sawtooth', 138 * m, t, 1.5, this.filter('lowpass', [[260, t], [1300, t + .7]], this.env(t, 1.5, v, .3, this.fx)), [147 * m, t + .35]);
        },
        chime: () => [[1175, 0], [1760, .09], [2349, .18]].forEach(([f, at]) => tone('sine', f, at, .7, .09)),
        rooster: () => [[520, 700, 0, .13], [640, 860, .19, .11], [700, 1080, .36, .2], [1080, 620, .57, .55]].forEach(([a, b, at, d]) => { tone('sawtooth', a, at, d, .16, b); tone('square', a * 1.5, at, d, .06, b * 1.5); }),
        cut: () => { don(1.1); air(0, .5, .16, 'lowpass', 500, 90); tone('sine', 62, 0, .8, .5, 38); },
        stand: () => { don(1.3); don(1, .12); tone('sine', 55, 0, 2.2, .6, 32); air(0, 2.4, .3, 'highpass', 4200); [110, 164.8, 220, 277.2, 329.6].forEach(f => tone('sawtooth', f, .02, 1.7, .07)); },
        bubble: () => { const f = 523 * scale([0, 4, 5, 7, 11, 12, 16, 17, 19, 23, 24][min(size, 11) - 1]); tone('sine', f * .92, 0, .22, .13, f); tone('sine', f * 3, .01, .06, .04); }, // up the same scale as the song
        zap: () => { for (let i = 0; i < 5; i++) tone('square', 90 + i % 2 * 1400, i * .07, .05, .09); air(0, .35, .2, 'highpass', 3000); }, gate: () => { const f = 392 * scale([0, 4, 5, 7, 11][size % 5]); tone('sine', f, 0, .5, .07); ka(.16); },
        whale: () => { for (const [a, b, at, d] of [[210, 330, 0, 1.5], [340, 190, 1.7, 1.9], [150, 420, 4, 1.1]]) { tone('sine', a, at, d, .13, b); tone('triangle', a * 2.01, at + .03, d, .03, b * 2.01); } }, spin: () => { tone('sawtooth', 60, 0, 1.1, .05, 320); air(0, 1.3, .12, 'bandpass', 700, 3200); for (let i = 0; i < 6; i++) air(.5 + i * .11 + (i > 3 ? .12 : 0), .03, .2, 'highpass', 2600); },
        lid: () => { air(0, .05, .4, 'bandpass', 1900); ka(.5, .03); }, desk: () => { bell(0); }, poof: () => { don(.8); air(0, 1.8, .4, 'lowpass', 1800, 160); [988, 1319, 1976, 2637].forEach((f, i) => tone('sine', f, .2 + i * .12, .9, .05)); }, roll: () => { for (let i = 0; i < 22; i++) ka(.16 + i * .012, i * .07); },
        firework: () => { tone('sine', 700, 0, .45, .04, 1900); don(.8 * size, .5); air(.5, .9, .2 * size, 'lowpass', 1400, 200); for (let i = 0; i < 14; i++) air(.75 + Math.random() * .8, .02, .1 * size, 'highpass', 4000); },
        coin: () => { tone('triangle', 1175, 0, .07, .16); tone('triangle', 1568, .07, .25, .16); }, cash: () => { air(0, .06, .3, 'highpass', 3000); ka(.5, .07); [2093, 2637].forEach(f => tone('sine', f, .13, .7, .1)); },
        can: () => { don(.7); [[330, .1], [870, .06], [1420, .04]].forEach(([f, v]) => tone('triangle', f, 0, .22, v)); air(.16, .08, .2, 'bandpass', 1800); }, // something drops into the tray
        shutter: () => { air(0, .03, .6, 'highpass', 2500); air(.09, .04, .5, 'highpass', 1800); }, stamp: () => don(.9),
      })[name]?.();
    }
  };
})(globalThis.FM ??= {});
