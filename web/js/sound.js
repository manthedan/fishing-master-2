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

  FM.Sound = class {
    constructor() { this.ctx = null; this.muted = false; this.playing = this.wanted = null; this.plucks = {}; this.levels = {}; }

    // Browsers only allow sound after a click or key press, so this waits for one.
    start() {
      if (this.ctx) return this.wake();
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      const c = this.ctx = new C(), press = c.createDynamicsCompressor(); c.resume();
      this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : .8; this.out.connect(press); press.connect(c.destination);
      this.fx = c.createGain(); this.fx.gain.value = .8; this.fx.connect(this.out);
      const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const k = this.clicks = c.createBuffer(1, c.sampleRate, c.sampleRate), q = k.getChannelData(0);
      for (let i = 0; i < 30; i++) for (let j = 0; j < 160; j++) q[floor(i * c.sampleRate / 30) + j] = (Math.random() * 2 - 1) * exp(-j / 26);
      this.loops = { sea: this.loop(this.noise, 'lowpass', 420), reel: this.loop(this.clicks, 'highpass', 1400), engine: this.loop(this.noise, 'lowpass', 90) };
      const set = this.levels; this.levels = {}; setInterval(() => this.tick(), 40); this.music(this.wanted, set);
    }
    // A phone call or the lock button can stop the sound. The next key or tap starts it again.
    wake() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume()?.catch?.(() => 0); }
    loop(buf, type, hz) {
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = hz; g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.fx); s.start(); return { s, g };
    }
    level(name, vol, rate = 1) {
      const was = this.levels[name]; // called every frame, so only real changes go through
      if (this.ctx && was && abs(was[0] - vol) < .01 && abs(was[1] - rate) < .01) return;
      this.levels[name] = [vol, rate];
      if (!this.ctx) return;
      const l = this.loops[name], t = this.ctx.currentTime;
      l.g.gain.setTargetAtTime(vol, t, .06); l.s.playbackRate.setTargetAtTime(rate, t, .06);
    }
    mute(on) { this.muted = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : .8, this.ctx.currentTime, .03); }

    // ---------- The band ----------
    music(name, loud = {}) { // and how loud the sea, the reel and the engine are with it
      this.wanted = name; if (this.ctx && this.playing !== name) this.play(name);
      for (const l in loud) this.level(l, ...[loud[l]].flat());
    }
    play(name) {
      this.playing = name; this.step = 0; this.next = this.ctx.currentTime + .08; this.last = {}; this.layers = 99;
      const s = SONGS[name]; this.channel();
      this.score = s && { bar: 30 / s.bpm, shift: 2 ** ((s.shift || 0) / 12), parts: s.parts.map(([inst, str, vol]) => ({ inst, vol, notes: str.split('|').join(' ').split(/\s+/) })) };
    }
    channel() { // each song has its own, so the last one stops ringing when it is over
      const old = this.band; if (old) { old.gain.setTargetAtTime(0, this.ctx.currentTime, .05); setTimeout(() => old.disconnect(), 600); }
      this.band = this.ctx.createGain(); this.band.gain.value = .55; this.band.connect(this.out);
    }
    // One bar of the exercises, now, from a small radio.
    bar(n, len) {
      if (!this.ctx) return;
      if (!n) { this.channel(); const small = this.ctx.createBiquadFilter(); small.type = 'bandpass'; small.frequency.value = 1250; small.Q.value = .45; this.band.disconnect(); this.band.gain.value = 1.1; this.band.connect(small); small.connect(this.out); }
      const t = this.ctx.currentTime + .01, step = len / 4;
      EXERCISE.forEach((hand, h) => (hand[n] || '').split(' ').forEach((tok, k) => { if (tok && tok !== '.') { const [names, d] = tok.split(':'); names.split('+').forEach(q => this.note('keys', freq(q), t + k * step, (d || 1) * step, h ? .16 : .3)); } }));
    }
    layer(n) { this.layers = n; } // how many of the players are playing
    hold(on) { // the band waits while the game is paused, and so does a whistle that was just about to start
      this.held = on; if (!this.ctx) return; const t = this.ctx.currentTime, w = this.booked; this.booked = null;
      if (on) { if (w?.t > t) { w.o.stop(t); this.due = [w.note, w.t - t, w.len, w.shake]; } return; }
      if (this.next !== undefined) this.next = max(this.next, t + .05); if (this.due) this.guide(...this.due); this.due = null;
    }
    where() { return this.ctx && this.score ? this.step * this.score.bar - (this.next - this.ctx.currentTime) : null; } // seconds into the song
    tick() {
      if (!this.score || this.held) return;
      if (this.next < this.ctx.currentTime - .5) this.next = this.ctx.currentTime + .05; // the tab was asleep
      while (this.next < this.ctx.currentTime + .16) {
        for (const p of this.score.parts.slice(0, this.layers)) {
          const tok = p.notes[this.step % p.notes.length];
          if (tok === '.') continue;
          const [names, len] = tok.split(':'), dur = (len || 1) * this.score.bar;
          if (names === 'x') this.drum(p.inst, this.next, p.vol, this.band);
          else names.split('+').forEach((n, i) => this.note(p.inst, freq(n) * this.score.shift, this.next + i * .011, dur, p.vol));
        }
        this.step++; this.next += this.score.bar;
      }
    }

    // A plucked string: a burst of noise going round a delay line, losing its edge.
    pluck(f, bright) {
      const id = f.toFixed(1) + bright, sr = 22050;
      if (this.plucks[id]) return this.plucks[id];
      const b = this.ctx.createBuffer(1, sr * .8, sr), d = b.getChannelData(0), N = round(sr / f - .5), keep = bright ? .991 : .985;
      let lp = 0;
      for (let i = 0; i < d.length; i++) {
        if (i < N) { lp += (Math.random() * 2 - 1 - lp) * (bright ? .95 : .45); d[i] = lp; }
        else d[i] = (d[i - N] * .5 + d[max(0, i - N - 1)] * .5) * keep;
      }
      return this.plucks[id] = { b, rate: f * (N + .5) / sr }; // the loop is a whole number of samples; the rate puts it in tune
    }
    env(t, dur, vol, attack = .008, to = this.band) {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack);
      g.gain.setValueAtTime(vol, t + max(attack, dur * .7)); g.gain.exponentialRampToValueAtTime(.0008, t + dur + .06);
      g.connect(to); return g;
    }
    osc(type, f, t, dur, to) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + dur + .1); return o; }

    note(inst, f, t, dur, vol) {
      const c = this.ctx;
      if (inst === 'uke' || inst === 'sham') {
        const s = c.createBufferSource(), p = this.pluck(f, inst === 'sham'); s.buffer = p.b; s.playbackRate.value = p.rate; s.connect(this.env(t, inst === 'sham' ? .22 : .4, vol, .002)); s.start(t); s.stop(t + .7);
      } else if (inst === 'keys') { // struck, then left to fade
        const g = c.createGain(), end = t + dur + .5; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0008, end); g.connect(this.band);
        this.osc('triangle', f, t, dur + .4, g); this.osc('sine', f * 2.003, t, dur + .4, this.env(t, .12, vol * .5, .003)); this.hiss(t, .012, vol * .5, 'highpass', 2600, this.band);
      } else if (inst === 'bass') { const g = this.env(t, dur, vol); this.osc('triangle', f, t, dur, g); }
      else if (inst === 'steel') { // slides into every note, as a steel guitar does
        const g = this.env(t, dur, vol, .05), from = this.last.steel || f * .94;
        for (const [type, m] of [['triangle', 1], ['sine', 2]]) {
          const o = this.osc(type, from * m, t, dur, g); o.frequency.exponentialRampToValueAtTime(f * m, t + .11);
          const v = c.createOscillator(), a = c.createGain(); v.frequency.value = 5.4; a.gain.value = f * m * .008; v.connect(a); a.connect(o.frequency); v.start(t + .16); v.stop(t + dur + .1);
        }
        this.last.steel = f;
      } else if (inst === 'flute') {
        const g = this.env(t, dur, vol, .04), o = this.osc('sine', f * .95, t, dur, g); o.frequency.exponentialRampToValueAtTime(f, t + .07);
        this.osc('triangle', f * 2, t, dur, this.env(t, dur, vol * .25, .05)); this.hiss(t, dur, vol * .3, 'bandpass', f * 2, this.band);
      } else if (inst === 'brass') {
        const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(500, t); q.frequency.linearRampToValueAtTime(2600, t + .05); q.frequency.linearRampToValueAtTime(900, t + dur);
        q.connect(this.env(t, dur, vol, .015)); this.osc('sawtooth', f, t, dur, q); this.osc('sawtooth', f * 1.006, t, dur, q);
      }
    }
    hiss(t, dur, vol, type, hz, to = this.fx, end = hz) {
      const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(hz, t); f.frequency.exponentialRampToValueAtTime(end, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
      s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + dur + .02);
    }
    drum(kind, t, vol, to = this.fx) {
      if (kind === 'hat') return this.hiss(t, .05, vol, 'highpass', 7000, to);
      if (kind === 'ka') { this.hiss(t, .04, vol, 'bandpass', 2200, to); const g = this.env(t, .03, vol * .8, .001, to); this.osc('square', 820, t, .04, g); return; }
      const g = this.env(t, .26, vol, .002, to), o = this.osc('sine', 150, t, .34, g); o.frequency.exponentialRampToValueAtTime(48, t + .2); this.hiss(t, .05, vol * .4, 'lowpass', 900, to);
    }

    // ---------- His voice ----------

    // Two saws and a mouth. Called every frame: sings `note` on a vowel while `on`, and shakes it if asked.
    sing(note, say = 'a', on = false, shake = 0) {
      const key = on && note ? `${note} ${say} ${shake}` : ''; if (!this.ctx || (this.sung || '') === key) return;
      const c = this.ctx, t = c.currentTime, was = this.sung; this.sung = key;
      if (!this.mouth) {
        const g = c.createGain(), v = c.createOscillator(), a = c.createGain(), q = [0, 1, 2].map(i => { const f = c.createBiquadFilter(), h = c.createGain(); f.type = 'bandpass'; f.frequency.value = MOUTH.a[i]; f.Q.value = [5, 9, 11][i]; h.gain.value = [1.1, .62, .3][i]; f.connect(h); h.connect(g); return f; }), body = c.createBiquadFilter(), low = c.createGain();
        g.gain.value = 0; g.connect(this.out); body.type = 'lowpass'; body.frequency.value = 420; low.gain.value = .3; body.connect(low); low.connect(g); v.frequency.value = 5.6; a.gain.value = 0; v.connect(a); v.start();
        const saws = [1, 1.004].map(m => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 220 * m; a.connect(o.frequency); for (const f of [...q, body]) o.connect(f); o.start(); return { o, m }; }); this.mouth = { g, a, q, saws };
      }
      const { g, a, q, saws } = this.mouth; if (!key) { g.gain.setTargetAtTime(0, t, .05); return; }
      const f = freq(note), shape = MOUTH[/[aiueo]$/.exec(say)?.[0] || 'n']; for (const { o, m } of saws) o.frequency.setTargetAtTime(f * m, t, was ? .04 : .015); q.forEach((x, i) => x.frequency.setTargetAtTime(shape[i], t, .03));
      a.gain.cancelScheduledValues(t); a.gain.setTargetAtTime(shake ? f * .05 : 0, t, .03); if (!shake) a.gain.setTargetAtTime(f * .014, t + .35, .2); g.gain.setTargetAtTime(say === 'n' ? .2 : .42, t, .03);
      if (/^[ksthjg]/.test(say) && (was || '').split(' ')[1] !== say) this.hiss(t, .05, .09, 'bandpass', say[0] === 's' ? 5200 : 2600, this.out);
    }

    // The tune as it should go, whistled softly an octave above him. It shakes where he has to.
    guide(note, wait, len, shake) {
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime + max(.005, wait), f = freq(note) * 2, g = c.createGain(), o = this.osc('triangle', f, t, len, g); g.connect(this.band);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.2, t + .03); g.gain.setValueAtTime(.2, t + len - .1); g.gain.linearRampToValueAtTime(.0001, t + len - .03);
      this.booked = { o, t, note, len, shake };
      if (shake) { const v = c.createOscillator(), a = c.createGain(); v.frequency.value = 4.4; a.gain.value = f * .05; v.connect(a); a.connect(o.frequency); v.start(t + shake); v.stop(t + len + .1); }
    }

    // ---------- Effects ----------
    fxPlay(name, size = 1) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + .005, tone = (type, f, at, dur, vol, to) => { const o = this.osc(type, f, t + at, dur, this.env(t + at, dur, vol, .004, this.fx)); if (to) o.frequency.exponentialRampToValueAtTime(to, t + at + dur); };
      const bell = at => [[1, .3], [2.76, .2], [5.4, .12], [8.9, .06]].forEach(([m, v]) => tone('sine', 620 * m, at, .5 / sqrt(m), v));
      ({
        splash: () => { this.hiss(t, .5 + size * .7, .5 * size, 'lowpass', 2600, this.fx, 260); this.hiss(t + .06, .9 * size, .16 * size, 'highpass', 3000); this.drum('don', t, .4 * size); },
        hit: () => { this.drum('don', t, 1); [0, .07, .14].forEach((a, i) => tone('square', 440 * 1.5 ** i, a, .1, .12)); },
        ui: () => tone('square', 990, 0, .05, .08), start: () => { tone('square', 660, 0, .08, .1); tone('square', 1320, .08, .22, .1); },
        bow: () => { tone('sine', 1180, 0, .5, .12); this.hiss(t, .25, .14, 'bandpass', 500, this.fx, 1500); }, // one soft chime
        rude: () => tone('sawtooth', 190, 0, .5, .16, 70),
        kiai: () => { this.drum('don', t, 1.1); tone('sawtooth', 110, 0, .7, .2, 440); this.hiss(t, .8, .25, 'bandpass', 400, this.fx, 3600); },
        slap: () => { this.drum('don', t, 1.1); this.hiss(t, .16, .5, 'bandpass', 1500); }, clap: () => this.drum('ka', t, .7), good: () => tone('triangle', [523, 659, 784][size - 1], 0, .2, .16),
        bell: () => [0, .2, .4].forEach(bell), kick: () => { this.hiss(t, .4, .4, 'bandpass', 700, this.fx, 2600); tone('square', 220, 0, .2, .12, 520); },
        snap: () => { tone('triangle', 1900, 0, .3, .3, 180); this.hiss(t, .06, .5, 'highpass', 3500); },
        lost: () => [392, 370, 349, 330].forEach((f, i) => tone('triangle', f, .35 + i * .22, i === 3 ? .7 : .2, .2)),
        // A conch shell, then a wave.
        boot: () => { this.hiss(t, 2.4, .2, 'lowpass', 300, this.fx, 1500); for (const [m, v] of [[1, .2], [2, .09], [3, .05]]) { const q = this.ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(260, t); q.frequency.linearRampToValueAtTime(1300, t + .7); q.connect(this.env(t, 1.5, v, .3, this.fx)); const o = this.osc('sawtooth', 138 * m, t, 1.5, q); o.frequency.linearRampToValueAtTime(147 * m, t + .35); } },
        chime: () => [[1175, 0], [1760, .09], [2349, .18]].forEach(([f, at]) => tone('sine', f, at, .7, .09)),
        rooster: () => [[520, 700, 0, .13], [640, 860, .19, .11], [700, 1080, .36, .2], [1080, 620, .57, .55]].forEach(([a, b, at, d]) => { tone('sawtooth', a, at, d, .16, b); tone('square', a * 1.5, at, d, .06, b * 1.5); }),
        cut: () => { this.drum('don', t, 1.1); this.hiss(t, .5, .16, 'lowpass', 500, this.fx, 90); tone('sine', 62, 0, .8, .5, 38); },
        stand: () => { this.drum('don', t, 1.3); this.drum('don', t + .12, 1); tone('sine', 55, 0, 2.2, .6, 32); this.hiss(t, 2.4, .3, 'highpass', 4200); [110, 164.8, 220, 277.2, 329.6].forEach(f => tone('sawtooth', f, .02, 1.7, .07)); },
        bubble: () => { const f = 523 * 2 ** ([0, 4, 5, 7, 11, 12, 16, 17, 19, 23, 24][min(size, 11) - 1] / 12); tone('sine', f * .92, 0, .22, .13, f); tone('sine', f * 3, .01, .06, .04); }, // up the same scale as the song
        zap: () => { for (let i = 0; i < 5; i++) tone('square', 90 + i % 2 * 1400, i * .07, .05, .09); this.hiss(t, .35, .2, 'highpass', 3000); }, gate: () => { const f = 392 * 2 ** ([0, 4, 5, 7, 11][size % 5] / 12); tone('sine', f, 0, .5, .07); this.drum('ka', t, .16); },
        whale: () => { for (const [a, b, at, d] of [[210, 330, 0, 1.5], [340, 190, 1.7, 1.9], [150, 420, 4, 1.1]]) { tone('sine', a, at, d, .13, b); tone('triangle', a * 2.01, at + .03, d, .03, b * 2.01); } }, spin: () => { tone('sawtooth', 60, 0, 1.1, .05, 320); this.hiss(t, 1.3, .12, 'bandpass', 700, this.fx, 3200); for (let i = 0; i < 6; i++) this.hiss(t + .5 + i * .11 + (i > 3 ? .12 : 0), .03, .2, 'highpass', 2600); },
        lid: () => { this.hiss(t, .05, .4, 'bandpass', 1900); this.drum('ka', t + .03, .5); }, desk: () => { bell(0); }, poof: () => { this.drum('don', t, .8); this.hiss(t, 1.8, .4, 'lowpass', 1800, this.fx, 160); [988, 1319, 1976, 2637].forEach((f, i) => tone('sine', f, .2 + i * .12, .9, .05)); }, roll: () => { for (let i = 0; i < 22; i++) this.drum('ka', t + i * .07, .16 + i * .012); },
        firework: () => { tone('sine', 700, 0, .45, .04, 1900); this.drum('don', t + .5, .8 * size); this.hiss(t + .5, .9, .2 * size, 'lowpass', 1400, this.fx, 200); for (let i = 0; i < 14; i++) this.hiss(t + .75 + Math.random() * .8, .02, .1 * size, 'highpass', 4000); },
        coin: () => { tone('triangle', 1175, 0, .07, .16); tone('triangle', 1568, .07, .25, .16); }, cash: () => { this.hiss(t, .06, .3, 'highpass', 3000); this.drum('ka', t + .07, .5); [2093, 2637].forEach(f => tone('sine', f, .13, .7, .1)); },
        can: () => { this.drum('don', t, .7); [[330, .1], [870, .06], [1420, .04]].forEach(([f, v]) => tone('triangle', f, 0, .22, v)); this.hiss(t + .16, .08, .2, 'bandpass', 1800); }, // something drops into the tray
        shutter: () => { this.hiss(t, .03, .6, 'highpass', 2500); this.hiss(t + .09, .04, .5, 'highpass', 1800); }, stamp: () => this.drum('don', t, .9),
      }[name] || (() => {}))();
    }
  };
})(globalThis.FM ??= {});
