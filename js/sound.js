/* sound.js: every sound is made here, nothing is recorded.
   Ukulele and steel guitar while the boat cruises; shamisen, taiko and brass
   once something is on the line. */
(FM => {
  'use strict';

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
  // The piano on the radio, one bar to a move: two bars to get ready, then ten.
  const EXERCISE = [
    ['C5 F5 A5 C6', 'D6:2 . C6 .', 'A5 . C6 A5', 'G5 . F5 .', 'D5 . F5 D5', 'C5:2 . . C5', 'A5 . C6 A5', 'G5 . D6 .', 'C6 A5 G5 F5', 'G5:2 . . .', 'D5 F5 A5 G5', 'F5:2 . F6 .'],
    ['F3 A3+C4 C3 A3+C4', 'A#2 D4+F4 F3 D4+F4', 'F3 A3+C4 C3 A3+C4', 'C3 A#3+E4 G2 A#3+E4', 'A#2 D4+F4 F3 D4+F4', 'F3 A3+C4 C3 A3+C4', 'F3 A3+C4 C3 A3+C4', 'G2 A#3+D4 D3 A#3+D4', 'F3 A3+C4 C3 A3+C4', 'C3 A#3+E4 G2 A#3+E4', 'C3 A#3+E4 G2 A#3+E4', 'F3 A3+C4 F2 .'],
  ];

  FM.Sound = class {
    constructor() { this.ctx = null; this.muted = false; this.playing = null; this.plucks = {}; this.levels = {}; }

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
      for (let i = 0; i < 30; i++) for (let j = 0; j < 160; j++) q[Math.floor(i * c.sampleRate / 30) + j] = (Math.random() * 2 - 1) * Math.exp(-j / 26);
      this.loops = { sea: this.loop(this.noise, 'lowpass', 420), reel: this.loop(this.clicks, 'highpass', 1400), engine: this.loop(this.noise, 'lowpass', 90) };
      const set = this.levels; this.levels = {}; for (const name in set) this.level(name, ...set[name]);
      setInterval(() => this.tick(), 40);
      if (this.wanted) this.music(this.wanted);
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
      if (this.ctx && was && Math.abs(was[0] - vol) < .01 && Math.abs(was[1] - rate) < .01) return;
      this.levels[name] = [vol, rate];
      if (!this.ctx) return;
      const l = this.loops[name], t = this.ctx.currentTime;
      l.g.gain.setTargetAtTime(vol, t, .06); l.s.playbackRate.setTargetAtTime(rate, t, .06);
    }
    mute(on) { this.muted = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : .8, this.ctx.currentTime, .03); }

    // ---------- The band ----------
    music(name) {
      this.wanted = name;
      if (!this.ctx || this.playing === name) return;
      this.playing = name; this.step = 0; this.next = this.ctx.currentTime + .08; this.last = {};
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
    tick() {
      if (!this.score) return;
      if (this.next < this.ctx.currentTime - .5) this.next = this.ctx.currentTime + .05; // the tab was asleep
      while (this.next < this.ctx.currentTime + .16) {
        for (const p of this.score.parts) {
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
      const b = this.ctx.createBuffer(1, sr * .8, sr), d = b.getChannelData(0), N = Math.round(sr / f - .5), keep = bright ? .991 : .985;
      let lp = 0;
      for (let i = 0; i < d.length; i++) {
        if (i < N) { lp += (Math.random() * 2 - 1 - lp) * (bright ? .95 : .45); d[i] = lp; }
        else d[i] = (d[i - N] * .5 + d[Math.max(0, i - N - 1)] * .5) * keep;
      }
      return this.plucks[id] = { b, rate: f * (N + .5) / sr }; // the loop is a whole number of samples; the rate puts it in tune
    }
    env(t, dur, vol, attack = .008, to = this.band) {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack);
      g.gain.setValueAtTime(vol, t + Math.max(attack, dur * .7)); g.gain.exponentialRampToValueAtTime(.0008, t + dur + .06);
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

    // ---------- Effects ----------
    fxPlay(name, size = 1) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + .005, tone = (type, f, at, dur, vol, to) => { const o = this.osc(type, f, t + at, dur, this.env(t + at, dur, vol, .004, this.fx)); if (to) o.frequency.exponentialRampToValueAtTime(to, t + at + dur); };
      const bell = at => [[1, .3], [2.76, .2], [5.4, .12], [8.9, .06]].forEach(([m, v]) => tone('sine', 620 * m, at, .5 / Math.sqrt(m), v));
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
        rooster: () => [[520, 700, 0, .13], [640, 860, .19, .11], [700, 1080, .36, .2], [1080, 620, .57, .55]].forEach(([a, b, at, d]) => { tone('sawtooth', a, at, d, .07, b); tone('square', a * 1.5, at, d, .025, b * 1.5); }),
        cut: () => { this.drum('don', t, 1.1); this.hiss(t, .5, .16, 'lowpass', 500, this.fx, 90); tone('sine', 62, 0, .8, .5, 38); },
        stand: () => { this.drum('don', t, 1.3); this.drum('don', t + .12, 1); tone('sine', 55, 0, 2.2, .6, 32); this.hiss(t, 2.4, .3, 'highpass', 4200); [110, 164.8, 220, 277.2, 329.6].forEach(f => tone('sawtooth', f, .02, 1.7, .07)); },
        firework: () => { tone('sine', 700, 0, .45, .04, 1900); this.drum('don', t + .5, .8 * size); this.hiss(t + .5, .9, .2 * size, 'lowpass', 1400, this.fx, 200); for (let i = 0; i < 14; i++) this.hiss(t + .75 + Math.random() * .8, .02, .1 * size, 'highpass', 4000); },
        coin: () => { tone('triangle', 1175, 0, .07, .16); tone('triangle', 1568, .07, .25, .16); }, cash: () => { this.hiss(t, .06, .3, 'highpass', 3000); this.drum('ka', t + .07, .5); [2093, 2637].forEach(f => tone('sine', f, .13, .7, .1)); },
        can: () => { this.drum('don', t, .7); [[330, .1], [870, .06], [1420, .04]].forEach(([f, v]) => tone('triangle', f, 0, .22, v)); this.hiss(t + .16, .08, .2, 'bandpass', 1800); }, // something drops into the tray
        shutter: () => { this.hiss(t, .03, .6, 'highpass', 2500); this.hiss(t + .09, .04, .5, 'highpass', 1800); }, stamp: () => this.drum('don', t, .9),
      }[name] || (() => {}))();
    }
  };
})(globalThis.FM ??= {});
