/* art.js: every texture in the game, painted in code when it is first wanted.
   All sizes are powers of two because the renderer repeats them. */
(FM => {
  'use strict';
  const { PI, sin, cos, abs, floor, round, hypot, sqrt, exp, imul, trunc } = Math;
  const { clamp, mix } = FM;

  // Seeded random numbers, so the clouds and freckles are the same every time.
  FM.rng = seed => () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = imul(seed ^ seed >>> 15, 1 | seed);
    t = t + imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };

  const bell = (x, w) => exp(-(x * x) / (w * w));
  const near = (dx, dy, r) => dx * dx + dy * dy < r * r;
  // Kept in the computer's own memory. The graphics card is slow to start, and slow at a thousand little dots.
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; };

  // Paint a canvas one pixel at a time. fn(u, v, x, y) returns [r, g, b, a] from 0 to 1.
  const paint = (w, h, fn) => board(w, h, g => {
    const image = g.createImageData(w, h), d = image.data; // which rounds, and stops at 0 and 255, by itself
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) {
      const p = fn((x + .5) / w, (y + .5) / h, x, y);
      d[k] = p[0] * 255; d[k + 1] = p[1] * 255; d[k + 2] = p[2] * 255; d[k + 3] = p.length > 3 ? p[3] * 255 : 255;
    }
    g.putImageData(image, 0, 0);
  });

  // ---------- The brush: a few strokes, the colour first ----------

  const stroked = (g, col, wide) => { g.strokeStyle = col; g.lineWidth = wide; };
  const path = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); };
  const block = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, frame = (g, col, wide, x, y, w, h) => { stroked(g, col, wide); g.strokeRect(x, y, w, h); };
  const disc = (g, col, x, y, r, from = 0, to = 7) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, from, to); g.fill(); }, ring = (g, col, wide, x, y, r, from = 0, to = 7) => { stroked(g, col, wide); g.beginPath(); g.arc(x, y, r, from, to); g.stroke(); };
  const oval = (g, col, x, y, a, b, turn = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 7); g.fill(); };
  const shape = (g, col, ...pts) => { g.fillStyle = col; path(g, pts); g.fill(); }, stroke = (g, col, wide, ...pts) => { stroked(g, col, wide); path(g, pts); g.stroke(); };
  const word = (g, str, x, y, font, col, max) => { g.font = font; g.fillStyle = col; g.fillText(str, x, y, max); };
  const tall = (g, str, x, y, px, col, gap = 1.05) => { for (const c of str) { if (c !== ' ') word(g, c, x, y, `900 ${px}px ${FM.BRUSH}`, col); y += px * (c === ' ' ? .5 : gap); } }; // one letter under another
  const within = (g, x, y, turn, fn, size = 1) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size); fn(); g.restore(); };
  // A new canvas, and what is on it. Words are written round their middle.
  const board = (w, h, fn) => { const c = canvas(w, h), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; fn(g); return c; };
  // Something soft and round, a colour that changes on its way down, and the waves that every cloth in Japan has somewhere.
  const puff = (g, x, y, r, up, from, to) => { const o = g.createRadialGradient(x, y - up, 0, x, y, r); o.addColorStop(0, from); o.addColorStop(1, to); block(g, o, x - r, y - r, r * 2, r * 2); };
  const shade = (g, h, top, at, mid, foot) => { const o = g.createLinearGradient(0, 0, 0, h); o.addColorStop(0, top); o.addColorStop(at, mid); o.addColorStop(1, foot); return o; };
  const waves = (n, rows, w, y, h, fn) => { for (let j = 0; j < rows; j++) for (let i = -1; i < n; i++) fn(i * w + j % 2 * (w >> 1), y + j * h); };

  // Smooth noise that tiles every `n` cells, a power of two. Called for every dot, so it makes nothing.
  const part = u => { u += 1 - trunc(u); return u - floor(u); };
  function noise(n, seed) {
    const g = Float64Array.from({ length: n * n }, FM.rng(seed));
    return (u, v) => {
      const x = part(u) * n, y = part(v) * n, i = floor(x), j = floor(y), p = x - i, q = y - j, fx = p * p * (3 - 2 * p);
      const a = j * n, b = (j + 1) % n * n, k = (i + 1) % n;
      return mix(mix(g[a + i], g[a + k], fx), mix(g[b + i], g[b + k], fx), q * q * (3 - 2 * q));
    };
  }

  const SKIN = [.80, .50, .345];
  FM.SKIN = SKIN;
  const tone = (s, warm = 0) => [SKIN[0] * s + warm * .05, SKIN[1] * s, SKIN[2] * s - warm * .03];

  // ---------- The Master ----------

  function skinTex() {
    const n = noise(8, 3);
    return paint(32, 32, (u, v) => tone(.94 + .12 * n(u, v)));
  }

  // The torso wraps round: the front is u = .5 and the spine is the seam. v follows height.
  function torsoTex() {
    const n = noise(16, 5);
    return paint(128, 128, (u, v) => {
      const Y = (1 - v) * .62, f = (u - .5) / .25, a = abs(f);
      let s = 1.0 + .07 * (n(u, v) - .5);
      if (a < 1.05) {
        const edge = .338 + .05 * (a - .5) ** 2 * 4;
        if (a > .05 && a < .98) {
          s -= .42 * bell(Y - edge + .004, .011);
          s += .13 * bell(Y - edge - .05, .035) * (1 - a * .4);
        }
        if (Y > .33 && Y < .48) s -= .3 * bell(f, .055);
        if (Y > .05 && Y < .335) {
          s -= .26 * bell(f, .045);
          if (a < .42) for (const c of [.135, .195, .258]) s -= .24 * bell(Y - c - a * .02, .007);
          s -= .24 * bell(a - .46, .05) * bell(Y - .2, .12);
          for (const c of [.24, .275, .31]) if (a > .55) s -= .16 * bell(Y - c - (a - .55) * .08, .008);
        }
        s -= .22 * bell(Y - .5 - a * .012, .009) * (a > .08 ? 1 : 0);
        if (near((a - .56) * .16, Y - .372, .012)) return [.55, .3, .22];
        if (near(f * .16, Y - .115, .008)) return [.45, .24, .17];
      }
      const b = abs(u < .5 ? u : u - 1) / .25;
      if (b < 1) {
        if (Y > .03 && Y < .53) s -= .34 * bell(b, .05);
        s += .1 * bell(b - .22, .1) * bell(Y - .17, .14);
        s -= .26 * bell(hypot((b - .62) * .8, (Y - .41) * 3.4) - .3, .05) * (Y < .46 ? 1 : .2);
        s -= .16 * bell(Y - .27 - b * .1, .012);
      }
      return tone(s, bell(Y - .5, .06));
    });
  }

  // The head wraps the same way. Heights come from the head model (chin 0, crown .235 m).
  // look: 'shut' for a blink, 'fierce' when the eyebrows have moved.
  function faceTex(look) {
    const n = noise(32, 9);
    const c = paint(256, 128, (u, v) => {
      const y = (1 - v) * .235, a = abs(u - .5);
      let s = .98 + .07 * (n(u, v) - .5);
      s -= .3 * bell(a - .062, .035) * bell(y - .13, .012);            // eye sockets
      s -= .2 * bell(a - .115, .03) * bell(y - .07, .022);             // under the cheekbones
      s += .1 * bell(a - .095, .03) * bell(y - .1, .012);              // cheekbones
      s -= .28 * bell(a - .034, .012) * bell(y - .083, .012);          // either side of the nose
      s -= .3 * bell(y - .038, .006) * bell(a, .035);                  // under the lip
      const p = tone(s);
      if (y < .066 && a < .2) { const k = .13 * (1 - y / .066); p[0] -= k; p[1] -= k * .7; p[2] -= k * .4; } // five o'clock shadow
      return p;
    });
    const g = c.getContext('2d'), ink = '#1b1210';
    const both = f => { for (const s of [-1, 1]) { within(g, 128, 0, 0, () => { g.scale(s, 1); f(); }); } };
    const line = (w, col, ...pts) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
    both(() => {
      if (look === 'fierce') line(6.5, ink, [6.5, 56], [16, 49.5], [29, 46]); else line(5.5, ink, [8, 53], [17, 48], [28, 50.5]); // brows, drawn down with resolve
      if (look === 'shut') line(2.6, ink, [9.5, 60], [17, 62.5], [25, 60]);
      else {
        oval(g, '#f3ece2', 17, 60.5, 7, 3, .05);
        disc(g, '#120b0a', 16, 60, 3.1);
        block(g, '#fff', 16, 58, look ? 3 : 2, look ? 2 : 1);
        line(2.4, ink, [9.5, 60], [16, 56.8], [25, 59.5]);
      }
      line(1.4, '#8a4c33', [11, 65], [18, 66.5], [24, 64]);
      line(1.6, '#7a412c', [11, 85], [15, 91], [16, 97]);                         // smile lines he has never used
      oval(g, '#5a2c20', 4.5, 84.5, 2.6, 1.5);
    });
    line(4.6, '#b0604a', [118, 98.5], [128, 99.5], [138, 98.5]);
    line(1.8, '#4f211a', [114.5, 97.5], [122, 96.6], [128, 97.4], [134, 96.6], [141.5, 97.5]);
    line(1.5, '#9a5a3e', [120, 41], [136, 41]);
    line(1.2, '#a5633f', [118, 36], [138, 36]);
    line(1.6, '#9c5b3f', [127, 116], [129, 119]);
    return c;
  }

  // ---------- The sea and sky ----------

  function seaTex() {
    const a = noise(8, 11), b = noise(16, 12), c = noise(32, 13);
    return paint(128, 128, (u, v) => {
      const h = a(u, v) * .5 + b(u + .3, v * 1) * .3 + c(u, v + .2) * .2;
      const ridge = 1 - abs(h - .5) * 9;
      const s = .62 + .5 * h, foam = clamp((ridge - .72) * 3) * clamp((c(v, u) - .5) * 4);
      const glint = clamp(ridge) * .16;
      return [.13 * s + glint * .6 + foam * .5, .33 * s + glint * .9 + foam * .55, .74 * s + glint + foam * .4];
    });
  }

  // Two soft cumulus side by side.
  const cloudTex = () => board(256, 64, g => {
    const r = FM.rng(21);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 46; i++) {
      const t = r(), hump = sin(t * PI), y = 47 - r() * 30 * hump, q = 5 + r() * 11 * (.4 + hump * .6), shade = round(255 - 38 * clamp((y - 24) / 26));
      puff(g, k * 128 + 22 + t * 84, y, q, q * .2, `rgba(${shade},${shade + (255 - shade) / 2 | 0},255,.62)`, `rgba(${shade},${shade},255,0)`);
    }
  });

  // Four cells: foam puff, flying drops, ring on the water, flower petal.
  const sprayTex = () => board(128, 128, g => {
    const r = FM.rng(33), some = (n, fn) => { for (let i = 0; i < n; i++) { const a = r() * 6.28; fn(cos(a), sin(a)); } };
    some(40, (x, y) => { const d = r() * 20; puff(g, 32 + x * d, 32 + y * d, 4 + r() * 8, 0, 'rgba(255,255,255,.55)', 'rgba(225,240,255,0)'); });
    some(70, (x, y) => { const d = sqrt(r()) * 28, q = 1 + r() * 2.6; g.globalAlpha = .55 + r() * .45; block(g, '#fff', 96 + x * d | 0, 32 + y * d | 0, q, q); });
    g.globalAlpha = 1;
    some(150, (x, y) => { const d = 22 + r() * 7; block(g, `rgba(255,255,255,${.25 + r() * .5})`, 32 + x * d, 96 + y * d, 3, 3); });
    for (let i = 0; i < 5; i++) within(g, 96, 96, i * 1.2566, () => { oval(g, '#fff7ef', 0, -14, 8, 13); oval(g, '#ffd34d', 0, -5, 4, 7); });
  });

  function foamTex() {
    const a = noise(8, 41), b = noise(16, 42);
    return paint(64, 64, (u, v) => [1, 1, 1, clamp((a(u, v) * .55 + b(u, v) * .45 - .4) * 3.2) * .95]);
  }

  // ---------- The Aloha Maru ----------

  function deckTex() {
    const r = FM.rng(51);
    return paint(32, 32, (u, v, x, y) => { const k = (y % 8 === 0 ? .8 : 1) * (.95 + r() * .06); return [.8 * k, .62 * k, .42 * k]; });
  }

  const JP = FM.JPFONT = '"Dela Gothic One", "Hiragino Kaku Gothic StdN", "Noto Sans CJK JP", sans-serif', RED = '#d8331c', DEEP = '#14285f';

  const transomTex = () => board(256, 64, g => {
    block(g, '#f4f6f8', 0, 0, 256, 64); block(g, '#1b3f96', 0, 53, 256, 11); block(g, RED, 0, 50, 256, 2);
    word(g, 'アロハ丸', 128, 19, '30px ' + JP, DEEP); word(g, 'ALOHA MARU    KONA, HAWAIʻI', 128, 42, 'italic 700 11px Jost, sans-serif', DEEP);
  });

  // A tairyō-bata, the flag a Japanese boat flies home under after a big catch.
  const flagTex = () => board(256, 128, g => {
    block(g, shade(g, 128, '#e2482a', .55, '#f2a53a', '#f6d66b'), 0, 0, 256, 128);
    waves(9, 4, 32, 110, 11, (x, y) => ['#123a8c', '#fff', '#1f62c4', '#fff', '#3f97dd'].forEach((q, k) => disc(g, q, x, y, 18 - k * 3.4, PI, 0)));
    g.font = '66px ' + JP; g.lineJoin = 'round';
    for (const [w, col] of [[12, '#fff'], [6, DEEP]]) { g.lineWidth = w; g.strokeStyle = col; g.strokeText('大漁', 128, 48); }
    word(g, '大漁', 128, 48, g.font, '#fff'); frame(g, DEEP, 5, 2, 2, 252, 124);
  });

  // The referee's shirt: a turtle shell in black and white stripes.
  function honuTex() {
    const n = noise(8, 61);
    return paint(64, 64, (u, v) => { const s = (floor(u * 10) % 2 ? .94 : .1) * (.92 + .16 * n(u, v)); return [s, s, s]; });
  }

  // ---------- Cloth, paper and one machine ----------

  // Five petals and a long stamen, the flower on every shirt in the islands.
  const hibiscus = (g, x, y, r, turn, petal, heart) => within(g, x, y, turn, () => {
    for (let k = 0; k < 5; k++) within(g, 0, 0, k * 1.2566, () => { g.fillStyle = petal; g.beginPath(); for (const s of [-1, 1]) g.ellipse(r * .2 * s, -r * .56, r * .36, r * .5, .3 * s, 0, 7); g.fill(); });
    g.strokeStyle = heart; g.lineWidth = Math.max(1, r * .14); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * .3, -r * .2, r * .62, -r * .16); g.stroke();
  });

  const alohaTex = () => board(128, 128, g => { // $19.98. The front is u = .5, and the collar is cut away.
    block(g, '#c3261c', 0, 0, 128, 128);
    for (const [x, y, a] of [[16, 30, 0], [52, 58, 1], [84, 34, 2.1], [112, 66, .4], [22, 84, 1.4], [70, 98, 2.6], [104, 112, .9], [40, 118, .2], [64, 14, 1.8]]) for (const ox of [-128, 0, 128]) { oval(g, '#2f7a3d', x + ox + 12, y + 8, 11, 4, a); hibiscus(g, x + ox, y, 14, a, '#fff3ea', '#f6b22e'); }
    block(g, '#8f170f', 63, 34, 2, 94); for (let y = 44; y < 128; y += 17) block(g, '#fff', 65, y, 3, 3);
    g.globalCompositeOperation = 'destination-out'; shape(g, '#fff', [47, 0], [64, 36], [81, 0]); g.globalCompositeOperation = 'source-over';
    stroke(g, '#ffd9c9', 3, [45, 0], [63, 37], [83, 0]);
  });

  const vendTex = () => board(128, 256, g => {
    const cans = ['#5a2d14', RED, '#5a2d14', '#1f62c4', '#e9b52c', '#2f8a4c'];
    block(g, '#d5291b', 0, 0, 128, 256); block(g, '#fff', 0, 0, 128, 27); word(g, 'コナ・コーヒー', 64, 14, '16px ' + JP, '#d5291b');
    block(g, '#fbfdff', 9, 34, 110, 112);
    ['あったか〜い', 'つめた〜い'].forEach((temper, row) => { // the row for summer and the row for the rest of the year
      const col = row ? '#1f62c4' : RED;
      for (let i = 0; i < 6; i++) { const x = 13 + i * 17.4, y = 40 + row * 53; block(g, '#c9ced6', x, y, 14, 27); block(g, cans[(i + row * 2) % 6], x, y + 3, 14, 21); block(g, '#fff8', x + 2, y + 3, 3, 21); block(g, col, x, y + 29, 14, 4); }
      block(g, col, 9, 75 + row * 53, 110, 13); word(g, temper, 64, 82 + row * 53, '10px ' + JP, '#fff');
    });
    block(g, '#a51d12', 9, 154, 110, 30); block(g, '#e9edf2', 90, 158, 22, 22); block(g, DEEP, 99, 161, 4, 11); word(g, '大当たり', 48, 169, '13px ' + JP, '#ffe36a');
    block(g, '#2a0f0c', 18, 200, 92, 34); block(g, '#6a1c14', 18, 200, 92, 8); block(g, '#7f150d', 0, 244, 128, 12);
  });

  // Shop curtain, shave-ice flag, paper lantern.
  const norenTex = () => board(128, 32, g => {
    block(g, '#1c2f6e', 0, 0, 128, 32); ['モ', 'ミ', '商', '店'].forEach((q, i) => word(g, q, 16 + i * 32, 17, '21px ' + JP, '#fff')); for (const x of [31, 63, 95]) g.clearRect(x, 9, 2, 23);
  });
  const iceTex = () => board(64, 128, g => {
    block(g, '#fff', 0, 0, 64, 128); waves(5, 4, 18, 104, 9, (x, y) => ['#1f62c4', '#fff', '#3f97dd'].forEach((q, k) => disc(g, q, x, y, 11 - k * 3.6, PI, 0)));
    word(g, '氷', 32, 47, '54px ' + JP, RED); frame(g, RED, 3, 2, 2, 60, 124);
  });
  const lampTex = () => board(128, 64, g => {
    block(g, shade(g, 64, '#f08a3c', .5, '#fff0c0', '#ef7a34'), 0, 0, 128, 64); for (let y = 3; y < 64; y += 7) block(g, 'rgba(150,60,20,.35)', 0, y, 128, 1); for (const x of [32, 96]) word(g, '祭', x, 33, '34px ' + JP, '#c3261c');
  });

  // ---------- Fish: u runs back, flank, belly, flank, back. v runs head to tail. ----------

  const FISH = {
    marlin(u, v, n) {
      const d = abs(u - .5) * 2, bar = clamp(sin(v * 58) * 2.5) * bell(d - .52, .2) * (v > .16 && v < .86 ? 1 : 0);
      const back = [.05, .12, .42], glow = [.16, .52, .95], belly = [.88, .93, .97];
      let c = d > .62 ? back.map((x, i) => mix(glow[i], x, clamp((d - .62) * 6))) : belly.map((x, i) => mix(x, glow[i], clamp((d - .36) * 4)));
      c = c.map((x, i) => mix(x, [.35, .72, 1][i], bar * .6));
      if (near((d - .56) * .5, v - .115, .02)) return [.02, .02, .05];
      if (near((d - .56) * .5, v - .115, .032)) return [.95, .9, .55];
      if (v > .09 && abs(v - .2 - .03 * sin(d * 3)) < .006 && d < .75) c = c.map(x => x * .55);
      return c.map(x => x * (.93 + .14 * n(u, v)));
    },
    mahi(u, v, n) {
      const d = abs(u - .5) * 2, k = clamp((d - .35) * 2.2);
      let c = [mix(.98, .1, k), mix(.86, .66, k), mix(.2, .45, k)];
      if (n(u * 3, v * 3) > .68 && d > .25) c = [.12, .45, .85];
      if (near((d - .5) * .5, v - .08, .026)) return [.03, .03, .03];
      return c;
    },
    ahi(u, v, n) {
      const d = abs(u - .5) * 2;
      let c = d > .62 ? [.07, .11, .3] : d > .52 ? [.95, .78, .16] : [.8, .84, .88].map(x => x * (sin(v * 90) > .5 && v > .3 ? .88 : 1));
      if (near((d - .55) * .5, v - .1, .03)) return [.02, .02, .03];
      return c.map(x => x * (.94 + .12 * n(u, v)));
    },
    ono(u, v, n) {
      const d = abs(u - .5) * 2, bar = sin(v * 95 + d * 2) > .1 && d > .3;
      let c = d > .66 ? [.1, .22, .42] : [.68, .8, .88];
      if (bar) c = [.12, .34, .62];
      if (near((d - .55) * .5, v - .13, .02)) return [.02, .02, .03];
      return c.map(x => x * (.94 + .12 * n(u, v)));
    },
    ulua(u, v, n) {
      const d = abs(u - .5) * 2;
      let c = d > .6 ? [.24, .27, .33].map(x => x * mix(1.25, .7, (d - .6) * 2.5)) : [.74, .78, .82].map(x => x * mix(1.12, .8, d));
      if (n(u * 5, v * 5) > .74 && d > .3) c = [.1, .11, .14];
      if (near((d - .62) * .5, v - .105, .034)) return [.02, .02, .03];
      if (near((d - .62) * .5, v - .105, .046)) return [.9, .82, .5];
      if (v > .19 && v < .2 && d < .8) c = c.map(x => x * .55);
      return c.map(x => x * (.92 + .16 * n(u, v)));
    },
    mola(u, v, n) { // awake, in his way
      const d = abs(u - .5) * 2, k = n(u * 2, v * 2), c = mix(.44, .78, clamp((k - .3) * 2)), eye = hypot((d - .56) * .9, v - .15);
      if (eye < .026) return [.03, .03, .05]; if (eye < .044) return [.96, .96, .94]; if (eye < .056) return [.2, .22, .26];
      if (v < .022) return [.85, .62, .6];
      return [c * .9, c * .96, c * 1.04].map(x => x * (v > .82 ? .8 : 1) * mix(1.1, .78, d));
    },
    dolphin(u, v) {
      const d = abs(u - .5) * 2;
      if (near((d - .55) * .5, v - .14, .018)) return [.02, .02, .03];
      return d > .66 ? [.25, .29, .36] : d > .36 ? [.5, .56, .63] : [.9, .9, .92];
    },
  };

  // Seen from far away too, and so kept in smaller sizes as well.
  const far = c => Object.assign(c, { far: true });
  Object.assign(FM, { paint, noise, canvas, far, board, path, block, frame, disc, ring, oval, shape, stroke, word, tall, within, waves, hibiscus });
  const scales = k => { const n = noise(16, 70 + k.length); return paint(64, 128, (u, v) => FISH[k](u, v, n)); };
  // What is on the cover is painted here and now, while the other files are still on their way.
  const cover = { skin: skinTex(), torso: torsoTex(), face: faceTex(), sea: far(seaTex()), cloud: cloudTex(), spray: sprayTex(), foam: foamTex(), deck: deckTex(), marlin: scales('marlin') };
  FM.makeArt = () => {
    // The ones with words on them are painted when they are wanted, and again when the lettering has come.
    const words = { transom: transomTex, flag: flagTex, vend: vendTex, noren: norenTex, ice: iceTex, lamp: lampTex, ...FM.boardArt };
    FM.T = FM.lazy({ ...cover }, { ...Object.fromEntries(Object.keys(FISH).slice(1).map(k => [k, () => scales(k)])), shut: () => faceTex('shut'), fierce: () => faceTex('fierce'), honu: honuTex, aloha: alohaTex });
    FM.lazy(FM.T, { ...FM.reefArt, ...FM.hotelArt }, false); // not before he goes below
    (FM.letter = () => FM.lazy(FM.T, words, false))();
  };
})(globalThis.FM ??= {});
