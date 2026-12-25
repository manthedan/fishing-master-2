/* world.js: the place. Sky and light by the hour, the sea, the boat riding it,
   spray, birds, and the camera set-ups the game cuts between. */
(FM => {
  'use strict';
  const { V, M, clamp, mix, seaH } = FM;
  const D2R = Math.PI / 180;

  // Kona by the clock: zenith, middle sky, horizon, sunlight, shade, sea tint.
  const HOURS = [
    [7, [.16, .30, .68], [.44, .64, .92], [.99, .82, .68], [.92, .70, .48], [.52, .54, .66], [.92, .96, 1.04]],
    [9.5, [.07, .23, .68], [.22, .49, .90], [.68, .86, .99], [.86, .82, .70], [.56, .60, .70], [1, 1, 1]],
    [14, [.06, .21, .66], [.20, .47, .90], [.64, .84, .99], [.88, .83, .70], [.56, .60, .70], [1, 1, 1]],
    [16.5, [.12, .23, .60], [.44, .54, .82], [.99, .82, .58], [1.0, .76, .46], [.54, .52, .60], [1, .94, .96]],
    [17.6, [.17, .14, .44], [.74, .37, .47], [1, .62, .30], [1.1, .56, .28], [.48, .40, .52], [1.1, .78, .86]],
    [18.6, [.08, .07, .27], [.44, .21, .43], [.94, .44, .31], [.7, .34, .26], [.40, .35, .50], [.8, .62, .82]]];
  FM.HARBOUR = { stall: M.put(-4.6, 1, -4.4, .35), palms: [[-7.4, -8.4, .3, 1.1], [6.4, -8, 2.5]], land: true }; // the pier from the sea, with the island behind it
  FM.light = clock => {
    const c = clamp(clock, 7, 18.6);
    let k = 1; while (k < HOURS.length - 1 && HOURS[k][0] < c) k++;
    const a = HOURS[k - 1], b = HOURS[k], t = clamp((c - a[0]) / (b[0] - a[0]));
    const [top, mid, hor, sunC, amb, sea] = [1, 2, 3, 4, 5, 6].map(i => V.lerp(a[i], b[i], t));
    const phi = mix(12, 176, (c - 7) / 11.6) * D2R;            // up over the island, down over the stern
    return { top, mid, hor, sunC, amb, sea, sun: V.norm([-.32, Math.sin(phi), -Math.cos(phi)]) };
  };

  // Two skies the clock does not reach: before the sun is up, and after the lanterns are lit.
  FM.DAWN = { top: [.09, .14, .42], mid: [.50, .40, .62], hor: [1, .68, .44], sunC: [1.05, .68, .40], amb: [.44, .42, .56], sea: [.92, .78, .92], sun: V.norm([-.16, .07, -1]) };
  FM.NIGHT = { top: [.015, .025, .10], mid: [.04, .07, .22], hor: [.11, .15, .36], sunC: [.26, .32, .5], amb: [.30, .32, .50], sea: [.30, .40, .72], sun: V.norm([.3, .8, .5]), moon: V.norm([-.42, .40, -1]), cloud: [.17, .20, .36], land: [.22, .28, .46] };
  const LAMPS = [V.norm([.2, .55, -.85]), [.62, .44, .26], [.62, .50, .50]]; // what the lanterns do to a face

  // The sky is a dome round the camera, 20 panes by 7. What never changes about it: how high each corner is and which way it lies, and whose corners they are.
  const DOME = [], PANES = [], FLAT = [0, 0];
  for (const e of [-6, 0, 5, 12, 22, 40, 64, 90]) for (let i = 0; i <= 20; i++) { const az = i / 20 * 6.2832, up = Math.cos(e * D2R); DOME.push([e, Math.sin(az) * up, Math.sin(e * D2R), Math.cos(az) * up]); }
  for (let j = 0; j < 7; j++) for (let i = 0; i < 20; i++) { const k = j * 21 + i; PANES.push(k, k + 1, k + 22, k, k + 22, k + 21); }

  FM.World = class {
    constructor(R) {
      this.R = R; this.t = 0; this.dyn = new FM.Dyn(); this.drops = []; this.rings = []; this.flow = [0, 0];
      FM.makeArt();
      this.master = FM.makeMaster(); this.fish = FM.makeFish(); this.folk = FM.makeFolk(); this.boat = FM.makeBoat(); this.island = FM.makeIsland();
      FM.lazy(this, { lure: FM.makeLure, honu: () => FM.makeHonu(R), shore: FM.makeShore });
      FM.lazy(this, { deep: () => FM.makeDeep(R) }, false); // the sea bed, the hotel and everybody in it
      const near = new FM.Mesh(), far = new FM.Mesh(), N = 52, S = 2.6, G = [];
      for (let j = 0; j <= N; j++) { G.push([]); for (let i = 0; i <= N; i++) G[j].push([(i - N / 2) * S, 0, (j - N / 2) * S]); }
      near.grid(G, { ref: () => [0, -99, 0] }); this.near = near; this.cell = S;
      const F = [56, 90, 150, 260, 460, 880].map(r => Array.from({ length: 41 }, (_, i) => [Math.sin(i / 40 * 2 * Math.PI) * r, 0, Math.cos(i / 40 * 2 * Math.PI) * r]));
      far.grid(F, { ref: () => [0, -99, 0] }); this.far = far;
      const r = FM.rng(8);
      this.clouds = Array.from({ length: 17 }, (_, i) => ({ a: i / 17 * 360 + r() * 14, e: 4 + r() * 17, w: 70 + r() * 95, k: r() < .5 ? 0 : 1 }));
      this.stars = Array.from({ length: 110 }, () => ({ a: r() * 6.283, e: .06 + r() ** 1.4 * 1.35, s: .7 + r() * 1.1, k: .45 + r() * .55, f: r() * 6 }));
    }

    // Open the frame: set the camera and light, then paint the sky and the horizon.
    begin(cam, L, { fog = [110, 620] } = {}) {
      const R = this.R, f = V.norm(V.sub(cam.to, cam.eye)), right = V.norm(V.cross(f, [0, 1, 0]));
      this.cam = { ...cam, f, right, up: V.cross(right, f) }; this.L = L;
      R.begin({ eye: cam.eye, to: cam.to, up: cam.up, fov: cam.fov * D2R, near: .12, far: 1000, sun: cam.sun || L.sun, sunC: L.sunC, amb: L.amb, fog, fogC: L.hor, time: this.t, flow: this.flow });
      const d = this.dyn, eye = cam.eye, out = [9e4, 9e5], sun = L.sun;
      const at = (az, el, r = 500) => [eye[0] + Math.sin(az) * Math.cos(el) * r, eye[1] + Math.sin(el) * r, eye[2] - Math.cos(az) * Math.cos(el) * r];
      const dome = DOME.map(([e, x, y, z]) => {
        const c = e <= 0 ? L.hor : e < 22 ? V.lerp(L.hor, L.mid, (e / 22) ** .7) : V.lerp(L.mid, L.top, clamp((e - 22) / 44)), glow = Math.max(0, x * sun[0] + y * sun[1] - z * sun[2]) ** 7 * .38 * clamp(1.15 - sun[1]);
        return [[eye[0] + x * 500, eye[1] + y * 500, eye[2] - z * 500], V.mad(c, L.sunC, glow)];
      });
      for (const k of PANES) d.vert(dome[k][0], FLAT, dome[k][1]);
      const sky = { kind: 2, depth: false, aff: 0, fog: out };
      R.flush(d, sky);
      const disc = L.moon || sun;
      if (L.moon) {
        for (const s of this.stars) { const k = s.k * (FM.calm ? 1 : .75 + .25 * Math.sin(this.t * 2.3 + s.f)), p = at(s.a, s.e, 490), rr = [Math.cos(s.a) * s.s, 0, Math.sin(s.a) * s.s]; d.quad(V.add(p, [0, s.s, 0]), V.add(p, rr), V.add(p, [0, -s.s, 0]), V.sub(p, rr), [0, 0, 1, 1], [k, k, k * 1.05]); }
        R.flush(d, sky);
      }
      if (disc[1] < .62) { // the sun itself, once it is low enough to look at, or the moon
        const c = V.mad(eye, disc, 480), rr = V.norm(V.cross(disc, [0, 1, 0])), uu = V.cross(rr, disc);
        for (const [q, col] of L.moon ? [[60, [.16, .18, .24]], [23, [1, .97, .84]]] : [[46, V.mul(L.sunC, .3)], [22, [1, .93, .72]]]) {
          for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832, w = x => V.add(c, V.add(V.mul(rr, Math.cos(x) * q), V.mul(uu, Math.sin(x) * q))); d.vert(c, [0, 0], col); d.vert(w(a), [0, 0], q > 30 ? [0, 0, 0] : col); d.vert(w(b), [0, 0], q > 30 ? [0, 0, 0] : col); }
          R.flush(d, { ...sky, blend: q > 30 ? 2 : 0 });
        }
      }
      if (cam.rainbow) this.rainbow(at, cam.rainbow, sky);
      const tint = L.cloud || V.lerp([1, 1, 1], L.hor, .45);
      for (const c of this.clouds) {
        const az = (c.a + this.t * .12) * D2R, el = c.e * D2R, p = at(az, el, 470), rr = [Math.cos(az), 0, Math.sin(az)], w = c.w * .5, h = c.w * .26, u = [0, 1, 0];
        const q = (x, y) => V.add(p, V.add(V.mul(rr, x * w), V.mul(u, y * h)));
        d.quad(q(-1, 1), q(1, 1), q(1, -1), q(-1, -1), [c.k * .5, 0, c.k * .5 + .5, 1], tint);
      }
      R.flush(d, { ...sky, tex: FM.T.cloud, blend: 1 });
      R.draw(this.island, { m: M.move(eye[0], 0, eye[2]), kind: 2, fog: [380, 1700], tint: L.land || V.lerp([1, 1, 1], L.hor, .35), depth: false, aff: 0 });
    }

    rainbow(at, k, sky) { // red outside, violet inside, over the island after a shower
      const cols = [[1, .2, .2], [1, .55, .15], [1, .95, .3], [.3, .95, .4], [.25, .55, 1], [.6, .3, .95]];
      for (let b = 0; b < 6; b++) for (let i = 0; i < 24; i++) {
        const P = [[i, b], [i + 1, b], [i + 1, b + 1], [i, b + 1]].map(([x, y]) => { const a = (x / 24 * 180) * D2R, r = (41 - y * 1.15) * D2R; return at(-.1 - Math.cos(a) * r, Math.sin(a) * r * .95 - .30); });
        this.dyn.quad(...P, [0, 0, 1, 1], cols[b].map(x => x * k * .34));
      }
      this.R.flush(this.dyn, { ...sky, blend: 2 });
    }

    sea() {
      const [x, , z] = this.cam.eye, S = this.cell, m = M.move(Math.round(x / S) * S, 0, Math.round(z / S) * S), o = { m, kind: 1, aff: 0, tex: FM.T.sea, tint: this.L.sea };
      this.R.draw(this.far, o); this.R.draw(this.near, o);
    }

    // How the hull sits on the swell. heading 0 points the bow at -z.
    pose(x, z, head) {
      const s = Math.sin(head), c = Math.cos(head), h = (a, b) => seaH(x + s * a + c * b, z - c * a + s * b, this.t);
      const bow = h(5, 0), aft = h(-4, 0), r = h(0, 1.8), l = h(0, -1.8);
      return M.mul(M.put(x, (bow + aft + r + l) / 4 + .06, z, -head, Math.atan((bow - aft) / 9) * .75), M.rz(Math.atan((r - l) / 3.6) * .5));
    }
    drawBoat(m, { cabin = true, chair = true } = {}) {
      const R = this.R, b = this.boat, T = FM.T;
      R.draw(b.hull, { m }); R.draw(b.deck, { m, tex: T.deck }); R.draw(b.stern, { m, tex: T.transom });
      if (cabin) { R.draw(b.top, { m }); FM.drawFlag(R, this.dyn, m, this.t); }
      if (chair) R.draw(b.chair, { m: M.mul(m, M.move(...FM.CHAIR)) });
    }
    // ---------- The harbour ----------
    /* stall and vend: matrices, or nothing. strings: rows of lanterns, [from, to, how many].
       lit: the lanterns are the light. Leaves the light changed, so draw the sky and sea first. */
    drawHarbor({ stall, vend, palms = [], strings = [], torches = [], lit = false, land = false, shirt = true } = {}) {
      const R = this.R, s = this.shore, T = FM.T, d = this.dyn; if (lit) R.light(...LAMPS);
      if (land) R.draw(s.land); R.draw(s.pier, { tex: T.deck }); R.draw(s.rim);
      palms.forEach(([x, z, a, k = 1], i) => R.draw(s.palm, { m: M.mul(M.put(x, .9, z, a), M.rz(Math.sin(this.t * .9 + i) * .02), M.scale(k)) }));
      if (stall) {
        for (const q of ['stall', 'goods', 'awning']) R.draw(s[q], { m: stall });
        if (shirt) R.draw(s.shirt, { m: M.mul(stall, M.move(.78, 1.86, -.5), M.rz(Math.sin(this.t * 1.1) * .03)), tex: T.aloha, kind: 2 });
        const sway = Math.sin(this.t * 1.6) * .05;
        d.quad([-1.2, 2.5, 1.0], [1.2, 2.5, 1.0], [1.2, 2.08, 1.02 + sway], [-1.2, 2.08, 1.02 - sway], [0, 0, 1, 1], [1, .97, .92]); R.flush(d, { m: stall, tex: T.noren, kind: 2, aff: 0 });
        d.quad([-1.95, 2.7, .95], [-1.42, 2.7, .95], [-1.42, 1.55, .97 + sway], [-1.95, 1.55, .97 - sway], [0, 0, 1, 1], [1, .97, .92]); R.flush(d, { m: stall, tex: T.ice, kind: 2, aff: 0 });
        d.quad([-1.97, 2.8, .95], [-1.93, 2.8, .95], [-1.93, 0, .95], [-1.97, 0, .95], [0, 0, 1, 1], [.5, .36, .22]); R.flush(d, { m: stall });
      }
      if (vend) this.drawFish('vend', M.mul(vend, M.move(0, .915, 0), M.scale(1.83)));
      for (const [a, b, n] of strings) {
        const on = q => { const p = V.lerp(a, b, q); p[1] -= V.len(V.sub(a, b)) * .22 * q * (1 - q); return p; };
        for (let i = 0; i < n; i++) d.line(on(i / n), on((i + 1) / n), [.2, .16, .16]); R.flush(d, { lines: true, kind: 2 });
        for (let i = 0; i < n; i++) { const p = on((i + .5) / n); R.draw(s.lamp, { m: M.mul(M.move(p[0], p[1] - .3, p[2]), M.rz(Math.sin(this.t * 1.4 + i * 1.3) * .08), M.ry(i), M.scale(.8)), tex: T.lamp, kind: 2, tint: lit ? [1.15, 1.08, 1] : [.92, .9, .9] }); }
      }
      for (const [x, z, y = 1] of torches) { R.draw(s.torch, { m: M.move(x, y, z) }); this.flame([x, y + 2.12, z], .42); }
      this.R.flush(d, { tex: T.spray, kind: 2, blend: 2, aff: 0 });
    }
    flame(p, s) { // one puff of fire, always turned to the camera
      const { right: r, up: u } = this.cam, k = FM.calm ? 1 : .86 + .14 * Math.sin(this.t * 13 + p[0] * 5), a = V.mul(r, s * .8), b = V.mul(u, s * 1.25 * k);
      for (const [q, c] of [[1.7, [.30, .12, .03]], [1, [1, .55, .14]], [.55, [1, .92, .5]]]) this.dyn.quad(V.add(V.mad(p, a, -q), V.mul(b, q)), V.add(V.mad(p, a, q), V.mul(b, q)), V.sub(V.mad(p, a, q), V.mul(b, q)), V.sub(V.mad(p, a, -q), V.mul(b, q)), [.02, .02, .48, .48], c);
    }
    who(name, x, z, face, pose = {}, y = 1) { return FM.drawFolk(this.R, this.folk[name], M.put(x, y + (pose.hop || 0), z, face), pose); }
    // The Master without his rod. face 0 looks to +z; y is the ground he sits over, or stands on.
    free(x, z, face, pose = {}, y = 1) { return FM.drawFree(this, M.put(x, y + (pose.stand ? .93 : .565) + (pose.hop || 0), z, face), pose); }
    chairAt(x, z, face, y = 1) { this.R.draw(this.boat.chair, { m: M.mul(M.put(x, y, z, face), M.move(0, 0, -.08)) }); }
    sit(x, z, face, pose, y) { this.chairAt(x, z, face, y); return this.free(x, z, face, pose, y); }
    rain(k) { // straight down, in bright sun
      const d = this.dyn, { eye, f, right: r } = this.cam;
      for (let i = 0; i < 70 * k; i++) { const q = (i * .618 + this.t * (1.5 + i % 5 * .12)) % 1, far = 3 + i * 7 % 23, p = V.add(V.mad(eye, f, far), V.mul(r, ((i * 37 % 100) / 50 - 1) * far * .8)); p[1] = eye[1] + far * (.75 - q * 1.6); d.line(p, V.add(p, [.04, -.09 * far * .5, 0]), [.80, .90, 1], [.55, .68, .85]); }
      this.R.flush(d, { lines: true, kind: 2 });
    }
    drawMaster(boat, pose) { return FM.drawMaster(this, M.mul(boat, M.move(...FM.HIPS)), pose); }

    // A foam trail: points run from the stern backwards, {x, z, w (half-width), k (brightness)}.
    wake(pts) {
      const d = this.dyn;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], dir = V.norm([a.x - b.x, 0, a.z - b.z]), n = [dir[2], 0, -dir[0]];
        const e = (p, s) => { const x = p.x + n[0] * p.w * s, z = p.z + n[2] * p.w * s; return [x, seaH(x, z, this.t) + .05, z]; };
        const ca = V.mul([.8, .9, 1], a.k), cb = V.mul([.8, .9, 1], b.k);
        d.quad(e(a, -1), e(a, 1), e(b, 1), e(b, -1), [0, a.v * .22, 1, b.v * .22], ca, cb);
      }
      this.R.flush(d, { tex: FM.T.foam, kind: 2, blend: 2, depth: false, aff: 0 });
    }
    drift(m, speed = 1) { // the wake of a boat that is only idling along
      const p = M.at(m, [0, 0, 2.7]);
      this.wake(Array.from({ length: 14 }, (_, i) => ({ x: p[0], z: p[2] + i * 2.4, w: 1.2 + i * .28, k: .62 * (1 - i / 13), v: i * 2.4 - this.t * 2 * speed })));
    }

    // ---------- Spray ----------
    splash(p, size = 1, n = 56) {
      if (this.paused) return;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, r = Math.random(), up = (3 + Math.random() * 6.5) * Math.sqrt(size), out = (.4 + r * 2.6) * Math.sqrt(size);
        this.drops.push({ p: [p[0] + Math.cos(a) * r * .9 * size, p[1], p[2] + Math.sin(a) * r * .9 * size], v: [Math.cos(a) * out, up * (1.1 - r * .6), Math.sin(a) * out], t: 0, life: .7 + Math.random() * .8, s: (.3 + Math.random() * .75) * size * (i % 3 ? .55 : 1), k: i % 3 ? 1 : 0, g: 9.5 });
      }
      this.rings.push({ p: [p[0], 0, p[2]], t: 0, s: size });
      if (this.drops.length > 420) this.drops.splice(0, this.drops.length - 420);
    }
    spray(p, v, s, k = 1, life = .6, g = 9) { if (!this.paused) this.drops.push({ p: p.slice(), v, t: 0, life, s, k, g }); }
    step(dt) {
      this.t += dt;
      for (const q of this.drops) { q.t += dt; q.v[1] -= q.g * dt; q.p = V.mad(q.p, q.v, dt); }
      this.drops = this.drops.filter(q => q.t < q.life && (q.p[1] > -.8 || q.g <= 0));
      for (const r of this.rings) r.t += dt;
      this.rings = this.rings.filter(r => r.t < 1.8);
    }
    drawRings() {
      for (const r of this.rings) {
        const w = (1 + r.t * 3.2) * r.s, y = seaH(r.p[0], r.p[2], this.t) + .06, k = .8 * (1 - r.t / 1.8), q = (a, b) => [r.p[0] + a * w, y, r.p[2] + b * w];
        this.dyn.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), [0, .5, .5, 1], [k, k, k]);
      }
      this.R.flush(this.dyn, { tex: FM.T.spray, kind: 2, blend: 2, depth: false, aff: 0 });
    }
    drawSpray(tint = [1, 1, 1]) {
      const { right: r, up: u } = this.cam, cell = [[0, 0, .5, .5], [.5, 0, 1, .5], [0, .5, .5, 1], [.5, .5, 1, 1]];
      for (const q of this.drops) {
        const s = q.s * (.5 + q.t / q.life * .9) * (q.t / q.life > .75 ? (1 - q.t / q.life) * 4 : 1), a = V.mul(r, s), b = V.mul(u, s), p = q.p;
        this.dyn.quad(V.add(V.sub(p, a), b), V.add(V.add(p, a), b), V.sub(V.add(p, a), b), V.sub(V.sub(p, a), b), cell[q.k], tint);
      }
      this.R.flush(this.dyn, { tex: FM.T.spray, kind: 2, blend: 1, aff: 0 });
    }

    // ---------- Living things ----------
    // Place a fish: p its middle, head the way it points, L its length in metres.
    fishAt(p, head, L, roll = 0) {
      const z = V.norm(head), x = V.norm(V.cross(Math.abs(z[1]) > .98 ? [1, 0, 0] : [0, 1, 0], z));
      return M.mul(M.basis(x, V.cross(z, x), z, p), M.rz(roll), M.scale(L));
    }
    drawFish(model, m, { swim = 1, arch = 0, speed = 9, tint } = {}) {
      if (model === 'vend') return this.R.draw(this.fish.vend, { m, tex: FM.T.vend, kind: 2, tint: tint || [1.06, 1.04, 1] }); // it does not swim, and it lights itself
      if (model === 'mola') { swim *= .4; speed *= .35; } // nor, really, does he
      this.R.draw(this.fish[model], { m, tex: FM.T[model], bend: [.09 * swim, 5, this.t * speed, arch], tint });
    }
    // Any catch at p, facing `head`, L long. The machine stays upright, whatever happens to it. still: it is on dry land.
    drawCatch(model, p, head, L, { roll = 0, still, ...o } = {}) {
      const t = still ? 0 : this.t, m = model === 'vend' ? M.mul(M.put(p[0], p[1] + L * .2, p[2], Math.atan2(head[0], head[2])), M.rz(roll * .4 + Math.sin(t * 1.7) * .07), M.rx(Math.sin(t * 1.3) * .05), M.scale(L)) : this.fishAt(p, head, L, roll);
      this.drawFish(model, m, o); return m;
    }
    drawLei(fishM, model) {
      if (model === 'vend') return this.R.draw(this.master.lei, { m: M.mul(fishM, M.move(0, .36, 0), M.rx(.12), M.scale(.33, .3, .27)) });
      const r = { marlin: .112, mahi: .115, ahi: .15, ono: .07, ulua: .185, mola: .32 }[model] || .1;
      this.R.draw(this.master.lei, { m: M.mul(fishM, M.move(0, 0, .2), M.rx(Math.PI / 2), M.scale(r * .8, r * .9, r * 1.08)) });
    }

    line(a, b, slack) {
      const N = 16, d = this.dyn, c = [.95, .97, 1], sag = Math.min(V.len(V.sub(b, a)) * .16, 5) * clamp(slack);
      let p = a;
      for (let i = 1; i <= N; i++) { const t = i / N, q = V.lerp(a, b, t); q[1] -= sag * 4 * t * (1 - t); d.line(p, q, c); p = q; }
      this.R.flush(d, { lines: true, kind: 2, aff: 0 });
    }
    glow(x, z) { // something under the water that is switched on
      const d = this.dyn, t = this.t, on = FM.calm || Math.sin(t * 31) + Math.sin(t * 7.3) > -1.6 ? 1 : .35, y = seaH(x, z, t) + .08;
      for (const [r, c] of [[5.5, [.42, .06, .05]], [2.6, [.75, .55, .45]]]) d.quad([x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r], [.02, .02, .48, .48], V.mul(c, on * (.85 + .15 * Math.sin(t * 2))));
      this.R.flush(d, { tex: FM.T.spray, kind: 2, blend: 2, depth: false, aff: 0 });
      if (Math.random() < .08) this.spray([x + (Math.random() - .5) * 2, y, z + (Math.random() - .5) * 2], [0, .7, 0], .3, 1, .8, .2);
    }
    birds(x, z, seed, n = 7) {
      const d = this.dyn, t = this.t;
      for (let i = 0; i < n; i++) {
        const a = t * (.5 + i % 3 * .12) + i * 2.1 + seed, r = 5 + (i * 37 % 7), p = [x + Math.cos(a) * r, 7 + (i * 53 % 6) + Math.sin(t + i) * 1.2, z + Math.sin(a) * r];
        const f = [-Math.sin(a), 0, Math.cos(a)], s = [Math.cos(a), 0, Math.sin(a)], w = Math.sin(t * 7 + i * 1.7) * .8, L = 1.7;
        for (const q of [-1, 1]) { const m = V.add(p, V.add(V.mul(s, q * L * .5), [0, .3 + w * .3, 0])), e = V.add(p, V.add(V.mul(s, q * L), [0, w * .7, 0])); d.tri(V.mad(p, f, .4), V.mad(p, f, -.4), m, [1, 1, 1]); d.tri(V.mad(p, f, .1), m, V.mad(e, f, -.35), [.32, .36, .44]); }
      }
      this.R.flush(d, { kind: 2 });
    }
  };

  /* The cover shot: low, from his right side, Master at the left edge and open
     sea to the right. The game returns to it whenever a fish leaps, so that he
     and the fish are in the same picture when he bows. */
  FM.SHOT = { eye: [-1.75, 1.45, 1.25], f: V.norm([.967, .06, -.25]), fov: 46 };
  // On the case itself it is cropped tighter, at the knees.
  FM.COVER = { eye: FM.SHOT.eye, f: V.norm([.943, .122, -.331]), fov: 36.2 };
  FM.coverCam = (boat, shot = FM.SHOT) => { const e = M.at(boat, shot.eye); return { eye: e, to: V.add(e, shot.f), fov: shot.fov }; };

  /* A leap across that shot. s runs 0 to 1 from water to water; sx, sy place it
     on screen; dist is how far off; lift keeps the nose up. foot is the water
     under the fish, back a little behind it, so that spray does not hide it. */
  FM.leap = (cam, s, L, { dist = 14, sx = 3, sy = 0, high = 3.4, lift = 0, nod = 0 } = {}) => {
    const f = V.norm(V.sub(cam.to, cam.eye)), r = V.norm(V.cross(f, [0, 1, 0])), flat = V.norm([f[0], 0, f[2]]);
    const base = V.add(cam.eye, V.add(V.mul(flat, dist), V.mul(r, sx - (s - .5) * 3.4)));
    const p = [base[0], sy - .9 + high * 4 * s * (1 - s), base[2]], pitch = mix(1.2, -1.05, s) + lift - nod;
    const go = V.add(V.mul(r, -.92), V.mul(flat, -.38));
    return { p, head: V.add(V.mul(V.norm(go), Math.cos(pitch)), [0, Math.sin(pitch), 0]), foot: [base[0], 0, base[2]], back: [base[0] + flat[0] * 1.1, .1, base[2] + flat[2] * 1.1] };
  };
})(globalThis.FM ??= {});
