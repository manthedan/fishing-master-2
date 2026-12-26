/* engine.js: maths, the renderer and the mesh builder.
   The renderer copies what made 1998 look like 1998: vertices snap to whole
   pixels, textures are mapped without perspective correction, light is worked
   out per vertex, and colour is dithered down to 15 bits.

   Axes: x is left/right, y is up, z is depth. The boat's bow points to -z, so
   the angler sits facing +z, over the stern. Units are metres. */
(FM => {
  'use strict';
  const { PI, sin, cos, abs, min, max, hypot, exp, sign, tan } = Math;

  const V = FM.V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => hypot(a[0], a[1], a[2]),
    norm(a) { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  };
  FM.clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  FM.mix = (a, b, t) => a + (b - a) * t;
  FM.ease = (from, to, rate, dt) => from + (to - from) * (1 - exp(-rate * dt));

  // Work that can wait: a few milliseconds of it at a time, whenever the browser has a moment to spare.
  const jobs = [], spare = () => globalThis.requestIdleCallback ? requestIdleCallback(work) : setTimeout(work, 20);
  const work = () => { const from = performance.now(); try { while (jobs.length && performance.now() - from < 4) jobs.shift()(); } finally { if (jobs.length) spare(); } };
  FM.soon = job => { if (jobs.push(job) === 1) spare(); };
  // Things that are made when somebody first wants them, or else when there is time.
  FM.lazy = (to, makers, soon = true) => {
    for (const k in makers) {
      Object.defineProperty(to, k, { configurable: true, enumerable: true, get() { const value = makers[k](); Object.defineProperty(to, k, { value }); return value; } });
      if (soon) FM.soon(() => to[k]);
    }
    return to;
  };

  // 4x4 matrices, column-major, as plain arrays.
  const M = FM.M = {
    id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    mul(a, b, ...rest) {
      const o = new Array(16);
      for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++)
        o[c + r] = a[r] * b[c] + a[4 + r] * b[c + 1] + a[8 + r] * b[c + 2] + a[12 + r] * b[c + 3];
      return rest.length ? M.mul(o, ...rest) : o;
    },
    move: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
    scale: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
    // A place to stand: where, which way it faces, how far it leans over, and how large it is.
    put(x, y, z, face = 0, lean = 0, w = 1, h = w, d = w) {
      const c = cos(face), s = sin(face), a = cos(lean), b = sin(lean);
      return [c * w, 0, -s * w, 0, s * b * h, a * h, c * b * h, 0, s * a * d, -b * d, c * a * d, 0, x, y, z, 1];
    },
    rx(a) { const c = cos(a), s = sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    ry(a) { const c = cos(a), s = sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    rz(a) { const c = cos(a), s = sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    at: (m, p) => [
      m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
      m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
    dir: (m, d) => [
      m[0] * d[0] + m[4] * d[1] + m[8] * d[2],
      m[1] * d[0] + m[5] * d[1] + m[9] * d[2],
      m[2] * d[0] + m[6] * d[1] + m[10] * d[2]],
    basis: (x, y, z, p) => [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1],
    // A limb: local +y runs from a to b, and local +z leans towards `pole`.
    bone(a, b, pole) {
      const y = V.norm(V.sub(b, a)), x = V.norm(V.cross(y, pole));
      return M.basis(x, y, V.cross(x, y), a);
    },
    persp(fovy, aspect, n, f) {
      const t = 1 / tan(fovy / 2);
      return [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
    },
    look(eye, to, up = [0, 1, 0]) {
      const z = V.norm(V.sub(eye, to)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
        -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1];
    },
  };

  // Height of the sea. The vertex shader has the same sum: change both together.
  FM.seaH = (x, z, t) =>
    .34 * sin(x * .16 + t * .9) +
    .24 * sin(z * .21 - t * 1.1 + x * .05) +
    .11 * sin((x + z) * .47 + t * 1.7);

  const VERT = `
precision highp float;
attribute vec3 aP; attribute vec3 aN; attribute vec2 aU; attribute vec3 aC;
uniform mat4 uM; uniform mat4 uVP;
uniform vec2 uRes; uniform vec3 uEye;
uniform vec3 uSun; uniform vec3 uSunC; uniform vec3 uAmb; uniform vec3 uTint;
uniform vec2 uFog; uniform vec4 uBend; uniform vec2 uFlow; uniform vec4 uLamp; uniform vec3 uLampC;
uniform float uTime; uniform float uKind; uniform float uAff; uniform float uSnap;
varying vec3 vU; varying vec3 vC; varying float vF;
float sea(vec2 p){
  return .34*sin(p.x*.16+uTime*.9)+.24*sin(p.y*.21-uTime*1.1+p.x*.05)+.11*sin((p.x+p.y)*.47+uTime*1.7);
}
void main(){
  vec3 p=aP;
  float w0=clamp(.5-p.z,0.,1.);
  p.x+=uBend.x*w0*w0*sin(uBend.y*w0-uBend.z);
  p.y+=uBend.w*p.z*p.z;
  vec4 w=uM*vec4(p,1.);
  vec3 n=uM[0].xyz*aN.x+uM[1].xyz*aN.y+uM[2].xyz*aN.z;
  vec2 uv=aU; vec3 col=aC;
  if(uKind>.5&&uKind<1.5){
    float k=1.-smoothstep(36.,66.,distance(w.xz,uEye.xz));
    float h=sea(w.xz);
    float hx=sea(w.xz+vec2(1.2,0.)); float hz=sea(w.xz+vec2(0.,1.2));
    w.y=h*k;
    n=vec3((h-hx)*k*2.6,1.,(h-hz)*k*2.6);
    uv=(w.xz+uFlow)*.085;
    col*=.92+.55*h*k;
  }
  n=normalize(n);
  if(uKind>2.5){ uv=w.xz*.13+vec2(sin(w.z*.35+uTime*.8)*.09+uTime*.012,sin(w.x*.4-uTime*.7)*.09); col=vec3(max(n.y,0.)); }
  if(uKind<1.5){
    vec3 l=uLamp.xyz-w.xyz; float d=max(length(l),.001), k=max(1.-d/uLamp.w,0.);
    col*=uAmb*(.8+.2*n.y)+uSunC*max(dot(n,uSun),0.)+uLampC*k*k*(.35+.65*max(dot(n,l/d),0.));
  }
  vC=col*uTint;
  vec4 c=uVP*w;
  if(c.w>.05){
    vec2 g=uRes*.5;
    vec2 s=floor(c.xy/c.w*g+.5)/g*c.w;
    c.xy=mix(c.xy,s,uSnap);
  }
  vF=clamp((c.w-uFog.x)/(uFog.y-uFog.x),0.,1.);
  float a=mix(1.,max(c.w,.05),uAff);
  vU=vec3(uv*a,a);
  gl_Position=c;
}`;

  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex; uniform vec3 uFogC; uniform float uAlpha; uniform float uCut;
varying vec3 vU; varying vec3 vC; varying float vF;
float b2(vec2 a){ a=mod(floor(a),2.); return fract(a.x*.5+a.y*.75); }
void main(){
  vec4 t=texture2D(uTex,vU.xy/vU.z);
  if(t.a<uCut) discard;
  vec3 c=clamp(mix(t.rgb*vC,uFogC,vF),0.,1.);
  float d=b2(gl_FragCoord.xy*.5)*.25+b2(gl_FragCoord.xy);
  gl_FragColor=vec4(floor(c*31.+d)/31.,t.a*uAlpha);
}`;
  FM.shaders = { VERT, FRAG };

  /* The shaders. The graphics card works on them by itself, but asking how they turned out
     stops the page until they are done. So it gets them as soon as this file has been read,
     and is asked when everything else is ready. */
  const compile = gl => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    ['aP', 'aN', 'aU', 'aC'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p); gl.flush(); return p;
  };
  const open = canvas => canvas.getContext('webgl', { alpha: false, antialias: false, depth: true, preserveDrawingBuffer: true }), glass = document.getElementById('gl'), early = open(glass);
  let begun = early && compile(early);
  // The graphics can fail from here on, also before the game has begun. They come back only if somebody asks for it, and then everything is made again.
  glass.addEventListener('webglcontextlost', e => { e.preventDefault(); begun = null; });

  const STRIDE = 11; // position 3, normal 3, uv 2, colour 3
  const LAID = [[3, 0], [3, 12], [2, 24], [3, 32]], SEND = ['', '', 'uniform2fv', 'uniform3fv', 'uniform4fv'], ID = M.id(), ONE = [1, 1, 1], NIL = [0, 0, 0, 0], UP = [0, 1, 0];

  /* The graphics card is told a thing once. `sent` is what it knows, and `bound` the mesh
     it has at hand: most of what one piece of a frame needs, the piece before it needed too. */
  FM.Renderer = class {
    constructor(canvas) {
      this.gl = open(canvas); if (!this.gl) throw Object.assign(new Error('WebGL is not available'), { name: 'NoWebGL' });
      this.canvas = canvas; this.sent = {}; this.textures = new WeakMap(); this.snap = 1;
    }

    // The last thing before the first picture: are the shaders all right, and where do the numbers go? No, if the graphics are out.
    ready() {
      const { gl } = this; if (gl.isContextLost()) return false; const p = begun || compile(gl); begun = null;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (gl.isContextLost()) return false; throw new Error(['Program', gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s))].join(': ')); }
      this.u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(p, i); this.u[name] = gl.getUniformLocation(p, name); }
      this.layouts = gl.getExtension('OES_vertex_array_object'); this.loose = { vbo: gl.createBuffer(), ibo: gl.createBuffer() }; gl.useProgram(p); gl.depthFunc(gl.LEQUAL); return true;
    }

    size(w, h) { if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }

    // A painting goes over to the graphics card when it is first drawn on something. `far` ones are there in smaller sizes too.
    texture(canvas) {
      const { gl, textures } = this, known = textures.get(canvas), t = known || gl.createTexture(), mip = canvas.far;
      gl.bindTexture(gl.TEXTURE_2D, t); if (known) return; textures.set(canvas, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.NEAREST_MIPMAP_LINEAR : gl.NEAREST);
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    }

    // The numbers in the shaders.
    num(k, x) { if (this.sent[k] !== x) this.gl.uniform1f(this.u[k], this.sent[k] = x); }
    vec(k, v) {
      const was = this.sent[k] ||= [], n = v.length; let same = true;
      for (let i = 0; i < n; i++) if (was[i] !== v[i]) { was[i] = v[i]; same = false; }
      if (!same) this.gl[SEND[n]](this.u[k], v);
    }

    // env: {eye,to,up,fov,near,far,sun,sunC,amb,fog:[near,far],fogC,time,flow,lamp:[x,y,z,reach],lampC}
    begin(env) {
      const gl = this.gl, w = this.canvas.width, h = this.canvas.height;
      this.env = env;
      this.vp = M.mul(M.persp(env.fov, w / h, env.near || .1, env.far || 900), M.look(env.eye, env.to, env.up));
      gl.viewport(0, 0, w, h);
      this.mode(0, true);
      gl.clearColor(...env.fogC, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(this.u.uVP, false, this.vp);
      this.vec('uRes', [w, h]); this.vec('uEye', env.eye); this.vec('uFlow', env.flow || [0, 0]); this.num('uTime', env.time); this.num('uSnap', this.snap);
      this.light(env.sun, env.sunC, env.amb); this.lamp(env.lamp, env.lampC);
    }

    // Change the light part way through a frame, for lamps under a dark sky.
    light(sun, sunC, amb) { this.vec('uSun', V.norm(sun)); this.vec('uSunC', sunC); this.vec('uAmb', amb); }

    lamp(at = [0, 0, 0, 1], c = [0, 0, 0]) { this.vec('uLamp', at); this.vec('uLampC', c); }

    // blend: 0 none, 1 alpha, 2 additive. Only what is solid and has depth leaves its depth behind.
    mode(blend, depth) {
      const gl = this.gl, k = blend * 2 + depth; if (this.sent.mode === k) return;
      this.sent.mode = k; gl.depthMask(!blend && depth);
      if (blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, blend === 2 ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
      if (depth) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
    }

    // kind: 0 lit, 1 sea, 2 unlit, 3 light through the waves.
    state(o) {
      const { gl, env, sent } = this, blend = o.blend || 0, tex = o.tex || WHITE;
      if (sent.tex !== tex) this.texture(sent.tex = tex);
      gl.uniformMatrix4fv(this.u.uM, false, o.m || ID);
      this.vec('uTint', o.tint || ONE); this.vec('uBend', o.bend || NIL); this.vec('uFog', o.fog || env.fog); this.vec('uFogC', o.fogC || env.fogC);
      this.num('uKind', o.kind || 0); this.num('uAff', o.aff ?? 1); this.num('uAlpha', o.alpha ?? 1); this.num('uCut', blend ? .02 : .5);
      this.mode(blend, o.depth !== false);
    }

    // The buffers of a mesh, which are filled when it is first drawn, and what lies where in them. Nearly every graphics card can remember that for each mesh.
    bind(mesh) {
      if (this.bound === mesh) return;
      const { gl, layouts } = this, known = mesh.layout, fresh = !mesh.vbo; this.bound = mesh;
      if (layouts) { layouts.bindVertexArrayOES(mesh.layout ||= layouts.createVertexArrayOES()); if (known) return; }
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo ||= gl.createBuffer()); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo ||= gl.createBuffer());
      if (fresh) { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.v), gl.STATIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(mesh.i), gl.STATIC_DRAW); mesh.n = mesh.i.length; mesh.v = mesh.i = null; }
      LAID.forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, at); });
    }

    draw(mesh, o = {}) { if (mesh.i?.length === 0) return; const gl = this.gl; this.state(o); this.bind(mesh); gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_SHORT, 0); }

    // Geometry rebuilt every frame: the rod, the line, spray, birds, the wake.
    flush(dyn, o = {}) {
      if (!dyn.n) return;
      const gl = this.gl;
      this.state(o); this.bind(this.loose);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.loose.vbo); gl.bufferData(gl.ARRAY_BUFFER, dyn.v.subarray(0, dyn.n), gl.STREAM_DRAW);
      gl.drawArrays(o.lines ? gl.LINES : gl.TRIANGLES, 0, dyn.n / STRIDE);
      dyn.n = 0;
    }

    // World point to pixel position, or null when it is behind the camera.
    project(p) {
      const m = this.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
      if (w < .1) return null;
      const x = (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w;
      const y = (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w;
      return [(x * .5 + .5) * this.canvas.width, (.5 - y * .5) * this.canvas.height, w];
    }
  };

  FM.Dyn = class {
    constructor() { this.v = new Float32Array(STRIDE * 2048); this.n = 0; }
    vert(p, uv, c, n = UP) {
      const i = this.n; this.n += STRIDE; if (this.n > this.v.length) { const v = this.v; this.v = new Float32Array(v.length * 2); this.v.set(v); }
      const v = this.v; v[i] = p[0]; v[i + 1] = p[1]; v[i + 2] = p[2]; v[i + 3] = n[0]; v[i + 4] = n[1]; v[i + 5] = n[2]; v[i + 6] = uv[0]; v[i + 7] = uv[1]; v[i + 8] = c[0]; v[i + 9] = c[1]; v[i + 10] = c[2];
    }
    tri(a, b, c, col, n) { this.vert(a, [0, 0], col, n); this.vert(b, [1, 0], col, n); this.vert(c, [.5, 1], col, n); }
    quad(a, b, c, d, r, ca, cb = ca, n) {
      this.vert(a, [r[0], r[1]], ca, n); this.vert(b, [r[2], r[1]], ca, n); this.vert(c, [r[2], r[3]], cb, n);
      this.vert(a, [r[0], r[1]], ca, n); this.vert(c, [r[2], r[3]], cb, n); this.vert(d, [r[0], r[3]], cb, n);
    }
    line(a, b, ca, cb = ca) { this.vert(a, [0, 0], ca); this.vert(b, [0, 0], cb); }
  };

  const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]], WHITE = document.createElement('canvas'), dot = WHITE.getContext('2d'); WHITE.width = WHITE.height = 1; dot.fillStyle = '#fff'; dot.fillRect(0, 0, 1, 1);
  // The six sides of a box: which way each one looks, and which way is right and up on it.
  const SIDES = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];

  /* Builds a mesh once. Everything is drawn double-sided, so only the normals
     need to point outwards, and each helper checks that for itself. */
  FM.Mesh = class {
    constructor() { this.v = []; this.i = []; }

    vert(p, n, uv, c, m) {
      if (m) { p = M.at(m, p); n = V.norm(M.dir(m, n)); }
      this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1], c[0], c[1], c[2]);
      return this.v.length / STRIDE - 1;
    }

    // Flat polygon. `out` is a direction its normal must lean towards. One colour, or one for each corner.
    poly(pts, out, col = ONE, { uv = CORNERS, m } = {}) {
      let n = V.norm(V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0])));
      if (V.dot(n, out) < 0) n = V.mul(n, -1);
      const id = pts.map((p, k) => this.vert(p, n, uv[k % uv.length], Array.isArray(col[0]) ? col[k] : col, m));
      for (let k = 2; k < id.length; k++) this.i.push(id[0], id[k - 1], id[k]);
      return this;
    }

    // Its middle, and how large it is.
    box(x, y, z, w, h, d, col, o) {
      const at = [x, y, z], half = [w / 2, h / 2, d / 2];
      for (const [out, across, up] of SIDES) this.poly([[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => at.map((c, k) => c + (out[k] + a * across[k] + b * up[k]) * half[k])), out, col, o);
      return this;
    }

    // Smooth surface through a grid of points P[row][column].
    // ref(row) is a point inside the shape, used to turn normals outwards.
    grid(P, { ref, uv, col = ONE, wrap, m }) {
      const R = P.length, C = P[0].length, id = [];
      for (let j = 0; j < R; j++) {
        id.push([]);
        for (let i = 0; i < C; i++) {
          const l = wrap ? P[j][i === 0 ? C - 2 : i - 1] : P[j][max(i - 1, 0)];
          const r = wrap ? P[j][i === C - 1 ? 1 : i + 1] : P[j][min(i + 1, C - 1)];
          const d = P[max(j - 1, 0)][i], u = P[min(j + 1, R - 1)][i];
          const away = V.sub(P[j][i], ref(j, i));
          let n = V.cross(V.sub(r, l), V.sub(u, d));
          n = V.len(n) < 1e-9 ? V.norm(V.sub(P[j][i], ref(j === 0 ? 1 : j - 1, i))) : V.norm(n);
          if (V.dot(n, away) < 0) n = V.mul(n, -1);
          const t = uv ? uv(j, i) : [i / (C - 1), 1 - j / (R - 1)];
          id[j].push(this.vert(P[j][i], n, t, typeof col === 'function' ? col(j, i) : col, m));
        }
      }
      for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++)
        this.i.push(id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j][i], id[j + 1][i + 1], id[j + 1][i]);
      return this;
    }

    /* A tube of rings stacked up the y axis. Column 0 and column n are the back
       seam, column n/2 is the front (+z), so textures read left to right as
       you face the model. Each ring is [height, half-width, front, back].
       at(y): where the middle of it is, square(y): 1 is round and less is
       square, v(y): how far up the texture, bump(u, j): what sticks out. */
    loft(rings, n, { uv = [0, 0, 1, 1], at = () => [0, 0], square = () => 1, v = (y, j) => 1 - j / (rings.length - 1), bump = () => [0, 0], ...o } = {}) {
      return this.grid(rings.map(([y, w, front = w, back = front], j) => Array.from({ length: n + 1 }, (_, i) => {
        const a = PI + 2 * PI * i / n, s = sin(a), c = cos(a), e = square(y), [x, z] = at(y), [up, out] = bump(i / n, j);
        return [x + sign(s) * abs(s) ** e * w, y + up, z + sign(c) * abs(c) ** e * (c > 0 ? front : back) + out];
      })), { ref: j => { const [y] = rings[j], [x, z] = at(y); return [x, y, z]; }, wrap: true, uv: (j, i) => [uv[0] + (uv[2] - uv[0]) * i / n, uv[1] + (uv[3] - uv[1]) * v(rings[j][0], j)], ...o });
    }

  };
})(globalThis.FM ??= {});
