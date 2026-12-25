/* hud.js: everything drawn over the 3D picture, at the same 320 x 240. */
(FM => {
  'use strict';
  const { clamp } = FM;

  // 5 x 7 letters, one byte per column, top row in the lowest bit.
  const GLYPHS = {
    ' ': '0000000000', '!': '00005F0000', '"': '0007000700', '%': '2313086462', '&': '3649562050', "'": '0008070300', '(': '001C224100', ')': '0041221C00',
    '*': '2A1C7F1C2A', '+': '08083E0808', ',': '0080703000', '-': '0808080808', '.': '0000606000', '/': '2010080402',
    0: '3E5149453E', 1: '00427F4000', 2: '7249494946', 3: '2141494D33', 4: '1814127F10', 5: '2745454539', 6: '3C4A494931', 7: '4121110907', 8: '3649494936', 9: '464949291E',
    ':': '0000140000', '=': '1414141414', '?': '0201590906', '<': '0814224100', '>': '0041221408', 'ʻ': '0000060700',
    A: '7C1211127C', B: '7F49494936', C: '3E41414122', D: '7F4141413E', E: '7F49494941', F: '7F09090901', G: '3E41415173', H: '7F0808087F', I: '00417F4100', J: '2040413F01',
    K: '7F08142241', L: '7F40404040', M: '7F021C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '2649494932', T: '03017F0103',
    U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0304780403', Z: '6159494D43',
    $: '242A7F2A12', '→': '08082A1C08', '←': '081C2A0808', '↑': '04027F0204', '↓': '10207F2010', 'Ā': '7915151579', 'Ē': '7D55555545', 'Ī': '00457D4500', 'Ō': '3945454539', 'Ū': '3D4141413D',
  };

  // What the prompts call each control: a key on a keyboard, a pad on a touch screen.
  FM.KEY = matchMedia('(pointer: coarse)').matches
    ? { reel: 'REEL', hold: 'HOLD REEL', bow: 'GET READY TO BOW', kiai: 'SPIRIT!', resume: 'TAP RESUME TO GO ON', soft: 'TAP REEL, REST, TAP REEL' }
    : { reel: 'SPACE', hold: 'HOLD SPACE TO REEL', bow: 'GET READY. UP TO BOW', kiai: 'F KEY!', resume: 'PRESS P TO GO ON', soft: 'TAP SPACE, REST, TAP SPACE' };

  // Someone who asked for less motion gets no wipes, no flashes and nothing blinking.
  FM.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const blink = FM.blink = (t, rate) => FM.calm || (t * rate | 0) % 2;

  // How big each catch shows on the finder, and its colour on Auntie's better one.
  const FINDER = { mahi: [2, '#ffe14a'], ono: [2, '#7fd0ff'], ahi: [3, '#ff8a5a'], ulua: [3, '#c9d3e0'], mola: [4, '#ff9ad5'], marlin: [4, '#6f9bff'], vend: [3, '#fff'] };

  FM.HUD = class {
    constructor(canvas) {
      this.canvas = canvas; this.g = canvas.getContext('2d'); this.cache = new Map();
      this.call = null; this.note = null; this.reply = null;
    }
    size(w, h) { this.canvas.width = w; this.canvas.height = h; }
    clear() { this.g.clearRect(0, 0, this.canvas.width, this.canvas.height); }

    // Small lettering, cached because the same words appear for many frames.
    text(str, x, y, { col = '#fff', s = 1, align = 'left', edge = '#0a1230' } = {}) {
      str = String(str).toUpperCase();
      const key = [str, col, s, edge].join('|');
      let c = this.cache.get(key);
      if (!c) {
        if (this.cache.size > 240) this.cache.clear();
        c = document.createElement('canvas'); c.width = str.length * 6 * s + 2; c.height = 8 * s + 3;
        const g = c.getContext('2d');
        const put = (dx, dy, q) => {
          g.fillStyle = q;
          [...str].forEach((ch, i) => {
            const hex = GLYPHS[ch] || GLYPHS['?'];
            for (let k = 0; k < 5; k++) { const b = parseInt(hex.substr(k * 2, 2), 16); for (let r = 0; r < 8; r++) if (b >> r & 1) g.fillRect((i * 6 + k) * s + 1 + dx, r * s + 1 + dy, s, s); }
          });
        };
        if (edge) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) put(a, b, edge);
        put(0, 0, col);
        this.cache.set(key, c);
      }
      const w = str.length * 6 * s - s;
      this.g.drawImage(c, Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x) - 1, Math.round(y) - 1);
      return w;
    }

    // Big lettering in the poster face, with the double outline of a TV caption.
    big(str, x, y, px, { fill = ['#fff8c8', '#ffd23a', '#f0641e'], rot = 0, max = 306, alpha = 1, align = 'center' } = {}) {
      const g = this.g;
      g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot);
      g.font = `${px}px ${FM.JPFONT}`;
      const w = g.measureText(str).width + 10;
      if (w > max) g.scale(max / w, max / w);
      g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.lineWidth = Math.max(6, px * .26); g.strokeStyle = '#0c1638'; g.strokeText(str, 0, 0);
      g.lineWidth = Math.max(3, px * .13); g.strokeStyle = '#fff'; g.strokeText(str, 0, 0);
      const f = g.createLinearGradient(0, -px / 2, 0, px / 2); fill.forEach((q, i) => f.addColorStop(i / (fill.length - 1), q));
      g.fillStyle = f; g.fillText(str, 0, 0); g.restore();
    }

    say(name, hold = 1.5, cool = false) { const c = FM.CALLS[name]; if (c) this.call = { jp: c[0], en: c[1], t: 0, hold, cool }; }
    comment(name) { const l = FM.ANALYSIS[name]; if (l) this.remark(l[Math.random() * l.length | 0]); }
    remark(line) { const [a, b] = Array.isArray(line) ? line : [null, line]; this.note = { str: a || b, live: !!a, t: 0 }; this.reply = a && b; } // the announcer first, then the analyst
    quiet() { this.call = this.note = this.reply = null; }

    // Captions and commentary, last of all.
    captions(dt, y = 92, x = 160) {
      if (!dt) return; // paused: the pause card has the screen
      const c = this.call, n = this.note;
      if (c) {
        c.t += dt;
        const pop = c.t < .14 ? 1.7 - c.t * 5 : 1, a = clamp((c.hold - c.t) * 5);
        this.big(c.jp, x, y, 44 * pop, { rot: -.045, alpha: a, max: Math.min(306, x * 2 - 4), fill: c.cool ? ['#f2fbff', '#8fd3ff', '#2a6fe0'] : undefined });
        if (a > .3) this.text(c.en, x, y + 28, { align: 'center', s: c.en.length * 12 < Math.min(264, x * 2 - 4) ? 2 : 1, col: '#fff' });
        if (c.t > c.hold) this.call = null;
      }
      if (n) {
        n.t += dt;
        const g = this.g, typed = n.str.slice(0, Math.floor(n.t * 42));
        g.fillStyle = 'rgba(8,14,40,.78)'; g.fillRect(0, 224, 320, 16);
        g.fillStyle = n.live ? '#1f62c4' : '#d8331c'; g.fillRect(0, 224, 26, 16);
        g.fillStyle = '#fff'; g.font = `10px ${FM.JPFONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n.live ? '実況' : '解説', 13, 232.5);
        this.text(typed, 30, 229, { edge: null });
        if (n.t > n.str.length / 42 + (n.live ? 1.5 : 3.4)) { this.note = this.reply ? { str: this.reply, t: 0 } : null; this.reply = null; }
      }
    }

    bar(x, y, w, h, v, cols, flip) {
      const g = this.g;
      g.fillStyle = '#fff'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#0c1638'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
      const q = Math.round(w * clamp(v)), f = g.createLinearGradient(0, y, 0, y + h);
      f.addColorStop(0, cols[0]); f.addColorStop(1, cols[1]); g.fillStyle = f; g.fillRect(flip ? x + w - q : x, y, q, h);
    }

    // ---------- Trolling ----------
    troll(tr, clock, points, t, color) {
      const g = this.g, h = Math.floor(clock), m = Math.floor((clock - h) * 60 / 5) * 5;
      this.text(`${(h + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`, 8, 8, { s: 2 });
      this.text(`${points.toLocaleString('en-US')} PTS`, 8, 27, { col: '#ffd84a' });
      this.text(`${Math.round(tr.speed * 1.05)} KNOTS`, 8, 38, { col: tr.speed > 11 ? '#ff9a7a' : '#a8e4ff' });
      // Fish finder: the boat in the middle, bow up.
      const X = 283, Y = 37, S = 30, c = Math.cos(tr.head), s = Math.sin(tr.head);
      g.fillStyle = 'rgba(4,34,40,.82)'; g.beginPath(); g.arc(X, Y, S, 0, 7); g.fill();
      g.strokeStyle = '#7df5cf'; g.lineWidth = 1; g.beginPath(); g.arc(X, Y, S, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(125,245,207,.35)'; g.beginPath(); g.arc(X, Y, S / 2, 0, 7); g.stroke();
      const sw = t * 2.4; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(sw) * S, Y + Math.sin(sw) * S); g.stroke();
      g.fillStyle = '#fff'; g.fillRect(X - 1, Y - 3, 3, 6);
      for (const f of tr.schools) {
        const dx = f.x - tr.x, dz = f.z - tr.z, rx = dx * c + dz * s, up = dx * s - dz * c;
        const d = Math.hypot(rx, up), k = Math.min(d / 170, .93) / (d || 1) * S, sp = FM.SPECIES[f.kind], r = sp.boss ? 6 : FINDER[f.kind][0], x = X + rx * k, y = Y - up * k;
        if (f.kind === 'vend') { this.text('?', x - 2, y - 3, { col: '#fff' }); continue; }
        if (!FM.calm && (t * 3 | 0) % 4 === 3 && r < 6) continue;
        g.fillStyle = r > 5 ? '#ff5a3c' : color ? FINDER[f.kind][1] : '#d9ff5a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
      const near = color && tr.schools.map(f => [Math.hypot(f.x - tr.x, f.z - tr.z), f.kind]).sort((a, b) => a[0] - b[0])[0];
      this.text(near ? near[1] === 'vend' ? 'UNKNOWN' : FM.SPECIES[near[1]].name.replace(/^AʻU, |, THE SUNFISH/, '') : 'FISH FINDER', X, 72, { align: 'center', col: near && !FM.SPECIES[near[1]].boss ? FINDER[near[1]][1] : '#a8f5dc' });
    }

    // ---------- The fight: two life bars, like any title match ----------
    fight(f, t, hint) {
      const g = this.g, line = 1 - f.wear, { sp } = f, red = f.load > 1 && !sp.shy, hot = f.kind === 'vend';
      this.bar(10, 18, 112, 9, line, line > .4 ? ['#ffe98a', '#f2a01e'] : ['#ff9a7a', '#d8331c'], true);
      this.bar(198, 18, 112, 9, hot ? 1 : f.stam / 100, hot ? ['#ffd0a0', '#d8331c'] : ['#9be6ff', '#1f62c4']);
      this.text('THE MASTER', 10, 6); this.text(sp.title || sp.name.replace(/^AʻU, |^MOLA, /, ''), 310, 6, { align: 'right' });
      this.text(sp.shy ? 'HIS CALM' : 'LINE', 10, 32, { col: sp.shy && f.wear > .55 && blink(t, 8) ? '#ff6a4a' : '#ffd84a' }); this.text(hot ? 'COFFEE: HOT' : 'STAMINA', 310, 32, { align: 'right', col: hot ? '#ffb08a' : '#9be6ff' });
      this.text(`${Math.round(f.line)}`, 160, 6, { s: 3, align: 'center', col: f.line < 25 ? '#ffd84a' : '#fff' }); this.text('METERS', 160, 31, { align: 'center' });
      // Tension.
      const X = 70, Y = 202, W = 180;
      this.bar(X, Y, W, 10, 0, ['#000', '#000']);
      for (let i = 0; i < 36; i++) {
        const v = i / 36 * 1.35; if (v > f.load) break;
        g.fillStyle = v > 1 ? '#ff3a22' : v > .8 ? '#ffc02e' : '#5fe07a'; g.fillRect(X + 1 + i * 5, Y + 1, 4, 8);
      }
      g.fillStyle = '#fff'; g.fillRect(X + W / 1.35, Y - 4, 1, 18);
      this.text('TENSION', X, Y - 11, { col: red && blink(t, 10) ? '#ff6a4a' : '#fff' }); this.text('DRAG', X + W - 60, Y - 11);
      for (let i = 0; i < 5; i++) { g.fillStyle = '#0c1638'; g.fillRect(X + W - 34 + i * 7, Y - 11, 6, 7); g.fillStyle = i < f.drag ? '#ffd84a' : '#44507a'; g.fillRect(X + W - 33 + i * 7, Y - 10, 4, 5); }
      // Kiai, his fighting spirit.
      const full = f.kiai >= 100, on = f.kiaiOn > 0;
      this.bar(276, 206, 34, 6, on ? f.kiaiOn / 5 : f.kiai / 100, full || on ? ['#fff', '#ff5a3c'] : ['#ffb39a', '#d8331c']);
      this.big('気合', 293, 193, full && blink(t, 6) ? 19 : 16);
      if (full) this.text(FM.KEY.kiai, 293, 176, { align: 'center', col: '#ffd84a' });
      if (red && blink(t, 8)) { g.strokeStyle = '#ff3a22'; g.lineWidth = 4; g.strokeRect(2, 2, 316, 236); }
      if (hint) this.text(hint, 160, 176, { align: 'center', col: '#ffef9a' });
      const p = f.phase;
      if ((p.name === 'run' || p.name === 'surge') && (FM.calm || (t * 5 | 0) % 3)) { // which way to lean
        const d = -p.dir, x = 160 + d * 128, y = 128;
        g.fillStyle = '#0c1638'; g.beginPath(); g.moveTo(x + d * 17, y); g.lineTo(x - d * 9, y - 17); g.lineTo(x - d * 9, y + 17); g.fill();
        g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(x + d * 13, y); g.lineTo(x - d * 6, y - 12); g.lineTo(x - d * 6, y + 12); g.fill();
        this.text('LEAN', x, y + 20, { align: 'center' });
      }
    }

    // The bowing prompt: a protractor that closes on the top of the leap.
    bowing(off) {
      const g = this.g, r = 20 + clamp(Math.abs(off)) * 74, now = Math.abs(off) < .17;
      g.lineWidth = 3; g.strokeStyle = now ? '#ffd84a' : '#fff'; g.beginPath(); g.arc(160, 158, off < 0 ? r : 20, 0, 7); g.stroke();
      g.lineWidth = 2; g.strokeStyle = '#d8331c'; g.beginPath(); g.arc(160, 158, 20, 0, 7); g.stroke();
      this.big('礼', 160, 159, now ? 27 : 22, { fill: now ? ['#fff', '#ffd23a', '#ff5a3c'] : ['#fff', '#cfe6ff', '#8ab8f0'] });
      this.text(now ? 'BOW!' : 'WAIT...', 160, 186, { align: 'center', s: 2, col: now ? '#ffd84a' : '#fff' });
    }

    count(c, t) {
      const g = this.g, at = c.when(c.beat), off = c.t - at;
      for (let i = 0; i < 3; i++) this.big(String(i + 1), 110 + i * 50, 34, i < c.hits.length ? 42 : 30, { fill: i < c.hits.length ? undefined : ['#8a94b8', '#5a648c', '#3a4468'] });
      if (!c.done) {
        const r = 17 + clamp(-off / c.iv, 0, 2) * 40;
        g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.arc(160, 150, r, 0, 7); g.stroke();
        g.lineWidth = 4; g.strokeStyle = Math.abs(off) < c.slop ? '#ffd84a' : '#d8331c'; g.beginPath(); g.arc(160, 150, 17, 0, 7); g.stroke();
        this.text(c.next < 0 ? 'TWO KNOCKS, THEN THREE SLAPS' : `PRESS ${FM.KEY.reel} ON EACH SLAP`, 160, 209, { align: 'center', col: '#ffef9a' });
      }
    }

    // The 3D picture can be taken away for a moment, on a phone above all.
    outage() {
      const { width: W, height: H } = this.canvas;
      this.g.fillStyle = '#0c1638'; this.g.fillRect(0, 0, W, H); this.big('停電', W / 2, H / 2 - 16, 48);
      this.text('THE PICTURE WENT OUT.', W / 2, H / 2 + 20, { align: 'center' }); this.text('THE FISH IS WAITING FOR IT TOO.', W / 2, H / 2 + 34, { align: 'center' });
      this.text('IF IT STAYS DARK, RELOAD THE PAGE', W / 2, H / 2 + 58, { align: 'center', col: '#a8e4ff' });
    }

    // The commemorative photograph, with the date burned into the corner.
    photo(c, t) {
      const g = this.g, n = v => Math.round(v * clamp((t - .7) / .8)).toLocaleString('en-US');
      g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 9); g.fillRect(0, 231, 320, 9); g.fillRect(0, 0, 9, 240); g.fillRect(311, 0, 9, 240);
      this.big(c.sp.jp, 160, 27, 24, { max: 210 });
      this.text(c.sp.name, 160, 43, { align: 'center' });
      this.big(`${n(c.lb)} LB`, 238, 140, 30, { max: 140 });
      this.text(`${c.metres.toFixed(2)} METERS`, 238, 159, { align: 'center' });
      const rows = [['FISH', c.score.fish], ['GOOD MANNERS', c.score.bows], ['CLEAN THREE-COUNT', c.score.clean], ['PERFECT TIMING', c.score.just], ['LOOSE CHANGE', c.score.change], ['KONA RECORD!', c.score.record], ['FISH MARKET', c.money && `$${c.money.toFixed(2)}`]].filter(r => r[1]);
      rows.forEach(([k, v], i) => { if (t > 1.2 + i * .25) { this.text(k, 172, 170 + i * 9, { col: k === 'KONA RECORD!' ? '#ff9a7a' : '#fff' }); this.text(v.toLocaleString('en-US'), 303, 170 + i * 9, { align: 'right', col: '#ffd84a' }); } });
      this.text(c.date, 20, 203, { col: '#ff8a2a', edge: '#6a1c08' });
      g.fillStyle = 'rgba(8,14,40,.78)'; g.fillRect(9, 215, 302, 16); this.text(FM.CAUGHT[c.kind], 160, 220, { align: 'center', col: '#ffef9a', edge: null });
    }

    results(run, best, t, next) {
      const g = this.g, r = FM.rankFor(run.points);
      g.fillStyle = 'rgba(10,16,48,.45)'; g.fillRect(14, 14, 292, 206); g.strokeStyle = '#ffd84a'; g.lineWidth = 1; g.strokeRect(16.5, 16.5, 287, 201);
      this.text('THE DAY\'S CATCH', 160, 23, { align: 'center', s: 2 });
      const top = run.catches.slice().sort((a, b) => b.lb - a.lb).slice(0, 5);
      top.forEach((c, i) => { this.text(FM.SPECIES[c.kind].name, 26, 46 + i * 11); this.text(`${c.lb} LB`, 294, 46 + i * 11, { align: 'right', col: '#ffd84a' }); });
      if (!top.length) this.text('NOTHING. IT WAS STILL A NICE DAY.', 160, 62, { align: 'center' });
      this.text('TOTAL', 26, 108); this.text(run.points.toLocaleString('en-US'), 294, 104, { align: 'right', s: 2 });
      if (run.points >= best && run.points) this.text('NEW PERSONAL BEST', 294, 120, { align: 'right', col: '#9be6ff' });
      if (t > .8) { this.big(r.jp, 104, 151, 36, { max: 170 }); this.text(r.en, 104, 176, { align: 'center', col: '#ffd84a' }); }
      if (t > 1.6) { // the stamp a Japanese teacher puts on good homework
        const k = t < 1.72 ? 1 + (1.72 - t) * 6 : 1;
        g.save(); g.translate(248, 169); g.rotate(-.16); g.scale(k * .88, k * .88); g.fillStyle = '#e8402a';
        for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.2566); g.beginPath(); g.ellipse(-8, -24, 14, 18, .35, 0, 7); g.ellipse(8, -24, 14, 18, -.35, 0, 7); g.fill(); g.restore(); }
        g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const w = r.stamp.length > 6 ? [r.stamp.slice(0, Math.ceil(r.stamp.length / 2)), r.stamp.slice(Math.ceil(r.stamp.length / 2))] : [r.stamp];
        g.font = `${w[0].length > 5 ? 11 : 12}px ${FM.JPFONT}`; w.forEach((q, i) => g.fillText(q, 0, (i - (w.length - 1) / 2) * 14)); g.restore();
        this.text(r.say, 248, 208, { align: 'center', col: '#ffb3a0' });
      }
      if (t > 2.4 && blink(t, 2)) this.text(`PRESS ${FM.KEY.reel} ${next}`, 104, 200, { align: 'center' });
    }
  };
})(globalThis.FM ??= {});
