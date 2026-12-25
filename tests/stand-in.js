/* A browser made of paper: enough of the page, canvas, WebGL and Web Audio to run
   the real game in Node. It throws where a browser would throw, and it notes broken
   numbers, missing textures, and lettering that leaves the screen or collides. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const finite = Number.isFinite;

exports.rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// About how wide a line of the poster face is: Japanese letters are square.
const wide = (font, s) => { const px = parseFloat(/([\d.]+)px/.exec(font)[1]); return [...String(s)].reduce((a, ch) => a + px * (ch.codePointAt(0) > 0x2e80 ? 1 : .7), 0); };

// blind: draws only one frame in so many, for playing a great many days.
exports.open = (dir, { seed = 11, calm = false, memory = {}, blind = 0 } = {}) => {
  const faults = new Map(), note = k => faults.set(k, (faults.get(k) || 0) + 1);
  const mode = () => W.FM?.game ? W.FM.game.mode : 'boot';
  const on = {}, onPage = {}, parts = {}, pads = [], held = {}, sounds = [];
  let ms = 0, frames = 0, drawn = 0, raf = null, tick = null, boxes = [];

  // ---------- Canvas and WebGL ----------
  const colour = c => { if (typeof c === 'string' && /NaN|undefined|Infinity/.test(c)) throw new SyntaxError('colour ' + c); };
  // The page fetches only the Japanese letters that get painted, so each has to be on the list for its typeface.
  const FACES = { '"Dela Gothic One"': 'poster', '"Noto Serif JP"': 'film', '"Yuji Boku"': 'brush' };
  const letters = (font, s) => { const face = FACES[/px ("[^"]+")/.exec(font)?.[1]], list = W.FM.LETTERS?.[face]; if (list) for (const c of String(s)) if (c !== ' ' && !list.includes(c)) note(`the letter ${c} is painted in the ${face} face and never fetched`); };
  const flat = canvas => new Proxy({ canvas, font: '10px x', here: [0, 0, 1], kept: [] }, { // here: how far the origin has been moved, and the scale
    get(o, k) {
      if (k in o) return o[k];
      const name = String(k), [X, Y, K] = o.here;
      if (name === 'save') return () => { o.kept.push(o.here); };
      if (name === 'restore') return () => { o.here = o.kept.pop() || o.here; };
      if (name === 'measureText') return s => ({ width: wide(o.font, s) });
      if (/^(create|get)ImageData$/.test(name)) return (...a) => { const [w, h] = a.slice(-2); return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; };
      if (/Gradient$/.test(name)) return (...a) => {
        if (!a.every(finite)) throw new TypeError(`${name} with ${a}`);
        return { addColorStop(p, c) { if (!(p >= 0 && p <= 1)) throw new RangeError('colour stop at ' + p); colour(c); } };
      };
      return (...a) => {
        if (/^(fill|stroke)Text$/.test(name)) letters(o.font, a[0]);
        if (a.some(x => typeof x === 'number' && !finite(x))) note(`${name} given a broken number in ${mode()}`);
        if (name === 'translate') o.here = [X + a[0] * K, Y + a[1] * K, K]; if (name === 'scale') o.here = [X, Y, K * a[1]];
        if (name === 'arc' && a[2] < 0 || name === 'ellipse' && (a[2] < 0 || a[3] < 0)) throw new RangeError(name + ' with a negative radius');
        if (name === 'drawImage' && !(a[0].width > 0 && a[0].height > 0)) throw new Error('drawImage from an empty canvas');
      };
    },
    set(o, k, v) { if (/Style$/.test(String(k))) colour(v); o[k] = v; return true; },
  });
  const solid = () => {
    const src = [], size = { uniform2fv: 2, uniform3fv: 3, uniform4fv: 4, uniformMatrix4fv: 16 };
    const uniforms = () => [...new Set([...src.join('\n').matchAll(/uniform \w+ (\w+);/g)].map(m => m[1]))];
    const calls = {
      shaderSource: (s, text) => { src.push(text); }, getShaderParameter: () => true,
      getProgramParameter: (p, q) => q === 'ACTIVE_UNIFORMS' ? uniforms().length : true,
      getActiveUniform: (p, i) => ({ name: uniforms()[i] }), getUniformLocation: (p, name) => ({ name }),
      bufferData: (t, d) => { if (d.some(x => !finite(x))) note('broken shape in ' + mode()); },
      drawElements: (t, n) => { drawn++; if (!(n > 0)) note('empty model in ' + mode()); },
      bindTexture: (t, x) => { if (!x) note('missing texture in ' + mode()); },
    };
    return new Proxy(calls, { get(o, k) {
      const name = String(k);
      if (name in o) return o[name];
      if (/^[A-Z][A-Z_0-9]+$/.test(name)) return name;
      if (/^create/.test(name)) return () => ({});
      if (/^uniform/.test(name)) return (at, ...a) => {
        const v = a[a.length - 1];
        if (!at) return note(name + ' with no place to go');
        if (size[name] && v.length !== size[name]) note(`${at.name} given ${v.length} numbers in ${mode()}`);
        if (a.flat().some(x => typeof x === 'number' && !finite(x))) note(`${at.name} broken in ${mode()}`);
      };
      return () => {};
    } });
  };

  // ---------- The page ----------
  const part = id => {
    const at = {}, classes = new Set();
    const e = { id, textContent: '', dataset: {}, classes, fire(type, o = {}) { for (const f of at[type] || []) f({ preventDefault() {}, target: e, ...o }); }, style: { setProperty() {} }, width: 300, height: 150, hidden: false, children: [],
      classList: { add: c => classes.add(c), remove: c => classes.delete(c), toggle: (c, on) => on ? classes.add(c) : classes.delete(c), contains: c => classes.has(c) }, append() {}, prepend() {}, replaceChildren() {}, remove() {}, focus() {}, blur() {}, click() {}, animate() {}, addEventListener(t, f) { (at[t] ||= []).push(f); }, setPointerCapture() {}, setAttribute() {}, removeAttribute() {}, showModal() { e.open = true; }, close() { e.open = false; },
      querySelector: () => part('inside'), querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 240 }),
      getContext(t) { return t === '2d' ? e.flat ||= flat(e) : e.solid ||= solid(); }, toDataURL: () => 'data:,', toBlob: f => f({}) };
    return e;
  };

  // ---------- Sound ----------
  class Param {
    constructor(v) { this.value = v; }
    check(v, t) { if (!finite(v) || !finite(t) || t < 0) note('sound given a broken number in ' + mode()); }
    setValueAtTime(v, t) { this.check(v, t); } linearRampToValueAtTime(v, t) { this.check(v, t); } setTargetAtTime(v, t) { this.check(v, t); } cancelScheduledValues() {}
    exponentialRampToValueAtTime(v, t) { this.check(v, t); if (!(v > 0)) note('sound ramp to ' + v); }
  }
  const box = extra => ({ connect: x => x, disconnect() {}, start() {}, stop() {}, ...extra });
  class AudioContext {
    constructor() { this.sampleRate = 48000; this.destination = box(); this.state = 'running'; sounds.push(this); }
    get currentTime() { return ms / 1000; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    createGain() { return box({ gain: new Param(1) }); }
    createDynamicsCompressor() { return box(); }
    createBiquadFilter() { return box({ frequency: new Param(1), Q: new Param(1) }); }
    createOscillator() { return box({ frequency: new Param(1) }); }
    createBufferSource() { return box({ playbackRate: new Param(1) }); }
    createBuffer(c, n) { const d = new Float32Array(Math.floor(n)); return { getChannelData: () => d }; }
  }

  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const touch = [...html.matchAll(/data-key="(\w+)"/g)].map(([, key]) => { const b = part('touch ' + key); b.dataset.key = key; return b; });

  const W = vm.createContext({
    console, setTimeout, clearTimeout, AudioContext, URL, performance: { now: () => ms }, requestAnimationFrame: f => { raf = f; }, setInterval: f => { tick = f; },
    matchMedia: q => ({ matches: calm && q.includes('reduced-motion') }), scrollTo() {}, addEventListener: (t, f) => (on[t] ||= []).push(f), navigator: { getGamepads: () => pads },
    localStorage: { getItem: k => memory[k] ?? null, setItem: (k, v) => { memory[k] = v; } },
    document: { getElementById: id => parts[id] ||= part(id), createElement: () => part('new'), querySelector: () => part('found'), querySelectorAll: q => q === '[data-key]' ? touch : [], addEventListener: (t, f) => (onPage[t] ||= []).push(f), hidden: false, body: part('body'), fonts: { load: () => Promise.resolve([]) } },
  });
  W.window = W; W.rnd = exports.rng(seed); vm.runInContext('Math.random = rnd', W);
  for (const [, file] of html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)) vm.runInContext(fs.readFileSync(path.join(dir, file), 'utf8'), W, { filename: file });
  const FM = W.FM;

  // ---------- Lettering: note what leaves the screen, and what sits on something else for long ----------
  const H = FM.HUD.prototype, { text, big, mincho } = H, streak = new Map(), plain = s => String(s).replace(/\d/g, '#'), real = hud => hud.canvas === parts.hud; // the films also draw on screens of their own
  const put = (hud, b) => { const [X, Y, K] = hud.g.here; boxes.push({ s: b.s, x0: X + b.x0 * K, x1: X + b.x1 * K, y0: Y + b.y0 * K, y1: Y + b.y1 * K }); };
  H.text = function (s, x, y, o = {}) {
    const k = o.s || 1, w = String(s).length * 6 * k - k, x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    if (real(this)) put(this, { s: y === 229 ? '(commentary)' : plain(s), x0, x1: x0 + w, y0: y, y1: y + 7 * k });
    return text.call(this, s, x, y, o);
  };
  H.big = function (s, x, y, px, o = {}) {
    const w = wide(px + 'px', s), k = Math.min(1, (o.max || 306) / (w + 10)), h = px * .92 * k, x0 = o.align === 'right' ? x - w * k : x - w * k / 2;
    if (real(this) && (o.alpha ?? 1) > .3) put(this, { s: plain(s), x0, x1: x0 + w * k, y0: y - h / 2, y1: y + h / 2 });
    return big.call(this, s, x, y, px, o);
  };
  H.mincho = function (s, x, y, px, o = {}) {
    const w = Math.min(px * [...s].length * (o.squeeze || 1), o.max || 296), x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
    if (real(this) && (o.alpha ?? 1) > .3 && o.col !== '#000') put(this, { s, x0, x1: x0 + w, y0: y - px * .46, y1: y + px * .46 }); // the black one is a shadow
    return mincho.call(this, s, x, y, px, o);
  };
  if (blind) for (const k of Object.getOwnPropertyNames(FM.Game.prototype)) if (k.startsWith('draw_')) { const draw = FM.Game.prototype[k]; let n = 0; FM.Game.prototype[k] = function (dt) { if (n++ % blind === 0) draw.call(this, dt); }; }
  const layout = () => {
    const c = parts.hud, now = new Set();
    for (const b of boxes) if (b.x0 < 0 || b.x1 > c.width || b.y0 < 0 || b.y1 > c.height) now.add(`off the screen in ${mode()}: "${b.s}" ${b.x0.toFixed(0)}..${b.x1.toFixed(0)}, ${b.y0.toFixed(0)}..${b.y1.toFixed(0)}`);
    for (let i = 0; i < boxes.length; i++) for (let j = 0; j < i; j++) {
      const a = boxes[i], b = boxes[j], w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (a.s === b.s && a.x0 === b.x0 && a.y0 === b.y0) continue; // the words of a song, half of them coloured in
      if (w > 2 && h > 2) now.add(`overlap in ${mode()}: "${b.s}" and "${a.s}"`);
    }
    for (const k of streak.keys()) if (!now.has(k)) streak.delete(k);
    for (const k of now) { streak.set(k, (streak.get(k) || 0) + 1); if (streak.get(k) === 4) note(k); } // a caption popping in may touch for a moment
  };

  return {
    W, FM, parts, memory, pads, faults, note, mode, held, touch, sounds,
    pad: key => touch.find(b => b.dataset.key === key), fire(type, e = {}) { for (const f of on[type] || []) f(e); }, hide() { W.document.hidden = true; for (const f of onPage.visibilitychange || []) f({}); W.document.hidden = false; }, get drawn() { return drawn; },
    get seconds() { return ms / 1000; }, get frames() { return frames; },
    step(n = 1) {
      while (n--) {
        ms += 1000 / 60; frames++; if (frames % 3 === 0 && tick) tick();
        boxes = []; const f = raf; raf = null; f(ms); if (frames % 6 === 0) layout();
        for (const [k, v] of Object.entries(FM.game)) if (typeof v === 'number' && !finite(v)) note(`game.${k} broke in ${mode()}`);
      }
    },
    key(code, down) {
      down = !!down; if (!!held[code] === down) return; held[code] = down;
      for (const f of on[down ? 'keydown' : 'keyup']) f({ code, preventDefault() {}, target: { closest: () => null } });
    },
    tap(code) { this.key(code, true); this.step(2); this.key(code, false); this.step(2); },
    click(act, data = {}) { for (const f of onPage.click) f({ preventDefault() {}, target: { closest: q => q.includes('data-act') ? { dataset: { act, ...data }, blur() {} } : null } }); },
  };
};
