/* gyotaku.js: fish prints. Ink on the fish, paper on the ink, and the eye painted
   in by hand, which is how Japanese anglers kept records before cameras. The
   shapes come from the models, so the print is of the fish that was caught. */
(FM => {
  'use strict';
  const { clamp } = FM, W = 640, H = 440, INK = '#17120f', RED = '#c3261c', PAPER = '#f3ead6', $ = id => document.getElementById(id);
  const DIGIT = '〇一二三四五六七八九';
  const kan = FM.kan = n => { let s = ''; for (const [q, c] of [[1000, '千'], [100, '百'], [10, '十']]) { const k = Math.floor(n / q); if (k) s += (k > 1 ? DIGIT[k] : '') + c; n %= q; } return s + (n || !s ? DIGIT[n] : ''); };
  // Where the eye goes, and how big: along the fish, up from the middle, radius.
  const EYE = { marlin: [.30, .014, .012], mahi: [.41, .03, .014], ono: [.37, .008, .010], ahi: [.40, .022, .016], ulua: [.385, .045, .019], mola: [.36, .05, .02] };

  function inkFish(g, model, r) {
    const { body, fins, side } = FM.FISH_SHAPE[model], S = model === 'mola' ? 268 : 400, cx = model === 'mola' ? 262 : 288, cy = model === 'mola' ? 222 : 236, X = z => cx - z * S, Y = y => cy - y * S; // his head to the left
    const gap = (a, w = 1) => { g.globalCompositeOperation = 'destination-out'; g.strokeStyle = g.fillStyle = `rgba(0,0,0,${a})`; g.lineWidth = w; }, ink = a => { g.globalCompositeOperation = 'source-over'; g.fillStyle = g.strokeStyle = `rgba(23,18,15,${a})`; };
    const rays = (a, b, n) => { for (let i = 0; i <= n; i++) { const q = i / n; g.beginPath(); g.moveTo(a[0][0] + (b[0][0] - a[0][0]) * q, a[0][1] + (b[0][1] - a[0][1]) * q); g.lineTo(a[1][0] + (b[1][0] - a[1][0]) * q, a[1][1] + (b[1][1] - a[1][1]) * q); g.stroke(); } };
    for (const f of fins) {
      ink(.86); g.beginPath(); f.forEach(([a, b], i) => i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))); f.slice().reverse().forEach(([, , c, d]) => g.lineTo(X(c), Y(d))); g.fill();
      gap(.55, 1.3); for (let i = 0; i < f.length - 1; i++) { const p = q => [[X(q[0]), Y(q[1])], [X(q[2]), Y(q[3])]], a = p(f[i]), b = p(f[i + 1]); rays(a, b, Math.max(2, Math.round(Math.hypot(b[1][0] - a[1][0], b[1][1] - a[1][1]) / 8))); }
    }
    const back = body.map(([z, , , y]) => [X(z), Y(y)]).reverse(), belly = body.map(([z, , y]) => [X(z), Y(-y)]);
    const outline = () => { g.beginPath(); g.moveTo(...back[0]); for (const line of [back, belly]) { for (let i = 1; i < line.length - 1; i++) g.quadraticCurveTo(...line[i], (line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2); g.lineTo(...line[line.length - 1]); } g.closePath(); };
    const tone = g.createLinearGradient(0, back.reduce((a, p) => Math.min(a, p[1]), H), 0, belly.reduce((a, p) => Math.max(a, p[1]), 0)); [[0, .98], [.35, .9], [.7, .7], [1, .86]].forEach(([q, a]) => tone.addColorStop(q, `rgba(23,18,15,${a})`));
    gap(1, 3); outline(); g.stroke(); g.globalCompositeOperation = 'source-over'; g.fillStyle = tone; outline(); g.fill();
    g.save(); outline(); g.clip(); // the scales leave little arches of bare paper
    const [ez, ey, er] = EYE[model], gill = X(ez - (model === 'mola' ? .16 : .105)), step = model === 'mola' ? 15 : 8.5; gap(model === 'mola' ? .2 : .42, 1.1);
    for (let j = 0, y = cy - S * .37; y < cy + S * .37; y += step * .62, j++) for (let x = gill + 6 + j % 2 * step / 2; x < X(-.42); x += step) { g.beginPath(); g.arc(x, y, step * .52, Math.PI * .5, Math.PI * 1.5); g.stroke(); }
    gap(.85, 2.6); g.beginPath(); g.ellipse(gill - S * .035, cy, S * .035, S * .125, 0, -1.25, 1.25); g.stroke(); gap(.5, 1.6); g.beginPath(); g.moveTo(gill + 4, cy - S * .02); g.quadraticCurveTo(cx, cy - S * .035, X(-.4), cy); g.stroke(); g.restore();
    const fin = side.map(([, y, z]) => [X(z), Y(y)]), path = () => { g.beginPath(); fin.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
    gap(1, 5); path(); g.stroke(); ink(.95); path(); g.fill(); gap(.6, 1.2); rays([fin[0], fin[2]], [fin[1], fin[2]], 4);
    blot(g, r, 1500);
    for (const [k, c] of [[1.9, PAPER], [1.45, INK], [1.1, '#fffaf0'], [.62, INK]]) { g.globalCompositeOperation = 'source-over'; g.fillStyle = c; g.beginPath(); g.arc(X(ez), Y(ey), er * S * k, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X(ez) - er * S * .2, Y(ey) - er * S * .25, er * S * .2, 0, 7); g.fill();
  }
  function inkMachine(g, r) { // it was very patient about it
    const x = 176, y = 34, w = 204, h = 372, ink = a => { g.fillStyle = `rgba(23,18,15,${a})`; }; ink(.93); g.fillRect(x, y, w, h);
    const bare = (a, b, c, d) => g.clearRect(x + a, y + b, c, d); bare(8, 44, w - 16, 3); bare(12, 54, 3, 166); bare(w - 15, 54, 3, 166); bare(12, 217, w - 24, 3);
    for (let row = 0; row < 2; row++) { for (let i = 0; i < 6; i++) { const a = 22 + i * 27, b = 62 + row * 80; bare(a, b, 23, 46); ink(.85); g.beginPath(); g.ellipse(x + a + 11.5, y + b + 6, 8, 3, 0, 0, 7); g.fill(); g.fillRect(x + a + 3.5, y + b + 9, 16, 30); g.clearRect(x + a + 6, y + b + 14, 3, 20); bare(a + 3, b + 50, 17, 6); } bare(20, 122 + row * 80, w - 40, 2); }
    bare(12, 232, w - 24, 2); bare(142, 240, 40, 34); ink(.95); g.fillRect(x + 159, y + 246, 6, 18); bare(24, 244, 78, 3); bare(24, 252, 60, 3); bare(24, 260, 70, 3); bare(28, 292, w - 56, 2); bare(28, 350, w - 56, 2); bare(28, 292, 2, 60); bare(w - 30, 292, 2, 60); for (let i = 0; i < 6; i++) bare(38, 302 + i * 8, w - 76, 1.4);
    blot(g, r, 2100);
    g.fillStyle = PAPER; g.fillRect(x + 12, y + 9, w - 24, 28); g.fillStyle = INK; g.font = `900 21px ${FM.BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('現・役', x + w / 2, y + 24);
  }
  function blot(g, r, n) { // where the ink was thin, or the fish was wet
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < n; i++) { const x = 60 + r() * 480, y = 20 + r() * 400, s = .5 + r() ** 3 * 3.4; g.fillStyle = `rgba(0,0,0,${.12 + r() * .5})`; g.beginPath(); g.ellipse(x, y, s * (1 + r() * 2), s * .7, r() * .5 - .25, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }
  function seal(g, x, y, s, words, r) { // vermilion, a little uneven
    g.save(); g.translate(x, y); g.rotate((r() - .5) * .08); g.fillStyle = RED; g.fillRect(-s / 2, -s / 2, s, s); g.fillStyle = PAPER; g.font = `900 ${s * .42}px ${FM.BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [...words].forEach((c, i) => g.fillText(c, s * (i < 2 ? .23 : -.23), s * (i % 2 ? .23 : -.22))); for (let i = 0; i < 26; i++) { g.globalAlpha = .5; g.fillRect((r() - .5) * s, (r() - .5) * s, 1.4, 1.4); } g.restore();
  }
  function paw(g, x, y) { // the referee signs with a flipper
    g.save(); g.translate(x, y); g.rotate(-.5); g.fillStyle = RED; g.globalAlpha = .88; g.beginPath(); g.moveTo(-13, 9); g.bezierCurveTo(-13, -9, 2, -18, 21, -14); g.bezierCurveTo(12, -4, 4, 9, -5, 13); g.closePath(); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 1.4; for (const [a, b, c, d] of [[-10, 5, 4, -8], [-5, 9, 10, -8], [-9, -2, 0, 6], [-2, -8, 6, 1]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.restore();
  }
  const down = (g, str, x, y, px, col = INK) => { g.fillStyle = col; g.font = `900 ${px}px ${FM.BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const c of str) { if (c !== ' ') g.fillText(c, x, y); y += c === ' ' ? px * .5 : px * 1.05; } };

  FM.gyotaku = (kind, lb, date = FM.DAY_OFF.kanji, scale = 1) => {
    const sp = FM.SPECIES[kind], r = FM.rng(lb * 7 + 3), c = FM.canvas(W * scale, H * scale), g = c.getContext('2d'), layer = FM.canvas(W * scale, H * scale), l = layer.getContext('2d'), m = FM.fishLength(kind, lb); g.scale(scale, scale); l.scale(scale, scale);
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) { g.strokeStyle = `rgba(${r() < .5 ? '122,92,52' : '255,255,250'},${.07 + r() * .16})`; g.lineWidth = .6 + r() * .8; const x = r() * W, y = r() * H, a = r() * 6.3, n = 8 + r() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * n * .5 + r() * 8, y + Math.sin(a) * n * .5 + r() * 8, x + Math.cos(a) * n, y + Math.sin(a) * n); g.stroke(); }
    kind === 'vend' ? inkMachine(l, r) : inkFish(l, sp.model, r); g.drawImage(layer, 0, 0, W, H);
    down(g, sp.jp, 592, 52, sp.jp.length > 6 ? 38 : 42); down(g, `重量 ${kan(lb)}封度`, 546, 44, 21); down(g, `全長 ${kan(Math.floor(m))}米${[...m.toFixed(2).slice(-2)].map(d => DIGIT[d]).join('')}`, 517, 44, 21); down(g, '釣人 名人', 546, 306, 21); down(g, '立会人 海亀', 517, 284, 21); down(g, date, 32, 40, 19); down(g, 'ハワイ島コナ沖', 60, 40, 17);
    seal(g, 594, 392, 46, '名人之印', r); paw(g, 40, 392); return c;
  };

  // ---------- The album, on the sheet beside the case ----------

  let shown = '', open = null;
  FM.showPrints = (fish, when = {}) => {
    const kinds = Object.keys(FM.SPECIES).filter(k => fish[k]), key = kinds.map(k => k + fish[k]).join(); $('album').hidden = !kinds.length; if (key === shown) return; shown = key;
    const draw = () => { const list = $('prints'); list.textContent = ''; for (const k of kinds) { const li = document.createElement('li'), b = document.createElement('button'), c = FM.canvas(160, 110); c.getContext('2d').drawImage(FM.gyotaku(k, fish[k], when[k]), 0, 0, 160, 110); b.type = 'button'; b.setAttribute('aria-label', `${FM.NAMES[k]}, ${fish[k]} lb. Open the print`); b.append(c); b.onclick = () => show(k, fish[k], when[k]); li.append(b); list.append(li); } };
    draw(); document.fonts?.load?.(`900 30px ${FM.BRUSH}`, FM.LETTERS.brush).then(f => { if (f.length && key === shown) draw(); }, () => 0); // again, once the brush has arrived
  };
  function show(kind, lb, date) {
    open = { kind, lb, canvas: FM.gyotaku(kind, lb, date, 2) }; $('saved').textContent = ''; const d = $('print'), box = $('sheet'), sp = FM.SPECIES[kind]; box.textContent = ''; open.canvas.setAttribute('role', 'img'); open.canvas.setAttribute('aria-label', `An ink print of ${FM.NAMES[kind]}, ${lb} pounds, with the date, the place and two red seals`); box.append(open.canvas);
    $('about').textContent = `${FM.NAMES[kind]}, ${lb.toLocaleString('en-US')} lb, ${FM.fishLength(kind, lb).toFixed(2)} m. ${sp.boss || kind === 'marlin' ? 'He held still for the print, then swam home.' : kind === 'vend' ? 'It is still in working order.' : kind === 'mola' ? 'He has not noticed the ink.' : 'Washed, then eaten.'}`; d.showModal();
  }
  FM.savePrint = async () => {
    const mine = open, { canvas, kind, lb } = mine, filename = `gyotaku-${kind}-${lb}lb.png`, note = words => { if (open === mine) $('saved').textContent = words; }; note(''); // by the time it is saved, he may be looking at another one
    const data = await new Promise(done => canvas.toBlob(done, 'image/png'));
    try {
      const inside = window.claude?.use ? await window.claude.use('downloads') : null; // on claude.ai the person is asked first
      if (inside) { await inside.save({ filename, data }); note('Saved.'); } else if (window.claude?.use) note('This copy of the page cannot save files. Press and hold the picture instead.');
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); }
    } catch (e) { note('Not saved.'); }
  };
})(globalThis.FM ??= {});
