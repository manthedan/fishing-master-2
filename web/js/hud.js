/* hud.js: everything drawn over the 3D picture, at the same 320 x 240. */
(FM => {
  'use strict';
  const { sin, cos, abs, min, floor, round, hypot } = Math;
  const { clamp, block, frame, disc, ring, shape } = FM;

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

  // Letters without an outline, and big ones when he is cool and when he is not.
  const BARE = FM.BARE = { edge: null }, COOL = FM.COOL = ['#f2fbff', '#8fd3ff', '#2a6fe0'], HOT = FM.HOT = ['#fff', '#ffd23a', '#ff5a3c'];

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

    // Small lettering, cached because the same words appear for many frames. x is where it starts, or its middle, or where it ends.
    text(str, x, y, col = '#fff', { s = 1, edge = '#0a1230', align = 0 } = {}) {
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
      this.g.drawImage(c, round(x - (str.length * 6 * s - s) * align) - 1, round(y) - 1);
    }
    mid(str, x, y, col, o) { this.text(str, x, y, col, { ...o, align: .5 }); }
    right(str, x, y, col, o) { this.text(str, x, y, col, { ...o, align: 1 }); }
    press(t, from, x, y, col, o, then = '') { if (t > from && blink(t, 2)) this.mid(`PRESS ${FM.KEY.reel} ${then}`.trim(), x, y, col, o); }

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
        this.big(c.jp, x, y, 44 * pop, { rot: -.045, alpha: a, max: min(306, x * 2 - 4), fill: c.cool ? COOL : undefined });
        if (a > .3) this.mid(c.en, x, y + 28, '#fff', { s: c.en.length * 12 < min(264, x * 2 - 4) ? 2 : 1 });
        if (c.t > c.hold) this.call = null;
      }
      if (n) {
        n.t += dt;
        const g = this.g, typed = n.str.slice(0, floor(n.t * 42));
        block(g, 'rgba(8,14,40,.78)', 0, 224, 320, 16);
        block(g, n.live ? '#1f62c4' : '#d8331c', 0, 224, 26, 16);
        g.fillStyle = '#fff'; g.font = `10px ${FM.JPFONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n.live ? '実況' : '解説', 13, 232.5);
        this.text(typed, 30, 229, '#fff', BARE);
        if (n.t > n.str.length / 42 + (n.live ? 1.5 : 3.4)) { this.note = this.reply ? { str: this.reply, t: 0 } : null; this.reply = null; }
      }
    }

    bar(x, y, w, h, v, cols, flip) {
      const g = this.g;
      block(g, '#fff', x - 2, y - 2, w + 4, h + 4); block(g, '#0c1638', x - 1, y - 1, w + 2, h + 2);
      const q = round(w * clamp(v)), f = g.createLinearGradient(0, y, 0, y + h);
      f.addColorStop(0, cols[0]); f.addColorStop(1, cols[1]); block(g, f, flip ? x + w - q : x, y, q, h);
    }

    // ---------- Trolling ----------
    troll(tr, clock, points, t, color) {
      const g = this.g, h = floor(clock), m = floor((clock - h) * 60 / 5) * 5;
      this.text(`${(h + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`, 8, 8, '#fff', { s: 2 });
      this.text(`${points.toLocaleString('en-US')} PTS`, 8, 27, '#ffd84a');
      this.text(`${round(tr.speed * 1.05)} KNOTS`, 8, 38, tr.speed > 11 ? '#ff9a7a' : '#a8e4ff');
      // Fish finder: the boat in the middle, bow up.
      const X = 283, Y = 37, S = 30, c = cos(tr.head), s = sin(tr.head);
      disc(g, 'rgba(4,34,40,.82)', X, Y, S);
      ring(g, '#7df5cf', 1, X, Y, S);
      g.strokeStyle = 'rgba(125,245,207,.35)'; g.beginPath(); g.arc(X, Y, S / 2, 0, 7); g.stroke();
      const sw = t * 2.4; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + cos(sw) * S, Y + sin(sw) * S); g.stroke();
      block(g, '#fff', X - 1, Y - 3, 3, 6);
      for (const f of tr.schools) {
        const dx = f.x - tr.x, dz = f.z - tr.z, rx = dx * c + dz * s, up = dx * s - dz * c;
        const d = hypot(rx, up), k = min(d / 170, .93) / (d || 1) * S, sp = FM.SPECIES[f.kind], r = sp.boss ? 6 : FINDER[f.kind][0], x = X + rx * k, y = Y - up * k;
        if (f.kind === 'vend') { this.text('?', x - 2, y - 3, '#fff'); continue; }
        if (!FM.calm && (t * 3 | 0) % 4 === 3 && r < 6) continue;
        disc(g, r > 5 ? '#ff5a3c' : color ? FINDER[f.kind][1] : '#d9ff5a', x, y, r);
      }
      const near = color && tr.schools.map(f => [hypot(f.x - tr.x, f.z - tr.z), f.kind]).sort((a, b) => a[0] - b[0])[0];
      this.mid(near ? near[1] === 'vend' ? 'UNKNOWN' : FM.SPECIES[near[1]].name.replace(/^AʻU, |, THE SUNFISH/, '') : 'FISH FINDER', X, 72, near && !FM.SPECIES[near[1]].boss ? FINDER[near[1]][1] : '#a8f5dc');
    }

    // ---------- The fight: two life bars, like any title match ----------

    // f has the line and the wear on it. For each side: his name, and what his bar is called.
    bars(f, v, [him, his], [them, theirs], near, worried, hot) {
      const line = 1 - f.wear;
      this.bar(10, 18, 112, 9, line, line > .4 ? ['#ffe98a', '#f2a01e'] : ['#ff9a7a', '#d8331c'], true);
      this.bar(198, 18, 112, 9, v, hot ? ['#ffd0a0', '#d8331c'] : ['#9be6ff', '#1f62c4']);
      this.text(him, 10, 6); this.right(them, 310, 6);
      this.text(his, 10, 32, worried ? '#ff6a4a' : '#ffd84a'); this.right(theirs, 310, 32, hot ? '#ffb08a' : '#9be6ff');
      this.mid(`${round(f.line)}`, 160, 6, f.line < near ? '#ffd84a' : '#fff', { s: 3 }); this.mid('METERS', 160, 31);
    }
    tension(X, Y, W, load) {
      this.bar(X, Y, W, 10, 0, ['#000', '#000']);
      for (let i = 0; i < W / 5; i++) {
        const v = i / (W / 5) * 1.35; if (v > load) break;
        this.fill(v > 1 ? '#ff3a22' : v > .8 ? '#ffc02e' : '#5fe07a', X + 1 + i * 5, Y + 1, 4, 8);
      }
      this.fill('#fff', X + W / 1.35, Y - 4, 1, 18);
    }
    lean(d, y, t) { // which way
      if (!FM.calm && (t * 5 | 0) % 3 === 0) return;
      const x = 160 + d * 128;
      shape(this.g, '#0c1638', [x + d * 17, y], [x - d * 9, y - 17], [x - d * 9, y + 17]);
      shape(this.g, '#ffd84a', [x + d * 13, y], [x - d * 6, y - 12], [x - d * 6, y + 12]);
      this.mid('LEAN', x, y + 20);
    }
    // The ring closes on the top of the leap, with one letter in it.
    closing(off, now, x, y, r, far, jp, px, word, low) {
      ring(this.g, now ? '#ffd84a' : '#fff', 3, x, y, off < 0 ? r + clamp(-off) * far : r);
      ring(this.g, '#d8331c', 2, x, y, r);
      this.big(jp, x, y + 1, now ? px + 5 : px, { fill: now ? HOT : ['#fff', '#cfe6ff', '#8ab8f0'] });
      this.mid(now ? word : 'WAIT...', x, y + low, now ? '#ffd84a' : '#fff', { s: 2 });
    }
    tally(n, x, gap, y) { for (let i = 0; i < 3; i++) this.big(String(i + 1), x + i * gap, y, i < n ? 42 : 30, { fill: i < n ? undefined : ['#8a94b8', '#5a648c', '#3a4468'] }); }

    fight(f, t, hint) {
      const { sp, phase: p } = f, red = f.load > 1 && !sp.shy, hot = f.kind === 'vend', X = 70, Y = 202, W = 180;
      this.bars(f, hot ? 1 : f.stam / 100, ['THE MASTER', sp.shy ? 'HIS CALM' : 'LINE'], [sp.title || sp.name.replace(/^AʻU, |^MOLA, /, ''), hot ? 'COFFEE: HOT' : 'STAMINA'], 25, sp.shy && f.wear > .55 && blink(t, 8), hot);
      this.tension(X, Y, W, f.load);
      this.text('TENSION', X, Y - 11, red && blink(t, 10) ? '#ff6a4a' : '#fff'); this.text('DRAG', X + W - 60, Y - 11);
      for (let i = 0; i < 5; i++) { this.fill('#0c1638', X + W - 34 + i * 7, Y - 11, 6, 7); this.fill(i < f.drag ? '#ffd84a' : '#44507a', X + W - 33 + i * 7, Y - 10, 4, 5); }
      // Kiai, his fighting spirit.
      const full = f.kiai >= 100, on = f.kiaiOn > 0;
      this.bar(276, 206, 34, 6, on ? f.kiaiOn / 5 : f.kiai / 100, full || on ? ['#fff', '#ff5a3c'] : ['#ffb39a', '#d8331c']);
      this.big('気合', 293, 193, full && blink(t, 6) ? 19 : 16);
      if (full) this.mid(FM.KEY.kiai, 293, 176, '#ffd84a');
      if (red && blink(t, 8)) frame(this.g, '#ff3a22', 4, 2, 2, 316, 236);
      if (hint) this.mid(hint, 160, 176, '#ffef9a');
      if (p.name === 'run' || p.name === 'surge') this.lean(-p.dir, 128, t);
    }
    bowing(off) { this.closing(off, abs(off) < .17, 160, 158, 20, 74, '礼', 22, 'BOW!', 28); }

    count(c, t) {
      const off = c.t - c.when(c.beat);
      this.tally(c.hits.length, 110, 50, 34);
      if (!c.done) {
        ring(this.g, '#fff', 3, 160, 150, 17 + clamp(-off / c.iv, 0, 2) * 40);
        ring(this.g, abs(off) < c.slop ? '#ffd84a' : '#d8331c', 4, 160, 150, 17);
        this.mid(c.next < 0 ? 'TWO KNOCKS, THEN THREE SLAPS' : `PRESS ${FM.KEY.reel} ON EACH SLAP`, 160, 209, '#ffef9a');
      }
    }

    // The 3D picture can be taken away for a moment, on a phone above all.
    outage() {
      const { width: W, height: H } = this.canvas;
      block(this.g, '#0c1638', 0, 0, W, H); this.big('停電', W / 2, H / 2 - 16, 48);
      this.mid('THE PICTURE WENT OUT.', W / 2, H / 2 + 20); this.mid('THE FISH IS WAITING FOR IT TOO.', W / 2, H / 2 + 34);
      this.mid('IF IT STAYS DARK, RELOAD THE PAGE', W / 2, H / 2 + 58, '#a8e4ff');
    }

    // The commemorative photograph, with the date burned into the corner. title: what it is, twice, where, and how wide at most.
    // lb: the same for the weight, and what stands under it. box: where the rows go, one after another.
    print(t, title, lb, rows, box, date, words) {
      const [jp, en, mid, wide] = title, [weight, x, y, max, under, low] = lb, [left, top, w, gap, pad, dark] = box;
      for (const q of [[0, 0, 320, 9], [0, 231, 320, 9], [0, 0, 9, 240], [311, 0, 9, 240]]) this.fill('#fff', ...q);
      this.big(jp, mid, 27, 24, { max: wide }); this.mid(en, mid, 43);
      this.big(`${weight} LB`, x, y, 30, { max }); this.mid(under, x, low);
      if (t > 1.2) this.fill(`rgba(8,14,40,${dark})`, left, top, w, rows.length * gap + pad);
      rows.forEach(([k, v, col], i) => { if (t > 1.2 + i * .25) { this.text(k, left + 4, top + pad + i * gap, col); this.right(v.toLocaleString('en-US'), left + w - 4, top + pad + i * gap, '#ffd84a'); } });
      this.text(date, 20, 203, '#ff8a2a', { edge: '#6a1c08' });
      this.fill('rgba(8,14,40,.78)', 9, 215, 302, 16); this.mid(words, 160, 220, '#ffef9a', BARE);
    }
    photo({ sp, kind, lb, metres, money, score, date }, t) {
      const rows = [['FISH', score.fish], ['GOOD MANNERS', score.bows], ['CLEAN THREE-COUNT', score.clean], ['PERFECT TIMING', score.just], ['LOOSE CHANGE', score.change], ['KONA RECORD!', score.record, '#ff9a7a'], ['FISH MARKET', money && `$${money.toFixed(2)}`]].filter(r => r[1]);
      this.print(t, [sp.jp, sp.name, 160, 210], [round(lb * clamp((t - .7) / .8)).toLocaleString('en-US'), 238, 140, 140, `${metres.toFixed(2)} METERS`, 159], rows, [168, 167, 139, 9, 3, .5], date, FM.CAUGHT[kind]);
    }

    results(run, best, t, next) {
      const g = this.g, r = FM.rankFor(run.points);
      block(g, 'rgba(10,16,48,.45)', 14, 14, 292, 206); frame(g, '#ffd84a', 1, 16.5, 16.5, 287, 201);
      this.mid('THE DAY\'S CATCH', 160, 23, '#fff', { s: 2 });
      const top = run.catches.slice().sort((a, b) => b.lb - a.lb).slice(0, 5);
      top.forEach((c, i) => { this.text(FM.SPECIES[c.kind].name, 26, 46 + i * 11); this.right(`${c.lb} LB`, 294, 46 + i * 11, '#ffd84a'); });
      if (!top.length) this.mid('NOTHING. IT WAS STILL A NICE DAY.', 160, 62);
      this.text('TOTAL', 26, 108); this.right(run.points.toLocaleString('en-US'), 294, 104, '#fff', { s: 2 });
      if (run.points >= best && run.points) this.right('NEW PERSONAL BEST', 294, 120, '#9be6ff');
      if (t > .8) { this.big(r.jp, 104, 151, 36, { max: 170 }); this.mid(r.en, 104, 176, '#ffd84a'); }
      if (t > 1.6) { // the stamp a Japanese teacher puts on good homework
        this.flower(248, 169, .88 * (t < 1.72 && !FM.calm ? 1 + (1.72 - t) * 6 : 1), r.stamp); this.mid(r.say, 248, 208, '#ffb3a0');
      }
      this.press(t, 2.4, 104, 200, '#fff', {}, next);
    }
  };
})(globalThis.FM ??= {});
