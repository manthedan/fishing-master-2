/* case.js: the back of the jewel case. The four pictures on it are taken by the
   game itself, the first time the case is turned over. */
(FM => {
  'use strict';
  const $ = id => document.getElementById(id), STILLS = ['bow', 'taiso', 'vend', 'slap']; let ready = false;

  // Play each scene for a moment on the real screen, copy it, and put everything back.
  FM.takeStills = game => {
    const w = game.world, { drops, rings, t } = w, out = STILLS.map(name => {
      const u = FM.understudy(game), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 320; c.height = 240; w.drops = []; w.rings = [];
      u.size(320, 240); FM.playScene(u, name); for (let i = 0; i < 8; i++) { w.step(1 / 60); if (name !== 'taiso') FM.stepScene(u, 1 / 60); } FM.drawScene(u, 0); g.drawImage($('gl'), 0, 0); g.drawImage(u.hud.canvas, 0, 0); return c;
    });
    w.drops = drops; w.rings = rings; w.t = t; w.flow = [0, 0]; game.size(370, 415); return out;
  };
  FM.turnCase = (game, on = !document.body.classList.contains('turned')) => {
    if (on && !ready) { ready = true; try { FM.takeStills(game).forEach((c, i) => { const old = $('still' + i); c.id = old.id; c.setAttribute('role', 'img'); c.setAttribute('aria-label', old.getAttribute('aria-label')); old.replaceWith(c); }); } catch (e) { ready = false; console.error(e); } }
    document.body.classList.toggle('turned', on); $('front').inert = on; $('back').inert = !on; $('turn').textContent = on ? 'Turn it back' : 'Turn the case over'; $('turn').setAttribute('aria-pressed', on);
  };
})(globalThis.FM ??= {});
