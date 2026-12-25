/* people.js: everyone who is not the Master, and the harbour they stand in.
   A townsperson is a few solid pieces with straight arms, so a dozen of them can
   exercise or dance at once. Local space: feet at 0, facing +z. */
(FM => {
  'use strict';
  const { V, M, clamp, mix } = FM;

  // ---------- Faces and cloth ----------

  // A face wraps round the head: the front is u = .5, the chin is at the bottom.
  function mug({ skin, hair, eyes = 'dot', burn, mouth = 1 }) {
    const c = FM.canvas(64, 64), g = c.getContext('2d'), ink = '#1b1210';
    g.fillStyle = skin; g.fillRect(0, 0, 64, 64);
    if (burn) { g.fillStyle = burn; g.fillRect(32, 0, 32, 64); }
    if (hair) { g.fillStyle = hair; g.fillRect(0, 0, 64, 13); g.fillRect(0, 0, 17, 46); g.fillRect(47, 0, 17, 46); }
    g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 1.6;
    if (eyes === 'dot') { g.fillRect(26, 28, 3, 4); g.fillRect(35, 28, 3, 4); }
    if (eyes === 'happy') for (const x of [27, 37]) { g.beginPath(); g.arc(x, 31, 2.6, Math.PI, 0); g.stroke(); }
    if (eyes === 'shades') { g.fillRect(20, 26, 24, 2); g.fillRect(23, 26, 8, 7); g.fillRect(33, 26, 8, 7); g.fillStyle = '#7fb6ff'; g.fillRect(24, 27, 2, 2); g.fillRect(34, 27, 2, 2); }
    if (eyes === 'glasses') { g.fillStyle = '#fff'; for (const x of [27, 37]) { g.beginPath(); g.arc(x, 30, 4.4, 0, 7); g.fill(); g.stroke(); } g.fillStyle = ink; g.fillRect(26, 29, 2, 3); g.fillRect(36, 29, 2, 3); }
    g.strokeStyle = '#8e2f22'; g.lineWidth = 2; g.beginPath(); if (mouth) g.arc(32, 41, 4.5, .35, Math.PI - .35); else { g.moveTo(29, 45); g.lineTo(35, 45); } g.stroke();
    return c;
  }
  function print(ground, petal, leaf) { // hibiscus cotton
    const c = FM.canvas(64, 64), g = c.getContext('2d'); g.fillStyle = ground; g.fillRect(0, 0, 64, 64);
    for (const [x, y, a] of [[14, 14, 0], [46, 26, 1.2], [20, 48, 2.2], [52, 58, .5]]) for (const oy of [0, -64]) { g.fillStyle = leaf; g.beginPath(); g.ellipse(x + 8, y + oy + 5, 8, 3, a, 0, 7); g.fill(); FM.hibiscus(g, x, y + oy, 9, a, petal, '#ffd35c'); }
    return c;
  }
  function yukata() { // white waves on indigo, tinted per dancer
    const c = FM.canvas(64, 64), g = c.getContext('2d'); g.fillStyle = '#6d7fd0'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 2;
    for (let j = 0; j < 5; j++) for (let i = -1; i < 5; i++) for (const r of [9, 5]) { g.beginPath(); g.arc(i * 21 + j % 2 * 10, j * 16 + 9, r, Math.PI, 0); g.stroke(); }
    return c;
  }

  // ---------- Bodies ----------

  function person(R, o) {
    const lower = new FM.Mesh(), plain = new FM.Mesh(), top = new FM.Mesh(), head = new FM.Mesh(), cap = new FM.Mesh(), arm = new FM.Mesh(), k = o.fat || 1, { skin } = o;
    const tube = (m, rows, n, x) => m.loft(rows.map(([y, r, zf = r, zb = zf]) => ({ y, rx: r, zf, zb })), n, x);
    if (o.robe) {
      tube(lower, [[.08, .2 * k, .17 * k], [.3, .2 * k, .165 * k], [.62, .185 * k, .15 * k], [.96, .166 * k, .13 * k]], 10, { uv: [0, 0, 2, 2] });
      for (const s of [-1, 1]) plain.box(s * .085, .04, .06, .09, .07, .24, { col: o.shoe });
    } else for (const s of [-1, 1]) {
      const m = M.move(s * .095, 0, 0);
      tube(plain, [[.05, .046], [.28, .062], [.46, .055], [.62, .075]], 8, { m, col: j => j < 2 && o.socks || skin }).box(s * .1, .035, .05, .095, .07, .24, { col: o.shoe });
      tube(plain, [[.47, .098], [.7, .115], [.96, .105]], 8, { m, col: o.shorts });
    }
    tube(top, [[.86, .168 * k, .125 * k * k, .115], [1.02, .172 * k, .135 * k * k, .112], [1.2, .186, .125 * k, .112], [1.33, .186, .105], [1.41, .085, .075]], 12, { uv: [0, 0, 2, 2], col: o.vest ? (j, i) => j > 2 && (i < 3 || i > 9) ? skin : [1, 1, 1] : undefined });
    if (o.sash) tube(plain, [[.98, .178, .145], [1.12, .186, .145]], 10, { col: o.sash });
    head.loft([[-.045, .044, .044, .05], [.004, .045, .07, .05], [.02, .066, .086, .062], [.06, .080, .094, .082], [.10, .085, .097, .092], [.16, .085, .092, .098], [.20, .072, .074, .084], [.232, .044, .044, .05], [.24, .004]]
      .map(([y, rx, zf, zb]) => ({ y, rx, zf, zb, v: 1 - Math.max(y, 0) / .24, bump: u => Math.abs(u - .5) < .02 && y > .06 && y < .12 ? [0, 0, .016] : null })), 14);
    o.cap?.(cap, tube);
    const cuff = o.cuff || .2;
    tube(arm, [[-.05, .02], [-.02, .056], [.08, .062], [cuff, o.robe ? .075 : .062], [cuff + .002, .043], [.36, .040], [.5, .032], [.555, .044], [.6, .036], [.62, .008]], 8, { col: j => j < 4 ? o.sleeve : skin });
    const done = m => m.i.length ? m.done(R) : null;
    return { lower: done(lower), plain: done(plain), top: done(top), head: done(head), cap: done(cap), arm: done(arm), size: o.size || 1, face: R.texture(mug(o.face)), cloth: R.texture(o.cloth) };
  }

  FM.person = person;

  const tan = [.80, .56, .40], pale = [.93, .74, .60], black = [.09, .07, .08], white = [.96, .96, .94], straw = [.90, .76, .44];
  FM.makeFolk = R => FM.lazy({}, {
    auntie: () => person(R, { robe: true, fat: 1.28, skin: [.72, .47, .33], shoe: [.9, .6, .2], size: .94, sleeve: [.52, .18, .50], cloth: print('#7c2b78', '#ffd9ec', '#3c8a4a'), face: { skin: '#b8784f', hair: '#3a2f33', eyes: 'happy' },
      cap: (m, tube) => { tube(m, [[.12, .094, .02, .106], [.19, .092, .06, .104], [.235, .06, .05, .07], [.262, .01]], 12, { col: [.24, .20, .22] }); tube(m, [[0, .01], [.02, .05], [.07, .055], [.1, .01]], 8, { m: M.move(0, .225, -.05), col: [.30, .25, .27] }); for (let i = 0; i < 5; i++) m.box(.095 + Math.cos(i * 1.257) * .02, .16 + Math.sin(i * 1.257) * .02, .03, .012, .024, .024, { col: [1, .85, .3] }); } }),
    bob: () => person(R, { fat: 1.32, skin: [.95, .62, .52], shoe: [.42, .27, .16], socks: white, shorts: [.78, .70, .52], size: 1.07, sleeve: [.95, .75, .16], cloth: print('#f2c02c', '#e8502a', '#2f7fb8'), face: { skin: '#f1b69a', burn: '#e8553c', hair: '#c98a4a', eyes: 'shades' },
      cap: (m, tube) => { tube(m, [[.165, .17, .19, .15], [.17, .165, .185, .15], [.176, .098, .104, .108], [.24, .092, .095, .098], [.262, .01]], 12, { col: white }); m.box(0, -.30, .2, .13, .085, .06, { col: [.16, .16, .18] }).box(0, -.30, .24, .05, .05, .04, { col: [.55, .6, .7] }); } }),
    groom: () => person(R, { skin: tan, shoe: black, shorts: white, size: 1.02, sleeve: [.16, .42, .72], cloth: print('#2a6db8', '#fff', '#8ed0e8'), face: { skin: '#cf9268', hair: '#1b1512', eyes: 'happy' }, cap: (m, tube) => tube(m, [[.15, .092, .05, .106], [.2, .088, .084, .1], [.24, .055, .05, .06], [.256, .01]], 12, { col: black }) }),
    bride: () => person(R, { robe: true, skin: pale, shoe: white, size: .95, sleeve: [.16, .42, .72], cloth: print('#2a6db8', '#fff', '#8ed0e8'), face: { skin: '#f0c4a2', hair: '#2a1b16', eyes: 'happy' }, cap: (m, tube) => { tube(m, [[-.10, .09, .0, .11], [.1, .1, .01, .11], [.2, .088, .084, .1], [.24, .055, .05, .06], [.256, .01]], 12, { col: [.16, .10, .09] }); m.box(-.1, .15, .03, .02, .05, .05, { col: [1, .4, .55] }); } }),
    kenji: () => person(R, { skin: tan, shoe: [.25, .4, .75], shorts: [.2, .3, .6], vest: true, size: .72, sleeve: tan, cuff: .06, cloth: (() => { const c = FM.canvas(16, 16), g = c.getContext('2d'); g.fillStyle = '#fbfbf6'; g.fillRect(0, 0, 16, 16); return c; })(), face: { skin: '#d69c72', hair: '#15100e' },
      cap: (m, tube) => { tube(m, [[.185, .24], [.192, .235], [.2, .11], [.262, .10], [.285, .01]], 12, { col: j => j < 2 ? straw : straw.map(x => x * .92) }); tube(m, [[.198, .118], [.222, .113]], 12, { col: [.8, .16, .12] }); } }),
    professor: () => person(R, { robe: true, skin: pale, shoe: black, size: 1, sleeve: white, cuff: .42, cloth: (() => { const c = FM.canvas(64, 64), g = c.getContext('2d'); g.fillStyle = '#f4f6f6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#27406e'; g.fillRect(14, 0, 4, 30); g.fillStyle = '#c9ced2'; for (const y of [10, 26, 42, 58]) g.fillRect(31, y, 2, 2); return c; })(), face: { skin: '#efc6a6', eyes: 'glasses', mouth: 0 },
      cap: (m, tube) => { for (const s of [-1, 1]) tube(m, [[0, .01], [.02, .035], [.06, .04], [.1, .01]], 8, { m: M.move(s * .09, .07, -.03), col: white }); } }),
    dancer: () => person(R, { robe: true, skin: pale, shoe: [.75, .5, .28], sash: [.95, .72, .25], size: .97, sleeve: [.55, .60, .86], cuff: .34, cloth: yukata(), face: { skin: '#eec09c', hair: '#17110f', eyes: 'happy' }, cap: (m, tube) => { tube(m, [[.12, .094, .02, .106], [.19, .092, .06, .104], [.235, .06, .05, .07], [.262, .01]], 12, { col: black }); tube(m, [[0, .01], [.02, .045], [.06, .05], [.09, .01]], 8, { m: M.move(0, .19, -.09), col: black }); } }),
  });

  /* l and r are the ways the arms point, side bends the body (+ is to its own
     right, screen left when it faces you), lean is back (+) or down (-). */
  FM.drawFolk = (R, who, root, o = {}) => {
    const at = M.mul(root, M.scale(who.size)), body = M.mul(at, M.move(0, .9, 0), M.ry(o.twist || 0), M.rz(o.side || 0), M.rx(-(o.lean || 0)), M.move(0, -.9, 0)), { tint } = o;
    if (who.lower) R.draw(who.lower, { m: at, tex: who.cloth, tint }); if (who.plain) R.draw(who.plain, { m: at }); R.draw(who.top, { m: body, tex: who.cloth, tint });
    const head = M.mul(body, M.move(0, 1.43, .012), M.ry(o.turn || 0), M.rx(o.nod || 0)); R.draw(who.head, { m: head, tex: who.face }); if (who.cap) R.draw(who.cap, { m: head });
    for (const [s, d] of [[1, o.l], [-1, o.r]]) { const from = [s * .182, 1.325, 0]; R.draw(who.arm, { m: M.mul(body, M.bone(from, V.add(from, d || [s * .26, -1, .1]), [0, .01, 1])), tint }); }
    return { body, head };
  };

  // The radio's four moves, as poses for the crowd and for the Master in his chair.
  const REST = { l: [.26, -1, .1], r: [-.26, -1, .1], side: 0, lean: 0 }, SIT = { left: [.2, .1, .36], right: [-.2, .1, .36], side: 0, lean: 0 };
  const CROWD = {
    up: { l: [.3, 1, .05], r: [-.3, 1, .05], lean: .08 }, down: { lean: -1.05, l: [.12, -.7, .8], r: [-.12, -.7, .8] },
    left: { side: .5, l: [-.45, 1, .05], r: [-.3, -1, .1] }, right: { side: -.5, l: [.3, -1, .1], r: [.45, 1, .05] },
  };
  const HIM = {
    up: { left: [.26, 1.06, .04], right: [-.26, 1.06, .04], lean: .06 }, down: { lean: -.95, left: [.16, .33, .6], right: [-.16, .33, .6] },
    left: { side: .48, left: [-.04, 1.0, .08], right: [-.32, .06, .16] }, right: { side: -.48, left: [.32, .06, .16], right: [.04, 1.0, .08] },
  };
  const pose = (rest, moves) => (move, k) => { const to = moves[move] || {}, o = {}; for (const q in rest) { const a = rest[q], b = to[q] ?? a; o[q] = Array.isArray(a) ? V.lerp(a, b, k) : mix(a, b, k); } return o; };
  FM.crowdPose = pose(REST, CROWD); FM.masterPose = pose(SIT, HIM);

  // ---------- The harbour ----------

  FM.makeShore = R => {
    const wood = [.62, .42, .27], dark = [.38, .24, .15], red = [.86, .2, .12], stone = [.62, .60, .57], sand = [.93, .84, .64], N = () => new FM.Mesh();
    const pier = N(), rim = N(), stall = N(), awning = N(), goods = N(), palm = N(), lamp = N(), torch = N(), tower = N(), radio = N(), ball = N(), nori = N(), manta = N(), shirt = N(), land = N(), drum = N(), crate = N();
    for (let i = 0; i < 20; i++) for (let j = 0; j < 12; j++) { const x = -12 + i * 1.2, z = -7.4 + j * 1.2; pier.poly([[x, 1, z], [x + 1.2, 1, z], [x + 1.2, 1, z + 1.2], [x, 1, z + 1.2]], { out: [0, 1, 0] }); }
    for (let i = 0; i < 10; i++) { const x = -12 + i * 2.4; rim.poly([[x, 1, 7], [x + 2.4, 1, 7], [x + 2.4, -1, 7], [x, -1, 7]], { col: [stone, stone, stone.map(q => q * .5), stone.map(q => q * .5)], out: [0, 0, 1] }).box(x + 1.2, .5, 7.1, .16, 1.6, .16, { col: dark }); }
    rim.box(0, 1.03, 6.95, 24, .1, .2, { col: [.93, .75, .2] });
    for (const x of [-9, -4.2, 5.4]) rim.loft([{ y: 1, rx: .13 }, { y: 1.28, rx: .11 }, { y: 1.3, rx: .19 }, { y: 1.42, rx: .19 }, { y: 1.44, rx: .02 }], 8, { m: M.move(x, 0, 6.4), col: [.25, .27, .32] });
    for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { // the beach and the bank behind it
      const x = -60 + i * 10, q = k => [[.95, -7.4], [1.1, -14], [2.2, -24], [5.5, -36], [9, -52]][k], [ya, za] = q(j), [yb, zb] = q(j + 1), a = j < 1 ? sand : [.36, .56, .30], b = j < 1 ? [.80, .78, .50] : [.24, .44, .27], h = (y, n) => y + (y > 2 ? Math.sin(n * 1.9) * y * .22 : 0);
      land.poly([[x, h(ya, i), za], [x + 10, h(ya, i + 1), za], [x + 10, h(yb, i + 1), zb], [x, h(yb, i), zb]], { col: [a, a, b, b], out: [0, 1, .2] });
    }

    // Momi's store. The counter faces +z.
    stall.box(0, .5, .55, 2.5, 1, .5, { col: wood }).box(0, 1.02, .55, 2.7, .06, .62, { col: [.84, .66, .44] }).box(0, 1.35, -.72, 2.6, 2.7, .06, { col: [.70, .54, .38] });
    for (let i = 0; i < 6; i++) stall.box(-1.04 + i * .416, .5, .81, .02, .9, .02, { col: dark });
    for (const s of [-1, 1]) stall.box(s * 1.28, 1.35, .78, .08, 2.7, .08, { col: dark }).box(s * 1.28, 1.35, -.7, .08, 2.7, .08, { col: dark }).box(s * 1.28, .8, 0, .05, 1.6, 1.4, { col: [.58, .40, .26] });
    for (const y of [1.45, 1.95]) stall.box(-.35, y, -.56, 1.7, .04, .3, { col: dark });
    for (let i = 0; i < 9; i++) { // awning in stripes
      const x = -1.5 + i / 3, c = i % 2 ? [.97, .97, .95] : red, d = c.map(q => q * .85);
      awning.poly([[x, 3.0, -.85], [x + .334, 3.0, -.85], [x + .334, 2.62, 1.25], [x, 2.62, 1.25]], { col: [d, d, c, c], out: [0, 1, .2] }).poly([[x, 2.62, 1.25], [x + .334, 2.62, 1.25], [x + .167, 2.46, 1.26]], { col: c, out: [0, 0, 1] });
    }
    const rnd = FM.rng(9), wares = [[.9, .3, .2], [.95, .8, .25], [.25, .6, .4], [.25, .45, .8], [.95, .95, .9], [.75, .4, .7]];
    for (const y of [1.47, 1.97]) for (let i = 0; i < 9; i++) { const h = .14 + rnd() * .16, w = .09 + rnd() * .07; goods.box(-1.1 + i * .185, y + h / 2, -.53, w, h, .12, { col: wares[rnd() * 6 | 0] }); }
    goods.box(-.95, 1.14, .5, .3, .18, .28, { col: [.75, .86, .95] }).box(-.95, 1.26, .5, .1, .06, .1, { col: [.3, .4, .6] }).box(.95, 1.09, .55, .26, .08, .2, { col: [.95, .6, .2] }).box(.62, 1.1, .6, .2, .1, .16, { col: [.45, .24, .14] });

    // The shirt, on its hanger. It has been there all along.
    shirt.poly([[-.24, .28, 0], [.24, .28, 0], [.25, -.38, 0], [-.25, -.38, 0]], { uv: [[.2, .05], [.8, .05], [.8, 1], [.2, 1]], out: [0, 0, 1] });
    for (const s of [-1, 1]) shirt.poly([[s * .24, .28, 0], [s * .42, .06, 0], [s * .33, -.04, 0], [s * .24, .06, 0]], { uv: [[0, .5], [.2, .5], [.2, .8], [0, .8]], out: [0, 0, 1] });

    // Palms lean towards the sea, as they do.
    const bend = y => .055 * y * y * .55;
    palm.loft(Array.from({ length: 9 }, (_, i) => { const y = i * .68; return { y, x: bend(y), rx: mix(.17, .085, i / 8) + (i % 2 ? .012 : 0) }; }), 7, { col: (j, i) => [.56, .44, .32].map(x => x * (j % 2 ? .86 : 1.05)) });
    for (let i = 0; i < 10; i++) {
      const a = i * .628 + .2, out = [Math.cos(a), 0, Math.sin(a)], wide = [-Math.sin(a), 0, Math.cos(a)], tip = [bend(5.44), 5.44, 0], up = .55 + (i % 3) * .22;
      const spine = q => V.add(V.mad(tip, out, q * 2.5), [0, up * q * 1.6 - q * q * (2.1 + i % 2 * .5), 0]), leaf = (q, s) => V.add(V.mad(spine(q), wide, s * .34 * Math.sin(Math.min(1, q * 1.15 + .12) * Math.PI)), [0, -.10, 0]);
      for (let j = 0; j < 5; j++) for (const s of [-1, 1]) { const g = [.20, .46, .22].map(x => x * (s > 0 ? 1.15 : .85) * (1 + j * .08)); palm.poly([spine(j / 5), spine((j + 1) / 5), leaf((j + 1) / 5, s), leaf(j / 5, s)], { col: g, out: [0, 1, 0] }); }
    }
    for (let i = 0; i < 4; i++) palm.loft([{ y: -.13, rx: .02 }, { y: -.06, rx: .1 }, { y: .04, rx: .11 }, { y: .12, rx: .02 }], 6, { m: M.move(bend(5.3) + Math.cos(i * 1.57) * .16, 5.24, Math.sin(i * 1.57) * .16), col: [.42, .30, .16] });

    lamp.loft([[-.26, .06], [-.24, .13], [-.16, .2], [0, .235], [.16, .2], [.24, .13], [.26, .06]].map(([y, rx]) => ({ y, rx })), 10);
    torch.box(0, .9, 0, .07, 1.8, .07, { col: [.55, .40, .22] }).loft([{ y: 1.72, rx: .05 }, { y: 1.78, rx: .11 }, { y: 1.95, rx: .13 }, { y: 1.96, rx: .02 }], 8, { col: [.45, .30, .16] });

    // The tower at the middle of the Bon dance, and its drum.
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tower.box(x * 1.15, 1.35, z * 1.15, .12, 2.7, .12, { col: wood }).box(x * 1.05, 3.6, z * 1.05, .09, 2, .09, { col: wood });
    tower.box(0, 2.62, 0, 2.7, .1, 2.7, { col: [.80, .62, .42] });
    for (let k = 0; k < 4; k++) { const m = M.ry(k * Math.PI / 2); for (let i = 0; i < 8; i++) { const c = i % 2 ? [.98, .98, .96] : red, x = -1.36 + i * .34; tower.poly([[x, 2.66, 1.37], [x + .34, 2.66, 1.37], [x + .34, 1.95, 1.37], [x, 1.95, 1.37]], { m, col: c, out: [0, 0, 1] }); } tower.poly([[-1.6, 4.55, 1.6], [1.6, 4.55, 1.6], [0, 5.5, 0]], { m, col: [.30, .32, .42], out: [0, .6, 1] }).box(0, 3.0, 1.3, 2.7, .06, .05, { m, col: red }); }
    drum.loft([[-.42, .3], [-.38, .34], [0, .43], [.38, .34], [.42, .3]].map(([y, rx]) => ({ y, rx })), 12, { m: M.rx(Math.PI / 2), col: [.55, .18, .12] }).loft([{ y: .42, rx: .31 }, { y: .43, rx: .02 }], 12, { m: M.rx(Math.PI / 2), col: [.95, .90, .78] }).box(0, -.5, 0, .5, .3, .4, { col: dark });

    radio.box(0, .14, 0, .5, .28, .16, { col: [.22, .24, .28] }).box(-.12, .14, .085, .2, .2, .01, { col: [.62, .64, .66] }).box(.13, .19, .085, .16, .08, .01, { col: [.95, .75, .35] }).box(0, .33, 0, .36, .03, .03, { col: [.5, .52, .56] }).box(.2, .5, -.05, .015, .5, .015, { col: [.85, .87, .9] });
    crate.box(0, .22, 0, .62, .44, .5, { col: [.72, .54, .34] }).box(0, .22, .26, .56, .08, .02, { col: dark });
    ball.poly([[-.05, -.04, .022], [.05, -.04, .022], [0, .055, .022]], { col: white, out: [0, 0, 1] }).poly([[-.05, -.04, -.022], [.05, -.04, -.022], [0, .055, -.022]], { col: white, out: [0, 0, -1] })
      .poly([[-.05, -.04, .022], [0, .055, .022], [0, .055, -.022], [-.05, -.04, -.022]], { col: white, out: [-1, .5, 0] }).poly([[.05, -.04, .022], [0, .055, .022], [0, .055, -.022], [.05, -.04, -.022]], { col: white, out: [1, .5, 0] }).box(0, -.028, 0, .045, .035, .05, { col: [.08, .11, .09] });
    // A manta ray, a metre and a half across, seen from above.
    for (const s of [-1, 1]) manta.poly([[0, 0, .42], [s * .16, 0, .46], [s * .78, 0, -.02], [s * .3, 0, -.26], [0, 0, -.38]], { col: [.10, .13, .24], out: [0, 1, 0] }).poly([[s * .1, .01, .44], [s * .13, .01, .6], [s * .18, .01, .44]], { col: [.12, .15, .26], out: [0, 1, 0] }).poly([[s * .1, .01, .30], [s * .42, .01, .10], [s * .2, .01, .12]], { col: [.55, .62, .72], out: [0, 1, 0] });
    manta.poly([[-.015, 0, -.36], [.015, 0, -.36], [0, 0, -1.05]], { col: [.10, .13, .24], out: [0, 1, 0] });
    return Object.fromEntries(Object.entries({ pier, rim, stall, awning, goods, palm, lamp, torch, tower, drum, radio, crate, ball, manta, shirt, land }).map(([k, m]) => [k, m.done(R)]));
  };
})(globalThis.FM ??= {});
