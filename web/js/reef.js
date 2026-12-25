/* reef.js: what is down there: the fish of the reef, the sea bed, the lava tube, the
   gates and the street lights. */
(FM => {
  'use strict';
  const { V, M, clamp, mix, paint, noise, smooth, WAY } = FM, PI = Math.PI;

  // ---------- Reef fish ----------

  /* Every fish is one picture of 64 by 64, head to the right. z runs from the tail (0)
     to the nose (1) and y from -.5 to .5. top and bot are the outline of the body, up
     and dn the fins, T the height of the tail and fork how deep it is cut. */
  const prof = (list, z) => { for (let i = 1; i < list.length; i++) if (z <= list[i][0]) { const a = list[i - 1], b = list[i]; return mix(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0]))); } return list[list.length - 1][1]; };
  const near = (x, at, w) => Math.abs(x - at) < w, K = [.05, .05, .09], W = [.97, .98, .95], GOLD = [1, .84, .05];
  const both = l => ({ top: l, bot: l }), fins = l => ({ up: l, dn: l });
  const REEF = {
    lau: { ...both([[.18, .03], [.3, .17], [.5, .25], [.68, .22], [.85, .09], [.98, .015]]), ...fins([[.2, 0], [.3, .31], [.55, .4], [.74, .3], [.8, 0]]), T: .15, fork: .04, eye: [.8, .06, .026], body: (z, y) => near(y, 0, .013) && z < .3 ? W : GOLD, fin: z => [1, .7 + .1 * Math.sin(z * 90), .02] },
    manini: { ...both([[.18, .03], [.32, .13], [.55, .19], [.75, .16], [.9, .07], [.98, .012]]), ...fins([[.2, 0], [.3, .21], [.6, .25], [.76, 0]]), T: .12, fork: .05, eye: [.875, .04, .022], body: z => [.29, .41, .53, .65, .77, .88].some(b => near(z, b, .015)) ? K : [.88, .95, .76], fin: () => [.7, .82, .52] },
    humu: { top: [[.16, .035], [.32, .11], [.52, .2], [.66, .2], [.82, .11], [.95, .03], [.99, .015]], bot: [[.16, .035], [.32, .11], [.52, .19], [.68, .16], [.84, .09], [.95, .035], [.99, .02]], ...fins([[.2, 0], [.26, .2], [.44, .26], [.52, 0]]), T: .1, fork: 0, eye: [.68, .13, .022],
      body: (z, y) => {
        const d = y - .14 + (.72 - z) * 1.02; if (z < .36 && Math.abs(y) < (z - .17) * .55) return K; if (near(d, 0, .05) && z < .76) return K; if (near(Math.abs(d), .062, .013) && z < .76) return [.2, .62, .95];
        if (z > .74 && near(y, -.005 + (z - .9) * .1, .012)) return [1, .8, .1]; if (z > .9 && y > 0) return [.2, .5, .9]; return y > .04 ? [.76, .64, .4] : [.98, .96, .88];
      }, fin: z => [.8, .86, .84 + .1 * Math.sin(z * 100)] },
    kihikihi: { ...both([[.18, .03], [.28, .2], [.45, .28], [.6, .25], [.75, .13], [.84, .055], [.99, .02]]), up: [[.2, 0], [.3, .3], [.5, .47], [.58, .4], [.64, 0]], dn: [[.22, 0], [.3, .36], [.4, .4], [.56, 0]], T: .15, fork: .02, eye: [.755, .07, .02],
      body: (z, y) => z > .84 ? y > .012 ? [1, .55, .08] : W : z > .69 ? K : z > .56 ? W : z > .49 ? [1, .92, .4] : z > .3 ? K : z > .23 ? [1, .8, .1] : W, fin: z => z > .47 ? W : z > .3 ? K : [1, .85, .25], tail: z => z < .05 ? W : K, extra: (z, y) => z < .5 && near(y, .455 - (.5 - z) ** 2 * .55, .011) ? W : null },
    uhu: { ...both([[.18, .05], [.3, .11], [.55, .155], [.78, .13], [.92, .065], [.99, .028]]), up: [[.24, 0], [.3, .15], [.7, .2], [.78, 0]], dn: [[.24, 0], [.3, .15], [.48, .19], [.54, 0]], T: .15, fork: .06, eye: [.86, .045, .02],
      body: (z, y) => z > .955 ? W : z > .8 && near(y, -.02 + (z - .9) * .3, .009) ? [1, .5, .66] : Math.sin(z * 74 + Math.cos(y * 70) * 1.6) > .62 ? [1, .5, .64] : V.lerp([.08, .62, .66], [.2, .9, .62], clamp(.5 - y * 3)), fin: (z, y) => Math.abs(y) > prof([[.24, 0], [.3, .13], [.7, .175], [.78, 0]], z) ? [1, .45, .62] : [.1, .8, .86], tail: z => z > .1 && z < .14 ? [1, .5, .64] : [.1, .75, .84] },
    kika: { ...both([[.18, .04], [.28, .17], [.5, .25], [.68, .21], [.85, .08], [.99, .013]]), ...fins([[.2, 0], [.28, .24], [.5, .33], [.7, .26], [.76, 0]]), T: .12, fork: 0, eye: [.79, .06, .022], body: (z, y) => near(z, .79, .05) && y > -.07 ? K : near(z, .71, .026) ? W : y > .24 - z * .22 && z < .66 ? [.42, .24, .05] : [1, .72, .1], fin: () => [1, .6, .06] },
    uu: { ...both([[.18, .03], [.3, .09], [.55, .155], [.76, .14], [.9, .08], [.98, .03]]), up: [[.26, 0], [.32, .19], [.56, .25], [.66, 0]], dn: [[.24, 0], [.3, .2], [.4, 0]], T: .15, fork: .1, eye: [.82, .045, .055], body: (z, y) => [1, .22 + .12 * Math.sin(y * 120), .15], fin: z => [1, .34 + .16 * Math.sin(z * 110), .24] },
    kala: { ...both([[.18, .025], [.32, .12], [.55, .17], [.74, .16], [.86, .1], [.94, .05], [.985, .015]]), ...fins([[.22, 0], [.3, .2], [.74, .22], [.8, 0]]), T: .16, fork: .08, eye: [.8, .06, .022], body: (z, y) => z < .3 && near(y, 0, .016) ? [.2, .6, .95] : [.45, .55, .62], fin: () => [.75, .74, .3], extra: (z, y) => z > .82 && near(y, .12, .02 * (1.05 - z) * 5) ? [.62, .72, .78] : null },
    nehu: { ...both([[.18, .02], [.35, .055], [.7, .07], [.9, .045], [.99, .01]]), up: [[.42, 0], [.46, .1], [.56, 0]], dn: [[.3, 0], [.34, .1], [.44, 0]], T: .1, fork: .11, eye: [.9, .01, .02], body: (z, y) => y > .02 ? [.3, .55, .8] : [.88, .97, 1], fin: () => [.7, .82, .9] },
    hinalea: { ...both([[.18, .04], [.35, .075], [.65, .095], [.88, .06], [.99, .015]]), up: [[.24, 0], [.3, .11], [.74, .135], [.8, 0]], dn: [[.24, 0], [.3, .11], [.56, .13], [.6, 0]], T: .09, fork: .03, eye: [.87, .025, .018], body: (z, y) => z > .74 ? [.16, .4, .95] : z > .6 ? [1, .42, .12] : Math.sin(z * 100) > .1 ? [.2, .75, .45] : [.62, .2, .5], fin: () => [.9, .4, .4] },
    kingyo: { ...both([[.2, .04], [.34, .14], [.55, .2], [.75, .17], [.9, .1], [.98, .03]]), up: [[.34, 0], [.42, .3], [.6, .28], [.68, 0]], dn: [[.3, 0], [.36, .24], [.46, 0]], T: .34, fork: .1, eye: [.83, .05, .035], body: (z, y) => near(z, .46, .1) && y < .06 || z > .92 ? W : [1, .38, .06], fin: z => [1, .6 + .15 * Math.sin(z * 80), .3], tail: (z, y) => [1, .6 + .16 * Math.sin(y * 60), .34] },
    mask: { ...both([[.18, .03], [.4, .12], [.6, .13], [.85, .08], [.99, .012]]), ...fins([[.24, 0], [.36, .2], [.62, .16], [.7, 0]]), T: .1, fork: .03, eye: [.86, .02, .02], body: (z, y) => y > .045 ? K : near(z, .5, .03) ? W : [.93, .9, .8], fin: () => [.12, .1, .12] },
  };
  FM.REEF = Object.keys(REEF);
  const sheet = () => {
    const n = noise(16, 91), all = Object.values(REEF);
    return paint(256, 256, (u, v, px, py) => {
      const f = all[(py >> 6) * 4 + (px >> 6)]; if (!f) return [0, 0, 0, 0]; const z = (px & 63) / 63, y = .5 - (py & 63) / 63, h = Math.abs(y), on = l => z >= l[0][0] && z <= l[l.length - 1][0];
      const [ez, ey, er] = f.eye, d = Math.hypot(z - ez, y - ey); if (d < er) return z - ez > er * .1 && y - ey > er * .1 ? W : K; if (d < er + .014) return [1, .95, .7];
      const x = f.extra?.(z, y); if (x) return x; const side = y > 0 ? f.top : f.bot, b = on(side) ? prof(side, z) - h : -1; if (b > 0) return V.mul(f.body(z, y), (b < .02 ? .66 : 1.02) * (.94 + .12 * n(u * 4, v * 4)));
      const fin = y > 0 ? f.up : f.dn; if (on(fin) && h < prof(fin, z)) return V.mul(f.fin(z, y), .9);
      if (z < .2 && h < mix(f.T, .035, z / .2) && z > f.fork * (1 - h / f.T)) return V.mul((f.tail || f.fin)(z, y), .92); return [0, 0, 0, 0];
    });
  };

  // ---------- Rock, coral, light ----------

  function coralTex() { // four cells: polyps, a black coral tree, seaweed, folds
    const n = noise(8, 21), c = paint(128, 128, (u, v, x, y) => {
      const a = (x & 63) / 63, b = (y & 63) / 63;
      if (y < 64) { if (x > 63) return [0, 0, 0, 0]; const p = (x & 63) / 7, q = (y & 63) / 7, r = Math.hypot((p + (Math.floor(q) & 1) * .5) % 1 - .5, q % 1 - .5), s = .62 + .55 * clamp(1 - r * 2.1) + .15 * n(a, b); return [s, s, s]; }
      if (x < 64) { for (let k = 0; k < 6; k++) { const at = .12 + k * .152 + .06 * Math.sin((1 - b) * 5 + k * 1.7) * (1 - b), top = .08 + .13 * (k * 7 % 4); if (b > top && Math.abs(a - at) < .045 * Math.min(1, (b - top) * 5)) { const s = .55 + .6 * (1 - b) + (Math.abs(a - at) < .012 ? .2 : 0); return [s, s, s * .8]; } } return [0, 0, 0, 0]; }
      const s = .6 + .5 * Math.abs(Math.sin(a * 19 + 5 * n(a, b) + b * 6)); return [s, s, s];
    }), g = c.getContext('2d'), r = FM.rng(5);
    g.lineCap = 'round'; const twig = (x, y, a, len, w) => { if (len < 2.4) return; const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len; g.strokeStyle = w > 1.6 ? '#8a7468' : r() < .5 ? '#fff' : '#ffd9c0'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); for (let k = 0; k < 3; k++) twig(mix(x, X, .55 + k * .22), mix(y, Y, .55 + k * .22), a + (r() - .5) * 2.1, len * (.6 + r() * .18), w * .66); };
    g.save(); g.beginPath(); g.rect(65, 1, 62, 62); g.clip(); twig(96, 63, -PI / 2, 21, 3.4); g.restore(); return c;
  }
  function causticTex() { // light through waves: the seams between cells
    const N = 5, r = FM.rng(12), pts = Array.from({ length: N * N }, () => [r(), r()]);
    return paint(64, 64, (u, v) => {
      let a = 9, b = 9; const x = u * N, y = v * N, i = Math.floor(x), j = Math.floor(y);
      for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const [m, n] = pts[(j + q + N) % N * N + (i + p + N) % N], d = Math.hypot(i + p + m - x, j + q + n - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      const s = clamp(1 - (b - a) * 3.4) ** 2; return [s * .7, s * .95, s];
    });
  }
  const roadTex = () => { const n = noise(16, 40); return paint(64, 64, (u, v) => { const s = .5 + .16 * n(u, v) + .1 * n(u * 3, v * 3), a = Math.abs(u - .5); return a < .018 && v < .5 || near(a, .455, .012) ? [1.4 * s + .3, 1.4 * s + .3, 1.3 * s + .25] : [s, s, s * 1.06]; }); };

  const glowTex = () => paint(32, 32, (u, v) => { const s = clamp(1 - Math.hypot(u - .5, v - .5) * 2) ** 1.7; return [s, s, s]; });
  const rubbleTex = () => { const n = noise(8, 33), m = noise(16, 34); return paint(64, 64, (u, v) => { const s = .66 + .3 * n(u, v) + .28 * (m(u, v) - .4) + (m(u * 2 + .3, v * 2) > .8 ? .16 : 0); return [s, s, s]; }); };

  FM.reefArt = R => ({
    glow: () => R.texture(glowTex()), reef: () => R.texture(sheet()), coral: () => R.texture(coralTex()), caustic: () => R.texture(causticTex()), road: () => R.texture(roadTex(), { mip: true }), rubble: () => R.texture(rubbleTex(), { mip: true }),
  });

  // ---------- The sea bed ----------

  const CHUNK = 44, STEP = 2.2, U = [-24, -19.5, -16, -13.4, -11.6, -10.2, -9, -7.8, -6.6, -5.4, -4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2, 5.4, 6.6, 7.8, 9, 10.2, 11.6, 13.4, 16, 19.5, 24];
  const nA = noise(16, 61), nB = noise(16, 62), nC = noise(16, 63);
  const bedAt = FM.bedAt = (s, u) => {
    const a = Math.abs(u), side = u < 0 ? WAY.left(s) : WAY.right(s), up = smooth(a, 3.4, 10.4), road = smooth(s, 694, 706) * (1 - smooth(a, 4, 7));
    return WAY.y(s) - WAY.gap(s) + side * up + ((nA(s / 74, u / 74) - .5) * 3 + (nB(s / 27, u / 27) - .5) * 1.1) * (.22 + .78 * up) * (1 - road);
  };
  const onBed = (s, u, h = 0) => [WAY.x(s) + u, bedAt(s, u) + h, -s];
  const SAND = [.92, .86, .72], ROCK = [.40, .36, .47], PINK = [.78, .38, .58], ALGA = [.24, .5, .44];
  const bedTone = (s, u) => {
    const a = Math.abs(u), k = clamp(smooth(a, 2.4, 7) * 1.2 + (nB(s / 40, u / 40) - .55) * 1.7), p = nC(s / 52, u / 52), rock = V.lerp(ROCK, p > .5 ? PINK : ALGA, clamp(Math.abs(p - .5) * 2.6)), wall = smooth(s, 330, 372) * (1 - smooth(s, 500, 536)) * (u < 0 ? 1 : .4);
    return V.mul(V.lerp(SAND, rock, Math.max(k, wall)), .8 + .4 * nA(s / 33 + .5, u / 33));
  };

  const CELL = { polyp: [0, 0], tree: [.5, 0], weed: [0, .5], fold: [.5, .5] };
  // A lump of coral, darker down in the folds.
  function dome(m, p, r, h, lo, hi, rough, cell, rand) {
    const C = 9, q = Array.from({ length: 5 }, () => Array.from({ length: C }, () => 1 + (rand() - .5) * rough)), [cu, cv] = CELL[cell], a = j => j / 4 * PI / 2, t = i => i / C * PI * 2;
    m.grid(q.map((row, j) => Array.from({ length: C + 1 }, (_, i) => [p[0] + Math.cos(t(i)) * r * Math.cos(a(j)) * row[i % C], p[1] + h * Math.sin(a(j)) * (.7 + .3 * row[i % C]), p[2] + Math.sin(t(i)) * r * Math.cos(a(j)) * row[i % C]])),
      { ref: () => p, wrap: true, uv: (j, i) => [cu + .25 + .235 * Math.cos(t(i)) * Math.cos(a(j)), cv + .25 + .235 * Math.sin(t(i)) * Math.cos(a(j))], col: (j, i) => V.lerp(lo, hi, clamp(.1 + j * .16 + (q[j][i % C] - 1) / rough * 1.1)) });
  }
  const tube = (m, a, b, r, lo, hi, tip = .35, n = 5) => { const L = V.len(V.sub(b, a)); m.loft([{ y: 0, rx: r }, { y: L * .7, rx: r * .86 }, { y: L, rx: r * tip }], n, { m: M.bone(a, b, [.3, .1, 1]), uv: [.02, .02, .4, .4], col: j => [lo, V.lerp(lo, hi, .6), hi][j] }); };
  const cut = (m, p, w, h, cell, col, turn, lean = 0) => { const [u, v] = CELL[cell], c = Math.cos(turn) * w / 2, s = Math.sin(turn) * w / 2, top = [p[0] + lean, p[1] + h, p[2]]; m.poly([[top[0] - c, top[1], top[2] - s], [top[0] + c, top[1], top[2] + s], [p[0] + c, p[1], p[2] + s], [p[0] - c, p[1], p[2] - s]], { col, uv: [[u + .01, v + .01], [u + .49, v + .01], [u + .49, v + .49], [u + .01, v + .49]], out: [0, .3, 1] }); };
  const KIND = {
    lobe(m, p, r, k) { const c = [[[.3, .34, .16], [.86, .92, .42]], [[.24, .26, .4], [.62, .66, .95]], [[.36, .26, .16], [.95, .72, .4]]][Math.floor(r() * 3)]; for (let i = 0; i < 3; i++) dome(m, [p[0] + (r() - .5) * k * 1.5, p[1] - .15, p[2] + (r() - .5) * k * 1.5], k * (.5 + r() * .5), k * (.6 + r() * .7), c[0], c[1], .3, 'polyp', r); },
    flower(m, p, r, k) { const c = r() < .6 ? [[.46, .1, .3], [1.05, .5, .72]] : [[.3, .2, .12], [1.05, .86, .56]]; dome(m, [p[0], p[1] - .1, p[2]], k * .7, k * .85, c[0], c[1], .95, 'polyp', r); },
    finger(m, p, r, k) { const c = r() < .5 ? [[.3, .24, .46], [.86, .74, 1.05]] : [[.22, .34, .26], [.8, 1.05, .7]]; for (let i = 0; i < 7; i++) { const a = i * 2.4 + r(), d = k * .12 * Math.sqrt(i); const b = [p[0] + Math.cos(a) * d, p[1] - .1, p[2] + Math.sin(a) * d]; tube(m, b, [b[0] + Math.cos(a) * d * .9, b[1] + k * (1.1 - d * .5 + r() * .5), b[2] + Math.sin(a) * d * .9], k * .13, c[0], c[1], .55); } },
    plate(m, p, r, k) { for (let i = 0; i < 3; i++) { const h = p[1] + k * (.15 + i * .34), q = k * (1.05 - i * .24), x = p[0] + (r() - .5) * .3, z = p[2] + (r() - .5) * .3; m.grid([0, 1, 2].map(j => Array.from({ length: 10 }, (_, a) => { const t = a / 9 * PI * 2, w = [.1, .75, 1][j] * q * (1 + .12 * Math.sin(t * 3 + i)); return [x + Math.cos(t) * w, h + [-.3, 0, .09][j] * k, z + Math.sin(t) * w]; })), { ref: (j, a) => [x, h - 3, z], wrap: true, uv: (j, a) => [.75 + .23 * Math.cos(a / 9 * PI * 2) * j / 2, .75 + .23 * Math.sin(a / 9 * PI * 2) * j / 2], col: j => [[.3, .28, .2], [.7, .58, .36], [1.1, 1, .74]][j] }); } },
    urchin(m, p, r, k) { const c = [p[0], p[1] + .16, p[2]]; for (let i = 0; i < 13; i++) { const a = i * 2.4, e = Math.acos(1 - 1.25 * (i + .5) / 13), d = [Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)]; tube(m, V.mad(c, d, .06), V.mad(c, d, .5), .05, [.5, .05, .05], [1.25, .24, .16], .7, 3); } },
    weed(m, p, r, k) { const c = r() < .5 ? [.36, .74, .3] : [.72, .4, .26], a = r() * 3; cut(m, p, k * 1.2, k * 1.3, 'weed', c, a); cut(m, p, k * 1.2, k * 1.3, 'weed', V.mul(c, .8), a + 1.5); },
    cup(m, p, r, k) { for (let i = 0; i < 4; i++) dome(m, [p[0] + (r() - .5) * k, p[1] - .05 + (r() - .5) * k * .5, p[2] + (r() - .5) * k], k * .3, k * .34, [.6, .16, .02], [1.5, .72, .1], .8, 'polyp', r); },
    rock(m, p, r, k) { dome(m, [p[0], p[1] - .3, p[2]], k * 1.1, k * 1.2, [.2, .18, .26], [.52, .47, .58], .6, 'fold', r); if (r() < .7) KIND[r() < .5 ? 'flower' : 'lobe'](m, [p[0], p[1] + k * .75, p[2]], r, k * .5); },
    tree(m, p, r, k) { const c = r() < .6 ? [1.15, .62, .34] : [1, .86, .8], a = r(); cut(m, V.add(p, [0, -.2, 0]), k * 2.6, k * 2.8, 'tree', c, a, k * .9); cut(m, V.add(p, [0, -.2, 0]), k * 2.6, k * 2.8, 'tree', V.mul(c, .75), a + 1.4, k * .9); },
    lantern(m, p) { const g = [.56, .6, .58], [x, y, z] = p, o = { col: g, uv: [[.52, .52], [.7, .52], [.7, .7], [.52, .7]] }; m.box(x, y + .1, z, .9, .3, .9, o).box(x, y + .8, z, .34, 1.3, .34, o).box(x, y + 1.5, z, .8, .16, .8, o).box(x, y + 1.82, z, .52, .5, .52, { col: [5, 3.4, 1.7] }).box(x, y + 2.14, z, 1.05, .16, 1.05, o).box(x, y + 2.3, z, .6, .18, .6, o).box(x, y + 2.48, z, .2, .22, .2, o); },
  };
  const MIX = [['lobe', 'lobe', 'flower', 'flower', 'finger', 'plate', 'urchin', 'weed', 'rock', 'cup'], ['tree', 'tree', 'tree', 'cup', 'flower', 'lobe'], ['weed', 'rock', 'urchin', 'lobe'], ['weed', 'rock', 'flower', 'urchin']];

  function chunk(R, no) {
    const s0 = no * CHUNK, bed = new FM.Mesh(), life = new FM.Mesh(), r = FM.rng(900 + no), rows = Array.from({ length: CHUNK / STEP + 1 }, (_, j) => s0 + j * STEP);
    bed.grid(rows.map(s => U.map(u => onBed(s, u))), { ref: (j, i) => onBed(rows[j], U[i], -9), uv: (j, i) => [U[i] * .19 + (Math.abs(U[i]) > 3 ? bedAt(rows[j], U[i]) * .16 : 0), rows[j] * .19], col: (j, i) => bedTone(rows[j], U[i]) });
    for (let i = 0; i < 46; i++) {
      const s = s0 + r() * CHUNK, zone = s > 696 ? 3 : s > 530 ? 2 : s > 334 ? 1 : 0; if (zone > 1 && r() < .5) continue; const list = MIX[zone], kind = list[Math.floor(r() * list.length)], wall = zone === 1, u = wall ? -(4.4 + r() * 6) : (r() < .5 ? -1 : 1) * ((zone === 3 ? 5.4 : zone === 2 ? 4.4 : 3) + r() ** 1.6 * 13);
      if (wall && s > 505 && u > -6 || s > FM.TUBE[0] - 3 && s < FM.TUBE[1] + 6) continue; KIND[kind](life, onBed(s, u), r, kind === 'urchin' ? 1 : .55 + r() * .75 * (Math.abs(u) > 4 ? 1.5 : .8));
    }
    if (s0 + CHUNK > 540 && s0 < 700) for (let s = Math.ceil(s0 / 10.4) * 10.4; s < s0 + CHUNK; s += 10.4) if (s > 545 && s < 690) for (const e of [-1, 1]) KIND.lantern(life, onBed(s + 2.6, e * 4.9));
    const done = { bed: bed.done(R), life: life.done(R) };
    if (s0 + CHUNK > 696) { const road = new FM.Mesh(), S = rows.filter(s => s >= 700); if (S.length > 1) { road.grid(S.map(s => [-3.6, -1.2, 1.2, 3.6].map(u => [WAY.x(s) + u, WAY.y(s) - WAY.gap(s) + .12, -s])), { ref: (j, i) => [0, -999, -S[j]], uv: (j, i) => [i / 3, S[j] / 5.5], col: [.78, .78, .95] }); done.road = road.done(R); } }
    return done;
  }

  // The lava tube: a hole through the last ridge before the bottom drops away.
  function lavaTube(R) {
    const m = new FM.Mesh(), [a, b] = FM.TUBE, C = 18, rows = []; for (let s = a; s <= b; s += 3.5) rows.push(s);
    const at = (s, i, k = 1, back = 0) => { const t = i % C / C * PI * 2, q = k * (1 + (nB(s / 31, i % C / C) - .5) * .5); return WAY.at(s + back, Math.cos(t) * 5.3 * q, Math.sin(t) * (Math.sin(t) > 0 ? 4.7 : 3.9) * q + .3); };
    const P = rows.map(s => Array.from({ length: C + 1 }, (_, i) => at(s, i))), mid = j => WAY.at(rows[j], 0, .3);
    m.grid(P, { ref: (j, i) => V.sub(V.mul(P[j][i], 2), mid(j)), wrap: true, uv: (j, i) => [i / C * 7, rows[j] * .22], col: (j, i) => V.mul(nC(rows[j] / 40, i % C / C) > .56 ? [.62, .34, .3] : [.42, .4, .5], .7 + .6 * nA(rows[j] / 20, i % C / C)) });
    const F = [[1, 0], [1.22, -1.6], [1.7, -.6], [2.6, 1.5], [5.4, 5]], Q = F.map(([k, back]) => Array.from({ length: C + 1 }, (_, i) => at(a, i, k, back))); // the cliff round the mouth
    m.grid(Q, { ref: (j, i) => V.add(Q[j][i], [0, 0, -9]), wrap: true, uv: (j, i) => [Q[j][i][0] * .2, Q[j][i][1] * .2], col: (j, i) => V.mul(V.lerp(ROCK, j === 1 ? [1, .5, .16] : PINK, j === 1 ? .5 + .5 * nC(i % C / C, .3) : .35 * nC(j / 5, i % C / C)), .8 + .35 * nA(j / 5, i % C / C)) });
    const life = new FM.Mesh(), r = FM.rng(77); for (let i = 0; i < 26; i++) { const k = 1.02 + r() * .3, t = r() * C, p = at(a, Math.floor(t), k, -1.2 * r()); KIND.cup(life, p, r, .5 + r() * .6); }
    return { rock: m.done(R), life: life.done(R), glow: Array.from({ length: 90 }, () => { const s = mix(a + 2, b - 1, r()), i = Math.floor(r() * C); return { p: V.lerp(at(s, i), WAY.at(s, 0, .3), .05), f: r() * 6 }; }) };
  }

  // ---------- Models ----------

  function gate(R) {
    const m = new FM.Mesh(), red = [1, .25, .1], old = [.72, .2, .12], black = [.1, .09, .12], uv = [[0, 0], [.5, 0], [.5, .5], [0, .5]];
    for (const s of [-1, 1]) m.loft([[-5.7, .33, black], [-4.5, .33, black], [-4.49, .29, old], [-1.5, .28, red], [2, .27, red], [4.3, .26, red]].map(([y, rx]) => ({ y, rx, x: s * (3.02 - y * .02) })), 8, { col: j => [black, black, old, red, red, [1.1, .3, .12]][j], uv: [0, 0, 1, 3] });
    m.box(0, 3.35, 0, 7.3, .36, .26, { col: red, uv }).box(0, 3.92, 0, .42, .66, .16, { col: [.9, .68, .2], uv }).box(0, 3.92, .02, .3, .52, .16, { col: [.12, .1, .14], uv });
    const beam = (y, h, d, w, col) => { const X = Array.from({ length: 9 }, (_, i) => mix(-w, w, i / 8)), P = X.map(x => [[-d, 0], [d, 0], [d * 1.15, h], [-d * 1.15, h], [-d, 0]].map(([z, q]) => [x, y + q + .42 * (x / 4.6) ** 2, z])); m.grid(P, { ref: j => [X[j], y + h / 2 + .42 * (X[j] / 4.6) ** 2, 0], wrap: true, col, uv: (j, i) => [j / 3, i / 4] }); };
    beam(4.28, .3, .26, 4.3, red); beam(4.58, .26, .34, 4.7, black); return m.done(R);
  }
  function jelly(R) { // a paper lantern that is alive
    const m = new FM.Mesh(), rings = 9; m.loft(Array.from({ length: rings }, (_, j) => { const a = j / (rings - 1) * PI * .56; return { y: Math.cos(a) * .62 - (j === rings - 1 ? .04 : 0), rx: Math.sin(a) * .62 }; }).reverse(), 12, { col: (j, i) => V.mul([1, 1, 1], (j % 2 ? .62 : .26) + (i % 3 ? 0 : .1) + (j === 0 ? .3 : 0)) });
    m.loft([{ y: .02, rx: .1 }, { y: .2, rx: .26 }, { y: .42, rx: .1 }], 6, { col: [.95, .95, .95] }); return m.done(R);
  }
  function angler(R) { // paid by the hour
    const m = new FM.Mesh(), skin = [.42, .28, .34], T = M.rx(PI / 2), rings = [[-.62, .05, .06], [-.5, .12, .16], [-.28, .32, .36], [0, .5, .52], [.24, .53, .56], [.44, .46, .5], [.52, .3, .34]];
    m.loft(rings.map(([y, rx, h]) => ({ y, rx, zf: h * 1.12, zb: h })), 12, { m: T, uv: [0, 0, 2, 2], col: (j, i) => j === 3 || j === 4 ? i % 6 === 3 ? [.85, .9, .95] : [1.05, .86, .05] : V.mul(skin, i === 6 ? 1.4 : 1) });
    m.loft([{ y: .5, rx: .33, zf: .3, zb: .16 }, { y: .56, rx: .27, zf: .22, zb: .1 }], 10, { m: T, col: [.09, .02, .06] });
    for (let i = 0; i < 9; i++) { const t = i / 8 * 2 - 1, x = t * .3; m.poly([[x - .035, .08 - t * t * .06, .56], [x + .035, .08 - t * t * .06, .56], [x, -.1, .6]], { col: [.95, .95, .85], out: [0, 0, 1] }); m.poly([[x - .035, -.26 + t * t * .1, .55], [x + .035, -.26 + t * t * .1, .55], [x, -.09, .6]], { col: [.95, .95, .85], out: [0, 0, 1] }); }
    for (const s of [-1, 1]) { m.loft([{ y: 0, rx: .1 }, { y: .05, rx: .075 }, { y: .07, rx: .01 }], 8, { m: M.mul(M.move(s * .34, .24, .36), M.ry(s * .7), T), col: j => j ? [.05, .05, .06] : [.95, .95, .8] }); m.poly([[s * .48, -.05, .05], [s * .86, .1, -.16], [s * .8, -.2, -.2]], { col: [.6, .4, .42], out: [0, 0, 1] }); }
    m.poly([[0, 0, -.56], [0, .34, -.92], [0, -.3, -.9]], { col: [.6, .4, .42], out: [1, 0, 0] });
    const S = [[0, .5, .1], [0, .82, .22], [0, .98, .5], [0, .98, .84], [0, .84, 1.06]]; for (let i = 1; i < S.length; i++) tube(m, S[i - 1], S[i], .05 - i * .006, skin, skin, .85, 4); return { mesh: m.done(R), tip: [0, .72, 1.1] };
  }
  function octopus(R) {
    const m = new FM.Mesh(), c = [.95, .42, .3], d = [.62, .2, .18];
    m.loft([{ y: .1, rx: .3 }, { y: .32, rx: .26, zf: .28 }, { y: .5, rx: .24, zf: .26 }, { y: .74, rx: .33, zf: .28, z: -.06 }, { y: 1, rx: .3, zf: .26, z: -.12 }, { y: 1.18, rx: .12, z: -.16 }, { y: 1.2, rx: .01, z: -.16 }], 10, { col: (j, i) => V.lerp(c, d, (j * 3 + i * 5) % 7 / 9) });
    for (const s of [-1, 1]) m.box(s * .17, .5, .22, .14, .12, .1, { col: [1, .95, .7] }).box(s * .17, .5, .275, .11, .035, .02, { col: K });
    for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2 + .3, at = q => { const r = .2 + q * 1.15, b = a + Math.sin(q * 4 + k) * .3; return [Math.cos(b) * r, .16 - .16 * Math.sin(q * 3) + (q > .7 ? (q - .7) * 1.3 : 0), Math.sin(b) * r]; }; for (let i = 0; i < 5; i++) tube(m, at(i / 5), at((i + 1) / 5), .13 - i * .022, V.lerp(c, d, i % 2), V.lerp(c, d, (i + 1) % 2), .8, 5); }
    return m.done(R);
  }
  function moray(R) {
    const m = new FM.Mesh(), skin = (j, i) => (i * 5 + j * 3) % 4 ? [.5, .34, .14] : [1, .86, .35], T = M.rx(PI / 2);
    m.loft([[-.5, .02, .03], [-.35, .06, .09], [-.1, .075, .105], [.2, .075, .1], [.34, .06, .08], [.42, .05, .055], [.5, .02, .02]].map(([y, rx, h]) => ({ y, rx, zf: h * .8, zb: h })), 10, { m: T, col: skin });
    m.loft([[.3, .05, .03], [.4, .042, .025], [.49, .015, .01]].map(([y, rx, h]) => ({ y, rx, zf: h, z: .075 })), 8, { m: T, col: skin }); for (const s of [-1, 1]) m.box(s * .05, .045, .4, .014, .022, .022, { col: W }).box(s * .056, .045, .404, .01, .012, .012, { col: K }); return m.done(R);
  }
  function whale(R) {
    const m = new FM.Mesh(), tail = new FM.Mesh(), fin = new FM.Mesh(), back = [.24, .32, .44], pale = [.78, .88, .96], T = M.rx(PI / 2);
    m.loft([[-.47, .012, .014, .014], [-.3, .034, .045, .05], [-.12, .08, .095, .08], [.08, .108, .13, .095], [.24, .1, .125, .08], [.38, .07, .085, .055], [.47, .035, .035, .03], [.5, .01, .01, .01]].map(([y, rx, zf, zb]) => ({ y, rx, zf, zb })), 14, { m: T, uv: [0, 0, 2, 2], col: (j, i) => { const f = Math.abs(i - 7); return j > 2 && f < 3 ? V.mul(pale, f % 2 ? .72 : 1) : f < 4 ? V.lerp(back, pale, .3) : back; } });
    m.poly([[0, .075, -.12], [0, .125, -.17], [0, .06, -.21]], { col: back, out: [1, 0, 0] }); for (const s of [-1, 1]) m.box(s * .088, -.01, .33, .01, .012, .016, { col: K });
    tail.poly([[0, 0, .03], [.17, .01, -.07], [.15, 0, -.1], [0, 0, -.05]], { col: back, out: [0, 1, 0] }).poly([[0, 0, .03], [-.17, .01, -.07], [-.15, 0, -.1], [0, 0, -.05]], { col: back, out: [0, 1, 0] });
    fin.poly([[0, 0, .05], [.16, -.015, .03], [.33, 0, -.1], [.2, 0, -.07], [0, 0, -.05]], { col: [pale, pale, W, back, back], out: [0, 1, 0] });
    const B = m.done(R), F = tail.done(R), P = fin.done(R);
    return (m, t, o) => { R.draw(B, { m, ...o }); R.draw(F, { m: M.mul(m, M.move(0, 0, -.45), M.rx(Math.sin(t) * .42)), ...o }); for (const s of [-1, 1]) R.draw(P, { m: M.mul(m, M.move(s * .085, -.06, .22), M.scale(s, 1, 1), M.rz(-.35 + Math.sin(t * .7 + 1) * .3)), ...o }); };
  }
  function booth(R) { // the toll
    const m = new FM.Mesh(), bar = new FM.Mesh(), w = [.8, .86, .92]; m.box(0, .1, 0, 1.9, .3, 2.3, { col: [1, .8, .1] }).box(0, .75, 0, 1.5, 1.1, 1.9, { col: w }).box(0, 2.75, 0, 1.9, .26, 2.3, { col: [.95, .3, .2] }); for (const [x, z] of [[-.7, -.88], [.7, -.88], [-.7, .88], [.7, .88]]) m.box(x, 1.95, z, .1, 1.4, .1, { col: w });
    m.box(0, 2.58, 0, 1.4, .06, 1.8, { col: [3.4, 3.6, 3.2] }); for (let i = 0; i < 8; i++) bar.box(-.4 - i * .8, 0, 0, .8, .16, .12, { col: i % 2 ? [1, .16, .12] : [1.2, 1.2, 1.2] }); return { hut: m.done(R), bar: bar.done(R) };
  }

  FM.makeReef = R => {
    const pillow = no => { const m = new FM.Mesh(), cu = no % 4 / 4, cv = (no >> 2) / 4, Z = [0, .2, .42, .66, .86, 1], B = [0, .15, .8, 1, .6, 0], Y = [.5, .22, 0, -.22, -.5]; for (const s of [-1, 1]) m.grid(Y.map((y, j) => Z.map((z, i) => [s * .1 * B[i] * [0, .75, 1, .75, 0][j], y, z - .5])), { ref: (j, i) => [-s, 0, Z[i] - .5], uv: (j, i) => [cu + (.004 + .992 * Z[i]) / 4, cv + (.004 + .992 * (.5 - Y[j])) / 4] }); return m.done(R); };
    const chunks = {}, swim = Object.fromEntries(FM.REEF.map((k, i) => [k, () => pillow(i)]));
    return FM.lazy({
      chunk: no => chunks[no] ||= chunk(R, no),
      // The part of the sea bed that can be seen from s. Made as he gets to it.
      bed(s, { ahead = 60, light = 0, t = 0 } = {}) {
        const T = FM.T, list = []; for (let no = Math.max(0, Math.floor((s - 8) / CHUNK)); no * CHUNK < s + ahead; no++) list.push(this.chunk(no));
        for (const c of list) { R.draw(c.bed, { tex: T.rubble }); if (c.road) R.draw(c.road, { tex: T.road }); R.draw(c.life, { tex: T.coral }); }
        if (light > .01) for (const c of list) for (const m of [c.bed, c.life]) R.draw(m, { tex: T.caustic, kind: 3, blend: 2, alpha: light, fogC: [0, 0, 0] });
        if (s + ahead > FM.TUBE[0] && s < FM.TUBE[1] + 8) { R.draw(this.tube.rock, { tex: T.rubble }); R.draw(this.tube.life, { tex: T.coral }); }
      },
    }, { swim: () => FM.lazy({}, swim), gate: () => gate(R), jelly: () => jelly(R), angler: () => angler(R), octopus: () => octopus(R), moray: () => moray(R), whale: () => whale(R), booth: () => booth(R), tube: () => lavaTube(R) });
  };
})(globalThis.FM ??= {});
