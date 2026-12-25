/* art.js: every texture in the game, painted in code when it is first wanted.
   All sizes are powers of two because the renderer repeats them. */
(FM => {
  'use strict';
  const { clamp, mix } = FM;

  // Seeded random numbers, so the clouds and freckles are the same every time.
  FM.rng = seed => () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };

  const bell = (x, w) => Math.exp(-(x * x) / (w * w));
  const near = (dx, dy, r) => dx * dx + dy * dy < r * r;
  // Kept in the computer's own memory. The graphics card is slow to start, and slow at a thousand little dots.
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; };

  // Paint a canvas one pixel at a time. fn(u, v, x, y) returns [r, g, b, a] from 0 to 1.
  function paint(w, h, fn) {
    const c = canvas(w, h), g = c.getContext('2d'), image = g.createImageData(w, h), d = image.data; // which rounds, and stops at 0 and 255, by itself
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) {
      const p = fn((x + .5) / w, (y + .5) / h, x, y);
      d[k] = p[0] * 255; d[k + 1] = p[1] * 255; d[k + 2] = p[2] * 255; d[k + 3] = p.length > 3 ? p[3] * 255 : 255;
    }
    g.putImageData(image, 0, 0);
    return c;
  }

  // Smooth noise that tiles every `n` cells, a power of two. Called for every dot, so it makes nothing.
  const part = u => { u += 1 - Math.trunc(u); return u - Math.floor(u); };
  function noise(n, seed) {
    const g = Float64Array.from({ length: n * n }, FM.rng(seed));
    return (u, v) => {
      const x = part(u) * n, y = part(v) * n, i = Math.floor(x), j = Math.floor(y), p = x - i, q = y - j, fx = p * p * (3 - 2 * p);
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
      const Y = (1 - v) * .62, f = (u - .5) / .25, a = Math.abs(f);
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
      const b = Math.abs(u < .5 ? u : u - 1) / .25;
      if (b < 1) {
        if (Y > .03 && Y < .53) s -= .34 * bell(b, .05);
        s += .1 * bell(b - .22, .1) * bell(Y - .17, .14);
        s -= .26 * bell(Math.hypot((b - .62) * .8, (Y - .41) * 3.4) - .3, .05) * (Y < .46 ? 1 : .2);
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
      const y = (1 - v) * .235, a = Math.abs(u - .5);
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
    const both = f => { for (const s of [-1, 1]) { g.save(); g.translate(128, 0); g.scale(s, 1); f(); g.restore(); } };
    const line = (w, col, ...pts) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
    both(() => {
      if (look === 'fierce') line(6.5, ink, [6.5, 56], [16, 49.5], [29, 46]); else line(5.5, ink, [8, 53], [17, 48], [28, 50.5]); // brows, drawn down with resolve
      if (look === 'shut') line(2.6, ink, [9.5, 60], [17, 62.5], [25, 60]);
      else {
        g.fillStyle = '#f3ece2'; g.beginPath(); g.ellipse(17, 60.5, 7, 3, .05, 0, 7); g.fill();
        g.fillStyle = '#120b0a'; g.beginPath(); g.arc(16, 60, 3.1, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.fillRect(16, 58, look ? 3 : 2, look ? 2 : 1);
        line(2.4, ink, [9.5, 60], [16, 56.8], [25, 59.5]);
      }
      line(1.4, '#8a4c33', [11, 65], [18, 66.5], [24, 64]);
      line(1.6, '#7a412c', [11, 85], [15, 91], [16, 97]);                         // smile lines he has never used
      g.fillStyle = '#5a2c20'; g.beginPath(); g.ellipse(4.5, 84.5, 2.6, 1.5, 0, 0, 7); g.fill();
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
      const ridge = 1 - Math.abs(h - .5) * 9;
      const s = .62 + .5 * h, foam = clamp((ridge - .72) * 3) * clamp((c(v, u) - .5) * 4);
      const glint = clamp(ridge) * .16;
      return [.13 * s + glint * .6 + foam * .5, .33 * s + glint * .9 + foam * .55, .74 * s + glint + foam * .4];
    });
  }

  // Two soft cumulus side by side.
  function cloudTex() {
    const c = canvas(256, 64), g = c.getContext('2d'), r = FM.rng(21);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 46; i++) {
      const t = r(), x = k * 128 + 22 + t * 84, hump = Math.sin(t * Math.PI), y = 47 - r() * 30 * hump, q = 5 + r() * 11 * (.4 + hump * .6);
      const shade = Math.round(255 - 38 * clamp((y - 24) / 26));
      const o = g.createRadialGradient(x, y - q * .2, 0, x, y, q);
      o.addColorStop(0, `rgba(${shade},${shade + (255 - shade) / 2 | 0},255,.62)`); o.addColorStop(1, `rgba(${shade},${shade},255,0)`);
      g.fillStyle = o; g.fillRect(x - q, y - q, q * 2, q * 2);
    }
    return c;
  }

  // Four cells: foam puff, flying drops, ring on the water, flower petal.
  function sprayTex() {
    const c = canvas(128, 128), g = c.getContext('2d'), r = FM.rng(33);
    for (let i = 0; i < 40; i++) {
      const a = r() * 6.28, d = r() * 20, x = 32 + Math.cos(a) * d, y = 32 + Math.sin(a) * d, q = 4 + r() * 8;
      const o = g.createRadialGradient(x, y, 0, x, y, q);
      o.addColorStop(0, 'rgba(255,255,255,.55)'); o.addColorStop(1, 'rgba(225,240,255,0)');
      g.fillStyle = o; g.fillRect(x - q, y - q, q * 2, q * 2);
    }
    g.fillStyle = '#fff';
    for (let i = 0; i < 70; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 28, q = 1 + r() * 2.6;
      g.globalAlpha = .55 + r() * .45; g.fillRect(96 + Math.cos(a) * d | 0, 32 + Math.sin(a) * d | 0, q, q);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 150; i++) {
      const a = r() * 6.28, d = 22 + r() * 7;
      g.fillStyle = `rgba(255,255,255,${.25 + r() * .5})`; g.fillRect(32 + Math.cos(a) * d, 96 + Math.sin(a) * d, 3, 3);
    }
    for (let i = 0; i < 5; i++) {
      g.save(); g.translate(96, 96); g.rotate(i * 1.2566); g.fillStyle = '#fff7ef';
      g.beginPath(); g.ellipse(0, -14, 8, 13, 0, 0, 7); g.fill();
      g.fillStyle = '#ffd34d'; g.beginPath(); g.ellipse(0, -5, 4, 7, 0, 0, 7); g.fill(); g.restore();
    }
    return c;
  }

  function foamTex() {
    const a = noise(8, 41), b = noise(16, 42);
    return paint(64, 64, (u, v) => {
      const h = a(u, v) * .55 + b(u, v) * .45;
      return [1, 1, 1, clamp((h - .4) * 3.2) * .95];
    });
  }

  // ---------- The Aloha Maru ----------

  function deckTex() {
    const r = FM.rng(51);
    return paint(32, 32, (u, v, x, y) => { const k = (y % 8 === 0 ? .8 : 1) * (.95 + r() * .06); return [.8 * k, .62 * k, .42 * k]; });
  }

  const JP = '"Dela Gothic One", "Hiragino Kaku Gothic StdN", "Noto Sans CJK JP", sans-serif';
  FM.JPFONT = JP;

  function transomTex() {
    const c = canvas(256, 64), g = c.getContext('2d');
    g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#1b3f96'; g.fillRect(0, 53, 256, 11);
    g.fillStyle = '#d8331c'; g.fillRect(0, 50, 256, 2);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#14285f'; g.font = '30px ' + JP; g.fillText('アロハ丸', 128, 19);
    g.font = 'italic 700 11px Jost, sans-serif'; g.fillText('ALOHA MARU    KONA, HAWAIʻI', 128, 42);
    return c;
  }

  // A tairyō-bata, the flag a Japanese boat flies home under after a big catch.
  function flagTex() {
    const c = canvas(256, 128), g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, '#e2482a'); sky.addColorStop(.55, '#f2a53a'); sky.addColorStop(1, '#f6d66b');
    g.fillStyle = sky; g.fillRect(0, 0, 256, 128);
    for (let row = 0; row < 4; row++) for (let i = -1; i < 9; i++) {
      const x = i * 32 + (row % 2) * 16, y = 100 + row * 11;
      ['#123a8c', '#fff', '#1f62c4', '#fff', '#3f97dd'].forEach((q, k) => { g.fillStyle = q; g.beginPath(); g.arc(x, y + 10, 18 - k * 3.4, Math.PI, 0); g.fill(); });
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '66px ' + JP; g.lineJoin = 'round';
    g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText('大漁', 128, 48);
    g.lineWidth = 6; g.strokeStyle = '#14285f'; g.strokeText('大漁', 128, 48);
    g.fillStyle = '#fff'; g.fillText('大漁', 128, 48);
    g.strokeStyle = '#14285f'; g.lineWidth = 5; g.strokeRect(2, 2, 252, 124);
    return c;
  }

  function honuTex() {
    const n = noise(8, 61);
    // The referee's shirt: a turtle shell in black and white stripes.
    return paint(64, 64, (u, v) => {
      const s = Math.floor(u * 10) % 2 ? .94 : .1, k = .92 + .16 * n(u, v);
      return [s * k, s * k, s * k];
    });
  }

  // ---------- Cloth, paper and one machine ----------

  // Five petals and a long stamen, the flower on every shirt in the islands.
  const hibiscus = (g, x, y, r, turn, petal, heart) => {
    g.save(); g.translate(x, y); g.rotate(turn);
    for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * 1.2566); g.fillStyle = petal; g.beginPath(); g.ellipse(-r * .2, -r * .56, r * .36, r * .5, -.3, 0, 7); g.ellipse(r * .2, -r * .56, r * .36, r * .5, .3, 0, 7); g.fill(); g.restore(); }
    g.strokeStyle = heart; g.lineWidth = Math.max(1, r * .14); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * .3, -r * .2, r * .62, -r * .16); g.stroke(); g.restore();
  };
  FM.hibiscus = hibiscus;

  function alohaTex() { // $19.98. The front is u = .5, and the collar is cut away.
    const c = canvas(128, 128), g = c.getContext('2d');
    g.fillStyle = '#c3261c'; g.fillRect(0, 0, 128, 128);
    for (const [x, y, a] of [[16, 30, 0], [52, 58, 1], [84, 34, 2.1], [112, 66, .4], [22, 84, 1.4], [70, 98, 2.6], [104, 112, .9], [40, 118, .2], [64, 14, 1.8]]) for (const ox of [-128, 0, 128]) { g.fillStyle = '#2f7a3d'; g.beginPath(); g.ellipse(x + ox + 12, y + 8, 11, 4, a, 0, 7); g.fill(); hibiscus(g, x + ox, y, 14, a, '#fff3ea', '#f6b22e'); }
    g.fillStyle = '#8f170f'; g.fillRect(63, 34, 2, 94); g.fillStyle = '#fff'; for (let y = 44; y < 128; y += 17) g.fillRect(65, y, 3, 3);
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(47, 0); g.lineTo(64, 36); g.lineTo(81, 0); g.fill(); g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#ffd9c9'; g.lineWidth = 3; g.beginPath(); g.moveTo(45, 0); g.lineTo(63, 37); g.lineTo(83, 0); g.stroke();
    return c;
  }

  function vendTex() {
    const c = canvas(128, 256), g = c.getContext('2d'), cans = ['#5a2d14', '#d8331c', '#5a2d14', '#1f62c4', '#e9b52c', '#2f8a4c'];
    g.fillStyle = '#d5291b'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 27); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#d5291b'; g.font = '16px ' + JP; g.fillText('コナ・コーヒー', 64, 14);
    g.fillStyle = '#fbfdff'; g.fillRect(9, 34, 110, 112);
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 6; i++) { const x = 13 + i * 17.4, y = 40 + row * 53; g.fillStyle = '#c9ced6'; g.fillRect(x, y, 14, 27); g.fillStyle = cans[(i + row * 2) % 6]; g.fillRect(x, y + 3, 14, 21); g.fillStyle = '#fff8'; g.fillRect(x + 2, y + 3, 3, 21); g.fillStyle = row ? '#1f62c4' : '#d8331c'; g.fillRect(x, y + 29, 14, 4); }
      g.fillStyle = row ? '#1f62c4' : '#d8331c'; g.fillRect(9, 75 + row * 53, 110, 13); g.fillStyle = '#fff'; g.font = '10px ' + JP; g.fillText(row ? 'つめた〜い' : 'あったか〜い', 64, 82 + row * 53);
    }
    g.fillStyle = '#a51d12'; g.fillRect(9, 154, 110, 30); g.fillStyle = '#e9edf2'; g.fillRect(90, 158, 22, 22); g.fillStyle = '#14285f'; g.fillRect(99, 161, 4, 11); g.fillStyle = '#ffe36a'; g.font = '13px ' + JP; g.fillText('大当たり', 48, 169);
    g.fillStyle = '#2a0f0c'; g.fillRect(18, 200, 92, 34); g.fillStyle = '#6a1c14'; g.fillRect(18, 200, 92, 8); g.fillStyle = '#7f150d'; g.fillRect(0, 244, 128, 12);
    return c;
  }

  // Shop curtain, shave-ice flag, paper lantern.
  function norenTex() {
    const c = canvas(128, 32), g = c.getContext('2d'); g.fillStyle = '#1c2f6e'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#fff'; g.font = '21px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['モ', 'ミ', '商', '店'].forEach((q, i) => g.fillText(q, 16 + i * 32, 17)); g.clearRect(31, 9, 2, 23); g.clearRect(63, 9, 2, 23); g.clearRect(95, 9, 2, 23); return c;
  }
  function iceTex() {
    const c = canvas(64, 128), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 128);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 5; i++) ['#1f62c4', '#fff', '#3f97dd'].forEach((q, k) => { g.fillStyle = q; g.beginPath(); g.arc(i * 18 + j % 2 * 9, 104 + j * 9, 11 - k * 3.6, Math.PI, 0); g.fill(); });
    g.fillStyle = '#d8331c'; g.font = '54px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('氷', 32, 47); g.lineWidth = 3; g.strokeStyle = '#d8331c'; g.strokeRect(2, 2, 60, 124); return c;
  }
  function lampTex() {
    const c = canvas(128, 64), g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 64); f.addColorStop(0, '#f08a3c'); f.addColorStop(.5, '#fff0c0'); f.addColorStop(1, '#ef7a34'); g.fillStyle = f; g.fillRect(0, 0, 128, 64);
    g.fillStyle = 'rgba(150,60,20,.35)'; for (let y = 3; y < 64; y += 7) g.fillRect(0, y, 128, 1); g.fillStyle = '#c3261c'; g.font = '34px ' + JP; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('祭', 32, 33); g.fillText('祭', 96, 33); return c;
  }

  // ---------- Fish: u runs back, flank, belly, flank, back. v runs head to tail. ----------

  const FISH = {
    marlin(u, v, n) {
      const d = Math.abs(u - .5) * 2, bar = clamp(Math.sin(v * 58) * 2.5) * bell(d - .52, .2) * (v > .16 && v < .86 ? 1 : 0);
      const back = [.05, .12, .42], glow = [.16, .52, .95], belly = [.88, .93, .97];
      let c = d > .62 ? back.map((x, i) => mix(glow[i], x, clamp((d - .62) * 6))) : belly.map((x, i) => mix(x, glow[i], clamp((d - .36) * 4)));
      c = c.map((x, i) => mix(x, [.35, .72, 1][i], bar * .6));
      if (near((d - .56) * .5, v - .115, .02)) return [.02, .02, .05];
      if (near((d - .56) * .5, v - .115, .032)) return [.95, .9, .55];
      if (v > .09 && Math.abs(v - .2 - .03 * Math.sin(d * 3)) < .006 && d < .75) c = c.map(x => x * .55);
      return c.map(x => x * (.93 + .14 * n(u, v)));
    },
    mahi(u, v, n) {
      const d = Math.abs(u - .5) * 2, k = clamp((d - .35) * 2.2);
      let c = [mix(.98, .1, k), mix(.86, .66, k), mix(.2, .45, k)];
      if (n(u * 3, v * 3) > .68 && d > .25) c = [.12, .45, .85];
      if (near((d - .5) * .5, v - .08, .026)) return [.03, .03, .03];
      return c;
    },
    ahi(u, v, n) {
      const d = Math.abs(u - .5) * 2;
      let c = d > .62 ? [.07, .11, .3] : d > .52 ? [.95, .78, .16] : [.8, .84, .88].map(x => x * (Math.sin(v * 90) > .5 && v > .3 ? .88 : 1));
      if (near((d - .55) * .5, v - .1, .03)) return [.02, .02, .03];
      return c.map(x => x * (.94 + .12 * n(u, v)));
    },
    ono(u, v, n) {
      const d = Math.abs(u - .5) * 2, bar = Math.sin(v * 95 + d * 2) > .1 && d > .3;
      let c = d > .66 ? [.1, .22, .42] : [.68, .8, .88];
      if (bar) c = [.12, .34, .62];
      if (near((d - .55) * .5, v - .13, .02)) return [.02, .02, .03];
      return c.map(x => x * (.94 + .12 * n(u, v)));
    },
    ulua(u, v, n) {
      const d = Math.abs(u - .5) * 2;
      let c = d > .6 ? [.24, .27, .33].map(x => x * mix(1.25, .7, (d - .6) * 2.5)) : [.74, .78, .82].map(x => x * mix(1.12, .8, d));
      if (n(u * 5, v * 5) > .74 && d > .3) c = [.1, .11, .14];
      if (near((d - .62) * .5, v - .105, .034)) return [.02, .02, .03];
      if (near((d - .62) * .5, v - .105, .046)) return [.9, .82, .5];
      if (v > .19 && v < .2 && d < .8) c = c.map(x => x * .55);
      return c.map(x => x * (.92 + .16 * n(u, v)));
    },
    mola(u, v, n) { // awake, in his way
      const d = Math.abs(u - .5) * 2, k = n(u * 2, v * 2), c = mix(.44, .78, clamp((k - .3) * 2)), eye = Math.hypot((d - .56) * .9, v - .15);
      if (eye < .026) return [.03, .03, .05]; if (eye < .044) return [.96, .96, .94]; if (eye < .056) return [.2, .22, .26];
      if (v < .022) return [.85, .62, .6];
      return [c * .9, c * .96, c * 1.04].map(x => x * (v > .82 ? .8 : 1) * mix(1.1, .78, d));
    },
    dolphin(u, v) {
      const d = Math.abs(u - .5) * 2;
      if (near((d - .55) * .5, v - .14, .018)) return [.02, .02, .03];
      return d > .66 ? [.25, .29, .36] : d > .36 ? [.5, .56, .63] : [.9, .9, .92];
    },
  };

  FM.paint = paint; FM.noise = noise; FM.canvas = canvas; // for the ink prints
  const scales = k => { const n = noise(16, 70 + k.length); return paint(64, 128, (u, v) => FISH[k](u, v, n)); };
  // What is on the cover is painted here and now, while the other files are still on their way.
  const cover = { skin: skinTex(), torso: torsoTex(), face: faceTex(), sea: seaTex(), cloud: cloudTex(), spray: sprayTex(), foam: foamTex(), deck: deckTex(), marlin: scales('marlin') };
  FM.makeArt = R => {
    // The ones with words on them are painted when they are wanted, and again when the lettering has come.
    const words = { transom: () => R.texture(transomTex()), flag: () => R.texture(flagTex()), vend: () => R.texture(vendTex()), noren: () => R.texture(norenTex()), ice: () => R.texture(iceTex()), lamp: () => R.texture(lampTex()), ...FM.boardArt(R) };
    FM.T = FM.lazy({}, {
      ...Object.fromEntries(Object.keys(cover).map(k => [k, () => R.texture(cover[k], { mip: k === 'sea' })])), ...Object.fromEntries(Object.keys(FISH).filter(k => !cover[k]).map(k => [k, () => R.texture(scales(k))])),
      shut: () => R.texture(faceTex('shut')), fierce: () => R.texture(faceTex('fierce')), honu: () => R.texture(honuTex()), aloha: () => R.texture(alohaTex()),
    });
    FM.lazy(FM.T, { ...FM.reefArt(R), ...FM.hotelArt(R) }, false); // not before he goes below
    (FM.letter = () => FM.lazy(FM.T, words, false))();
  };
})(globalThis.FM ??= {});
