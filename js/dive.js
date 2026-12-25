/* dive.js: Disc 2, from the changing of the discs to the front door of the hotel: how
   the parts follow one another, what the turtle has to say, and the ride down through
   the reef at night. palace.js has the hotel. */
(FM => {
  'use strict';
  const { V, M, clamp, mix, ease, calm, blink, WAY, smooth, at, seaH } = FM, PI = Math.PI, H = FM.HUD.prototype, $ = id => document.getElementById(id);
  const BLACK = [0, 0, 0], ALL = [0, 0, 1, 1], RING = [.02, .52, .48, .98], hash = n => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

  // ---------- Things that films and rides share ----------

  // A camera with no sky over it: under water, or indoors. L: the light, and what the distance fades into.
  const under = FM.under = (w, { eye, to, fov, up = [0, 1, 0], far = 170 }, L, lamp, lampC) => {
    const f = V.norm(V.sub(to, eye)), right = V.norm(V.cross(f, up)); w.cam = { eye, to, fov, f, right, up: V.cross(right, f) };
    w.R.begin({ eye, to, up, fov: fov * PI / 180, near: .1, far, sun: L.sun || [.25, 1, .3], sunC: L.sunC, amb: L.amb, fog: L.fog, fogC: L.fogC, time: w.t, lamp, lampC });
  };
  // Something that shines, always turned to the camera, and the flush that adds all of them up.
  const shine = FM.shine = (w, p, s, c, cell = ALL) => { const a = V.mul(w.cam.right, s), b = V.mul(w.cam.up, s); w.dyn.quad(V.add(V.sub(p, a), b), V.add(V.add(p, a), b), V.sub(V.add(p, a), b), V.sub(V.sub(p, a), b), cell, c); };
  const pool = FM.pool = (w, [x, y, z], s, c) => w.dyn.quad([x - s, y, z - s], [x + s, y, z - s], [x + s, y, z + s], [x - s, y, z + s], ALL, c);
  const lights = FM.lights = (w, o) => w.R.flush(w.dyn, { tex: FM.T.glow, kind: 2, blend: 2, aff: 0, fogC: BLACK, ...o });
  // One of the painted signs: row 0 to 3 of the sheet, W wide, at p, turned by face.
  const board = FM.board = (w, row, p, W, face = 0, tint = [1, 1, 1]) => { w.dyn.quad([-W / 2, W / 8, 0], [W / 2, W / 8, 0], [W / 2, -W / 8, 0], [-W / 2, -W / 8, 0], [0, row / 4, 1, (row + 1) / 4], tint); w.R.flush(w.dyn, { m: M.mul(M.move(...p), M.ry(face)), tex: FM.T.signs, kind: 2, aff: 0 }); };

  const BIG = 1.9; // how large a turtle has to be to carry a fighting chair
  /* The turtle with the chair on his back and the Master in it. m is the middle of the
     turtle, who swims towards its +z. rod: he has it out, with a paper lantern on the line. */
  const rider = FM.rider = (w, m, { beat = 0, stroke = .5, pose = {}, rod, sway = 0, tint = [1.25, 1.12, 1] } = {}) => {
    const { R } = w, slap = Math.sin(beat) * stroke, seat = M.mul(m, M.move(0, .255 * BIG, -.12)), hips = M.mul(seat, M.move(0, .565, .08));
    w.honu.draw(M.mul(m, M.scale(BIG)), slap, FM.T.honu, slap * .98); R.draw(w.boat.chair, { m: seat }); if (!rod) { FM.drawFree(R, w.master, hips, pose); return { hips, seat }; }
    const a = FM.drawMaster(R, w.master, w.dyn, hips, { lift: .78, swing: -.42 - sway * .25, twist: 0, lean: .03, load: .45, crank: .6, pull: M.at(hips, [-.8 - sway * .6, -1, 1.6]), ...pose }), p = V.add(a.tip, V.add([0, -.62, 0], V.mul(M.dir(hips, [1, 0, 0]), sway * .3)));
    w.line(a.tip, V.add(p, [0, .26, 0]), 0); R.draw(w.shore.lamp, { m: M.mul(M.move(...p), M.rz(-sway * .4), M.scale(1.05)), tex: FM.T.lamp, kind: 2, tint }); return { hips, seat, lamp: p };
  };

  // ---------- From one part to the next ----------

  const talk = FM.talkShot = ([who, str], o) => ({ who, talk: str, soft: true, len: 2 + str.length / 16, ...o }); // as long as it takes to read
  Object.assign(FM.Game.prototype, {
    // Disc 2, from the part that is given. What each part is worth is written down when it is over.
    dive(deep) { this.cup = this.run = null; this.deep = { ...Object.fromEntries(Object.keys(FM.PURSE).map(k => [k, 0])), ...deep }; this.deep.id ||= FM.number(); this.go(); },
    go() { this.keep(); this['part_' + this.deep.part](); },
    passed(part, gains) { Object.assign(this.deep, gains, { part }); this.keep(); }, // go() follows, when they have finished looking at it
    hush() { this.hud.quiet(); this.snd.music(null); this.snd.sing(null); for (const l of ['sea', 'reel', 'engine']) this.snd.level(l, 0); },
    chapter(name, then) { this.enter('chapter', { title: FM.DEEP_TITLES[name], then }); },
    enter_chapter({ title, then }) { this.hush(); this.title = title; this.then = then; this.snd.fxPlay('cut'); this.tell(title.en.join('. ')); },
    step_chapter(dt, i) { if (this.t > 2.9 || i.go && this.t > .5) this.then(); },
    draw_chapter() { this.hud.dayCard(this.title, this.t); },

    part_change() { this.enter('insert'); },
    part_ride() { this.enter('ride'); },

    // ---------- Please insert Disc 2 ----------
    enter_insert() { this.hush(); this.asked = this.swapAt = this.heard = 0; $('swap').classList.remove('going'); this.tell('Please insert Disc 2.'); },
    swap() { if (this.mode !== 'insert' || this.swapAt || this.paused) return; this.swapAt = this.t || .01; $('swap').classList.add('going'); this.snd.wake(); this.snd.fxPlay('lid'); },
    step_insert(dt, i) {
      if (!this.swapAt) { if (i.go && this.t > .4) { if (++this.asked > 2) this.swap(); else { this.snd.fxPlay('rude'); this.tell(FM.INSERT[this.asked]); } } return; }
      const q = this.t - this.swapAt, due = (n, at) => this.heard === n && q > at && ++this.heard;
      if (due(0, 1.4)) this.snd.fxPlay('lid'); if (due(1, 1.7)) this.snd.fxPlay('spin');
      if (due(2, 1.9)) { const { deep } = this.world; for (let no = 0; no * 44 < WAY.end; no++) deep.chunk(no); } // while it says so on the screen
      if (q > 3.4) this.chapter('change', () => this.enter('film', { list: PROLOGUE, skip: 'shot', end: () => { this.passed('ride'); this.go(); } }));
    },
    draw_insert() {
      const h = this.hud, q = this.swapAt && this.t - this.swapAt; h.fill('#000');
      if (q > 1.7) { h.text('NOW LOADING', 160, 62, { align: 'center', s: 2 }); const n = calm ? 3 : q * 6 | 0; for (let i = 0; i < 7; i++) h.fill(i <= n % 8 ? '#ffd84a' : '#3a3f55', 121 + i * 12, 86, 7, 7); return; }
      h.text('PLEASE INSERT DISC 2.', 160, 34, { align: 'center', s: 2 }); h.text(this.asked ? FM.INSERT[this.asked] : FM.INSERT[0], 160, 60, { align: 'center', col: '#ffd84a' });
      if (!this.card.champ) FM.INSERT.shy.forEach((s, i) => h.text(s, 160, 78 + i * 11, { align: 'center', col: '#8fa3d8' }));
    },
  });

  // ---------- The turtle speaks ----------

  // The pier at half past nine, seen along its edge. The turtle has stopped for a rest, which was a mistake.
  const DAY = () => FM.light(9.4), SIDE = { eye: [4.5, 2.05, 6.7], to: [-.3, 1.62, 4.25], fov: 43 }, ROW = { eye: [5.5, 2.05, 5.7], to: [-.2, 1.62, 4.2], fov: 41 }, FRONT = { eye: [4.9, 2.6, 11.6], to: [.1, 1.62, 5.6], fov: 40 };
  const harbour = (g, w, cam, L = DAY()) => { at(w, cam, L); w.birds(5, -30, 1, 4); w.drawHarbor({ stall: M.mul(M.move(-4.6, 1, -4.4), M.ry(.35)), palms: [[-7.4, -8.4, .3, 1.1], [6.4, -8, 2.5]], torches: L.moon ? [[-3.2, 6.3], [3.6, 6.3]] : [], strings: L.moon ? [[[-7, 4.2, 1], [7, 4.4, 1], 13]] : [], lit: !!L.moon, land: true }); };
  const HOLDS = { l: [.02, -.12, 1], r: [-.02, -.12, 1] }; // both hands on a camera
  const flash = (w, p, t, every = .8) => { const q = t % every; if (!calm && q < .1) { shine(w, p, 1.3, [.8, .8, .75]); shine(w, p, .5, [1, 1, 1]); lights(w); } };
  const bob = (w, x, y, z, face, t, o = {}) => { const b = w.who('bob', x, z, face, { ...HOLDS, lean: -.18 + Math.sin(t * 2.6) * .06, nod: .1, ...o }, y), p = M.at(b.body, [0, 1.24, .58]); w.R.draw(w.deep.camera, { m: M.mul(b.body, M.move(0, 1.24, .56)) }); return p; };
  const turtle = (w, x, y, z, face, { nod = 0, slap = .15, other = .15 } = {}) => w.honu.draw(M.mul(M.move(x, y, z), M.ry(face), M.rx(-nod)), slap, FM.T.honu, other);
  const shutter = every => (g, w, dt, t) => { if (Math.floor(t / every) !== Math.floor((t - dt) / every)) g.snd.fxPlay('shutter'); };
  const SAT = { left: [.26, .2, .22], right: [-.26, .2, .22] }, post = (w, x, z, y = 1, row = 0, W = 1.5) => { w.R.draw(w.shore.torch, { m: M.mul(M.move(x, y - .1, z), M.scale(.7, .74, .7)) }); board(w, row, [x, y + 1.08, z + .1], W); };
  const PROLOGUE = [
    { len: 4.6, say: FM.PROLOGUE.monday, start(g) { g.snd.level('sea', .16); g.snd.music('harbor'); }, step: shutter(.8), draw(g, w, t) { harbour(g, w, SIDE); turtle(w, 0, 1.12, 3.3, 0, { nod: -.05 }); flash(w, bob(w, .15, 1, 5.15, PI, t), t); } },
    talk(FM.PROLOGUE.bob, { step: shutter(.55), draw(g, w, t) { const a = t * 1.1; harbour(g, w, { eye: [3.7, 1.95, 6.9], to: [-.1, 1.42, 4.2], fov: 40 }); turtle(w, 0, 1.12, 3.3, 0, { nod: -.06, slap: .1 }); flash(w, bob(w, Math.sin(a) * .55, 1, 4.95 + Math.cos(a * 1.7) * .2, PI + Math.sin(a) * .25, t, { side: Math.sin(a * 2) * .2, lean: -.45 + Math.sin(a * 1.3) * .2 }), t, .55); } }),
    { len: 3.6, soft: true, say: FM.PROLOGUE.sits, start(g) { g.snd.music(null); g.snd.fxPlay('roll'); }, draw(g, w, t) { const x = -5.5 * (1 - smooth(t, .1, 1.5)); harbour(g, w, ROW); turtle(w, 0, 1.12, 2.8, 0); w.chairAt(x, 4.15, 0); w.free(x, 4.15, 0, SAT); if (t > 1.6) post(w, -1.1, 4.0); const p = bob(w, .1, 1, 5.35 + smooth(t, 1.1, 1.6) * .35, PI, t, { lean: .08 }); if (t < 1) flash(w, p, t); } },
    { len: 4.8, soft: true, say: FM.PROLOGUE.back, step(g, w, dt, t) { const past = q => t >= q && t - dt < q; for (const q of [.5, .95, 1.4, 1.85]) if (past(q)) g.snd.fxPlay('clap'); if (past(2.5)) { g.snd.fxPlay('splash', 1); w.splash([.1, .1, 7.9], .6, 40); } if (past(4.1)) g.snd.fxPlay('shutter'); },
      draw(g, w, t) { harbour(g, w, FRONT); w.drawRings(); w.chairAt(0, 4.15, 0); w.free(0, 4.15, 0, SAT); post(w, -1.1, 4.0); turtle(w, 0, 1.12, 2.8, 0); const step = [.5, .95, 1.4, 1.85].reduce((a, q) => a + smooth(t, q, q + .2), 0), fall = Math.max(0, t - 2.1); if (fall < .5) bob(w, .1, 1 - fall * fall * 9, 5.6 + step * .42 + fall * .9, PI, t, { lean: .1 + fall * 1.5 }); w.drawSpray(); if (t > 4.1) flash(w, [.1, .3, 8], t - 4.1, 9); } },
    { len: 2.2, soft: true, draw(g, w, t) { harbour(g, w, { eye: [.35, 2.16, 6.6], to: [0, 2.12, 4.2], fov: 17 }); w.chairAt(0, 4.15, 0); w.free(0, 4.15, 0, { ...SAT, look: t > 1 && t < 1.16 ? 'shut' : 'face' }); } },
    talk(FM.PROLOGUE.thanks, { start(g) { g.snd.level('sea', .12); }, draw(g, w, t) { harbour(g, w, ASIDE); w.chairAt(0, 4.15, 0); w.free(0, 4.15, 0, { ...SAT, turn: .7 * smooth(t, 1, 1.8), nod: .22 * smooth(t, 1, 1.8) }); turtle(w, 1.7, 1.12, 4.7, -1.1, { nod: .16 + Math.sin(t * 7) * .03 * (t < 4 ? 1 : 0) }); } }),
    { ...talk(FM.PROLOGUE.story), len: 10.5, start(g) { g.snd.music('later'); }, draw(g, w, t) { g.hud.emaki(t); } },
    talk(FM.PROLOGUE.geton, { draw(g, w, t) { harbour(g, w, ASIDE); w.chairAt(0, 4.15, 0); w.free(0, 4.15, 0, { ...SAT, turn: .7, nod: .22 }); turtle(w, 1.7, 1.12, 4.7, -1.1 + smooth(t, 1.2, 2.4) * 2.7, { slap: Math.max(.15, Math.sin(t * 8) * .5) }); } }),
    { len: 2.8, soft: true, draw(g, w, t) { harbour(g, w, ASIDE); w.chairAt(0, 4.15, 0); w.free(0, 4.15, 0, { ...SAT, turn: .7 - smooth(t, 1.2, 2) * .7, nod: .22 }); turtle(w, 1.7, 1.12, 4.7, 1.6); } },
    talk(FM.PROLOGUE.chair, { len: 4.4, draw(g, w, t) { harbour(g, w, ASIDE); w.chairAt(0, 4.15, 0); w.free(0, 4.15, 0, SAT); turtle(w, 1.7, 1.12, 4.7, 1.6 - smooth(t, .2, 1.6) * 2.7, { nod: .1 }); } }),
    { len: 6.4, say: FM.PROLOGUE.once, start(g) { g.snd.music('later'); g.snd.level('sea', .22); }, step(g, w, dt, t) { if (t >= 3.5 && t - dt < 3.5) { g.snd.fxPlay('splash', 1.2); w.splash([0, .1, 9.4], 1.5, 90); } },
      draw(g, w, t) { harbour(g, w, { eye: [5.6, 2.1, 13.6], to: [-.3, 1.5, 6.4], fov: 40 }, FM.NIGHT); w.drawRings(); const z = 4.6 + t * 1.05, dip = Math.max(0, t - 2.6), y = 1.24 - dip * dip * 1.7; if (y > -3.4) rider(w, M.mul(M.move(0, y, z), M.rx(Math.min(1, dip * .75))), { beat: t * 5, stroke: .4, rod: true, sway: Math.sin(t * 2) * .4 }); w.drawSpray([.7, .8, 1]); } },
  ];
  const ASIDE = { eye: [3.9, 1.8, 7.9], to: [.72, 1.4, 4.35], fov: 33 };
  FM.PIER = { harbour, bob, turtle, flash, shutter, post, SAT, SIDE, ROW, FRONT, ASIDE }; // he comes back to it, in caught.js

  // The old story, on a hand scroll, unrolled from the right as they are.
  H.emaki = function (t) {
    const g = this.g, open = calm ? 1 : smooth(t, .2, 3.2), X = 304 - open * 288, Y = 26, HT = 134; this.fill('#1a1220'); g.save(); g.beginPath(); g.rect(X, Y, 306 - X, HT); g.clip();
    const paper = g.createLinearGradient(0, Y, 0, Y + HT); paper.addColorStop(0, '#e8d6a8'); paper.addColorStop(.5, '#f4e8c6'); paper.addColorStop(1, '#dfca98'); this.fill(paper, 0, Y, 320, HT); this.fill('#7c5a2c', 0, Y, 320, 5); this.fill('#7c5a2c', 0, Y + HT - 5, 320, 5);
    const waves = (x0, x1, y, n) => { for (let j = 0; j < n; j++) for (let x = x0 + j % 2 * 9; x < x1; x += 18) for (const [r, c] of [[10, '#2b6f9c'], [7, '#e9f0e2'], [4.4, '#2b6f9c']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y + j * 8, r, PI, 0); g.fill(); } }, oval = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
    // One: a turtle, and a fisherman who was only being polite.
    waves(208, 316, 134, 3); oval(256, 112, 25, 12, '#54703a'); oval(256, 108, 18, 8, '#7d9a4e'); oval(284, 104, 7, 5, '#54703a', -.4); oval(236, 120, 11, 4, '#54703a', .5); this.fill('#2d3f7a', 249, 84, 13, 20); oval(255, 79, 5.4, 6, '#f1cfa8'); this.fill('#1a1512', 251, 71, 9, 4); g.strokeStyle = '#1a1512'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(262, 92); g.quadraticCurveTo(286, 62, 298, 66); g.stroke(); oval(296, 46, 9, 9, '#c8281e');
    // Two: the palace, in its clouds.
    const roof = (x, y, w, h) => { this.shape([[x - w, y + 3], [x - w * .55, y - h * .5], [x - w * .3, y - h], [x + w * .3, y - h], [x + w * .55, y - h * .5], [x + w, y + 3]], '#1d6b5f'); }; this.fill('#b8321f', 140, 98, 44, 30); this.fill('#f4e8c6', 146, 104, 32, 18); for (const x of [146, 156, 167, 177]) this.fill('#b8321f', x, 98, 3, 30); roof(162, 98, 34, 13); this.fill('#b8321f', 150, 76, 24, 12); roof(162, 77, 23, 13); this.fill('#d9a63a', 160, 58, 4, 8);
    for (const [x, y, w] of [[128, 56, 16], [198, 70, 14], [130, 128, 26], [190, 132, 28], [160, 140, 30]]) { oval(x, y, w, 5, '#e3b64c'); oval(x + w * .4, y - 4, w * .5, 4, '#e3b64c'); }
    // Three: the box.
    waves(18, 100, 142, 2); this.fill('#1a1014', 40, 92, 40, 26); this.fill('#2c1a20', 37, 86, 46, 8); this.fill('#d9a63a', 40, 94, 40, 2); this.fill('#c8281e', 56, 86, 7, 32); this.shape([[59, 86], [46, 76], [48, 86]], '#e8402a'); this.shape([[60, 86], [73, 76], [71, 86]], '#e8402a');
    if (t > 6.5) { const k = calm ? 1 : clamp((t - 6.5) / 2); g.globalAlpha = k * .8; for (let i = 0; i < 6; i++) oval(60 + Math.sin(i * 1.7 + t * .8) * (5 + i * 2.2), 80 - i * 8 * k, 6 + i * 1.6, 5 + i, '#a99fb0'); g.globalAlpha = 1; }
    g.restore(); for (const x of [X - 4, 306]) { this.fill('#4a2a18', x - 3, Y - 7, 8, HT + 14); this.fill('#8a5a30', x - 1, Y - 7, 2, HT + 14); }
  };

  // ---------- The ride down ----------

  // Metres along, what the distance fades into, where it starts and ends, the moon, everything else.
  const TONES = [
    [0, [.014, .085, .23], [4, 58], [.38, .66, 1.02], [.18, .30, .52]], [276, [.010, .060, .18], [4, 56], [.26, .50, .86], [.14, .23, .44]], [300, [.004, .012, .04], [3, 46], [.05, .08, .14], [.07, .09, .18]],
    [338, [.006, .045, .16], [6, 88], [.22, .46, .84], [.11, .19, .39]], [450, [.004, .022, .10], [6, 84], [.09, .22, .52], [.10, .14, .32]], [546, [.012, .022, .11], [5, 74], [.10, .18, .44], [.15, .15, .36]],
    [700, [.04, .02, .14], [8, 90], [.18, .13, .44], [.22, .17, .40]], [880, [.09, .035, .20], [10, 104], [.32, .17, .48], [.28, .19, .42]],
  ];
  const tone = s => { let i = TONES.findIndex(q => q[0] > s); if (i < 0) i = TONES.length - 1; const a = TONES[i - 1], b = TONES[i], k = clamp((s - a[0]) / (b[0] - a[0])), m = n => V.lerp(a[n], b[n], k); return { fogC: m(1), fog: [mix(a[2][0], b[2][0], k), mix(a[2][1], b[2][1], k)], sunC: m(3), amb: m(4) }; };
  // Fish who have nothing to do with it: metres along, side, height, kind, how many, how far apart.
  const SCHOOLS = [[44, -5, 1, 'lau', 7, 1.4], [58, 5.4, -.6, 'nehu', 18, 1], [82, 4.6, .6, 'kika', 2, .8], [98, -5, 1.4, 'manini', 12, 1.1], [120, 5.4, 1, 'hinalea', 4, 1.5], [146, -5.4, .2, 'kala', 4, 1.7], [170, 5, 1.6, 'nehu', 22, 1], [204, -4.8, 1, 'lau', 8, 1.4], [222, 5, .6, 'kihikihi', 3, 1.2], [246, -5, .8, 'mask', 4, 1.2], [262, 4.9, 1.3, 'manini', 9, 1.1],
    [352, -5.6, 2.2, 'nehu', 22, 1.1], [394, -6.4, 1, 'lau', 5, 1.5], [462, -5.6, .2, 'uu', 8, 1.3], [508, 5, 1, 'uu', 8, 1.3], [534, -5, 1.6, 'kala', 4, 1.6], [604, 5.6, 1.6, 'nehu', 14, 1], [662, -5.6, 1.4, 'nehu', 14, 1], [724, 6.6, 2, 'kingyo', 5, 1.4], [758, -6.8, 1.6, 'kingyo', 5, 1.4], [822, 6.8, 1.6, 'kingyo', 6, 1.5], [850, -6.8, 2, 'lau', 6, 1.4], [872, 5.8, 2.4, 'kika', 5, 1.4]];
  const FACE = [0, .75, .65], JELLY = [[1, .42, .74], [.4, .82, 1], [1, .74, .34], [.62, .5, 1]];
  // One flat fish with a tail that moves, into the pile that is drawn at the end.
  const flat = FM.flat = (w, kind, p, h, L, f, tint = [1, 1, 1]) => {
    const i = FM.REEF.indexOf(kind), u = i % 4 / 4 + .002, v = (i >> 2) / 4 + .002, S = .246, side = [h[2], 0, -h[0]], b = Math.sin(w.t * 9 + f) * .16 * L, q = (k, y, off = 0) => [p[0] + h[0] * k * L + side[0] * off, p[1] + y * L, p[2] + h[2] * k * L + side[2] * off];
    w.dyn.quad(q(-.12, .5), q(.5, .5), q(.5, -.5), q(-.12, -.5), [u + S * .38, v, u + S, v + S], tint, tint, FACE); w.dyn.quad(q(-.5, .5, b), q(-.12, .5), q(-.12, -.5), q(-.5, -.5, b), [u, v, u + S * .38, v + S], tint, tint, FACE);
  };
  const school = (w, [s, x, y, kind, n, r], from, tint) => { const { t } = w, c = WAY.at(s, x, y), way = s % 4 ? 1 : -1; if (s < from - 6 || s > from + 52) return; for (let i = 0; i < n; i++) { const a = t * way * (.35 + r * .1) + i / n * 6.283, q = r * (.7 + hash(i + s) * .7); flat(w, kind, [c[0] + Math.cos(a) * q, c[1] + Math.sin(i * 2.4 + t * .5) * r * .45, c[2] + Math.sin(a) * q], [-Math.sin(a) * way, 0, Math.cos(a) * way], { nehu: .34, kala: .8, kingyo: .75, manini: .4 }[kind] || .55, i * 2, tint); } };
  // A manta ray, wing tips and all. m: its middle, going towards +z.
  const manta = FM.manta = (w, m, beat, tint = [1, 1, 1]) => {
    const N = 5, top = V.mul([.13, .17, .32], 1), d = w.dyn, y = u => Math.sin(beat - u * 1.5) * .42 * u * u, P = (s, u, z) => M.at(m, [s * u, y(u), z]), lead = u => .46 - .52 * u * u, trail = u => -.38 + .34 * u ** .8, up = M.dir(m, [0, 1, 0]);
    for (const s of [-1, 1]) { for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, c = V.mul(V.lerp(top, [.5, .62, .8], a > .3 && a < .7 ? .35 : 0), 1); d.quad(P(s, a, lead(a)), P(s, b, lead(b)), P(s, b, Math.min(trail(b), lead(b))), P(s, a, trail(a)), [0, 0, 1, 1], c, top, up); } d.quad(P(s, .1, .44), P(s, .19, .43), P(s, .17, .66), P(s, .13, .66), [0, 0, 1, 1], top, top, up); }
    d.quad(M.at(m, [-.02, 0, -.34]), M.at(m, [.02, 0, -.34]), M.at(m, [.004, .02, -1.2]), M.at(m, [-.004, .02, -1.2]), [0, 0, 1, 1], top, top, up); w.R.flush(d, { tint });
  };
  const slope = s => Math.atan((WAY.x(s + 2) - WAY.x(s - 2)) / 4), fall = s => (WAY.y(s + 2) - WAY.y(s - 2)) / 4;

  // The hotel from outside, with everything switched on. m: the middle of the front step.
  const PINK = [1, .22, .55], GREEN = [.25, 1, .62], AMBER = [1, .62, .2], NEON = [[0, PINK], [1, PINK], [2, PINK], [3, GREEN], [4, GREEN]];
  FM.hotelFront = (w, m, { fog = [20, 330], doors = 1 } = {}) => {
    const { R, deep: D, t } = w, T = FM.T, f = D.front, o = { m, fog }, d = w.dyn, bad = calm || Math.sin(t * 23) + Math.sin(t * 7.1) + Math.sin(t * 3.3) > -1.9;
    R.draw(f.slab, { ...o, tex: T.facade, tint: [1.5, 1.35, 1.5] }); R.draw(f.trim, { ...o, tint: [1.5, 1.4, 1.5] }); R.draw(f.porch, { ...o, tint: [1.4, 1.4, 1.5] }); R.draw(f.glow, { ...o, kind: 2, tint: [doors, doors, doors] });
    const cell = (i, x, y, s, c) => d.quad([x - s, y + s, .4], [x + s, y + s, .4], [x + s, y - s, .4], [x - s, y - s, .4], [i % 4 / 4, (i >> 2) / 2, i % 4 / 4 + .25, (i >> 2) / 2 + .5], c);
    for (const [i, c] of NEON) cell(i, -8.6 + i * 4.3, 17, 2.5, V.mul(c, i === 2 && !bad ? .12 : 1)); const on = calm || t % 2 < 1.4 ? 1 : .15; [5, 6, 7].forEach((i, k) => cell(i, 14.4, 12.6 - k * 2.7, 1.35, V.mul(AMBER, on)));
    R.flush(d, { ...o, tex: T.neon, kind: 2, blend: 2, aff: 0, fogC: BLACK });
    const g = (x, y, z, s, c) => shine(w, M.at(m, [x, y, z]), s, c); g(-4.6, 17, 1, 9, [.22, .04, .12]); g(6.5, 17, 1, 7, [.04, .2, .12]); g(0, 3, 2, 7, [.30, .17, .07]); for (const x of [-4, 4]) g(x, 5.6, 6, 1.6, [.5, .3, .1]); lights(w, { fog });
    if (!calm) { for (const s of [-1, 1]) { const a = Math.sin(t * .5 + s) * .5 + s * .35, p = M.at(m, [s * 12, 20, -4]), e = V.add(p, [Math.sin(a) * 70, 62, -6]), r = 6; d.tri(p, V.add(e, [r, 0, 0]), V.add(e, [-r, 0, 0]), [.16, .13, .22]); } R.flush(d, { kind: 2, blend: 2, aff: 0, fog, fogC: BLACK }); }
  };

  const GUEST = 4.6; // seconds that somebody swims along, with their name under them
  Object.assign(FM.Game.prototype, {
    enter_ride() {
      this.ride = new FM.Ride(); this.guest = null; this.shock = this.wait = this.beat = this.rows = 0; this.rowAt = -9; this.hush(); this.world.drops.length = this.world.rings.length = 0; this.world.deep;
      this.snd.music('down'); this.snd.layer(3); this.snd.level('sea', .1, .5); this.tell('The ride down. The arrows steer, up is up. Catch bubbles for air, and go round the jellyfish. Hold the reel to hurry.');
    },
    step_ride(dt, i) {
      const r = this.ride, w = this.world; r.step(dt, i); this.shock = Math.max(0, this.shock - dt * 2.2); this.beat += dt * (2 + r.speed * .16); if (this.guest && (this.guest.t += dt) > GUEST) this.guest = null;
      if (Math.random() < dt * 4) w.spray(WAY.at(r.s + 1.8, r.x + .2, r.y - .6), [(Math.random() - .5) * .6, .9, -r.speed * .7], .07 + Math.random() * .07, 2, 1.5, -.8);
      if (r.zone === 1 && r.s > 376) this.snd.layer(4); for (const e of r.events.splice(0)) this.rideEvent(e, r, w);
      if (r.done && (this.wait += dt) > 2.6) this.go();
    },
    rideEvent(e, r, w) {
      const { snd } = this, how = (name, hold, cool) => { this.say(name, hold, cool); this.chat(name, true); };
      if (e.type === 'pop') { snd.fxPlay('bubble', Math.min(e.n, 11)); for (let k = 0; k < 5; k++) w.spray(WAY.at(e.b.s, e.b.x + (hash(k) - .5) * .5, e.b.y + (hash(k + 9) - .5) * .5), [(hash(k + 3) - .5) * 2.4, 1 + hash(k + 5) * 1.6, -r.speed * .75], .12, 2, .5, -1); }
      if (e.type === 'row') { if (!this.rows++) this.say('row', 1.1); this.rowAt = this.t; snd.fxPlay('coin'); }
      if (e.type === 'zap') { how('zap', 1.1, true); snd.fxPlay('zap'); this.shock = 1; }
      if (e.type === 'bonk') { how('bonk', 1); snd.fxPlay('slap'); }
      if (e.type === 'gate') snd.fxPlay('gate', e.n);
      if (e.type === 'gates' && e.all) { this.say('gates', 2.2); snd.fxPlay('bell'); }
      if (e.type === 'toll') snd.fxPlay('coin');
      if (e.type === 'lent') { how('lent', 2.2, true); snd.fxPlay('bubble', 8); }
      if (e.type === 'sight') { this.guest = { kind: e.kind, t: 0 }; this.tell(FM.MEET[e.kind].join('. ')); if (e.kind === 'kohola') snd.fxPlay('whale'); if (e.kind === 'vend') snd.fxPlay('can'); }
      if (e.type === 'zone') { snd.layer([3, 2, 5, 6][e.zone]); if (e.zone || r.t < 1) this.chat('zone' + e.zone, true); }
      if (e.type === 'arrive') { this.say('arrive', 2.4); snd.fxPlay('desk'); this.passed('hotel', { p1: r.pearls, bottles: r.bottles, lent: r.lent, gates: r.gates }); }
    },
    draw_ride(dt) {
      const w = this.world, { R, deep: D, t } = w, T = FM.T, r = this.ride, s = r.s + this.wait * 7, d = w.dyn, L = tone(s), g = this.guest, near = (q, far = 60) => q > s - 5 && q < s + far, jolt = calm ? 0 : this.shock * .12;
      const p = WAY.at(s, r.x, r.y - .85 + Math.sin(this.beat) * .05), m = M.mul(M.move(...p), M.ry(PI - slope(s) - r.vx * .03), M.rx(-(fall(s) + r.vy * .05)), M.rz(r.vx * .045 + Math.sin(t * 60) * jolt));
      const cam = { eye: WAY.at(s - 5.6, r.x * .74 + (Math.random() - .5) * jolt, r.y * .78 + 1.75 - fall(s) * 1.4), to: WAY.at(s + 7, r.x * .6, r.y * .6 + .35), fov: 56 + (r.speed - 10) * .9, up: [calm ? 0 : r.vx * .012, 1, 0] };
      under(w, cam, L, [...(this.lampAt || p), 13], this.shock > .2 ? [.6, 1.6, 2.4] : [1.5, 1.05, .6]);
      const zap = this.shock > .1 && !calm, him = rider(w, m, { beat: this.beat, stroke: .28 + r.speed * .03, rod: true, sway: clamp(r.vx * .12, -1, 1) + Math.sin(t * 1.7) * .12, pose: { turn: -r.vx * .05, lean: .03 + (r.speed - 10) * .012, side: -r.vx * .012, look: zap ? 'shut' : 'face' }, tint: zap ? [.6, 1.3, 1.6] : undefined });
      this.lampAt = him.lamp; R.lamp([...him.lamp, 13], this.shock > .2 ? [.6, 1.6, 2.4] : [1.5, 1.05, .6]);
      const shallow = 1 - smooth(-WAY.y(s), 6, 13), deck = L.fog[1] * .85; D.bed(s, { ahead: deck, light: .85 * shallow, t });

      // Along the way.
      for (const q of FM.GATES) if (near(q, 74)) R.draw(D.gate, { m: M.mul(M.move(...WAY.at(q)), M.ry(-slope(q))) });
      if (near(366)) board(w, 2, WAY.at(366, -4.4, 1.9), 3.6, .35);
      if (near(FM.TOLL, 80)) this.toll(s, near);
      for (const q of FM.LAMPS) if (near(q, 96)) for (const e of [-1, 1]) R.draw(D.angler.mesh, { m: M.mul(this.lampPost(q, e), M.ry(-e * .5)), tint: [1.5, 1.4, 1.5] });
      const V797 = WAY.at(797, 5.1, -WAY.gap(797) + 1.05); if (near(797, 90)) w.drawFish('vend', M.mul(M.move(...V797), M.ry(-.5), M.scale(1.95)));
      if (s > 660) FM.hotelFront(w, M.move(0, WAY.y(WAY.end) - WAY.gap(WAY.end) + .1, -(WAY.end + 6)));
      for (const q of SCHOOLS) school(w, q, s, [1.5, 1.5, 1.5]); R.flush(d, { tex: T.reef });
      if (g) this.meet(g, w, D, s, r, him);

      // Everything that shines, or that can be seen through.
      if (WAY.y(s) > -17) this.moon(w, smooth(17 + WAY.y(s), 0, 11), s);
      for (const { p: q, f } of near(FM.TUBE[0], 60) || near(FM.TUBE[1], 40) ? D.tube.glow : []) { const k = .55 + .45 * Math.sin(t * 1.3 + f); shine(w, q, .10 + .05 * k, V.mul([.35, 1, .8], k)); }
      for (const q of FM.LAMPS) if (near(q, 96)) for (const e of [-1, 1]) { const b = M.at(M.mul(this.lampPost(q, e), M.ry(-e * .5)), D.angler.tip); shine(w, b, 1.5, [.42, .27, .10]); shine(w, b, .34, [1, .85, .5]); pool(w, [b[0] - e * .4, WAY.y(q) - WAY.gap(q) + .2, b[2]], 3.4, [.26, .16, .07]); }
      if (near(797, 90)) { shine(w, V.add(V797, [-.3, .1, .6]), 2.6, [.20, .24, .30]); pool(w, [V797[0] - 1, V797[1] - .95, V797[2] + 1.2], 3, [.20, .24, .30]); }
      shine(w, him.lamp, 1.7, V.mul([.42, .27, .12], zap ? 2 : 1));
      for (const b of r.bubbles) if (!b.got && near(b.s, 46) && b.s > s - 1) { const q = WAY.at(b.s, b.x, b.y + Math.sin(t * 1.6 + b.s) * .06); shine(w, q, .2, [.45, .95, .85]); }
      lights(w); for (const b of r.bubbles) if (!b.got && near(b.s, 46) && b.s > s - 1) shine(w, WAY.at(b.s, b.x, b.y + Math.sin(t * 1.6 + b.s) * .06), .44 + Math.sin(t * 3 + b.s) * .02, [.42, .78, .9], RING); lights(w, { tex: T.spray });
      for (const j of r.jellies) if (near(j.s, 48)) this.jelly(w, D, WAY.at(j.s, j.x, r.float(j)), t + j.f, JELLY[Math.floor(j.f * 7) % 4], j.hit ? 1.7 : 1);
      this.specks(w, s, r.speed); w.drawSpray([.6, .85, .95]);
      this.hud.dive(r, t, g, this.wait, this.t - this.rowAt < 1.1); this.hud.captions(dt, 84);
    },
    lampPost: (q, e) => M.move(...WAY.at(q, e * 5.7, -WAY.gap(q) + 3 + Math.sin(q) * .2)),
    // The toll: one pearl. The bar goes up as he comes, because nobody has ever not paid.
    toll(s) {
      const w = this.world, { R, deep: D, t } = w, y = -WAY.gap(FM.TOLL) + .1, at = WAY.at(FM.TOLL, 5, y); R.draw(D.booth.hut, { m: M.move(...at), tint: [1.4, 1.4, 1.5] }); R.draw(D.booth.bar, { m: M.mul(M.move(at[0] - .7, at[1] + 1.25, at[2]), M.rz(-1.35 * smooth(s, FM.TOLL - 15, FM.TOLL - 5))), tint: [1.5, 1.4, 1.4] });
      board(w, 3, [at[0], at[1] + 3.4, at[2] + 1.2], 2.6); R.draw(D.moray, { m: M.mul(M.move(at[0] - .35, at[1] + 1.95, at[2] + .7), M.ry(-.5), M.rx(-.5 + Math.sin(t * 2) * .08), M.scale(2.6)), bend: [.05, 6, t * 3, 0], tint: [1.6, 1.5, 1.4] });
    },
    // Whoever it is swims along for a while, or flies, or holds on to the chair.
    meet(g, w, D, s, r, him) {
      const { R } = w, T = FM.T, { t } = w, k = smooth(g.t, 0, .9) * (1 - smooth(g.t, GUEST - .9, GUEST)), i = Math.max(0, FM.SIGHTS.findIndex(q => q[1] === g.kind)), e = i % 2 ? 1 : -1, bright = [1.7, 1.6, 1.5];
      if (D.swim[g.kind]) { const n = g.kind === 'uu' || g.kind === 'manini' ? 3 : 1; for (let q = 0; q < n; q++) { const L = 1.45 - q * .35, x = r.x + e * (mix(8, 2.1, k) + q * .9), p = WAY.at(s + 2.6 + q * 1.1 + Math.sin(t * .9 + q) * .4, x, r.y * .7 + 1.1 - q * .7 + Math.sin(t * 1.3 + q * 2) * .15); R.draw(D.swim[g.kind], { m: w.fishAt(p, [-e * .75, .05, -.8], L), tex: T.reef, bend: [.09, 5, t * 8 + q, 0], tint: bright }); } }
      if (g.kind === 'hee') { const lift = (1 - k) * (g.t > 2 ? 3.4 : -1); R.draw(D.octopus, { m: M.mul(him.seat, M.move(.1, .84 + Math.max(0, lift), -.36), M.ry(PI), M.rz(Math.sin(t * 2) * .08), M.scale(.62)), tint: bright }); } // on the back of the chair, which is as near as he will get
      if (g.kind === 'manta') for (let q = 0; q < 3; q++) { const a = t * .8 + q * 2.1, R0 = mix(9, 3.7, k), p = WAY.at(s + 7 + Math.sin(a) * R0 * .8, r.x * .5 + Math.cos(a) * R0, 1.7 + q * .9); manta(w, M.mul(M.move(...p), M.ry(Math.atan2(-Math.sin(a), -Math.cos(a) * .8)), M.rz(.35), M.scale(1.7)), t * 2.6 + q * 2, bright); }
      if (g.kind === 'kohola') { const q = g.t / GUEST, p = WAY.at(s + mix(40, 17, q), mix(27, 11, q), 3.4 + Math.sin(q * 3) * 1.2); D.whale(M.mul(M.move(...p), M.ry(-1.05), M.rx(Math.sin(t * .7) * .05), M.scale(14)), t * 1.6, { fog: [10, 96], tint: [1.5, 1.6, 1.7] }); }
    },
    moon(w, k, s) { // the surface from underneath, with the moon in it, and what comes down through it
      const { R, cam: { eye }, dyn: d, t } = w, S = 6, X = Math.round(eye[0] / S) * S, Z = Math.round(eye[2] / S) * S;
      for (let i = -4; i < 4; i++) for (let j = -9; j < 2; j++) { const x = X + i * S, z = Z + j * S, u = x * .13 + t * .05, v = z * .13 + t * .10; d.quad([x, 0, z], [x + S, 0, z], [x + S, 0, z + S], [x, 0, z + S], [u, v, u + S * .13, v + S * .13], V.mul([.34, .66, .98], k)); }
      R.flush(d, { tex: FM.T.sea, kind: 2, aff: 0, tint: [1.4, 1.5, 1.4] });
      const c = [eye[0] + 5, -.08, eye[2] - 27]; for (const [q, a] of [[13, [.20, .26, .30]], [5, [.8, .82, .7]], [3, [1, 1, .85]]]) pool(w, c, q + Math.sin(t * 2) * .3, V.mul(a, k)); lights(w);
      for (let n = 0; n < 8; n++) { const S = Math.ceil((s - 1) / 6.5 + n) * 6.5, h = hash(S), x = WAY.x(S) + (h - .5) * 20, q = .5 + hash(S + 1) * 1.6, z = -S, y = WAY.y(S) - WAY.gap(S), a = V.mul([.07, .16, .20], k * (.7 + .3 * Math.sin(t * .8 + S))); d.quad([x, 0, z], [x + q, 0, z], [x + q * 1.9 - 2.4, y, z + 1], [x - 2.4, y, z + 1], [0, 0, 1, 1], a, BLACK); }
      R.flush(d, { kind: 2, blend: 2, aff: 0, fogC: BLACK });
    },
    jelly(w, D, p, t, c, k = 1) { // breathes in and goes up a little, breathes out and comes down
      const b = Math.sin(t * 1.9), wide = 1 + b * .13, tall = 1 - b * .16, d = w.dyn, n = 9;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283; let q = V.add(p, [Math.cos(a) * .5 * wide, -.06, Math.sin(a) * .5 * wide]); for (let j = 1; j < 6; j++) { const e = V.add(p, [Math.cos(a) * (.5 - j * .05) * wide + Math.sin(t * 1.5 + j * .8 + i) * .05 * j, -.06 - j * (.24 + i % 3 * .05), Math.sin(a) * (.5 - j * .05) * wide]); d.line(q, e, V.mul(c, .62 * k * (1 - (j - 1) / 6)), V.mul(c, .62 * k * (1 - j / 6))); q = e; } }
      w.R.flush(d, { lines: true, kind: 2, blend: 2, aff: 0, fogC: BLACK }); w.R.draw(D.jelly, { m: M.mul(M.move(...p), M.scale(wide, tall, wide)), kind: 2, blend: 2, tint: V.mul(c, k), fogC: BLACK }); shine(w, p, 1.15, V.mul(c, .24 * k)); lights(w);
    },
    specks(w, s, speed) { // dust, or something that is alive
      const { cam: { eye }, dyn: d } = w, B = 30, dash = speed > 12.5 && !calm; for (let i = 0; i < 64; i++) { const q = ((hash(i) * B - s) % B + B) % B, p = [eye[0] + (hash(i + 70) - .5) * 22, eye[1] + (hash(i + 140) - .5) * 13 + Math.sin(w.t * .7 + i) * .3, eye[2] - 1 - q], k = clamp(q / 4) * .5; if (dash) d.line(p, V.add(p, [0, 0, -.5]), V.mul([.4, .7, .8], k), BLACK); else shine(w, p, .035, V.mul([.7, 1, 1], k)); }
      if (dash) w.R.flush(d, { lines: true, kind: 2, blend: 2, aff: 0, fogC: BLACK }); else lights(w);
    },
  });

  // ---------- What it says on the screen ----------

  // His air, in the usual bottle, with the marble in the neck.
  H.ramune = function (x, y, v, t) {
    const g = this.g, low = v < .28 && blink(t, 7), way = q => { g.beginPath(); g.moveTo(x + 7 - q, y - q); g.lineTo(x + 17 + q, y - q); g.lineTo(x + 17 + q, y + 11); g.quadraticCurveTo(x + 13 + q, y + 16, x + 17 + q, y + 21); g.quadraticCurveTo(x + 24 + q, y + 25, x + 24 + q, y + 34); g.lineTo(x + 24 + q, y + 82 + q); g.lineTo(x - q, y + 82 + q); g.lineTo(x - q, y + 34); g.quadraticCurveTo(x - q, y + 25, x + 7 - q, y + 21); g.quadraticCurveTo(x + 11 - q, y + 16, x + 7 - q, y + 11); g.closePath(); };
    way(2); g.fillStyle = low ? '#ff6a4a' : '#0c1638'; g.fill(); way(0); g.fillStyle = 'rgba(190,240,235,.30)'; g.fill(); g.save(); way(0); g.clip(); const top = y + 82 - 80 * clamp(v), wob = calm ? 0 : Math.sin(t * 4); g.fillStyle = low ? '#ff9a7a' : '#6fe3d4'; g.beginPath(); g.moveTo(x - 2, y + 84); g.lineTo(x - 2, top + wob); g.quadraticCurveTo(x + 12, top - wob * 1.5, x + 26, top + wob); g.lineTo(x + 26, y + 84); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) { const q = calm ? .4 : (t * .5 + i * .27) % 1, Y = y + 80 - q * 78; if (Y > top) g.fillRect(x + 5 + i * 5, Y, 2, 2); } g.restore(); g.fillStyle = '#eafffb'; g.beginPath(); g.arc(x + 12, y + 16, 3.6, 0, 7); g.fill(); this.fill('rgba(255,255,255,.75)', x + 4, y + 34, 2, 30); this.text('AIR', x + 12, y + 89, { align: 'center', col: low ? '#ff9a7a' : '#fff' });
  };
  H.pearls = function (n, x, y) { const g = this.g, s = String(n), X = x - s.length * 12 - 10; for (const [r, c, o] of [[7, '#0c1638', 0], [5.6, '#f3ecf4', 0], [3, '#fff', -1.6]]) { g.fillStyle = c; g.beginPath(); g.arc(X + o, y + 7 + o, r, 0, 7); g.fill(); } this.text(s, x, y, { align: 'right', s: 2, col: '#ffe9f4' }); };
  H.dive = function (r, t, guest, gone, row) {
    if (gone > 1.8 && !calm) this.fill(`rgba(0,0,0,${clamp((gone - 1.8) / .7)})`);
    this.ramune(10, 14, r.air / 100, t); this.pearls(r.pearls, 312, 10); this.text(`${Math.round(-WAY.y(r.s) - r.y)} METERS DOWN`, 312, 30, { align: 'right', col: '#a8e4ff' });
    const n = r.run % 7 || (r.run ? 7 : 0); for (let i = 0; i < 7; i++) { const g = this.g; g.fillStyle = '#0c1638'; g.beginPath(); g.arc(127 + i * 11, 14, 4.4, 0, 7); g.fill(); g.fillStyle = i < n ? '#6fe3d4' : 'rgba(150,190,220,.35)'; g.beginPath(); g.arc(127 + i * 11, 14, 3.2, 0, 7); g.fill(); }
    if (row) this.text('ALL SEVEN, +5', 160, 23, { align: 'center', col: '#6fe3d4' });
    if (guest && FM.MEET[guest.kind]) { const [name, en, line] = FM.MEET[guest.kind], s = name.length > 24 ? 1 : 2; this.fill('rgba(8,14,40,.62)', 0, 172, 320, 46); this.fill('#6fe3d4', 0, 172, 3, 46); this.text(name, 12, 178, { s }); this.text(en, 12, 196, { col: '#ffd84a' }); this.text(line, 12, 207); }
    else if (r.s < 70) { this.text(`STEER WITH THE ARROWS. HOLD ${FM.KEY.reel} TO HURRY`, 160, 196, { align: 'center', col: '#ffef9a' }); this.text('BUBBLES ARE AIR. JELLYFISH ARE NOT', 160, 208, { align: 'center', col: '#ffef9a' }); }
  };
})(globalThis.FM ??= {});
