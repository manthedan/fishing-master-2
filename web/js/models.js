/* models.js: every model, built from rings and polygons when it is first wanted.
   The Master is jointed the way PS1 characters were: separate solid pieces,
   with the arms solved each frame so his hands stay on the rod and the reel. */
(FM => {
  'use strict';
  const { V, M, clamp, mix } = FM;
  const D2R = Math.PI / 180;

  // ---------- The Master ----------

  // Head rings: height, half-width, front, back, and how far the middle column sticks out.
  const HEAD = [
    [-.012, .040, .046, .050, 0], [0, .042, .086, .052, .004], [.024, .061, .093, .062, .003], [.044, .068, .090, .070, 0],
    [.056, .070, .093, .074, .005], [.078, .073, .092, .082, .012], [.092, .075, .090, .088, .030], [.110, .076, .087, .092, .018],
    [.126, .077, .084, .095, .010], [.143, .078, .095, .098, .003], [.170, .077, .089, .100, 0], [.200, .068, .072, .092, 0],
    [.224, .044, .045, .064, 0], [.235, .004, .004, .006, 0]];
  const headAt = y => {
    let k = 1;
    while (k < HEAD.length - 1 && HEAD[k][0] < y) k++;
    const a = HEAD[k - 1], b = HEAD[k], t = clamp((y - a[0]) / (b[0] - a[0]));
    return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)];
  };

  function headMesh(R) {
    return new FM.Mesh().loft(HEAD.map(([y, rx, zf, zb, nose]) => ({
      y, rx, zf, zb, sq: .92, v: 1 - Math.max(y, 0) / .235,
      bump: u => Math.abs(u - .5) < .01 ? [0, 0, nose] : null,
    })), 16).done(R);
  }

  function hairMesh(R) {
    // Where the hair starts, from the front of the head round to the nape.
    const edge = [.192, .189, .181, .096, .140, .078, .047, .034, .030], P = [];
    for (let j = 0; j <= 5; j++) {
      P.push([]);
      for (let i = 0; i <= 16; i++) {
        const k = Math.abs(i % 16 - 8), a = Math.PI + 2 * Math.PI * i / 16, ii = i % 16;
        const y = mix(edge[k] + (j ? 0 : (ii % 2 ? .007 : -.005)), .263, Math.sin(j / 5 * Math.PI / 2));
        const [rx, zf, zb] = headAt(y * .235 / .263), s = Math.sin(a), c = Math.cos(a);
        const q = j === 5 ? 0 : .013 + .007 * Math.sin(ii * 2.7 + j * 1.9) + (k < 3 ? .006 : 0);
        P[j].push([s * (rx + q), y, c * ((c > 0 ? zf : zb) + q)]);
      }
    }
    return new FM.Mesh().grid(P, { wrap: true, ref: j => [0, P[j][0][1] - .03, 0], col: (j, i) => { const k = (i % 16 * 5 + j * 3) % 7 < 2 ? 2.1 : 1; return [.075 * k, .062 * k, .07 * k]; } }).done(R);
  }

  // Three hundred years of beard, with the eyebrows to match.
  function beardMesh(R) {
    const m = new FM.Mesh(), P = [[.052, .076, .088, .012], [.03, .078, .104, .004], [-.03, .07, .118, .01], [-.1, .058, .122, .03], [-.18, .04, .116, .05], [-.26, .018, .1, .07], [-.31, .003, .088, .084]], white = (j, i) => { const k = (i * 3 + j) % 4 === 0 ? .8 : 1.12; return [k, k, k * .98]; };
    m.grid(P.map(([y, w, zf, z], j) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - .5) * 3.5; return [Math.sin(a) * w, y + (j < 2 ? .06 * (1 - Math.cos(a)) : 0) + (i % 2 ? .008 : 0), z + Math.cos(a) * (zf - z)]; })), { ref: j => [0, P[j][0], 0], col: white });
    for (const s of [-1, 1]) m.poly([[0, .088, .108], [s * .03, .084, .108], [s * .066, .046, .092], [s * .03, .068, .108], [0, .074, .11]], { col: [1.15, 1.15, 1.12], out: [0, 0, 1] }).poly([[s * .008, .15, .104], [s * .04, .163, .104], [s * .074, .14, .078], [s * .04, .146, .102]], { col: [1.15, 1.15, 1.12], out: [0, 0, 1] });
    return m.done(R);
  }

  function earMesh(R) {
    const m = new FM.Mesh();
    for (const s of [-1, 1]) m.loft([{ y: -.01, rx: .024, zf: .013 }, { y: .008, rx: .031, zf: .018 }, { y: .017, rx: .017, zf: .010 }, { y: .012, rx: .003, zf: .003 }], 8,
      { m: M.mul(M.move(s * .074, .112, -.012), M.rz(-s * Math.PI / 2)), col: [.95, .86, .82] });
    return m.done(R);
  }

  const TORSO = [
    [-.02, .158, .112, .112], [.04, .153, .110, .104], [.10, .150, .110, .098], [.17, .158, .114, .104], [.24, .174, .118, .114],
    [.30, .188, .124, .122], [.335, .197, .138, .127], [.375, .209, .156, .131], [.42, .216, .157, .134], [.465, .214, .140, .131],
    [.505, .186, .112, .120], [.54, .118, .078, .096], [.57, .074, .063, .074], [.62, .062, .060, .064]];
  const torsoMesh = R => new FM.Mesh().loft(TORSO.map(([y, rx, zf, zb]) => ({ y, rx, zf, zb, sq: .84, v: 1 - Math.max(y, 0) / .62 })), 16).done(R);
  // The aloha shirt: the same man, a little looser. The open collar is cut out of the texture.
  const shirtMesh = R => new FM.Mesh().loft([[-.085, .206, .150, .150], ...TORSO.slice(1, 11).map(([y, rx, zf, zb]) => [y, rx + .018, zf + .018, zb + .018]), [.545, .128, .096, .112], [.578, .092, .082, .092]]
    .map(([y, rx, zf, zb]) => ({ y, rx, zf, zb, sq: .86, v: 1 - (y + .085) / .663 })), 16).done(R);
  const sleeveMesh = R => new FM.Mesh().loft([[-.07, .035], [-.052, .075], [-.01, .098], [.05, .102], [.12, .1], [.17, .106]].map(([y, rx]) => ({ y, rx })), 10, { uv: [0, .45, 1, 1] }).done(R);

  const armMesh = R => new FM.Mesh().loft([
    { y: -.062, rx: .001 }, { y: -.048, rx: .052 }, { y: -.01, rx: .078 }, { y: .04, rx: .083 }, { y: .10, rx: .070, zf: .070, zb: .070 },
    { y: .16, rx: .060, zf: .078, zb: .064 }, { y: .22, rx: .053, zf: .064, zb: .058 }, { y: .27, rx: .045, zf: .046, zb: .048 }, { y: .31, rx: .041 }], 10,
    { uv: [0, 0, 2, 2] }).done(R);

  const foreMesh = R => new FM.Mesh().loft([
    { y: -.025, rx: .030 }, { y: 0, rx: .043 }, { y: .05, rx: .055, zf: .053 }, { y: .10, rx: .053, zf: .047 }, { y: .17, rx: .040, zf: .036 },
    { y: .235, rx: .031, zf: .028 }, { y: .262, rx: .034, zf: .032 }, { y: .285, rx: .046, zf: .046, sq: .7 }, { y: .335, rx: .047, zf: .050, sq: .7 },
    { y: .368, rx: .036, zf: .038, sq: .7 }, { y: .376, rx: .008 }], 10, { uv: [0, 0, 2, 2] }).done(R);

  function legsMesh(R) {
    const m = new FM.Mesh(), black = [.07, .07, .09], W = [1, 1, 1];
    m.loft([{ y: -.11, rx: .10 }, { y: -.09, rx: .165, zf: .13, zb: .14 }, { y: -.03, rx: .172, zf: .13, zb: .14 }, { y: .035, rx: .162, zf: .118, zb: .118 }], 12, { col: black });
    for (const s of [-1, 1]) {
      const hip = [s * .092, -.035, .04], knee = [s * .185, .02, .5], foot = [s * .175, -.42, .60];
      m.loft([[0, .105], [.08, .106], [.17, .102], [.19, .100], [.28, .088], [.37, .074], [.43, .068], [.47, .070], [.50, .052], [.515, .01]].map(([y, r]) => ({ y, rx: r })), 10,
        { m: M.bone(hip, knee, [0, 1, 0]), uv: [0, 0, 3, 3], col: j => j < 3 ? black : W });
      m.loft([[-.03, .05], [.02, .066], [.09, .068], [.15, .066], [.25, .05], [.35, .038], [.43, .036], [.46, .034]].map(([y, r]) => ({ y, rx: r, zf: r * .9, zb: r * 1.12 })), 10,
        { m: M.bone(knee, foot, [0, 0, 1]), uv: [0, 0, 3, 3] });
      m.box(s * .178, -.475, .66, .095, .065, .24, { uv: [[0, 0], [.2, 0], [.2, .2], [0, .2]] });
    }
    return m.done(R);
  }

  // His legs, standing. There was no call for these until 1998.
  function standMesh(R) {
    const m = new FM.Mesh(), black = [.07, .07, .09], W = [1, 1, 1];
    m.loft([{ y: -.12, rx: .10 }, { y: -.10, rx: .165, zf: .12, zb: .135 }, { y: -.03, rx: .172, zf: .13, zb: .14 }, { y: .035, rx: .162, zf: .118, zb: .118 }], 12, { col: black });
    for (const s of [-1, 1]) {
      const hip = [s * .092, -.05, 0], knee = [s * .125, -.475, .03], foot = [s * .145, -.89, -.01];
      m.loft([[0, .100], [.09, .108], [.2, .104], [.215, .098], [.30, .086], [.37, .070], [.42, .064], [.46, .05]].map(([y, r]) => ({ y, rx: r })), 10, { m: M.bone(hip, knee, [0, 0, 1]), uv: [0, 0, 3, 3], col: j => j < 3 ? black : W });
      m.loft([[-.03, .05], [.02, .066], [.09, .068], [.15, .066], [.25, .05], [.34, .038], [.42, .035]].map(([y, r]) => ({ y, rx: r, zf: r * .9, zb: r * 1.12 })), 10, { m: M.bone(knee, foot, [0, 0, 1]), uv: [0, 0, 3, 3] });
      m.box(s * .15, -.905, .05, .095, .05, .25, { uv: [[0, 0], [.2, 0], [.2, .2], [0, .2]] });
    }
    return m.done(R);
  }

  function beltMesh(R) {
    const m = new FM.Mesh(), k = [.1, .1, .12];
    m.loft([{ y: -.005, rx: .176, zf: .132, zb: .130, sq: .86 }, { y: .085, rx: .172, zf: .129, zb: .124, sq: .86 }], 14, { col: k });
    m.box(0, .035, .142, .21, .15, .045, { col: [.13, .13, .15] }).box(0, .05, .172, .075, .075, .03, { col: [.55, .57, .6] });
    m.box(0, .04, -.134, .09, .06, .02, { col: [.85, .7, .25] });
    return m.done(R);
  }

  function reelMesh(R) { // x across the rod, y along it, z above it
    const m = new FM.Mesh(), turn = M.rz(-Math.PI / 2), gold = [.93, .72, .26], steel = [.82, .85, .9];
    m.loft([{ y: -.05, rx: .058 }, { y: -.038, rx: .062 }], 12, { m: turn, col: steel });
    m.loft([{ y: .038, rx: .062 }, { y: .05, rx: .058 }], 12, { m: turn, col: steel });
    m.loft([{ y: -.038, rx: .046 }, { y: .038, rx: .046 }], 12, { m: turn, col: [.96, .9, .62] });
    for (const s of [-1, 1]) {
      m.loft([{ y: .0505, rx: .058 }, { y: .053, rx: .034 }], 12, { m: M.rz(-s * Math.PI / 2), col: steel });
      m.loft([{ y: .053, rx: .034 }, { y: .060, rx: .004 }], 12, { m: M.rz(-s * Math.PI / 2), col: gold });
    }
    m.box(0, 0, -.062, .03, .15, .014, { col: steel });
    return m.done(R);
  }
  const crankMesh = R => new FM.Mesh().box(-.066, .026, 0, .012, .075, .016, { col: [.9, .92, .95] })
    .loft([{ y: 0, rx: .010 }, { y: .05, rx: .017 }, { y: .058, rx: .004 }], 8, { m: M.mul(M.move(-.07, .055, 0), M.rz(Math.PI / 2)), col: [.12, .12, .14] }).done(R);

  // A lei: blossoms strung on an ellipse in the xz plane, radius 1.
  function leiMesh(R) {
    const m = new FM.Mesh(), cols = [[1, .36, .55], [1, .95, .9], [1, .8, .25], [.95, .3, .42]];
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2, q = .19 + (i % 3) * .02;
      m.loft([{ y: -q / 2, rx: .01 }, { y: 0, rx: q }, { y: q / 2, rx: .01 }], 5, { m: M.mul(M.move(Math.sin(a), 0, Math.cos(a)), M.ry(a), M.rx(i * 1.3)), col: cols[i % 4] });
    }
    return m.done(R);
  }

  // Two-bone reach: where the elbow goes so the fist lands on `to`.
  function reach(from, to, a, b, pole) {
    const v = V.sub(to, from), d = clamp(V.len(v), Math.abs(a - b) + .01, a + b - .002), u = V.norm(v);
    const c = (a * a + d * d - b * b) / (2 * a * d), h = a * Math.sqrt(Math.max(0, 1 - c * c));
    const p = V.norm(V.mad(pole, u, -V.dot(pole, u)));
    return { elbow: V.add(V.mad(from, u, a * c), V.mul(p, h)), hand: V.mad(from, u, d), p };
  }
  FM.reach = reach;

  // Chest, head and one arm, shared by the man fishing and the man without his rod.
  const trunk = (R, A, body, o) => {
    const T = FM.T; R.draw(A.torso, { m: body, tex: T.torso }); if (o.shirt ?? FM.shirt) R.draw(A.shirt, { m: body, tex: T.aloha });
    const head = M.mul(body, M.move(0, .572, .010), M.ry(o.turn || 0), M.rx(o.nod || 0), M.scale(1.06));
    R.draw(A.head, { m: head, tex: T[o.look || 'face'] }); const old = o.beard ?? FM.beard; R.draw(A.hair, { m: head, tint: old ? [11, 13, 11] : undefined }); R.draw(A.ears, { m: head, tex: T.skin }); if (old) R.draw(A.beard, { m: head });
    if (o.lei) R.draw(A.lei, { m: M.mul(body, M.move(0, .475, .055), M.rx(.62), M.scale(.135, .135, .15)) });
    return head;
  };
  const strap = (R, A, m, o) => R.draw(A.belt, { m: o.shirt ?? FM.shirt ? M.mul(m, M.scale(1.12, 1, 1.12)) : m }); // over the shirt, on shirt days
  const limb = (R, A, from, to, pole, fwd, o) => { // as large as the rest of him, which fwd is the length of
    const s = V.len(fwd), k = reach(from, to, .30 * s, .325 * s, pole), inner = V.mul(k.p, -1), bone = (a, b, lean) => M.mul(M.bone(a, b, V.add(inner, V.mul(fwd, lean / s))), M.scale(s)), up = bone(from, k.elbow, .15);
    R.draw(A.arm, { m: up, tex: FM.T.skin }); R.draw(A.fore, { m: bone(k.elbow, k.hand, .1), tex: FM.T.skin });
    if (o.shirt ?? FM.shirt) R.draw(A.sleeve, { m: up, tex: FM.T.aloha });
    return k.hand;
  };

  /* Him without his rod. left and right are where his hands go, measured from his
     hips along his chest, or hold is a place in the world that both of them hold;
     side bends him (+ is to his right), stand gets him out
     of the chair. The root is his hips: .565 above the foot of the chair, .93
     above the ground when he stands. */
  FM.drawFree = (R, A, root, o = {}) => {
    const body = M.mul(root, M.ry(o.twist || 0), M.rz(o.side || 0), M.rx(-(o.lean || 0))), fwd = M.dir(root, [0, 0, 1]);
    R.draw(o.stand ? A.stand : A.legs, { m: root, tex: FM.T.skin }); strap(R, A, root, o); const head = trunk(R, A, body, o);
    const [left, right] = [[1, o.left || [.2, .1, .36]], [-1, o.right || [-.2, .1, .36]]].map(([s, to]) => limb(R, A, M.at(body, [s * .232, .485, -.004]), o.hold ? V.mad(o.hold, M.dir(root, [1, 0, 0]), s * .05) : M.at(body, to), M.dir(body, to[1] > .62 ? [s, -.3, -.4] : [s * .75, -1, -.25]), fwd, o));
    return { body, head, left, right };
  };

  /* Draws him, the rod and the reel. root places his hips; the rest is the pose:
     lift: rod angle above level, swing: rod left or right, lean: back (+) or bowing (-),
     load: how hard the rod is bent, crank: reel handle angle, pull: world point the line goes to,
     twist: which way his chest points, turn / nod: where he looks, raise: the rod out of
     the belt, grip: how far along it his left hand is, elbows: how far out. Returns the rod tip. */
  FM.drawMaster = (R, A, dyn, root, o) => {
    const T = FM.T, twist = o.twist === undefined ? (o.swing || 0) * .35 : o.twist, bend = k => M.mul(root, M.ry(twist * k), M.rx(-(o.lean || 0) * k)), body = bend(1);
    R.draw(A.legs, { m: root, tex: T.skin }); strap(R, A, bend(.5), o); trunk(R, A, body, o); // the belt goes half the way with him
    const rod = FM.drawRod(R, A, dyn, root, o), { butt, dir, crankM } = rod;
    const S = x => M.at(body, [x, .485, -.004]), fwd = M.dir(root, [0, 0, 1]), arm = (from, to, pole) => limb(R, A, from, to, M.dir(root, pole), fwd, o);
    const out = o.elbows || 0;
    arm(S(.232), o.leftHand || V.mad(butt, dir, o.grip || .58), [.75 + out, out * .6 - 1, -.25]);
    arm(S(-.232), o.rightHand || M.at(crankM, [-.095, .055, 0]), [-.8 - out, out * .6 - 1, -.2]);
    return rod;
  };

  /* The fight is seen from behind him, and a back like his hides anything he holds low and straight
     ahead: for a while he had no arms. So the elbows go out, and to lower the rod he lifts it from
     the belt and bows over it, as one should to a marlin. rod and swing are the player's, -1 to 1. */
  FM.fightPose = (rod, swing) => {
    const down = (1 - rod) / 2;
    return { lift: mix(1.2, .24, down), raise: .23 * down, swing: -swing * .55, twist: -swing * .3, lean: .1 - .4 * down, grip: .5, elbows: 1.2 };
  };

  // The rod and reel by themselves, because it is not always he who is holding them.
  FM.drawRod = (R, A, dyn, root, o) => {
    // It leaves the belt socket straight, then bends towards the fish.
    const e = o.lift, s = o.swing || 0, LEN = 1.95, N = 13;
    const butt = M.at(root, [0, .07 + (o.raise || 0), .19]), dir = V.norm(M.dir(root, [Math.sin(s) * Math.cos(e), Math.sin(e), Math.cos(s) * Math.cos(e)]));
    const pts = [butt];
    let p = butt;
    for (let i = 1; i <= N; i++) {
      const q = i / N * LEN, k = clamp((q - .62) / (LEN - .62)), pull = V.norm(V.sub(o.pull, p));
      const d = V.norm(V.lerp(dir, pull, k * k * clamp(o.load) * .8));
      p = V.mad(p, d, LEN / N); pts.push(p);
    }
    const side = V.norm(V.cross(dir, M.dir(root, [0, 1, 0]))), up = V.cross(side, dir), c4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const ring = (i, r) => c4.map(([a, b]) => V.add(pts[i], V.add(V.mul(side, a * r), V.mul(up, b * r))));
    for (let i = 0; i < N; i++) {
      const at = i / N * LEN, grip = at < .22 || (at > .42 && at < .74), r = grip ? .021 : mix(.013, .004, i / N);
      const col = grip ? [.09, .09, .1] : at < .42 ? [.72, .75, .8] : i % 3 === 0 ? [.75, .16, .1] : [.16, .1, .1];
      const a = ring(i, r), b = ring(i + 1, grip ? r : r * .9);
      for (let k = 0; k < 4; k++) {
        const n = V.norm(V.add(V.sub(a[k], pts[i]), V.sub(a[(k + 1) % 4], pts[i])));
        dyn.quad(a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k], [0, 0, 1, 1], col, col, n);
      }
      if (!grip && at > .8 && i % 2) { // line guides
        const g = V.mad(pts[i], up, .028);
        dyn.quad(V.mad(g, side, .02), V.mad(g, side, -.02), V.mad(pts[i], side, -.006), V.mad(pts[i], side, .006), [0, 0, 1, 1], [.95, .85, .5], [.7, .6, .3], dir);
      }
    }
    R.flush(dyn);
    const reelAt = V.mad(V.mad(butt, dir, .335), up, .09);
    // The reel gets its axes from the rod, so it stays square when he swings it.
    const rx = V.norm(V.cross(dir, up)), reelM = M.mul(M.basis(rx, dir, V.cross(rx, dir), reelAt), M.scale(1.4)), knobSide = V.dot(rx, M.dir(root, [1, 0, 0])) > 0 ? 1 : -1;
    R.draw(A.reel, { m: reelM });
    const crankM = M.mul(reelM, M.scale(knobSide, 1, 1), M.rx(o.crank || 0));
    R.draw(A.crank, { m: crankM });
    return { tip: pts[N], reel: reelAt, dir, butt, crankM };
  };

  FM.makeMaster = R => FM.lazy({}, {
    head: () => headMesh(R), hair: () => hairMesh(R), ears: () => earMesh(R), beard: () => beardMesh(R), torso: () => torsoMesh(R), arm: () => armMesh(R), fore: () => foreMesh(R),
    legs: () => legsMesh(R), stand: () => standMesh(R), shirt: () => shirtMesh(R), sleeve: () => sleeveMesh(R), belt: () => beltMesh(R), reel: () => reelMesh(R), crank: () => crankMesh(R), lei: () => leiMesh(R),
  });

  // ---------- Fish: one metre long, head towards +z, back towards +y ----------

  // body: [z, half-width, belly, back]. fins: strips of [z, y at the body, z, y at the edge].
  const FISH = {
    marlin: {
      body: [[-.45, .006, .008, .008], [-.41, .012, .017, .017], [-.31, .027, .040, .040], [-.16, .045, .073, .070], [0, .058, .094, .088], [.11, .061, .098, .099],
        [.19, .055, .088, .102], [.26, .043, .067, .080], [.31, .029, .042, .050], [.35, .015, .020, .022], [.41, .007, .008, .008], [.5, .001, .001, .001]],
      fins: [[[.215, .085, .21, .10], [.175, .09, .135, .245], [.12, .085, .095, .165], [.04, .08, .015, .125], [-.08, .07, -.10, .102], [-.2, .05, -.225, .060]],
        [[-.09, -.07, -.10, -.072], [-.14, -.06, -.195, -.155], [-.2, -.05, -.215, -.056]],
        [[-.40, 0, -.42, .02], [-.45, 0, -.475, .10], [-.46, 0, -.555, .205]], [[-.40, 0, -.42, -.02], [-.45, 0, -.475, -.10], [-.46, 0, -.555, -.205]]],
      side: [[.045, -.05, .18], [.045, -.055, .13], [.17, -.115, .01]], fin: [.10, .17, .5],
    },
    mahi: {
      body: [[-.42, .008, .012, .012], [-.36, .013, .022, .022], [-.2, .028, .052, .055], [0, .042, .078, .085], [.18, .05, .092, .108], [.32, .05, .095, .118], [.42, .042, .088, .105], [.47, .028, .066, .070], [.5, .008, .03, .02]],
      fins: [[[.42, .09, .41, .12], [.34, .10, .30, .205], [.15, .09, .11, .185], [-.08, .06, -.12, .135], [-.3, .03, -.33, .06]], [[.02, -.07, .0, -.075], [-.05, -.06, -.08, -.115], [-.3, -.025, -.32, -.05]],
        [[-.36, 0, -.39, .02], [-.42, 0, -.46, .10], [-.43, 0, -.55, .19]], [[-.36, 0, -.39, -.02], [-.42, 0, -.46, -.10], [-.43, 0, -.55, -.19]]],
      side: [[.045, -.02, .30], [.045, -.045, .26], [.12, -.06, .15]], fin: [.12, .42, .72],
    },
    ahi: {
      body: [[-.42, .010, .012, .012], [-.36, .020, .026, .026], [-.22, .060, .085, .080], [-.05, .092, .132, .125], [.12, .102, .145, .138], [.27, .088, .124, .118], [.39, .055, .078, .076], [.47, .022, .030, .032], [.5, .004, .005, .005]],
      fins: [[[.17, .12, .16, .14], [.12, .12, .07, .22], [.02, .11, .0, .14]], [[-.02, .11, -.04, .13], [-.06, .105, -.20, .30], [-.1, .095, -.16, .13]], [[-.04, -.115, -.06, -.13], [-.08, -.11, -.22, -.31], [-.12, -.10, -.18, -.13]],
        [[-.36, 0, -.38, .02], [-.42, 0, -.44, .11], [-.43, 0, -.53, .22]], [[-.36, 0, -.38, -.02], [-.42, 0, -.44, -.11], [-.43, 0, -.53, -.22]]],
      side: [[.09, 0, .22], [.09, -.03, .17], [.17, -.06, -.06]], fin: [.95, .78, .12],
    },
    ono: {
      body: [[-.43, .006, .009, .009], [-.36, .014, .020, .020], [-.2, .030, .046, .044], [0, .040, .062, .058], [.18, .041, .062, .058], [.3, .034, .050, .047], [.38, .024, .034, .032], [.45, .011, .015, .014], [.5, .002, .002, .002]],
      fins: [[[.24, .05, .23, .06], [.18, .055, .16, .105], [0, .055, -.03, .085], [-.12, .045, -.14, .06]], [[-.14, -.045, -.16, -.05], [-.18, -.04, -.22, -.095], [-.24, -.03, -.26, -.04]],
        [[-.36, 0, -.38, .015], [-.43, 0, -.45, .08], [-.44, 0, -.52, .15]], [[-.36, 0, -.38, -.015], [-.43, 0, -.45, -.08], [-.44, 0, -.52, -.15]]],
      side: [[.035, -.01, .25], [.035, -.03, .22], [.09, -.05, .13]], fin: [.1, .24, .46],
    },
    ulua: {
      body: [[-.42, .008, .012, .012], [-.36, .014, .022, .022], [-.2, .040, .085, .085], [-.02, .062, .138, .140], [.14, .070, .158, .168], [.28, .066, .148, .170], [.38, .054, .118, .146], [.455, .034, .078, .088], [.5, .008, .045, .008]],
      fins: [[[.2, .15, .18, .19], [.12, .155, .05, .265], [.0, .135, -.06, .17], [-.2, .08, -.24, .10], [-.3, .04, -.32, .055]], [[.0, -.13, -.02, -.14], [-.06, -.12, -.13, -.235], [-.16, -.09, -.2, -.12], [-.28, -.045, -.3, -.06]],
        [[-.36, 0, -.38, .02], [-.42, 0, -.45, .13], [-.43, 0, -.55, .24]], [[-.36, 0, -.38, -.02], [-.42, 0, -.45, -.13], [-.43, 0, -.55, -.24]]],
      side: [[.06, -.02, .24], [.06, -.05, .2], [.15, -.11, .0]], fin: [.14, .15, .18],
    },
    mola: { // a head, two fins, and somebody forgot the rest
      body: [[-.35, .012, .25, .26], [-.31, .035, .30, .31], [-.16, .075, .345, .35], [0, .100, .355, .36], [.15, .105, .32, .325], [.28, .092, .245, .25], [.38, .068, .155, .165], [.45, .042, .08, .09], [.5, .014, .03, .025]],
      fins: [[[-.06, .34, -.10, .37], [-.14, .335, -.27, .68], [-.29, .30, -.38, .42]], [[-.06, -.33, -.10, -.36], [-.14, -.325, -.27, -.67], [-.29, -.29, -.38, -.41]],
        [[-.33, .28, -.39, .26], [-.34, .14, -.44, .13], [-.345, 0, -.45, 0], [-.34, -.14, -.44, -.13], [-.33, -.27, -.39, -.25]]],
      side: [[.1, .03, .16], [.1, -.04, .13], [.17, .03, .05]], fin: [.36, .41, .47],
    },
    dolphin: {
      body: [[-.45, .008, .008, .008], [-.36, .018, .030, .028], [-.2, .045, .062, .058], [0, .07, .088, .085], [.15, .072, .088, .088], [.28, .06, .074, .078], [.36, .044, .052, .058], [.4, .018, .022, .020], [.47, .012, .013, .012], [.5, .003, .004, .003]],
      fins: [[[.06, .08, .05, .09], [.02, .082, -.05, .175], [-.06, .075, -.075, .09]]], side: [[.065, -.04, .22], [.06, -.05, .15], [.17, -.12, .06]], flukes: true, fin: [.28, .32, .4],
    },
  };

  function fishMesh(R, spec) {
    const m = new FM.Mesh(), dark = spec.fin, lift = M.rx(Math.PI / 2);
    m.loft(spec.body.map(([z, rx, belly, back]) => ({ y: z, rx, zf: belly, zb: back, v: .5 - z })), 12, { m: lift });
    const tex = { uv: [[.49, .5], [.51, .5], [.51, .52], [.49, .52]] }; // the pale belly, so a fin shows its own colour
    for (const f of spec.fins) for (let i = 0; i < f.length - 1; i++) {
      const [a, b, c, d] = f[i], [e, g, h, k] = f[i + 1];
      m.poly([[0, b, a], [0, d, c], [0, k, h], [0, g, e]], { ...tex, col: [dark, dark.map(x => x * 1.7), dark.map(x => x * 1.7), dark].map(q => q.map(x => x * 1.35)), out: [1, 0, 0] });
    }
    for (const s of [-1, 1]) {
      m.poly(spec.side.map(([x, y, z]) => [x * s, y, z]), { ...tex, col: dark.map(x => x * 1.6), out: [0, 1, 0] });
      if (spec.flukes) m.poly([[0, 0, -.42], [s * .13, 0, -.54], [0, 0, -.49]], { ...tex, col: dark.map(x => x * 1.4), out: [0, 1, 0] });
    }
    return m.done(R);
  }
  // One vending machine, one unit tall, with the lights still on. The front is the texture.
  function vendMesh(R) {
    const m = new FM.Mesh(), x = .27, y = .5, z = .2, side = { uv: [[.02, .02], [.05, .02], [.05, .05], [.02, .05]] };
    m.poly([[-x, y, z], [x, y, z], [x, -y, z], [-x, -y, z]], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], out: [0, 0, 1] });
    for (const [a, b, c, d, out, k] of [[[x, y, z], [x, y, -z], [x, -y, -z], [x, -y, z], [1, 0, 0], .72], [[-x, y, z], [-x, y, -z], [-x, -y, -z], [-x, -y, z], [-1, 0, 0], .72], [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z], [0, 1, 0], .95], [[-x, y, -z], [x, y, -z], [x, -y, -z], [-x, -y, -z], [0, 0, -1], .5]]) m.poly([a, b, c, d], { ...side, col: [k, k, k], out });
    return m.done(R);
  }
  FM.FISH_SHAPE = FISH; // the ink prints are pulled from the same shapes
  FM.makeFish = R => FM.lazy({}, { ...Object.fromEntries(Object.keys(FISH).map(k => [k, () => fishMesh(R, FISH[k])])), vend: () => vendMesh(R) });

  // The lure: a pink and silver skirt that a marlin takes for a squid.
  FM.makeLure = R => {
    const m = new FM.Mesh(), pink = [1, .25, .55];
    m.loft([[-.5, .10], [-.2, .13], [0, .11], [.1, .10]].map(([y, r]) => ({ y, rx: r, bump: u => [0, Math.sin(u * 50) * .05, 0] })), 10, { m: M.rx(Math.PI / 2), col: (j, i) => i % 2 ? pink : [.7, .8, 1] });
    m.loft([[.1, .10], [.2, .11], [.36, .07], [.4, .01]].map(([y, r]) => ({ y, rx: r })), 8, { m: M.rx(Math.PI / 2), col: [.9, .95, 1] });
    return m.done(R);
  };

  // ---------- The referee: a green sea turtle in a striped shirt ----------

  FM.makeHonu = R => {
    const skin = [.36, .46, .26], shell = new FM.Mesh(), head = new FM.Mesh(), flip = new FM.Mesh();
    shell.loft([{ y: -.12, rx: .1 }, { y: -.09, rx: .36, zf: .44 }, { y: 0, rx: .46, zf: .56 }, { y: .12, rx: .42, zf: .50 }, { y: .22, rx: .28, zf: .33 }, { y: .26, rx: .03 }], 16);
    head.loft([{ y: .4, rx: .10 }, { y: .54, rx: .11, zf: .10 }, { y: .68, rx: .145, zf: .12, zb: .13 }, { y: .80, rx: .13, zf: .10, zb: .11 }, { y: .88, rx: .07 }, { y: .90, rx: .01 }], 10, { m: M.mul(M.move(0, .02, 0), M.rx(Math.PI / 2 - .32)), col: skin.map(x => x * 1.25) });
    for (const s of [-1, 1]) {
      head.box(s * .115, .33, .70, .05, .07, .07, { col: [.96, .96, .9] }).box(s * .132, .33, .72, .035, .045, .05, { col: [.04, .04, .05] });
      head.poly([[0, .13, .53], [s * .16, .21, .52], [s * .16, .05, .52]], { col: [.85, .1, .1], out: [0, 0, 1] });
    }
    flip.poly([[0, 0, .1], [.5, 0, .16], [.78, 0, -.12], [.44, 0, -.12], [0, 0, -.12]], { col: skin, out: [0, 1, 0] }).poly([[.5, .015, .16], [.78, .015, -.12], [.6, .015, -.02]], { col: skin.map(x => x * 1.5), out: [0, 1, 0] });
    const S = shell.done(R), H = head.done(R), F = flip.done(R);
    return { draw(m, slap, tex, other = .15) {
      R.draw(S, { m, tex }); R.draw(H, { m });
      R.draw(F, { m: M.mul(m, M.move(.36, .04, .26), M.rz(slap)) });
      R.draw(F, { m: M.mul(m, M.move(-.36, .04, .26), M.ry(Math.PI), M.scale(1, 1, -1), M.rz(other)) });
      for (const s of [-1, 1]) R.draw(F, { m: M.mul(m, M.move(s * .24, -.02, -.42), M.scale(s, 1, 1), M.ry(.95), M.rz(-.12 + (other === .15 ? 0 : slap * .3)), M.scale(.52)) });
    } };
  };

  // ---------- The Aloha Maru ----------

  // Stations along the hull: z, half-beam at the rail, rail height, half-beam under water.
  const HULL = [[2.6, 1.85, 1.15, 1.62], [1, 1.95, 1.15, 1.7], [-1.5, 2, 1.22, 1.7], [-4, 1.95, 1.45, 1.5], [-6.5, 1.55, 1.8, 1], [-8.5, .85, 2.1, .4], [-9.9, .04, 2.32, .02]];
  const DECK = FM.DECK = .55;

  FM.makeBoat = R => {
    const white = [.97, .98, 1], inner = [.86, .9, .95], navy = [.09, .2, .5], glass = [.06, .1, .2], steel = [.8, .84, .9], red = [.85, .2, .11];
    const beam = (h, y) => mix(h[3], h[1], clamp((y + .5) / (h[2] + .5)) ** .7);
    const hull = new FM.Mesh(), deck = new FM.Mesh(), stern = new FM.Mesh(), top = new FM.Mesh(), chair = new FM.Mesh();

    for (const s of [-1, 1]) {
      const band = (y0, y1, col) => hull.grid([y0, y1].map(y => HULL.map(h => { const q = typeof y === 'function' ? y(h) : y; return [s * beam(h, q), q, h[0]]; })), { ref: (j, i) => [0, .4, HULL[i][0]], col });
      band(-.5, .16, navy); band(.16, .24, red); band(.24, h => mix(.24, h[2], .5), white); band(h => mix(.24, h[2], .5), h => h[2], white);
      for (let i = 0; i < 2; i++) { // cockpit: rail and inside wall
        const a = HULL[i], b = HULL[i + 1], w = .26;
        hull.poly([[s * a[1], a[2], a[0]], [s * b[1], b[2], b[0]], [s * (b[1] - w), b[2], b[0]], [s * (a[1] - w), a[2], a[0]]], { col: white, out: [0, 1, 0] });
        hull.poly([[s * (a[1] - w), a[2], a[0]], [s * (b[1] - w), b[2], b[0]], [s * (b[1] - w), DECK, b[0]], [s * (a[1] - w), DECK, a[0]]], { col: inner, out: [-s, 0, 0] });
      }
      // The latch from the cover, a cleat and two rod holders.
      hull.box(s * 1.665, .92, .62, .03, .2, .1, { col: steel }).box(s * 1.645, .86, .62, .03, .07, .06, { col: [.55, .6, .68] });
      hull.box(s * 1.82, 1.19, 1.9, .07, .05, .24, { col: steel });
      for (const z of [.3, -.7]) hull.loft([{ y: 1.17, rx: .05 }, { y: 1.2, rx: .05 }, { y: 1.201, rx: .01 }], 8, { m: M.move(s * 1.83, 0, z), col: [.25, .28, .34] });
    }
    hull.poly([[-1.85, 1.15, 2.6], [1.85, 1.15, 2.6], [1.62, 1.15, 2.32], [-1.62, 1.15, 2.32]], { col: white, out: [0, 1, 0] });
    hull.poly([[-1.62, 1.15, 2.32], [1.62, 1.15, 2.32], [1.62, DECK, 2.32], [-1.62, DECK, 2.32]], { col: inner, out: [0, 0, -1] });
    hull.box(0, .9, 2.31, .8, .34, .03, { col: white }).box(.3, .9, 2.285, .08, .05, .03, { col: steel });
    hull.poly([[-1.75, .1, 2.6], [1.75, .1, 2.6], [1.62, -.5, 2.6], [-1.62, -.5, 2.6]], { col: navy, out: [0, 0, 1] });
    stern.poly([[-1.85, 1.15, 2.6], [1.85, 1.15, 2.6], [1.75, .1, 2.6], [-1.75, .1, 2.6]], { out: [0, 0, 1] });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const x0 = -1.75 + i * .5834, z0 = -1.5 + j * .637, x1 = x0 + .5834, z1 = z0 + .637;
      deck.poly([[x0, DECK, z0], [x1, DECK, z0], [x1, DECK, z1], [x0, DECK, z1]], { out: [0, 1, 0] });
    }

    // Cabin, flybridge and foredeck. Left out when the camera sits where they are.
    const wall = (pts, col, out) => top.poly(pts, { col, out });
    for (const s of [-1, 1]) {
      wall([[s * 1.5, 1.1, -1.5], [s * 1.5, 3, -1.5], [s * 1.5, 3, -4.9], [s * 1.35, 1.6, -5.9]], white, [s, 0, 0]);
      wall([[s * 1.53, 2.05, -1.8], [s * 1.53, 2.75, -1.8], [s * 1.53, 2.75, -4.7], [s * 1.46, 2.05, -5.1]], glass, [s, 0, 0]);
      wall([[s * 1.5, 1.2, -1.5], [s * 2, 1.25, -1.5], [s * 1.95, 1.47, -4], [s * 1.5, 1.5, -4.6]], inner, [0, 1, 0]);
      top.box(s * 1.42, 3.45, -3, .08, .8, 2.9, { col: white });
      for (const z of [-1.7, -4.2]) top.box(s * 1.3, 4.5, z, .05, 1.6, .05, { col: steel });
      // Outriggers, the long poles that spread the lures.
      const a = [s * 1.6, 2.1, -2.2], b = [s * 5.4, 6.6, .9], P = [a, b].map((p, k) => [0, 1, 2, 3].map(q => V.add(p, [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0]][q].map(x => x * (k ? .015 : .045)))));
      top.grid(P, { ref: j => [a, b][j], col: steel });
      wall([[s * 1.5, 1.52, -4.6], [s * 1.95, 1.47, -4], [s * 1.55, 1.82, -6.5], [s * 1.2, 1.78, -5.9]], white, [0, 1, 0]);
    }
    wall([[-1.5, 3, -4.9], [1.5, 3, -4.9], [1.35, 1.7, -5.9], [-1.35, 1.7, -5.9]], glass, [0, .5, -1]);
    wall([[-1.5, 3, -1.5], [1.5, 3, -1.5], [1.5, DECK, -1.5], [-1.5, DECK, -1.5]], white, [0, 0, 1]);
    wall([[-.9, 2.6, -1.47], [-.1, 2.6, -1.47], [-.1, .7, -1.47], [-.9, .7, -1.47]], glass, [0, 0, 1]);
    wall([[.3, 2.6, -1.47], [1.3, 2.6, -1.47], [1.3, 1.6, -1.47], [.3, 1.6, -1.47]], glass, [0, 0, 1]);
    top.box(0, 3.05, -2.9, 3.1, .1, 4.4, { col: white }).box(0, 3.5, -4.35, 2.9, .9, .08, { col: white }).box(0, 3.98, -4.38, 2.7, .22, .04, { col: [.2, .3, .45] });
    top.box(0, 5.32, -2.9, 2.9, .08, 3.2, { col: white }).box(0, 5.25, -2.9, 2.94, .05, 3.24, { col: [.2, .32, .62] });
    top.box(0, 3.5, -3.7, .9, .8, .4, { col: inner });
    top.poly([[-1.2, 1.78, -5.9], [1.2, 1.78, -5.9], [1.55, 1.82, -6.5], [-1.55, 1.82, -6.5]], { col: white, out: [0, 1, 0] });
    top.poly([[-1.55, 1.82, -6.5], [1.55, 1.82, -6.5], [.85, 2.12, -8.5], [-.85, 2.12, -8.5]], { col: white, out: [0, 1, 0] });
    top.poly([[-.85, 2.12, -8.5], [.85, 2.12, -8.5], [0, 2.34, -9.9]], { col: white, out: [0, 1, 0] });
    // The skipper, in his good shirt.
    top.loft([{ y: 3.7, rx: .2 }, { y: 4.05, rx: .25, zf: .16 }, { y: 4.3, rx: .2, zf: .13 }, { y: 4.36, rx: .07 }], 8, { m: M.move(.1, 0, -3.1), col: (j, i) => (i + j) % 2 ? [.95, .35, .2] : [1, .85, .4] });
    top.loft([{ y: 4.34, rx: .07 }, { y: 4.42, rx: .1 }, { y: 4.54, rx: .1 }], 8, { m: M.move(.1, 0, -3.1), col: [.7, .46, .32] });
    top.loft([{ y: 4.52, rx: .2 }, { y: 4.54, rx: .12 }, { y: 4.64, rx: .1 }, { y: 4.65, rx: .01 }], 8, { m: M.move(.1, 0, -3.1), col: [.95, .85, .55] });

    // The fighting chair.
    const wood = [.55, .3, .16];
    chair.loft([{ y: 0, rx: .2 }, { y: .05, rx: .08 }, { y: .4, rx: .07 }], 8, { col: steel });
    chair.box(0, .42, .1, .54, .07, .5, { col: white }).box(0, .56, -.2, .5, .26, .06, { col: white }).box(0, .56, -.235, .54, .3, .03, { col: wood });
    for (const s of [-1, 1]) chair.box(s * .33, .62, .06, .07, .045, .46, { col: wood }).box(s * .33, .5, -.1, .04, .2, .04, { col: steel });
    chair.box(0, .12, .5, .06, .06, .6, { col: steel }).box(0, .045, .78, .62, .03, .3, { col: wood });
    return { hull: hull.done(R), deck: deck.done(R), stern: stern.done(R), top: top.done(R), chair: chair.done(R) };
  };
  FM.CHAIR = [0, DECK, .3];                       // foot of the chair, in boat space
  FM.HIPS = [0, DECK + .565, .38];                // and where the Master's hips go

  // Flag flying from the hardtop. Rebuilt every frame so that it can wave.
  FM.drawFlag = (R, dyn, boat, t, wind = 1) => {
    const at = (i, j) => { const u = i / 8; return [u * 1.9, 6.95 - j * .55 - u * .1, -1.3 + u * 1.2 + Math.sin(t * 7 - u * 6) * .22 * u * wind]; };
    for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
      const k = .8 + .25 * Math.sin(t * 7 - i / 8 * 6 + 1);
      dyn.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), [i / 8, j / 2, (i + 1) / 8, (j + 1) / 2], [k, k, k]);
    }
    R.flush(dyn, { m: boat, tex: FM.T.flag, kind: 2 });
    dyn.quad([-.02, 7.05, -1.3], [.02, 7.05, -1.3], [.02, 5.3, -1.3], [-.02, 5.3, -1.3], [0, 0, 1, 1], [.8, .8, .8]);
    dyn.quad([0, 7.05, -1.32], [0, 7.05, -1.28], [0, 5.3, -1.28], [0, 5.3, -1.32], [0, 0, 1, 1], [.7, .7, .7]);
    R.flush(dyn, { m: boat });
  };

  // ---------- Hawaiʻi: three volcanoes on the horizon, bow side ----------

  FM.makeIsland = R => {
    const m = new FM.Mesh(), N = 90, bump = (a, c, w, h) => h * Math.exp(-(((a - c) / w) ** 2)), r = FM.rng(77);
    const far = [], near = [];
    for (let i = 0; i <= N; i++) {
      const a = mix(-108, 104, i / N), end = clamp((a + 108) / 12) * clamp((104 - a) / 16);
      const j = (r() - .5), x = Math.sin(a * D2R), z = -Math.cos(a * D2R);
      const hi = end * (bump(a, 42, 40, 74) + bump(a, -52, 24, 62) + bump(a, -53, 4, 5) + 3) * 1.4 + j * 1.2;      // Mauna Loa, Mauna Kea
      const lo = end * (bump(a, -8, 20, 44) + bump(a, 66, 22, 14) + bump(a, -70, 26, 12) + 4) * 1.4 + j * 2.4;      // Hualālai and the coast
      far.push([[x * 700, -3, z * 700], [x * 700, hi, z * 700]]); near.push([[x * 640, -3, z * 640], [x * 640, lo * .45, z * 640], [x * 640, lo, z * 640]]);
    }
    const strip = (P, cols) => m.grid(P[0].map((_, j) => P.map(p => p[j])), { ref: () => [0, -40, 0], col: (j, i) => cols[j].map(x => x * (1 + .12 * Math.sin(i * 1.7 + j)) ) });
    strip(far, [[.50, .64, .84], [.31, .43, .69]]);
    strip(near, [[.34, .50, .40], [.22, .40, .34], [.26, .40, .52]]);
    return m.done(R);
  };
})(globalThis.FM ??= {});
