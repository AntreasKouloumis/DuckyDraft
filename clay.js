// Shapes. Round things are modelled as soft clay (a distance field) and turned into triangles once, at the start.
// Every vertex has a place, a normal and how much light reaches it. x runs right, y up, z toward you.
(function (root) {
  const { min, max, hypot, cos, sin, PI, sqrt } = Math;
  // ---- Clay ----
  const egg = (x, y, z, rx, ry = rx, rz = rx) => (px, py, pz) => { const a = (px - x) / rx, b = (py - y) / ry, c = (pz - z) / rz, k = hypot(a, b, c), g = hypot(a / rx, b / ry, c / rz); return g < 1e-6 ? -min(rx, ry, rz) : k * (k - 1) / g; };
  /** A stick from a to b that gets thinner or thicker. */
  const stick = (ax, ay, az, bx, by, bz, ra, rb = ra) => { const dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz; return (x, y, z) => { const t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / l)); return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - ra - (rb - ra) * t; }; };
  /** Presses lumps together. [k] is how soft the joint is. */
  const press = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) { const e = f[i](x, y, z), h = max(k - Math.abs(d - e), 0) / k; d = min(d, e) - h * h * k * .25; } return d; };
  /** Turns a distance field into triangles: one vertex in every cell the surface runs through. */
  function bake(f, lo, hi, step) {
    const [nx, ny, nz] = lo.map((l, i) => Math.ceil((hi[i] - l) / step) + 1), g = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[at(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
    const v = [], idx = [], cell = new Int32Array(nx * ny * nz).fill(-1), e = step * .4;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let x = 0, y = 0, z = 0, n = 0;
      const cut = (a, b, ax, ay, az, bx, by, bz) => { const p = g[a], q = g[b]; if ((p < 0) === (q < 0)) return; const t = p / (p - q); x += ax + (bx - ax) * t; y += ay + (by - ay) * t; z += az + (bz - az) * t; n++; };
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        cut(at(i, j + a, k + b), at(i + 1, j + a, k + b), 0, a, b, 1, a, b);
        cut(at(i + a, j, k + b), at(i + a, j + 1, k + b), a, 0, b, a, 1, b);
        cut(at(i + a, j + b, k), at(i + a, j + b, k + 1), a, b, 0, a, b, 1);
      }
      if (!n) continue;
      const px = lo[0] + (i + x / n) * step, py = lo[1] + (j + y / n) * step, pz = lo[2] + (k + z / n) * step;
      let a = f(px + e, py, pz) - f(px - e, py, pz), b = f(px, py + e, pz) - f(px, py - e, pz), c = f(px, py, pz + e) - f(px, py, pz - e); const l = hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
      // Where other clay is close, less light gets in
      let shade = 0; for (const [d, w] of [[.10, .5], [.24, .32], [.48, .18]]) shade += max(0, d - f(px + a * d, py + b * d, pz + c * d)) / d * w;
      cell[at(i, j, k)] = v.length / 7; v.push(px, py, pz, a, b, c, 1 - min(1, shade));
    }
    const quad = (a, b, c, d, flip) => { if (flip) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = g[at(i, j, k)] < 0;
      if (s !== g[at(i + 1, j, k)] < 0) quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], s);
      if (s !== g[at(i, j + 1, k)] < 0) quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], s);
      if (s !== g[at(i, j, k + 1)] < 0) quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], s);
    }
    return { v: new Float32Array(v), i: new Uint16Array(idx) };
  }

  // ---- Turned and bent metal ----
  /** Connects rows of points into a skin. */
  function skin(rows, closed) {
    const m = rows[0].length, v = [], idx = [];
    for (const r of rows) for (const p of r) v.push(...p);
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < m - (closed ? 0 : 1); i++) { const a = j * m + i, b = j * m + (i + 1) % m, c = a + m, d = b + m; idx.push(a, c, b, b, c, d); }
    return { v: new Float32Array(v), i: new Uint16Array(idx) };
  }
  /** Turns an outline [r, y, light] around the middle. [far] makes it oval, without making its rim thicker. */
  function lathe(line, far = 0, around = 72) {
    const out = line.map(([r, y, l = 1], j) => {
      const a = line[max(0, j - 1)], b = line[min(line.length - 1, j + 1)], tx = b[0] - a[0], ty = b[1] - a[1], q = hypot(tx, ty) || 1, nr = ty / q, ny = -tx / q;
      return Array.from({ length: around }, (_, i) => { const w = i / around * 2 * PI, A = r + (r > 0 ? far : 0), c = cos(w), s = sin(w), u = r * c, t = A * s, h = hypot(u, t) || 1; return [A * c, y, r * s, u / h * nr, ny, t / h * nr, l]; });
    });
    return skin(out, true);
  }
  /** A smooth line through points. */
  function curve(points, n = 10) {
    const out = [];
    for (let i = 0; i < points.length - 1; i++) { const [a, b, c, d] = [points[max(0, i - 1)], points[i], points[i + 1], points[min(points.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } }
    out.push(points.at(-1)); return out;
  }
  /** A pipe along a line of points. */
  function pipe(line, r, around = 14, closed = false) {
    const n = line.length; let up = [0, 0, 1];
    const rows = line.map((p, i) => {
      const a = line[closed ? (i + n - 1) % n : max(0, i - 1)], b = line[closed ? (i + 1) % n : min(n - 1, i + 1)], t = b.map((x, q) => x - a[q]), l = hypot(...t) || 1; t.forEach((_, q) => { t[q] /= l; });
      const d = up[0] * t[0] + up[1] * t[1] + up[2] * t[2]; up = up.map((x, q) => x - t[q] * d); const u = hypot(...up) || 1; up = up.map((x) => x / u);
      const s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]];
      return Array.from({ length: around }, (_, k) => { const w = -k / around * 2 * PI, m = up.map((x, q) => x * cos(w) + s[q] * sin(w)); return [p[0] + m[0] * r, p[1] + m[1] * r, p[2] + m[2] * r, ...m, 1]; });
    });
    if (closed) rows.push(rows[0]);
    return skin(rows, true);
  }
  const ring = (R, r) => pipe(Array.from({ length: 36 }, (_, i) => { const w = i / 36 * 2 * PI; return [cos(w) * R, sin(w) * R, 0]; }), r, 12, true);
  /** A shallow lens that bulges toward you. */
  const lens = (R, high) => skin(Array.from({ length: 8 }, (_, j) => { const r = R * (1 - j / 7), z = high * (1 - (r / R) ** 2), k = 2 * high * r / (R * R), l = sqrt(1 + k * k); return Array.from({ length: 32 }, (_, i) => { const w = -i / 32 * 2 * PI; return [r * cos(w), r * sin(w), z, k * cos(w) / l, k * sin(w) / l, 1 / l, 1]; }); }), true);
  function join(...list) { const v = [], i = []; let n = 0; for (const s of list) { for (const x of s.v) v.push(x); for (const k of s.i) i.push(k + n); n += s.v.length / 7; } return { v: new Float32Array(v), i: new Uint16Array(i) }; }

  // ---- The props ----
  const both = (f) => (x, y, z) => f(Math.abs(x), y, z);
  const CABLE = curve([[.19, 1.70, -.86], [.25, 1.98, -1.10], [.52, 2.02, -1.34], [.98, 1.62, -1.42], [1.30, 1.30, -1.36], [1.62, 1.12, -1.34], [2.1, .96, -1.46], [3.0, 1.10, -1.7], [9, 1.5, -2.4]], 8);
  const SHAPES = {
    // The rubber duck looks toward you: a round head, a round belly, a tail that points up, and two small wings
    duck: () => bake(press(.16, press(.30, egg(0, -.02, -.16, .98, .72, .88), egg(0, .42, .20, .60, .46, .50), egg(0, 1.17, .5, .735, .70, .70)), press(.22, egg(0, .28, -.96, .40, .32, .42), egg(0, .60, -1.28, .20, .24, .18), egg(0, .80, -1.38, .10, .14, .09)), both(press(.14, egg(.92, .14, -.10, .20, .36, .52), egg(.98, .34, -.50, .13, .20, .24))), press(.05, egg(0, 1.90, .46, .07, .12, .10), egg(.06, 1.99, .40, .05, .09, .07))), [-1.3, -.9, -1.65], [1.3, 2.2, 1.4], .060),
    // The socket in its back, and the cable that runs over the rim and up into the dark
    plug: () => bake(press(.04, egg(0, .62, -.62, .24, .22, .16), stick(0, .64, -.66, 0, .76, -.88, .13, .11)), [-.4, .3, -1.2], [.4, 1.0, -.3], .05),
    cable: () => pipe(CABLE, .058, 12),
    beak: () => bake(press(.05, press(.14, egg(0, 1.04, 1.20, .33, .105, .26), egg(0, 1.10, 1.36, .235, .075, .15)), egg(0, .90, 1.16, .235, .07, .20)), [-.5, .7, .8], [.5, 1.3, 1.65], .03),
    foot: () => bake(press(.05, press(.10, egg(0, .0, .02, .17, .13, .17), stick(0, .05, -.01, 0, .30, -.03, .10, .13), egg(0, .48, -.06, .22, .18, .17)), egg(-.11, -.03, .17, .070, .085, .095), egg(0, -.03, .20, .075, .090, .100), egg(.11, -.03, .17, .070, .085, .095)), [-.35, -.25, -.35], [.35, .75, .42], .028),
    foam: () => { const f = []; for (let i = 0; i < 30; i++) { const w = i * 2.399, r = .13 + .09 * ((i * 7) % 5) / 4; f.push(egg(cos(w) * (1.52 + .04 * (i % 3)), .02 * (i % 3), sin(w) * (.84 + .04 * (i % 2)), r, r * .8, r)); } return bake(press(.06, ...f), [-1.85, -.3, -1.15], [1.85, .35, 1.15], .055); },
    // The tub: a foot ring, a belly, a fat rolled rim and the inside. The third number is the light down there.
    tub: () => { const o = [[0, .02, .5], [.4, .02, .5], [.62, .04, .6], [.76, .11, .7], [.86, .25, .85], [.93, .45], [.98, .7], [1.02, .95], [1.05, 1.08, .8]]; for (let i = 0; i <= 12; i++) { const w = -PI * .42 + i / 12 * PI * 1.36; o.push([1.09 + cos(w) * .115, 1.18 + sin(w) * .115]); } o.push([.95, 1.08, .8], [.92, .95, .6], [.88, .75, .45], [.8, .45, .35]); return lathe(curve(o.map(([r, y, l = 1]) => [r, y, l]), 3), .66); },
    water: () => { const v = [0, 0, 0, 0, 1, 0, 1], idx = []; for (let i = 0; i < 64; i++) { const w = i / 64 * 2 * PI; v.push(cos(w) * 1.6, 0, sin(w) * .94, 0, 1, 0, 1); idx.push(0, (i + 1) % 64 + 1, i + 1); } return { v: new Float32Array(v), i: new Uint16Array(idx) }; },
    burner: () => join(pipe([[-1.05, 0, 0], [1.05, 0, 0]], .055), ...[-.9, -.45, 0, .45, .9].map((x) => pipe([[x, 0, 0], [x, .09, 0], [x, .1, 0]], .075, 12))),
    goggles: () => join(...[-.31, .31].map((x) => { const r = ring(.245, .062); for (let i = 0; i < r.v.length; i += 7) r.v[i] += x; return r; }), pipe([[-.07, .02, .03], [0, .035, .05], [.07, .02, .03]], .04)),
    glass: () => join(...[-.31, .31].map((x) => { const r = lens(.24, .1); for (let i = 0; i < r.v.length; i += 7) r.v[i] += x; return r; })),
    // Around the back of the head, from one glass to the other
    strap: () => pipe(Array.from({ length: 40 }, (_, i) => { const w = (146 + i / 39 * 248) / 180 * PI; return [cos(w) * .70, 0, sin(w) * .70]; }), .05, 10),
    eye: () => { const o = []; for (let i = 0; i <= 14; i++) { const w = -PI / 2 + i / 14 * PI; o.push([Math.max(1e-4, cos(w)), sin(w)]); } return lathe(o, 0, 24); },
    bulb: () => { const o = [[1e-4, -.46]]; for (let i = 1; i <= 14; i++) { const w = -PI / 2 + i / 14 * PI * .78; o.push([cos(w) * .4, -.06 + sin(w) * .4]); } o.push([.2, .4], [.17, .5]); return lathe(curve(o, 2), 0, 36); },
    cap: () => { const o = [[.17, .46]]; for (let i = 0; i < 5; i++) o.push([.2, .5 + i * .06], [.175, .53 + i * .06]); o.push([.16, .8], [.08, .9], [.02, .92]); return lathe(o, 0, 28); },
    wire: () => pipe([[-.09, .42, 0], [-.11, .1, 0], [-.07, 0, 0], [-.035, .08, 0], [0, 0, 0], [.035, .08, 0], [.07, 0, 0], [.11, .1, 0], [.09, .42, 0]], .014, 8),
    cord: () => pipe([[0, .9, 0], [0, 12, 0]], .026, 8),
    pipes: () => join(
      pipe(curve([[-1.45, .2, -1.1], [-1.7, .15, -1.25], [-2.05, .35, -1.35], [-2.1, 1.2, -1.35], [-2.1, 2.6, -1.35], [-2.1, 9, -1.35]], 8), .085), pipe(curve([[-2.1, 3.1, -1.35], [-2.5, 3.1, -1.35], [-2.62, 3.25, -1.35], [-2.62, 9, -1.35]], 6), .055),
      pipe(curve([[1.45, .2, -1.1], [1.75, .15, -1.25], [2.15, .3, -1.35], [2.2, .9, -1.35], [2.2, 1.9, -1.35], [2.35, 2.2, -1.35], [2.8, 2.25, -1.35], [9, 2.25, -1.35]], 8), .085),
      ...[[-2.1, 1.35], [-2.1, 2.5], [2.2, 1.2]].map(([x, y]) => pipe([[x, y - .09, -1.35], [x, y + .09, -1.35]], .125, 6))),
  };
  root.Clay = { SHAPES, CABLE, bake, lathe, pipe, curve };
})(globalThis);
