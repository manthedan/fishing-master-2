/* art.js: every texture in the game, painted in code when the page loads.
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
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // Paint a canvas one pixel at a time. fn(u, v, x, y) returns [r, g, b, a] from 0 to 1.
  function paint(w, h, fn) {
    const c = canvas(w, h), g = c.getContext('2d'), d = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = fn((x + .5) / w, (y + .5) / h, x, y), k = (y * w + x) * 4;
      d.data[k] = clamp(p[0]) * 255; d.data[k + 1] = clamp(p[1]) * 255; d.data[k + 2] = clamp(p[2]) * 255;
      d.data[k + 3] = p[3] === undefined ? 255 : clamp(p[3]) * 255;
    }
    g.putImageData(d, 0, 0);
    return c;
  }

  // Smooth noise that tiles every `n` cells.
  function noise(n, seed) {
    const r = FM.rng(seed), g = Array.from({ length: n * n }, r), s = t => t * t * (3 - 2 * t);
    return (u, v) => {
      const x = (u % 1 + 1) % 1 * n, y = (v % 1 + 1) % 1 * n, i = Math.floor(x), j = Math.floor(y);
      const at = (a, b) => g[(b % n) * n + a % n], fx = s(x - i), fy = s(y - j);
      return mix(mix(at(i, j), at(i + 1, j), fx), mix(at(i, j + 1), at(i + 1, j + 1), fx), fy);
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
        if (Math.hypot((a - .56) * .16, Y - .372) < .012) return [.55, .3, .22];
        if (Math.hypot(f * .16, Y - .115) < .008) return [.45, .24, .17];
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
  function faceTex() {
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
      line(5.5, ink, [8, 53], [17, 48], [28, 50.5]);                              // brows, drawn down with resolve
      g.fillStyle = '#f3ece2'; g.beginPath(); g.ellipse(17, 60.5, 7, 3, .05, 0, 7); g.fill();
      g.fillStyle = '#120b0a'; g.beginPath(); g.arc(16, 60, 3.1, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.fillRect(16, 58, 2, 1);
      line(2.4, ink, [9.5, 60], [16, 56.8], [25, 59.5]);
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

  // ---------- Fish: u runs back, flank, belly, flank, back. v runs head to tail. ----------

  const FISH = {
    marlin(u, v, n) {
      const d = Math.abs(u - .5) * 2, bar = clamp(Math.sin(v * 58) * 2.5) * bell(d - .52, .2) * (v > .16 && v < .86 ? 1 : 0);
      const back = [.05, .12, .42], glow = [.16, .52, .95], belly = [.88, .93, .97];
      let c = d > .62 ? back.map((x, i) => mix(glow[i], x, clamp((d - .62) * 6))) : belly.map((x, i) => mix(x, glow[i], clamp((d - .36) * 4)));
      c = c.map((x, i) => mix(x, [.35, .72, 1][i], bar * .6));
      if (Math.hypot((d - .56) * .5, v - .115) < .02) return [.02, .02, .05];
      if (Math.hypot((d - .56) * .5, v - .115) < .032) return [.95, .9, .55];
      if (v > .09 && Math.abs(v - .2 - .03 * Math.sin(d * 3)) < .006 && d < .75) c = c.map(x => x * .55);
      return c.map(x => x * (.93 + .14 * n(u, v)));
    },
    mahi(u, v, n) {
      const d = Math.abs(u - .5) * 2, k = clamp((d - .35) * 2.2);
      let c = [mix(.98, .1, k), mix(.86, .66, k), mix(.2, .45, k)];
      if (n(u * 3, v * 3) > .68 && d > .25) c = [.12, .45, .85];
      if (Math.hypot((d - .5) * .5, v - .08) < .026) return [.03, .03, .03];
      return c;
    },
    ahi(u, v, n) {
      const d = Math.abs(u - .5) * 2;
      let c = d > .62 ? [.07, .11, .3] : d > .52 ? [.95, .78, .16] : [.8, .84, .88].map(x => x * (Math.sin(v * 90) > .5 && v > .3 ? .88 : 1));
      if (Math.hypot((d - .55) * .5, v - .1) < .03) return [.02, .02, .03];
      return c.map(x => x * (.94 + .12 * n(u, v)));
    },
    ono(u, v, n) {
      const d = Math.abs(u - .5) * 2, bar = Math.sin(v * 95 + d * 2) > .1 && d > .3;
      let c = d > .66 ? [.1, .22, .42] : [.68, .8, .88];
      if (bar) c = [.12, .34, .62];
      if (Math.hypot((d - .55) * .5, v - .13) < .02) return [.02, .02, .03];
      return c.map(x => x * (.94 + .12 * n(u, v)));
    },
    dolphin(u, v) {
      const d = Math.abs(u - .5) * 2;
      if (Math.hypot((d - .55) * .5, v - .14) < .018) return [.02, .02, .03];
      return d > .66 ? [.25, .29, .36] : d > .36 ? [.5, .56, .63] : [.9, .9, .92];
    },
  };

  FM.makeArt = R => {
    const T = FM.T = {
      skin: R.texture(skinTex()), torso: R.texture(torsoTex()), face: R.texture(faceTex()),
      sea: R.texture(seaTex(), { mip: true }), cloud: R.texture(cloudTex()), spray: R.texture(sprayTex()), foam: R.texture(foamTex()),
      deck: R.texture(deckTex()), transom: R.texture(transomTex()), flag: R.texture(flagTex()), honu: R.texture(honuTex()),
    };
    for (const k in FISH) { const n = noise(16, 70 + k.length); T[k] = R.texture(paint(64, 128, (u, v) => FISH[k](u, v, n))); }
    return T;
  };
})(globalThis.FM ??= {});
