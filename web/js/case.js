/* case.js: the back of the jewel case. The pictures on it are taken by the game
   itself, the first time the case is turned over. */
(FM => {
  'use strict';
  const $ = id => document.getElementById(id), STILLS = ['bow', 'taiso', 'vend', 'slap']; let ready = false;

  // Play each scene for a moment on the real screen, copy it, and put everything back.
  FM.takeStills = game => {
    const w = game.world, { drops, rings, t } = w, take = (W, H, play) => {
      const u = FM.understudy(game), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; w.drops = []; w.rings = [];
      u.size(W, H); play(u); g.drawImage($('gl'), 0, 0); return [g, u.hud.canvas];
    };
    const out = STILLS.map(name => {
      const [g, words] = take(320, 240, u => { FM.playScene(u, name); for (let i = 0; i < 8; i++) { w.step(1 / 60); if (name !== 'taiso') FM.stepScene(u, 1 / 60); } FM.drawScene(u, 0); }); g.drawImage(words, 0, 0); return g.canvas;
    });
    out.push(take(420, 390, u => { u.rows = []; u.t = .95; u.draw_title(); })[0].canvas); // the evening, behind everything
    w.drops = drops; w.rings = rings; w.t = t; w.flow = [0, 0]; game.size(370, 415); return out;
  };
  // Once, when the back is first looked at, and again if the lettering had not come by then. If the graphics are out just then, it waits until they return.
  FM.fillStills = (game, again) => {
    if (again) ready = false;
    if (ready || game.dark || game.R.gl.isContextLost() || !document.body.classList.contains('turned')) return;
    const taken = FM.takeStills(game); if (game.R.gl.isContextLost()) return; ready = true; // if they went out half way, the pictures are blank
    taken.forEach((c, i) => { const old = $('still' + i), g = old.getContext('2d'); old.width = c.width; old.height = c.height; g.drawImage(c, 0, 0); });
  };
  FM.turnCase = (game, on = !document.body.classList.contains('turned')) => {
    document.body.classList.toggle('turned', on); FM.fillStills(game); $('front').inert = on; $('back').inert = !on; $('turn').textContent = on ? 'Turn it back' : 'Turn the case over';
  };
})(globalThis.FM ??= {});
