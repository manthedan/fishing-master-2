/* input.js: keys, touch pads and a gamepad, all as one set of named actions.
   Every key, finger and button is held on its own, so letting go of one never
   lets go of another, and a press counts however short it was. */
(FM => {
  'use strict';
  const { abs, sign } = Math;
  FM.KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    Space: 'reel', Enter: 'reel', KeyF: 'kiai', ShiftLeft: 'kiai', KeyQ: 'less', KeyE: 'more', KeyP: 'pause', Escape: 'pause', KeyM: 'mute',
  };
  const BUTTONS = { 0: 'reel', 1: 'kiai', 3: 'kiai', 4: 'less', 5: 'more', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

  FM.Input = class {
    // down: what is held, by source. stale: held since before a pause, so it does not count. fresh: pressed since the last frame.
    constructor() { this.down = new Map(); this.stale = new Set(); this.fresh = new Set(); this.spot = null; this.changed = () => {}; }

    held(action) { for (const [source, a] of this.down) if (a === action && !this.stale.has(source)) return true; return false; }
    press(source, action) {
      if (this.down.has(source)) return;
      if (!this.held(action)) this.fresh.add(action);
      this.down.set(source, action); this.changed();
    }
    point(x, y) { this.spot = [x, y]; } // a tap or a click on the picture itself
    release(source) { this.stale.delete(source); if (this.down.delete(source)) this.changed(); }

    // Whatever is held now has to be let go and pressed again before it counts.
    rest() { const n = this.stale.size + this.fresh.size; for (const s of this.down.keys()) this.stale.add(s); this.fresh.clear(); this.spot = null; if (this.stale.size !== n) this.changed(); }
    // The window lost its focus, so the key-ups will never come.
    forget() { for (const s of [...this.down.keys()]) if (!s.startsWith('pad ')) this.release(s); this.rest(); }

    poll() { // a gamepad has no events, so it is looked at once a frame
      let p = null; try { p = [...navigator.getGamepads()].find(Boolean); } catch (e) { /* not allowed in this frame */ }
      const now = new Map();
      if (p) {
        for (const n in BUTTONS) if (p.buttons[n]?.pressed) now.set('pad ' + n, BUTTONS[n]);
        const [x = 0, y = 0] = p.axes; if (abs(x) > .4) now.set('pad x' + sign(x), x < 0 ? 'left' : 'right'); if (abs(y) > .4) now.set('pad y' + sign(y), y < 0 ? 'up' : 'down');
      }
      for (const s of [...this.down.keys()]) if (s.startsWith('pad ') && !now.has(s)) this.release(s);
      for (const [s, a] of now) this.press(s, a);
    }

    // Once a frame: what is held, and what was pressed since the last one.
    read() {
      const hit = a => this.fresh.has(a), on = a => hit(a) || this.held(a);
      const i = { x: on('right') - on('left'), y: on('down') - on('up'), reel: on('reel'), kiai: on('kiai'), tap: hit('reel'), bow: hit('up'), less: hit('less'), more: hit('more'), hit: { up: hit('up'), down: hit('down'), left: hit('left'), right: hit('right') }, at: this.spot, go: hit('reel') || !!this.spot };
      this.fresh.clear(); this.spot = null; return i;
    }
  };
})(globalThis.FM ??= {});
