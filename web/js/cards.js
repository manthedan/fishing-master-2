/* cards.js: the flat screens, drawn over or instead of the 3D picture: start-up,
   logo, menus, day cards, bout cards, manga panels, the stamp card, the ranking
   sheet and the shop. All of it is more HUD. */
(FM => {
  'use strict';
  const { clamp, mix, calm, blink } = FM, H = FM.HUD.prototype, NAVY = '#12204a';
  const MINCHO = FM.MINCHO = '"Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", serif';
  FM.BRUSH = '"Yuji Boku", ' + MINCHO;

  // Heavy print lettering, squeezed to fit like the titles of a certain television series.
  H.mincho = function (str, x, y, px, { col = '#fff', align = 'center', max = 296, squeeze = 1, face = MINCHO, alpha = 1, edge } = {}) {
    const g = this.g; g.save(); g.globalAlpha = alpha; g.translate(x, y); g.font = `900 ${px}px ${face}`; g.textAlign = align; g.textBaseline = 'middle';
    g.scale(Math.min(squeeze, max / g.measureText(str).width), 1); if (edge) { g.lineJoin = 'round'; g.lineWidth = edge; g.strokeStyle = '#0c1638'; g.strokeText(str, 0, 0); } g.fillStyle = col; g.fillText(str, 0, 0); g.restore();
  };
  H.tall = function (str, x, y, px, { col = '#1a1512', face = FM.BRUSH, gap = 1.06 } = {}) { // one letter under another
    const g = this.g; g.font = `900 ${px}px ${face}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; [...str].forEach((c, i) => g.fillText(c, x, y + i * px * gap));
  };
  H.wrap = (str, n) => { const out = ['']; for (const w of String(str).split(' ')) { const k = out.length - 1; if ((out[k] + ' ' + w).trim().length > n) out.push(w); else out[k] = (out[k] + ' ' + w).trim(); } return out; };
  H.fill = function (col, x = 0, y = 0, w = 320, h = 240) { this.g.fillStyle = col; this.g.fillRect(x, y, w, h); };
  H.shape = function (pts, col) { const g = this.g; g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill(); };

  // ---------- Start-up ----------

  // The maker's mark: a flying fish crossing the sun.
  H.mark = function (x, y, s, k = 1) {
    const g = this.g; g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = '#d8331c'; g.beginPath(); g.arc(4, 0, 27 * clamp(k * 2), 0, 7); g.fill();
    g.beginPath(); g.rect(-60, -60, 130 * clamp(k * 1.6 - .5), 120); g.clip(); g.fillStyle = NAVY; g.strokeStyle = '#eaf4f1'; g.lineWidth = 4; g.lineJoin = 'round';
    for (const draw of ['stroke', 'fill']) {
      g.beginPath(); g.moveTo(-34, 14); g.bezierCurveTo(-14, -14, 22, -26, 50, -20); g.bezierCurveTo(28, 0, -4, 16, -26, 16); g.lineTo(-44, 30); g.lineTo(-38, 14); g.lineTo(-54, 2); g.closePath(); g[draw]();
      g.beginPath(); g.moveTo(12, -12); g.bezierCurveTo(4, -34, -14, -44, -30, -46); g.bezierCurveTo(-20, -30, -14, -16, -8, -2); g.closePath(); g[draw]();
    }
    g.restore();
  };
  H.boot = function (t) {
    if (t < 1.8) {
      this.fill('#eaf4f1'); this.mark(160, 98, 1.25, calm ? 1 : t / .8);
      if (t > .6) this.text('SEA COMPUTER ENTERTAINMENT', 160, 166, { align: 'center', col: NAVY, edge: null });
    } else {
      this.fill('#000'); this.mark(160, 84, .62);
      this.text('LICENSED BY THE SEA.', 160, 122, { align: 'center', edge: null }); this.text('THE SEA ACCEPTS NO RESPONSIBILITY.', 160, 135, { align: 'center', edge: null });
      this.text('MEMORY CARD  1 BLOCK. IT IS ALL HE NEEDS.', 160, 214, { align: 'center', col: '#8b97c0', edge: null });
    }
  };

  // ---------- Title ----------

  const STROKES = [[[604, 54], [732, 26], [728, 50], [610, 78]], [[566, 188], [702, 160], [694, 186], [570, 214]], [[640, 58], [670, 52], [632, 192], [600, 198]], [[694, 48], [722, 42], [682, 180], [652, 186]]];
  H.logo = function (x, y, k) { // the same drawing as on the case
    const g = this.g, word = (a, b, x, y, w, pa, pb) => {
      const f = px => `900 ${px}px Cinzel, "Friz Quadrata", Palatino, serif`; g.font = f(pa); const wa = g.measureText(a).width; g.font = f(pb); const q = w / (wa + g.measureText(b).width);
      g.save(); g.translate(x, y); g.scale(q, 1); g.lineJoin = 'round'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      const metal = g.createLinearGradient(0, -pa * .72, 0, 0); [[0, '#fbfcfe'], [.42, '#b9c0cd'], [.52, '#7d8698'], [.8, '#c3cad6'], [1, '#eef1f6']].forEach(c => metal.addColorStop(...c));
      for (const [px, s, at] of [[pa, a, 0], [pb, b, wa]]) { g.font = f(px); g.strokeStyle = '#141a28'; g.lineWidth = 16; g.strokeText(s, at + 3, 4); }
      for (const [px, s, at] of [[pa, a, 0], [pb, b, wa]]) { g.font = f(px); g.fillStyle = metal; g.fillText(s, at, 0); }
      g.restore();
    };
    g.save(); g.translate(x, y); g.scale(k, k); g.translate(-470, -110);
    g.save(); g.transform(1, 0, -.2126, 1, 0, 0); word('F', 'ISHING', 226, 107, 396, 96, 80); word('M', 'ASTER', 259, 173, 378, 90, 76); g.restore();
    for (const p of STROKES) this.shape(p, '#dc3a1f');
    g.font = 'italic 700 23px Jost, Futura, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineWidth = 6; g.strokeStyle = '#16306f'; g.strokeText('THE BIG GAME', 284, 210); g.fillStyle = '#fff'; g.fillText('THE BIG GAME', 284, 210); g.restore();
  };
  H.menu = function (rows, cur, x, y, gap, w = 150) {
    rows.forEach((r, i) => { const on = i === cur, Y = y + i * gap; if (on) { this.fill('rgba(12,22,56,.78)', x - 14, Y - 4, w, 15); this.text('→', x - 10, Y, { col: '#ff8a5a', edge: null }); } this.text(r, x, Y, { col: on ? '#ffd84a' : '#fff' }); });
  };

  // ---------- Film and day cards ----------

  H.subtitle = function (jp, en, t, len) { // cinema bars, then the words
    this.fill('#000', 0, 0, 320, 22); this.fill('#000', 0, 218, 320, 22);
    if (!jp) return; const a = calm ? 1 : clamp((t - .35) * 4) * clamp((len - t) * 5);
    const px = Math.min(30, 296 / jp.length); if (a > .05) { this.mincho(jp, 161.5, 173.5, px, { col: '#000', alpha: a * .8 }); this.mincho(jp, 160, 172, px, { alpha: a }); }
    if (t > .75 && a > .5) this.text(en, 160, 197, { align: 'center' });
  };
  H.dayCard = function (c, t) {
    this.fill('#000'); this.mincho(c.no, 18, 42, 44, { align: 'left', squeeze: .74 }); this.mincho('「' + c.jp + '」', 306, 116, 54, { align: 'right', squeeze: .62, max: 288 });
    if (t > .7) { this.text(c.en[0], 304, 182, { align: 'right', edge: null }); this.text(c.en[1], 304, 196, { align: 'right', edge: null }); }
  };

  // ---------- The bout card ----------

  H.versus = function (kind, lb, t) { const sp = FM.SPECIES[kind]; this.bout(['名人', 'THE MASTER', ...FM.PROFILE.master, 'ONE MAN'], [sp.jp, sp.title || sp.name, ...FM.PROFILE[kind], `ABOUT ${(Math.round(lb / 10) * 10).toLocaleString('en-US')} LB`], t); };
  H.bout = function (a, b, t) { // each: his name twice, blood type, likes, dislikes, weight
    const wide = q => Math.max(...q.slice(2).map(s => s.length)) * 6, dx = clamp((wide(a) - wide(b)) / 2, -6, 6), off = calm ? 0 : (1 - clamp(t / .2)) * 160, pop = calm || t > .5 ? 1 : 1 + clamp((.5 - t) * 5) * 1.6;
    this.big(a[0], 58 - off, 22, 28, { max: 116 }); this.text(a[1], 58 - off, 39, { align: 'center' });
    this.big(b[0], 246 + off, 22, 24, { max: 142, fill: ['#f2fbff', '#8fd3ff', '#2a6fe0'] }); this.text(b[1], 246 + off, 39, { align: 'center' });
    if (t > .28) this.big('VS', 156, 138, 40 * pop);
    this.fill('rgba(10,14,40,.80)', 0, 168, 320, 60);
    ['BLOOD TYPE', 'LIKES', 'DISLIKES', 'WEIGHT'].forEach((k, i) => {
      if (t < .5 + i * .18 && !calm) return; const y = 174 + i * 13; this.text(k, 160 + dx, y, { align: 'center', col: '#ffd84a', edge: null }); this.text(a[2 + i], 122 + dx, y, { align: 'right', edge: null }); this.text(b[2 + i], 198 + dx, y, { edge: null }); // the longer side gets the room
    });
  };

  // ---------- Manga panels ----------

  // Two slanted panels of tone and speed lines leave a strip for the eyes.
  H.panels = function (t) {
    const g = this.g, seed = calm ? 0 : t * 24 | 0;
    for (const s of [0, 1]) {
      const edge = s ? [[0, 196], [320, 176], [320, 240], [0, 240]] : [[0, 0], [320, 0], [320, 46], [0, 66]];
      g.save(); g.beginPath(); edge.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.clip(); this.fill('#fff');
      g.fillStyle = '#9aa0ac'; for (let y = s ? 172 : 0; y < (s ? 240 : 70); y += 5) for (let x = y / 5 % 2 * 2.5; x < 320; x += 5) if ((s ? 240 - y : y) < 26) g.fillRect(x, y, 2, 2);
      g.fillStyle = '#0a0a10'; for (let i = 0; i < 46; i++) { const a = i * 7.1 + seed * 1.7, x = (a * 53) % 340 - 10, w = 1 + (i * 13 + seed) % 5, y0 = s ? 240 : 0, y1 = s ? 240 - 26 - (i * 29 + seed * 7) % 34 : 22 + (i * 29 + seed * 7) % 38; g.beginPath(); g.moveTo(x - w, y0); g.lineTo(x + w, y0); g.lineTo(160 + (x - 160) * .82, y1); g.fill(); }
      g.restore(); g.strokeStyle = '#0a0a10'; g.lineWidth = 4; g.beginPath(); g.moveTo(-4, s ? 196 : 66); g.lineTo(324, s ? 176 : 46); g.stroke();
    }
  };
  // The fish, for his part, has no eyelids and no expression.
  H.fishEye = function (t) {
    const g = this.g, back = g.createLinearGradient(0, 0, 0, 240); back.addColorStop(0, '#1b3f96'); back.addColorStop(.55, '#6d93d8'); back.addColorStop(1, '#dfe9f6'); this.fill(back);
    g.strokeStyle = 'rgba(10,20,60,.35)'; g.lineWidth = 2; for (let j = 0; j < 9; j++) for (let i = -1; i < 12; i++) { g.beginPath(); g.arc(i * 30 + j % 2 * 15, 40 + j * 20, 15, .2, Math.PI - .2); g.stroke(); }
    for (const [r, c] of [[50, '#0a1230'], [46, '#f2e6a0'], [43, '#fffdf0'], [25, '#0a0a14']]) { g.fillStyle = c; g.beginPath(); g.arc(160, 120, r, 0, 7); g.fill(); }
    this.fill('#fff', 146, 104, 9, 9); this.panels(t); this.text('......', 236, 100, { s: 2, col: '#0a1230', edge: '#fff' });
  };

  // ---------- Morning exercises ----------

  const WAY = { up: [0, '#ff6a4a'], right: [1, '#5fe07a'], down: [2, '#6fb4ff'], left: [3, '#ffd84a'] };
  H.arrow = function (way, x, y, s, dim) {
    const g = this.g, [n, col] = WAY[way]; g.save(); g.translate(x, y); g.rotate(n * Math.PI / 2); g.scale(s, s); if (dim) g.globalAlpha = .35;
    const pts = [[0, -10], [10, 1], [4, 1], [4, 9], [-4, 9], [-4, 1], [-10, 1]]; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#0c1638'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.stroke(); g.fillStyle = col; g.fill(); g.restore();
  };
  H.lane = function (ex) {
    const g = this.g, X = 66, Y = 206, near = Math.abs(ex.t - ex.when(ex.k)) < ex.slop;
    this.fill('rgba(12,22,56,.78)', 0, Y - 17, 320, 34); g.lineWidth = 3; g.strokeStyle = near ? '#ffd84a' : '#fff'; g.strokeRect(X - 14, Y - 14, 28, 28);
    ex.moves.forEach((m, k) => { const x = X + (ex.when(k) - ex.t) * 92; if (x > 24 && x < 335 && ex.marks[k] !== true) this.arrow(m, x, Y, 1, ex.marks[k] === false); });
    this.text(`${ex.hits}`, 14, Y - 5, { s: 2, col: '#ffd84a' }); if (ex.t < ex.lead) this.text(`PRESS ${FM.KEY.reel} TO SLEEP IN`, 312, 8, { align: 'right', col: '#cfe0ff' });
    if (ex.k < 2) this.text('PRESS EACH ARROW AS IT REACHES THE BOX', 160, 177, { align: 'center', col: '#ffef9a' });
  };
  H.flower = function (x, y, s, words) { // the stamp a Japanese teacher puts on good homework
    const g = this.g; g.save(); g.translate(x, y); g.rotate(-.16); g.scale(s, s); g.fillStyle = '#e8402a';
    for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.2566); g.beginPath(); g.ellipse(-8, -24, 14, 18, .35, 0, 7); g.ellipse(8, -24, 14, 18, -.35, 0, 7); g.fill(); g.restore(); }
    g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = Math.ceil(words.length / 2), w = words.length > 6 ? [words.slice(0, n), words.slice(n)] : [words]; g.font = `${w[0].length > 5 ? 11 : 12}px ${FM.JPFONT}`; w.forEach((q, i) => g.fillText(q, 0, (i - (w.length - 1) / 2) * 14)); g.restore();
  };
  H.stampCard = function (cup, t) {
    const g = this.g; g.save(); g.translate(160, 86); g.rotate(-.02); this.fill('rgba(8,14,40,.35)', -116, -58, 238, 126); this.fill('#fffaf0', -120, -62, 238, 126); g.strokeStyle = '#2f8a4c'; g.lineWidth = 2; g.strokeRect(-116, -58, 230, 118);
    g.fillStyle = '#2f8a4c'; g.font = `15px ${FM.JPFONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ラジオ体操 出席カード', 0, -43);
    FM.DAYS.forEach((d, i) => { const x = (i - 1) * 74; g.lineWidth = 1.5; g.strokeStyle = '#2f8a4c'; g.strokeRect(x - 34, -28, 68, 76); g.fillStyle = '#2f8a4c'; g.font = `13px ${FM.JPFONT}`; g.fillText(d.jp, x - 24, -18); });
    FM.DAYS.forEach((d, i) => { const n = cup.stamps[i], x = (i - 1) * 74 + 3; if (n === undefined) return; const k = i === cup.day && !calm ? 1 + clamp((.14 - t) * 6) : 1; if (n >= 7) this.flower(x, 15, .56 * k, 'よくできました'); else { g.fillStyle = '#8b93a8'; g.font = `11px ${FM.JPFONT}`; g.fillText('ざんねん', x, 14); } });
    g.restore();
  };

  // ---------- The ranking sheet, as hung outside a sumo hall ----------

  H.banzuke = function (rows, shown, extras) {
    const g = this.g, ink = '#1a1512'; this.fill('rgba(8,12,30,.45)', 0, 0, 320, 240); this.fill('#f5ecd4', 14, 8, 292, 190); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(18.5, 12.5, 283, 181); g.lineWidth = 1; g.strokeRect(22.5, 16.5, 275, 173);
    this.fill(ink, 60, 17, 1, 172); this.tall('蒙御免', 41, 44, 27); this.text('BY', 41, 132, { align: 'center', col: ink, edge: null }); this.text('KIND', 41, 142, { align: 'center', col: ink, edge: null }); this.text('LEAVE', 41, 152, { align: 'center', col: ink, edge: null });
    let y = 18;
    rows.forEach((r, i) => { // the higher the rank, the bigger the writing
      const h = [40, 32, 28, 26, 23, 22][i], c = r.me ? '#c3261c' : ink; if (rows.length - i <= shown) {
        if (r.me) this.fill('#f3d9b8', 61, y, 236, h); this.mincho(r.rank, 92, y + h / 2, [25, 21, 19, 17, 15, 15][i], { col: c, face: FM.BRUSH });
        this.text(r.name, 122, y + h / 2 - (i ? 3 : 7), { col: c, edge: null }); if (!i && r.me) this.text('STILL SEATED', 122, y + h / 2 + 5, { col: '#7a6a50', edge: null });
        this.text(r.points.toLocaleString('en-US'), 291, y + h / 2 - (i ? 3 : 7), { align: 'right', col: c, edge: null, s: i ? 1 : 2 });
      }
      y += h; if (i < rows.length - 1) this.fill('rgba(26,21,18,.35)', 61, y, 236, 1);
    });
    if (extras && shown === rows.length) this.text(extras, 160, 202, { align: 'center', col: '#ffef9a' });
  };

  // ---------- Talking, and the shop ----------

  H.speech = function (who, str, t) {
    const g = this.g, lines = this.wrap(str, 48); let left = calm ? 999 : Math.floor(t * 46);
    this.fill('rgba(10,16,48,.88)', 8, 180, 304, 54); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(9.5, 181.5, 301, 51); if (who) { this.fill('#d8331c', 16, 174, who.length * 6 + 9, 13); this.text(who, 21, 177, { edge: null }); }
    lines.forEach((l, i) => { if (left > 0) this.text(l.slice(0, left), 18, 193 + i * 13, { edge: null }); left -= l.length; });
    if (left > 14 && blink(t, 2)) this.shape([[298, 222], [306, 222], [302, 228]], '#ffd84a'); return left > 0;
  };
  H.shop = function (cup, cur, rows) {
    const g = this.g; this.fill('rgba(10,16,48,.80)', 150, 8, 164, 162); this.fill('#d8331c', 150, 8, 164, 17); g.fillStyle = '#fff'; g.font = `12px ${FM.JPFONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('モミ商店', 156, 17);
    this.text(`$${cup.money.toFixed(2)}`, 308, 13, { align: 'right', col: '#ffef9a', edge: null });
    rows.forEach((r, i) => { const y = 32 + i * 15, on = i === cur, have = r.id && cup.has(r.id); if (on) this.fill('#24398c', 152, y - 4, 160, 14); this.text(r.name, 166, y, { col: have ? '#7f8bb0' : on ? '#ffd84a' : '#fff', edge: null }); if (on) this.text('→', 156, y, { col: '#ff8a5a', edge: null }); if (r.price) this.text(have ? 'YOURS' : `$${r.price.toFixed(2)}`, 308, y, { align: 'right', col: have ? '#7f8bb0' : r.price > cup.money ? '#ff9a7a' : '#cfe6ff', edge: null }); });
  };

  // ---------- Credits, rolling ----------

  H.credits = function (rows, t) {
    let y = 236 - t * 21; const from = y;
    for (const [a, b] of rows) { if (y > -20 && y < 236) { if (a) this.text(a, 160, y, { align: 'center', col: '#ffd84a' }); this.text(b, 160, y + (a ? 11 : 4), { align: 'center' }); } y += 32; }
    return y - from; // how tall it all is
  };
})(globalThis.FM ??= {});
