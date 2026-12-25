/* hotel.js: the Hotel Ryugu, sea view on all sides. The front with its neon, the
   lobby, the hall with the gold screen, the manageress, and the things in the rooms. */
(FM => {
  'use strict';
  const { V, M, clamp, mix, paint, noise } = FM, PI = Math.PI;

  // ---------- Paint ----------

  const board = (w, h, fn) => { const c = FM.canvas(w, h), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; fn(g); return c; };
  const column = (g, str, x, y, px, face, gap = 1.06) => { g.font = `${px}px ${face}`; [...str].forEach((ch, i) => g.fillText(ch, x, y + i * px * gap)); };

  const neonTex = () => board(256, 128, g => FM.BOARDS.neon.forEach((ch, i) => {
    const x = i % 4 * 64 + 32, y = (i >> 2) * 64 + 34; g.font = `50px ${FM.JPFONT}`; g.lineJoin = 'round';
    for (const [w, a] of [[11, .14], [7, .22], [3.4, .6], [1.6, 1]]) { g.lineWidth = w; g.strokeStyle = `rgba(255,255,255,${a})`; g.strokeText(ch, x, y); }
  }));
  function facadeTex() { // sixteen rooms, some of them up late
    const c = FM.canvas(128, 128), g = c.getContext('2d'), r = FM.rng(31); g.fillStyle = '#8f8b8c'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < .5 ? 'rgba(60,70,80,.16)' : 'rgba(255,255,255,.07)'; g.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r() * 7); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 32, y = j * 32, lit = r(), k = j * 4 + i; g.fillStyle = '#4a4a55'; g.fillRect(x + 3, y + 5, 26, 19); g.fillStyle = lit < .52 ? '#ffd98a' : lit < .64 ? '#9fd0ff' : lit < .72 ? '#ff9fc0' : '#1a2440'; g.fillRect(x + 5, y + 7, 22, 15);
      if (lit < .72) {
        g.fillStyle = '#3a2430'; g.save(); g.translate(x + 9 + r() * 12, y + 17); g.beginPath();
        if (k % 4 === 0) { g.arc(0, -2, 4, PI, 0); g.fill(); for (let q = -3; q < 4; q += 2) g.fillRect(q, -2, 1, 6); } else if (k % 4 === 2) { g.ellipse(0, 0, 7, 3, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-6, 0); g.lineTo(-11, -4); g.lineTo(-11, 4); g.fill(); } else if (k % 4 === 3) { g.ellipse(0, -2, 3, 7, 0, 0, 7); g.fill(); g.fillRect(-1, -13, 2, 6); }
        g.restore(); g.fillStyle = 'rgba(120,40,50,.5)'; if (r() < .5) g.fillRect(x + 5, y + 7, 5, 15); if (r() < .5) g.fillRect(x + 22, y + 7, 5, 15);
      }
      g.fillStyle = '#4a4a55'; g.fillRect(x + 15.5, y + 7, 1.4, 15); g.fillStyle = '#b9b4b2'; g.fillRect(x + 1, y + 26, 30, 3); g.fillStyle = '#6d696d'; g.fillRect(x + 1, y + 29, 30, 1.5); if (k % 3 === 1) { g.fillStyle = '#d8d6d2'; g.fillRect(x + 20, y + 22, 8, 5); g.fillStyle = '#7d7b7b'; g.fillRect(x + 22, y + 23, 4, 3); }
    }
    return c;
  }
  // The parties expected today, one board for each.
  const partyTex = () => board(256, 256, g => FM.BOARDS.party.forEach(([head, body, foot], i) => {
    const x = i * 64; g.fillStyle = '#5d3a22'; g.fillRect(x + 2, 0, 60, 256); g.fillStyle = '#0d0c10'; g.fillRect(x + 6, 5, 52, 246); g.fillStyle = '#ff6d5a'; column(g, head, x + 32, 26, 22, FM.MINCHO); g.fillStyle = '#fff'; const px = Math.min(30, 148 / ([...body].length * 1.06)); column(g, body, x + 32, 74 + px / 2, px, FM.MINCHO); if (foot) { g.fillStyle = '#ffe08a'; column(g, foot, x + 32, 226, 13, FM.MINCHO); }
  }));
  const signTex = () => board(256, 256, g => FM.BOARDS.signs.forEach(([jp, en, ground, ink], i) => {
    const y = i * 64; g.fillStyle = ground; g.fillRect(0, y, 256, 64); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(5, y + 5, 246, 54); g.fillStyle = ink; g.font = `26px ${FM.JPFONT}`; g.fillText(jp, 128, y + 24, 236); g.font = `bold 15px Arial, Helvetica, sans-serif`; g.fillText(en, 128, y + 47, 236);
  }));
  const carpetTex = () => { const n = noise(8, 55); return paint(64, 64, (u, v) => { const a = Math.hypot(u - .5, v - .5), b = Math.hypot((u + .5) % 1 - .5, (v + .5) % 1 - .5), s = .9 + .2 * n(u, v), c = Math.abs(a - .3) < .035 || a < .08 ? [.95, .7, .22] : Math.abs(b - .22) < .03 ? [.2, .5, .46] : b < .1 ? [.95, .45, .3] : (Math.floor(u * 16) + Math.floor(v * 16)) % 2 ? [.5, .08, .16] : [.42, .05, .14]; return V.mul(c, s); }); };
  const tatamiTex = () => { const n = noise(16, 56); return paint(64, 64, (u, v, x, y) => { if (x < 4 || x > 60) return [.13, .2, .16]; if (y < 1) return [.4, .38, .2]; const s = .84 + .16 * n(u, v) + (y % 2 ? .06 : 0) - (x % 8 === 0 ? .05 : 0); return [.74 * s, .72 * s, .42 * s]; }); };
  function goldTex() { // a pine, some clouds, the sea. Every hotel has one
    const c = paint(128, 128, (u, v, x, y) => { const k = (Math.floor(x / 16) * 7 + Math.floor(y / 16) * 13) % 5 / 5, edge = x % 16 < 1 || y % 16 < 1 ? .86 : 1, s = (.86 + .16 * k) * edge; return [1 * s, .77 * s, .3 * s]; }), g = c.getContext('2d');
    g.strokeStyle = '#3d2a1e'; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(26, 128); g.quadraticCurveTo(20, 84, 48, 66); g.quadraticCurveTo(70, 52, 62, 34); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(46, 68); g.quadraticCurveTo(76, 66, 98, 56); g.stroke();
    for (const [x, y, w] of [[62, 28, 26], [36, 54, 20], [98, 52, 24], [82, 38, 16], [22, 78, 15]]) { g.fillStyle = '#17492f'; g.beginPath(); g.ellipse(x, y, w, w * .36, 0, 0, 7); g.fill(); g.fillStyle = '#2f7d4a'; g.beginPath(); g.ellipse(x - 2, y - 3, w * .8, w * .22, 0, 0, 7); g.fill(); }
    for (let j = 0; j < 3; j++) for (let i = -1; i < 9; i++) for (const [r, q] of [[9, '#1f5f9c'], [6.4, '#e9f4ff'], [4, '#1f5f9c']]) { g.fillStyle = q; g.beginPath(); g.arc(i * 16 + j % 2 * 8, 112 + j * 8, r, PI, 0); g.fill(); } return c;
  }
  const wallTex = () => { const n = noise(16, 57); return paint(64, 64, (u, v, x) => { const s = .92 + .14 * n(u, v); return v > .7 ? V.mul(x % 16 < 1 ? [.2, .11, .07] : [.44, .26, .15], s) : v > .67 ? [.28, .16, .09] : (Math.floor(u * 8) % 2 ? [.93, .87, .72] : [.9, .83, .67]).map(q => q * s); }); };
  const clockTex = () => board(64, 64, g => { g.fillStyle = '#c99a3c'; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = '#fbf8ee'; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill(); g.fillStyle = '#1b1210'; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, q = i % 3 ? 2 : 4; g.fillRect(32 + Math.cos(a) * 23 - q / 2, 32 + Math.sin(a) * 23 - q / 2, q, q); } });
  const keyTex = () => board(64, 64, g => { g.fillStyle = '#3b2115'; g.fillRect(0, 0, 64, 64); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = '#1a0d08'; g.fillRect(i * 16 + 2, j * 16 + 2, 12, 12); if ((i * 3 + j * 5) % 4) { g.fillStyle = '#e8c15a'; g.fillRect(i * 16 + 7, j * 16 + 4, 2, 4); g.fillStyle = '#c8281e'; g.fillRect(i * 16 + 6, j * 16 + 8, 4, 5); } } });
  const robeTex = () => board(64, 64, g => { // cranes would have been usual; these are bream
    g.fillStyle = '#1f8f86'; g.fillRect(0, 0, 64, 64); for (let j = 0; j < 5; j++) for (let i = -1; i < 5; i++) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.4; g.beginPath(); g.arc(i * 16 + j % 2 * 8, j * 16 + 8, 7, PI, 0); g.stroke(); }
    for (const [x, y, f] of [[16, 18, 1], [46, 44, -1], [50, 10, -1], [14, 52, 1]]) { g.fillStyle = '#ff8f7a'; g.beginPath(); g.ellipse(x, y, 8, 4.4, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 6 * f, y); g.lineTo(x - 12 * f, y - 5); g.lineTo(x - 12 * f, y + 5); g.fill(); g.fillStyle = '#ffe28a'; g.fillRect(x + 3 * f, y - 2, 2, 2); }
  });

  FM.boardArt = R => ({ neon: () => R.texture(neonTex()), party: () => R.texture(partyTex()), signs: () => R.texture(signTex()) });
  FM.hotelArt = R => ({
    facade: () => R.texture(facadeTex(), { mip: true }), carpet: () => R.texture(carpetTex(), { mip: true }), tatami: () => R.texture(tatamiTex(), { mip: true }),
    gold: () => R.texture(goldTex()), wall: () => R.texture(wallTex()), clock: () => R.texture(clockTex()), keys: () => R.texture(keyTex()),
  });

  // ---------- The front ----------

  const RED = [.92, .2, .12], TILE = [.1, .5, .46], CREAM = [.92, .88, .8], WOOD = [.42, .24, .14], GOLD = [1, .78, .26];

  // A palace roof: hollow in the slope and turned up at the corners.
  function roof(m, w, d, y, h, col, ridge = .42) {
    const N = 10, at = (i, j, s) => { const u = i / N * 2 - 1, q = j / 4, x = u * mix(w, w * ridge, q ** .8), z = s * d * (1 - q); return [x, y + h * q ** 1.55 + .16 * h * (1 - q) * Math.abs(u) ** 3, z]; };
    for (const s of [-1, 1]) m.grid([0, 1, 2, 3, 4].map(j => Array.from({ length: N + 1 }, (_, i) => at(i, j, s))), { ref: () => [0, y - 9, 0], col: (j, i) => V.mul(col, (i % 2 ? .82 : 1.1) * (.75 + j * .09)) });
    for (const s of [0, N]) m.grid([-1, 1].map(e => [0, 1, 2, 3, 4].map(j => at(s, j, e))), { ref: () => [0, y - 9, 0], col: V.mul(col, .8) }); m.box(0, y + h + .1, 0, w * ridge * 2 + .3, .34, .5, { col: V.mul(col, 1.3) });
  }
  function front(R) {
    const slab = new FM.Mesh(), trim = new FM.Mesh(), glow = new FM.Mesh(), wall = (a, b, c, d, u, out) => slab.poly([a, b, c, d], { uv: [[0, 0], [u, 0], [u, 1.25], [0, 1.25]], out });
    wall([-17, 19, 0], [17, 19, 0], [17, 5, 0], [-17, 5, 0], 3.5, [0, 0, 1]); for (const s of [-1, 1]) wall([s * 17, 19, 0], [s * 17, 19, -10], [s * 17, 5, -10], [s * 17, 5, 0], 1, [s, 0, 0]);
    trim.box(0, 19.2, -5, 34.6, .5, 10.6, { col: CREAM }).box(0, 5, .4, 35, .5, 1.6, { col: RED }).box(0, 2.4, -5, 33.6, 4.8, 9.4, { col: [.3, .26, .3] }).box(0, 21, -4.6, 17, 3.2, 6, { col: [.98, .94, .88] });
    for (let i = 0; i < 9; i++) trim.box(-8 + i * 2, 21, -1.55, .34, 3.2, .16, { col: RED }); roof(trim, 11.5, 5.4, 22.4, 4.2, TILE); trim.box(0, 17, .22, 23.6, 4.6, .2, { col: [.05, .04, .1] });
    for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) glow.poly([[-16 + i * 4.1, 4.2, -.2], [-12.7 + i * 4.1, 4.2, -.2], [-12.7 + i * 4.1, .5, -.2], [-16 + i * 4.1, .5, -.2]], { col: [[1, .78, .42], [1, .78, .42], [.7, .36, .16], [.7, .36, .16]], out: [0, 0, 1] });
    glow.poly([[-2.6, 4, -.15], [2.6, 4, -.15], [2.6, .1, -.15], [-2.6, .1, -.15]], { col: [[1, .94, .72], [1, .94, .72], [1, .66, .3], [1, .66, .3]], out: [0, 0, 1] });
    for (const x of [-4, 4]) for (const z of [1.2, 5.6]) trim.loft([{ y: 0, rx: .5 }, { y: .4, rx: .5 }, { y: .42, rx: .33 }, { y: 4.3, rx: .3 }, { y: 4.6, rx: .5 }], 8, { m: M.move(x, 0, z), col: j => j < 2 ? [.6, .6, .62] : RED });
    trim.box(0, 4.75, 3.2, 10, .4, 6.6, { col: RED }); const porch = new FM.Mesh(); roof(porch, 6, 4.2, 5, 2.1, TILE, .5); trim.box(0, .1, 3.6, 9, .2, 7.4, { col: [.7, .68, .7] }).box(0, .22, 3.6, 3, .04, 7.4, { col: [.8, .1, .14] });
    return { slab: slab.done(R), trim: trim.done(R), glow: glow.done(R), porch: porch.done(R) };
  }

  // ---------- Indoors ----------

  const plane = (m, a, b, c, d, u, v, out, col) => m.poly([a, b, c, d], { uv: [[0, 0], [u, 0], [u, v], [0, v]], out, col });
  // Floors in squares, or the textures swim too much even for this console.
  const tiles = (m, x0, x1, z0, z1, y, k, step = 2) => { for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) m.poly([[x, y, z], [x + step, y, z], [x + step, y, z + step], [x, y, z + step]], { uv: [[x * k, z * k], [(x + step) * k, z * k], [(x + step) * k, (z + step) * k], [x * k, (z + step) * k]], out: [0, 1, 0] }); };
  function room(R, { x, z0, z1, h, floor, back = true, sea = [] }) {
    const f = new FM.Mesh(), w = new FM.Mesh(), c = new FM.Mesh(), glass = new FM.Mesh(); tiles(f, -x, x, z0, z1, 0, floor);
    for (let q = -x; q < x; q += 2) { if (back) plane(w, [q, h, z0], [q + 2, h, z0], [q + 2, 0, z0], [q, 0, z0], 1, 1, [0, 0, 1]); plane(w, [q, h, z1], [q + 2, h, z1], [q + 2, 0, z1], [q, 0, z1], 1, 1, [0, 0, -1]); }
    for (let q = z0; q < z1; q += 2) for (const s of [-1, 1]) if (sea.includes(s) && q > z0 && q < z1 - 2) { // a window, and the sea in it
      glass.poly([[s * x, h - .5, q + .1], [s * x, h - .5, q + 1.9], [s * x, .7, q + 1.9], [s * x, .7, q + .1]], { col: [[.1, .34, .58], [.1, .34, .58], [.02, .1, .26], [.02, .1, .26]], out: [-s, 0, 0] }); c.box(s * x, h / 2, q, .16, h, .16, { col: WOOD }).box(s * x, .35, q + 1, .2, .7, 2, { col: WOOD }).box(s * x, h - .25, q + 1, .2, .5, 2, { col: CREAM });
    } else plane(w, [s * x, h, q], [s * x, h, q + 2], [s * x, 0, q + 2], [s * x, 0, q], 1, 1, [-s, 0, 0]);
    for (let q = -x; q < x; q += 2) for (let r = z0; r < z1; r += 2) c.poly([[q, h, r], [q + 2, h, r], [q + 2, h, r + 2], [q, h, r + 2]], { col: (q + r) % 4 ? [.74, .68, .58] : [.8, .75, .64], out: [0, -1, 0] });
    return { floor: f.done(R), wall: w.done(R), trim: c.done(R), glass: glass.i.length ? glass.done(R) : null };
  }
  function desk(R) {
    const m = new FM.Mesh(), k = new FM.Mesh(); m.box(0, .5, 0, 6, 1, .9, { col: WOOD }).box(0, 1.04, .04, 6.3, .1, 1.1, { col: [.86, .84, .82] }); for (let i = 0; i < 7; i++) m.box(-2.7 + i * .9, .5, .47, .6, .7, .04, { col: [.56, .33, .2] });
    m.loft([{ y: 1.09, rx: .1 }, { y: 1.15, rx: .085 }, { y: 1.2, rx: .02 }], 8, { m: M.move(.9, 0, .2), col: GOLD }).box(-.5, 1.12, .2, .5, .05, .34, { col: [.6, .1, .12] }).box(-.5, 1.15, .2, .44, .02, .3, { col: [.98, .96, .9] });
    plane(k, [-1.5, 2.55, -2.3], [1.5, 2.55, -2.3], [1.5, 1.25, -2.3], [-1.5, 1.25, -2.3], 2, 1, [0, 0, 1]); return { wood: m.done(R), keys: k.done(R) };
  }
  function clocks(R) { const m = new FM.Mesh(); m.poly([[-.5, .5, 0], [.5, .5, 0], [.5, -.5, 0], [-.5, -.5, 0]], { out: [0, 0, 1] }); return m.done(R); }
  function trophy(R) { // the one that did not get away
    const m = new FM.Mesh(), rub = [.2, .34, .24]; m.loft([{ y: 0, rx: .5, zf: .62 }, { y: .08, rx: .44, zf: .56 }], 8, { m: M.rx(PI / 2), col: WOOD }); m.loft([{ y: -.3, rx: .13, zf: .17 }, { y: -.12, rx: .12, zf: .14 }, { y: .3, rx: .13, zf: .15 }, { y: .32, rx: .1, zf: .12 }], 8, { m: M.move(0, .02, .2), col: rub }).loft([{ y: 0, rx: .12, zf: .1 }, { y: .26, rx: .11, zf: .1 }, { y: .34, rx: .04 }], 8, { m: M.mul(M.move(0, -.24, .22), M.rx(PI / 2)), col: rub }).box(0, -.5, .1, .4, .1, .03, { col: GOLD }); return m.done(R);
  }
  function slippers(R) { const m = new FM.Mesh(), c = [.7, .1, .16]; for (const s of [-1, 1]) m.box(s * .07, .012, 0, .1, .024, .27, { col: [.86, .72, .5] }).loft([{ y: 0, rx: .056, zf: .055, zb: .0 }, { y: .12, rx: .054, zf: .035, zb: 0 }], 8, { m: M.mul(M.move(s * .07, .02, -.02), M.rx(PI / 2), M.ry(PI)), col: c }); return m.done(R); }
  function tie(R) { // for a marlin: the neck is just behind the gills
    const m = new FM.Mesh(), stripe = j => j % 2 ? [.95, .95, .95] : [.6, .6, .66], T = M.rx(PI / 2); m.loft([{ y: .165, rx: .06, zf: .1, zb: .11 }, { y: .19, rx: .058, zf: .095, zb: .108 }], 12, { m: T, col: [1, 1, 1] });
    const rows = [[.2, .02], [.165, .013], [.1, .02], [.03, .025], [-.04, .03], [-.11, .034], [-.15, .003]]; m.grid(rows.map(([z, w]) => [-1, 0, 1].map(i => [i * w, -.108 - (i ? 0 : .006), z])), { ref: j => [0, 0, rows[j][0]], col: stripe }); return m.done(R);
  }
  function box(R) { // the tamatebako. Do not open it
    const m = new FM.Mesh(), black = [.1, .06, .08]; m.box(0, .13, 0, .46, .26, .34, { col: black }).box(0, .29, 0, .5, .07, .38, { col: [.16, .09, .11] }).box(0, .255, 0, .475, .014, .355, { col: GOLD }); for (const s of [-1, 1]) m.box(s * .13, .165, 0, .035, .335, .4, { col: RED });
    m.box(0, .335, 0, .5, .014, .035, { col: RED }); for (const s of [-1, 1]) m.poly([[0, .345, 0], [s * .12, .42, .05], [s * .15, .36, .02], [s * .11, .33, -.03]], { col: [1, .3, .2], out: [0, 1, 0] }).poly([[0, .34, .02], [s * .05, .33, .18], [s * .1, .33, .17]], { col: RED, out: [0, 1, 0] }); for (let i = 0; i < 5; i++) m.box(-.16 + i * .08, .1 + i % 2 * .05, .172, .035, .035, .004, { col: GOLD }); return m.done(R);
  }
  function stage(R) {
    const m = new FM.Mesh(), s = new FM.Mesh(), k = new FM.Mesh(), ball = new FM.Mesh(), mic = new FM.Mesh(), tray = new FM.Mesh(), cushion = new FM.Mesh();
    m.box(0, .15, -3.1, 11, .3, 3.4, { col: [.5, .3, .18] }).box(0, .31, -3.1, 11.1, .03, 3.5, { col: [.72, .48, .3] }); for (let i = 0; i < 6; i++) { const a = -4.5 + i * 1.5, za = i % 2 ? -4.45 : -4.15, zb = i % 2 ? -4.15 : -4.45; s.poly([[a, 2.9, za], [a + 1.5, 2.9, zb], [a + 1.5, .32, zb], [a, .32, za]], { uv: [[i / 6, 0], [(i + 1) / 6, 0], [(i + 1) / 6, 1], [i / 6, 1]], out: [0, 0, 1] }); m.box(a, 1.6, za, .06, 2.62, .06, { col: [.1, .05, .06] }); }
    k.box(0, .55, 0, 1, 1.1, .6, { col: [.26, .22, .26] }).box(0, 1.5, 0, .9, .8, .55, { col: [.16, .14, .17] }).box(0, 1.52, .28, .74, .58, .02, { col: [2.4, 1.2, 1.6] }).box(-.25, .75, .31, .34, .5, .02, { col: [.08, .08, .09] }).box(.25, .75, .31, .34, .5, .02, { col: [.08, .08, .09] }); for (let i = 0; i < 6; i++) k.box(-.35 + i * .14, .36, .31, .08, .08, .02, { col: [[2, .5, .4], [2, 1.7, .4], [.5, 2, .7], [.5, 1.2, 2.4]][i % 4] });
    ball.loft(Array.from({ length: 9 }, (_, j) => { const a = (j / 8 - .5) * PI; return { y: Math.sin(a) * .34, rx: Math.max(.01, Math.cos(a) * .34) }; }), 14, { col: (j, i) => { const q = (i * 5 + j * 7) % 6; return q < 1 ? [2.4, 2.4, 2.6] : q < 3 ? [.9, .95, 1.1] : [.36, .4, .5]; } }).box(0, .7, 0, .03, .8, .03, { col: [.4, .4, .4] });
    mic.loft([{ y: 0, rx: .014 }, { y: .13, rx: .02 }, { y: .14, rx: .032 }, { y: .175, rx: .034 }, { y: .2, rx: .016 }], 8, { col: j => j < 2 ? [.1, .1, .12] : [.8, .82, .86] });
    tray.box(0, .26, 0, .5, .03, .42, { col: [.5, .06, .07] }); for (const x of [-.2, .2]) tray.box(x, .13, 0, .03, .26, .36, { col: [.12, .05, .06] }); tray.poly([[0, .42, .02], [.085, .285, .04], [-.085, .285, .04]], { col: [.98, .98, .95], out: [0, 0, 1] }).box(0, .31, .05, .07, .05, .01, { col: [.07, .12, .08] }).loft([{ y: .275, rx: .05 }, { y: .34, rx: .065 }], 8, { m: M.move(.16, 0, -.08), col: [.3, .5, .8] });
    cushion.loft([{ y: 0, rx: .3 }, { y: .05, rx: .34, sq: .4 }, { y: .1, rx: .3, sq: .4 }, { y: .11, rx: .02 }], 12, { col: [.62, .2, .46] }); return { stage: m.done(R), screen: s.done(R), machine: k.done(R), ball: ball.done(R), mic: mic.done(R), tray: tray.done(R), cushion: cushion.done(R) };
  }
  function camera(R) { const m = new FM.Mesh(), k = [.12, .12, .14]; m.box(0, 0, 0, .17, .11, .06, { col: k }).box(0, .07, -.005, .06, .04, .05, { col: k }).box(0, .098, .005, .075, .035, .045, { col: [1.4, 1.4, 1.5] }).loft([{ y: .02, rx: .045 }, { y: .11, rx: .042 }, { y: .112, rx: .03 }, { y: .1, rx: .005 }], 8, { m: M.rx(PI / 2), col: j => j > 1 ? [.3, .4, .7] : [.2, .2, .23] }); return m.done(R); } // Bob's
  function shrine(R) { // what becomes of a vending machine if everybody is polite to it for long enough
    const m = new FM.Mesh(), N = 14, rope = Array.from({ length: N + 1 }, (_, i) => { const u = i / N * 2 - 1; return [u * .72, 2.02 - .1 * (1 - u * u), .46]; }), straw = [.95, .84, .52];
    m.grid(rope.map(([x, y, z], i) => Array.from({ length: 7 }, (_, k) => { const a = k / 6 * PI * 2, r = .075 * (1 - .55 * Math.abs(i / N * 2 - 1) ** 3) * (1 + .22 * Math.sin(a * 2 + i * 1.6)); return [x, y + Math.sin(a) * r, z + Math.cos(a) * r]; })), { ref: j => rope[j], wrap: true, col: (j, k) => V.mul(straw, (j + k) % 3 ? 1 : .68) });
    for (const x of [-.42, -.14, .14, .42]) { const y = 1.86; m.poly([[x - .05, y, .5], [x + .03, y, .5], [x + .03, y - .13, .5], [x - .05, y - .1, .5]], { col: [1.1, 1.1, 1.05], out: [0, 0, 1] }).poly([[x - .01, y - .11, .51], [x + .08, y - .13, .51], [x + .08, y - .26, .51], [x - .01, y - .22, .51]], { col: [1.1, 1.1, 1.05], out: [0, 0, 1] }).poly([[x - .06, y - .22, .5], [x + .03, y - .24, .5], [x + .03, y - .4, .5], [x - .06, y - .34, .5]], { col: [1.1, 1.1, 1.05], out: [0, 0, 1] }); }
    m.box(0, .24, 1.15, 1.3, .48, .5, { col: WOOD }); for (let i = 0; i < 7; i++) m.box(-.54 + i * .18, .5, 1.15, .07, .05, .46, { col: [.62, .4, .24] }); for (const s of [-1, 1]) m.box(s * 1, .5, .9, .34, 1, .34, { col: [.6, .6, .6] }).box(s * 1, 1.12, .9, .3, .26, .3, { col: [3, 2.2, 1.2] }).box(s * 1, 1.32, .9, .52, .12, .52, { col: [.6, .6, .6] }); return m.done(R);
  }

  function scale(R) { // for weighing what has been caught. The chair is not deducted
    const m = new FM.Mesh(), flat = M.mul(M.move(0, 2.9, .1), M.rx(PI / 2)); for (const s of [-1, 1]) m.box(s * 1.15, 1.65, 0, .13, 3.3, .13, { col: RED }).box(s * 1.15, .06, 0, .46, .12, .9, { col: WOOD }); m.box(0, 3.36, 0, 2.8, .14, .16, { col: RED }).box(0, 3.47, 0, 3.1, .08, .3, { col: TILE });
    m.loft([{ y: -.06, rx: .36 }, { y: .05, rx: .36 }, { y: .051, rx: .31 }, { y: .04, rx: .005 }], 18, { m: flat, col: j => j > 1 ? [1.15, 1.12, 1.02] : GOLD }); for (let i = 0; i < 12; i++) m.box(0, .25, .062, .016, .06, .01, { m: M.mul(M.move(0, 2.9, .1), M.rz(i * PI / 6)), col: [.1, .08, .1] });
    return m.box(0, .1, .07, .022, .24, .01, { m: M.mul(M.move(0, 2.9, .1), M.rz(-2.35)), col: RED }).box(0, 2.5, .1, .05, .16, .05, { col: [.7, .72, .76] }).done(R);
  }
  function rope(R) { const m = new FM.Mesh(); for (const s of [-1, 1]) for (const z of [-.24, .16]) m.loft([{ y: 0, rx: .012 }, { y: 1.12, rx: .012 }], 5, { m: M.bone([0, -.03, 0], [s * .29, -1.12, z], [0, 0, 1]), col: [.93, .86, .66] }); return m.done(R); } // from the hook to the arms of the chair

  // The manageress. She has been here for some time.
  const otohime = R => FM.person(R, { robe: true, skin: [.97, .8, .68], shoe: [.8, .15, .2], sash: [.98, .76, .28], size: 1.02, sleeve: [.98, .5, .56], cuff: .46, cloth: robeTex(), face: { skin: '#f6cdb0', hair: '#120c14', eyes: 'happy' }, cap: (m, tube) => {
    const hair = [.07, .05, .09]; tube(m, [[-.34, .05, .0, .1], [-.1, .1, .0, .12], [.1, .1, .01, .115], [.19, .094, .07, .108], [.24, .06, .055, .066], [.262, .01]], 12, { col: hair });
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, b = (i + 1) / 7 * PI * 2, p = q => [s * (.07 + Math.cos(q) * .062), .315 + Math.sin(q) * .075, -.02]; m.loft([{ y: 0, rx: .018 }, { y: .062, rx: .018 }], 5, { m: M.bone(p(a), p(b), [0, .1, 1]), col: hair }); }
    m.box(0, .245, .062, .13, .03, .03, { col: GOLD }).box(0, .285, .06, .03, .07, .02, { col: GOLD }); for (const s of [-1, 1]) m.box(s * .105, .2, .03, .02, .09, .02, { col: GOLD }).box(s * .105, .145, .03, .03, .03, .03, { col: [1, .4, .45] });
  } });

  FM.makeDeep = R => {
    for (const k in FM.T) FM.soon(() => FM.T[k]);
    let set; const prop = k => [k, () => (set ||= stage(R))[k]]; // the things on the stage come together
    return FM.lazy(FM.makeReef(R), {
      front: () => front(R), desk: () => desk(R), dial: () => clocks(R), trophy: () => trophy(R), slippers: () => slippers(R), tie: () => tie(R), box: () => box(R), camera: () => camera(R), shrine: () => shrine(R), scale: () => scale(R), rope: () => rope(R),
      ...Object.fromEntries(['stage', 'screen', 'machine', 'ball', 'mic', 'tray', 'cushion'].map(prop)), otohime: () => otohime(R),
      lobby: () => room(R, { x: 8, z0: -6, z1: 8, h: 4.6, floor: .5, sea: [-1] }), hall: () => room(R, { x: 6, z0: -5, z1: 11, h: 4.4, floor: .5, sea: [-1, 1] }),
      quad: () => { const m = new FM.Mesh(); m.poly([[-.5, .5, 0], [.5, .5, 0], [.5, -.5, 0], [-.5, -.5, 0]], { out: [0, 0, 1] }); return m.done(R); },
    });
  };
})(globalThis.FM ??= {});
