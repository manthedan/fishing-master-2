/* Simulated people for the tests. Each looks at a fight and says what to press.
   react: seconds to notice, least and extra. lean, bow, winds: how often they
   lean from a pull, bow to a jump, and reel in a surge. sway: how far off the
   bow is, in seconds. beat: how far off each slap of the count is. */
'use strict';
exports.bell = r => (r() + r() + r() - 1.5) / .5;
exports.PEOPLE = {
  skilled: { react: [.25, .15], lean: 1, bow: 1, sway: .11, winds: .8, pump: true, kiai: true, beat: .06, jumpy: 0 },
  casual: { react: [.4, .45], lean: .75, bow: .85, sway: .2, winds: .5, pump: false, kiai: true, beat: .1, jumpy: .1 },
  novice: { react: [.45, .5], lean: 0, bow: .6, sway: .28, winds: .6, pump: false, kiai: false, beat: .13, jumpy: .3 },
};
exports.fighter = (FM, who, r) => {
  const { WARN, APEX } = FM.JUMP;
  let seen = null, old = 'run', late = 0, leans = false, bows = false, off = 0, winds = false, red = 0;
  return f => {
    const p = f.phase;
    if (p !== seen) { old = seen ? seen.name : 'run'; seen = p; late = who.react[0] + r() * who.react[1]; leans = r() < who.lean; bows = r() < who.bow; off = exports.bell(r) * who.sway; winds = r() < who.winds; }
    const now = p.age > late ? p.name : old, i = { x: 0, y: 0, reel: false, kiai: who.kiai && f.kiai >= 100 };
    red = f.load > 1 ? red + 1 / 60 : 0;
    if (p.name === 'jump') { if (bows && p.age - WARN > APEX + off) i.y = -1; return i; }
    if (leans && p.age > late && (now === 'run' || now === 'surge')) i.x = -p.dir;
    i.reel = (now === 'rest' || now === 'surge' && winds || f.kiaiOn > 0) && red < who.react[0];
    if (who.pump && now === 'rest') i.y = Math.sin(f.t * 3.5) > 0 ? 1 : -1;
    return i;
  };
};
