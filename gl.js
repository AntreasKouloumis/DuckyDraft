// A small 3D renderer on WebGL: a tiled wall, glossy bodies with light from a window, a bulb and a fire, and a layer of bubbles, sparks and steam.
(function (root) {
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++) o[c + r] = a[r] * b[c] + a[r + 4] * b[c + 1] + a[r + 8] * b[c + 2] + a[r + 12] * b[c + 3]; return o; };
  const move = (x, y, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const grow = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const all = (...m) => m.reduce(mul);
  const lin = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

  const HEAD = 'precision highp float;\n';
  const LIGHT = `uniform vec3 bulbAt; uniform float bulb, fire, flash, time;
vec3 tone(vec3 c) { c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
float hash(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
`;
  const VERT = `attribute vec3 p, n; attribute float light; uniform mat4 M, VP; varying vec3 vW, vN, vL; varying float vA;
void main() { vec4 w = M * vec4(p, 1.); vW = w.xyz; vL = p; vA = light; vN = mat3(M[0].xyz, M[1].xyz, M[2].xyz) * n; gl_Position = VP * w; }`;
  const FRAG = `${HEAD}varying vec3 vW, vN, vL; varying float vA; uniform vec3 eye, base, own; uniform vec4 mat; uniform float kind, alpha;
${LIGHT}
// What a mirror would see: the dark room, a window behind you on the left, a slim one on the right, and the fire below
vec3 room(vec3 d, float r) {
  vec3 c = mix(vec3(.012, .045, .05), vec3(.05, .16, .17), smoothstep(-.4, .9, d.y)); float s = mix(.03, .5, r), k = 1. - .6 * r;
  vec2 q = d.xy / max(d.z + .25, .2); vec2 w = abs(q - vec2(-.62, .82)) - vec2(.30, .36);
  float pane = (1. - smoothstep(-s, s, w.x)) * (1. - smoothstep(-s, s, w.y)), bar = mix(smoothstep(.0, .035, abs(q.x + .62)) * smoothstep(.0, .035, abs(q.y - .82)), 1., smoothstep(.1, .35, r));
  c += vec3(1., .96, .88) * 3.6 * pane * bar * k * step(-.2, d.z);
  c += vec3(.55, .85, .9) * 1.1 * (1. - smoothstep(-s, s, abs(q.x - 1.5) - .16)) * smoothstep(-.6, .4, q.y) * k * step(-.2, d.z);
  c += vec3(1., .42, .12) * fire * .8 * smoothstep(.1, -.9, d.y);
  return c;
}
void main() {
  vec3 N = normalize(vN), V = normalize(eye - vW); float rough = mat.x, metal = mat.y, wrap = mat.w; vec3 col = base;
  if (kind == 1.) { // Water with ripples and a skin of soap
    float a = noise(vL.xz * 5. + time * .5), b = noise(vL.xz * 5. - time * .4 + 7.); N = normalize(vec3(a - .5, 3.2, b - .5)); col = mix(col, vec3(.75, .93, .92), smoothstep(.55, .75, noise(vL.xz * 3.4 + vec2(time * .12, 0.)) * .6 + .4 * noise(vL.xz * 9.)) * .6);
  }
  if (kind == 2.) { float s = smoothstep(.45, .5, fract(vL.y * 0. + atan(vL.z, vL.x) * 7.)); col *= .85 + .15 * s; }
  vec3 R = reflect(-V, N); float nv = max(dot(N, V), 0.), F = mix(.045, .75, metal) + (1. - mix(.045, .75, metal)) * pow(1. - nv, 5.);
  vec3 K = normalize(vec3(-.55, .85, .75)); float key = max((dot(N, K) + wrap) / (1. + wrap), 0.), sky = .5 + .5 * N.y;
  vec3 toB = bulbAt - vW; float dB = length(toB), kB = max((dot(N, toB / dB) + wrap) / (1. + wrap), 0.) / (1. + dB * dB * .22);
  // The tub is lit from below by its fire
  float up = max((-N.y + .35) / 1.35, 0.) * exp(-max(vW.y, 0.) * 1.7);
  vec3 lit = vec3(1., .95, .86) * key * 1.25 + mix(vec3(.05, .13, .14), vec3(.26, .40, .41), sky) * 1.05 + vec3(1., .78, .42) * kB * bulb * 3.2 + vec3(1., .36, .08) * up * fire * 2.6 + vec3(1., .9, .6) * flash * (.6 + key);
  lit *= mix(vA, 1., .12);
  // Light that got into the rubber comes out warmer
  vec3 body = col * lit; body += col * col * vec3(1.3, .55, .2) * wrap * .45 * (1. - key) * vA;
  vec3 tint = mix(vec3(1.), col * 1.9 + vec3(.10, .02, 0.), metal), spec = room(R, rough) * F * mat.z * mix(1., 1.35, metal) * mix(.35, 1., vA);
  spec += vec3(1., .85, .55) * bulb * pow(max(dot(R, toB / dB), 0.), mix(220., 14., rough)) * mix(1.6, .25, rough) * mat.z;
  vec3 c = body * (1. - metal * .82) + spec * tint + own; float a = alpha;
  if (kind == 3.) { a = clamp(alpha + F * 1.2 + dot(spec, vec3(.25)), 0., 1.); }
  gl_FragColor = vec4(tone(c) * a, a);
}`;
  const FLAT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 1., 1.); }';
  // Glossy tiles, a dark floor and the pool of light around the tub
  const WALL = `${HEAD}uniform vec2 size, foot, hang; uniform float unit, ratio;
${LIGHT}
void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / ratio; float t = unit * .62; vec3 c; vec2 q = px - vec2(foot.x, foot.y - unit * .42);
  float dB = length((px - hang) / unit), glow = 1. / (1. + dB * dB * .55); vec2 z = (px - foot) / unit; float near = exp(-dot(z * vec2(.42, .85), z * vec2(.42, .85)));
  if (q.y < 0.) {
    // Every second row stands half a tile further
    float row = floor(q.y / t); vec2 g = vec2(q.x / t / 1.9 + .5 * mod(row, 2.), q.y / t), id = floor(g), f = (fract(g) - .5) * vec2(1.9, 1.) * t; float h = hash(id + 3.);
    vec2 e = abs(f) - vec2(.95, .5) * t + 2.2, m = max(e + 5., 0.); float edge = length(max(e, 0.)) + min(max(e.x, e.y), 0.), grout = smoothstep(-.6, .6, edge);
    vec2 n = sign(f) * smoothstep(0., 5., m) * .8 + (vec2(h, hash(id + 9.)) - .5) * .12;
    c = mix(vec3(.012, .105, .118), vec3(.022, .150, .160), h) * (.62 + .34 * glow * (1. + bulb) + .10 * near) + vec3(.16, .075, .012) * glow * (.15 + .85 * bulb);
    // Edges that face the bulb shine, and each tile has a dull reflection of the window
    vec2 to = normalize(hang - px); c += vec3(1., .85, .55) * max(dot(n, vec2(to.x, to.y)), 0.) * glow * (.10 + .55 * bulb);
    c += vec3(.20, .42, .42) * smoothstep(.55, 1., 1. - abs(f.x / t * .55 + f.y / t + .25)) * .10 * (.4 + h);
    c = mix(c, vec3(.004, .032, .036) * (.6 + 1.4 * glow), grout);
    c += vec3(1., .40, .10) * near * fire * .16 * (1. - grout * .6);
  } else {
    float far = q.y / unit; c = vec3(.006, .038, .042) * (1. + .6 * glow); c += vec3(1., .42, .1) * near * fire * .30; c *= .45 + .55 * smoothstep(.0, .06, far);
    // The shadow of the tub
    vec2 s = (px - foot - vec2(0., unit * .10)) / unit * vec2(.58, 2.8); c *= 1. - .78 * exp(-dot(s, s) * 1.3) * (1. - .7 * fire);
  }
  c += vec3(1., .85, .5) * flash * (.25 + glow); vec2 v = px / (size / ratio) - .5; c *= 1. - .55 * dot(v, v) * 1.6;
  gl_FragColor = vec4(tone(c * 1.15) + (hash(px) - .5) / 200., 1.);
}`;
  // Flat things in pixels. d holds the kind and up to three numbers.
  const SPOT = 'attribute vec2 p, u; attribute vec4 c, d; uniform vec2 size; varying vec2 vU; varying vec4 vC, vD; void main() { vU = u; vC = c; vD = d; gl_Position = vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., 0., 1.); }';
  const SPOTS = `${HEAD}varying vec2 vU; varying vec4 vC, vD;
${LIGHT}
void main() {
  float k = floor(vD.x + .5), r = length(vU); vec4 o = vec4(0.);
  if (k == 0.) { float a = pow(max(0., 1. - r), 2.4) * vC.a; o = vec4(vC.rgb * a, 0.); }
  else if (k == 1.) {
    // A soap bubble. y is its sort, z how eager it is to swallow another, w its own number
    float w = atan(vU.y, vU.x); r *= 1. + .012 * sin(w * 3. + time * 1.7 + vD.w) + .008 * sin(w * 5. - time * 2.3 + vD.w * 2.); if (r > 1.) discard;
    float h = sqrt(1. - r * r), rim = pow(1. - h, 1.6), aa = smoothstep(1., .975, r), ph = r * r * 3.2 + vU.y * 1.1 + sin(w + time * .3 + vD.w) * .5 + noise(vU * 2.6 + time * .15 + vD.w) * 1.1;
    vec3 film = .5 + .5 * cos(6.2832 * (ph * .5 + vec3(.02, .36, .66)));
    vec3 tint = vD.y < .5 ? vec3(.62, .95, .95) : vD.y < 1.5 ? vec3(1., .80, .22) : vD.y < 2.5 ? vec3(1., .62, .10) : vec3(1., .46, .32);
    vec3 inside = vD.y < .5 ? vec3(.008, .13, .15) : vD.y < 1.5 ? vec3(.30, .16, .01) : vD.y < 2.5 ? vec3(.42, .20, .0) : vec3(.36, .07, .04);
    float dark = .74 * smoothstep(1., .5, r) + .30; o.a = dark; o.rgb = inside * dark * (1. + .4 * vU.y);
    o.rgb += (film * .50 + tint * .55) * rim * 1.05; o.a = max(o.a, rim * .8);
    if (vD.y > 1.5 && vD.y < 2.5) { float g = smoothstep(.045, .0, abs(r - .90)); o.rgb = mix(o.rgb, vec3(1., .72, .18) * (.75 + .5 * sin(w * 2. + 1.)), g); }
    // The window, bent over the top left, and its echo at the lower right
    vec2 q = vec2(r, w + 2.25); float win = smoothstep(.045, .0, abs(q.x - .80) - .055) * smoothstep(.06, .0, abs(q.y) - .30) * smoothstep(.0, .03, abs(q.y + .02) - .012); o.rgb += vec3(1., .98, .93) * win * .92; o.a = max(o.a, win * .9);
    float low = smoothstep(.05, .0, abs(q.x - .86) - .02) * smoothstep(.16, .0, abs(abs(w - .8)) - .24); o.rgb += tint * low * .55;
    o.rgb += vec3(1., .85, .35) * vD.z * (smoothstep(.2, .0, abs(r - .93)) + .18); o *= aa; o *= vC.a;
  }
  else if (k == 2.) { float a = smoothstep(1., .2, abs(vU.y)) * smoothstep(1., .0, abs(vU.x)) * vC.a; o = vec4(mix(vC.rgb, vec3(1.), smoothstep(.5, .0, abs(vU.y)) * .8) * a, 0.); }
  else if (k == 3.) { float n = noise(vU * 1.9 + vD.y) * .6 + noise(vU * 4.3 - vD.y * 1.7 + time * .25) * .4, a = smoothstep(1., .25, r) * smoothstep(.25, .85, n + .18) * vC.a; o = vec4(vC.rgb * a, a); }
  else if (k == 4.) { float a = smoothstep(vD.y, 0., abs(r - 1. + vD.y)) * vC.a; o = vec4(vC.rgb * a, 0.); }
  else if (k == 5.) { if (r > 1.) discard; float h = sqrt(1. - r * r); vec3 c = vC.rgb * (.55 + .5 * h - .3 * vU.y) + smoothstep(.35, .1, length(vU - vec2(-.35, -.42))) * .8; float a = smoothstep(1., .85, r) * vC.a; o = vec4(c * a, a); }
  else if (k == 6.) {
    // A gas flame: blue at the foot, yellow at the tip. y runs up from 0 to 1
    float y = .5 - .5 * vU.y, x = vU.x + (noise(vec2(vD.y * 9., y * 2.2 - time * 3.4)) - .5) * 1.1 * y, wide = mix(.50, .0, pow(y, 1.25)) * (.6 + .6 * smoothstep(.0, .25, y)), a = smoothstep(wide, wide * .35, abs(x)) * smoothstep(1., .75, y) * vC.a;
    vec3 c = mix(vec3(.10, .35, 1.), mix(vec3(1., .30, .03), vec3(1., .86, .35), smoothstep(wide, .0, abs(x) * 1.5)), smoothstep(.02, .42, y)); o = vec4(c * a * 1.25, a * .35);
  }
  else if (k == 7.) { float a = smoothstep(1., .0, r); a = a * a * vC.a; o = vec4(0., 0., 0., a); }
  gl_FragColor = o;
}`;

  function open(canvas) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'low-power' });
    if (!gl) return null;
    let bodyP, wallP, spotP, quad, batch, meshes, W = 0, H = 0, ratio = 0, most = 2, ready = false;
    function program(vs, fs, names, attrs) {
      const p = gl.createProgram();
      for (const [kind, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
      attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
      return { p, ...Object.fromEntries(names.split(' ').map((n) => [n, gl.getUniformLocation(p, n)])) };
    }
    function setup() {
      const light = ' bulbAt bulb fire flash time';
      bodyP = program(VERT, FRAG, `M VP eye base own mat kind alpha${light}`, ['p', 'n', 'light']);
      wallP = program(FLAT, WALL, `size foot hang unit ratio${light}`, ['p']); spotP = program(SPOT, SPOTS, `size${light}`, ['p', 'u', 'c', 'd']);
      quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      batch = gl.createBuffer(); meshes = new Map(); ready = true;
    }
    setup();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; }); canvas.addEventListener('webglcontextrestored', setup);
    function size() {
      const r = Math.min(devicePixelRatio || 1, most);
      if (W === innerWidth && H === innerHeight && ratio === r) return;
      W = innerWidth; H = innerHeight; ratio = r; canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
    }
    function mesh(name) {
      let m = meshes.get(name);
      if (!m) { const s = shape(name); m = { v: gl.createBuffer(), i: gl.createBuffer(), n: s.i.length }; gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bufferData(gl.ARRAY_BUFFER, s.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.i, gl.STATIC_DRAW); meshes.set(name, m); }
      return m;
    }
    const arrays = (n) => { for (let i = 0; i < 4; i++) if (i < n) gl.enableVertexAttribArray(i); else gl.disableVertexAttribArray(i); };
    const lights = (p, s) => { gl.uniform3fv(p.bulbAt, s.bulbAt); gl.uniform1f(p.bulb, s.bulb); gl.uniform1f(p.fire, s.fire); gl.uniform1f(p.flash, s.flash); gl.uniform1f(p.time, s.time); };
    function spots(list, s) {
      if (!list.length) return;
      const v = new Float32Array(list.length * 72); let o = 0;
      for (const q of list) {
        const c = Math.cos(q.turn || 0), t = Math.sin(q.turn || 0), w = q.w, h = q.h ?? w;
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) { v.set([q.x + a * w * c - b * h * t, q.y + a * w * t + b * h * c, a, b, ...q.color, q.kind || 0, q.a || 0, q.b || 0, q.c || 0], o); o += 12; }
      }
      gl.useProgram(spotP.p); arrays(4); gl.bindBuffer(gl.ARRAY_BUFFER, batch); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 48, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 48, 8); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 48, 16); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 48, 32);
      gl.uniform2f(spotP.size, W, H); lights(spotP, s); gl.drawArrays(gl.TRIANGLES, 0, list.length * 6);
    }
    return {
      size, get ratio() { return ratio; },
      /** Fewer pixels when the device cannot keep up. */
      ease() { const now = Math.min(most, devicePixelRatio || 1); if (now <= .8) return false; most = Math.max(.8, now * .75); return true; },
      draw(s) {
        if (!ready || gl.isContextLost()) return;
        size(); gl.viewport(0, 0, canvas.width, canvas.height); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
        gl.useProgram(wallP.p); arrays(1); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(wallP.size, canvas.width, canvas.height); gl.uniform2fv(wallP.foot, s.foot); gl.uniform2fv(wallP.hang, s.hang); gl.uniform1f(wallP.unit, s.unit); gl.uniform1f(wallP.ratio, ratio); lights(wallP, s); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const bodies = (list) => {
          gl.useProgram(bodyP.p); arrays(3); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.uniformMatrix4fv(bodyP.VP, false, s.VP); gl.uniform3fv(bodyP.eye, s.eye); lights(bodyP, s);
          for (const b of list) {
            const m = mesh(b.mesh); gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
            gl.uniformMatrix4fv(bodyP.M, false, b.M); gl.uniform3fv(bodyP.base, b.base); gl.uniform3fv(bodyP.own, b.own || [0, 0, 0]); gl.uniform4fv(bodyP.mat, b.mat); gl.uniform1f(bodyP.kind, b.kind || 0); gl.uniform1f(bodyP.alpha, b.alpha ?? 1);
            gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
          }
          gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
        };
        gl.enable(gl.BLEND); spots(s.behind, s); gl.disable(gl.BLEND); bodies(s.bodies);
        gl.enable(gl.BLEND); gl.depthMask(false); bodies(s.clear); spots(s.front, s); gl.depthMask(true);
      },
    };
  }
  const shapes = new Map();
  // Anything else that wants the same shapes asks here, so each is modelled once
  /** A point on the cable behind the duck, [k] runs from its back to the end. */
  const along = (k) => { const p = Clay.CABLE, x = k * (p.length - 10), i = Math.min(p.length - 2, Math.floor(x)); return p[i].map((v, q) => v + (p[i + 1][q] - v) * (x - i)); };
  const shape = (name) => { if (!shapes.has(name)) shapes.set(name, Clay.SHAPES[name]()); return shapes.get(name); };
  root.GL3 = { along, mul, move, grow, rotX, rotY, rotZ, all, lin, open, shape };
})(globalThis);
