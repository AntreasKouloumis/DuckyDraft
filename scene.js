// The workshop: the duck in its bath, the bulb over its head, the fire below, and everything that flies through the air.
(function (root) {
  const { mul, move, grow, rotX, rotY, rotZ, all, lin } = GL3, { sin, cos, random, PI, exp, min, max, hypot } = Math;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const C = Object.fromEntries(Object.entries({ duck: '#ffb300', beak: '#ff7a14', white: '#f3f5f1', blush: '#ff8a2a', plug: '#8d98a4', brass: '#f0913a', black: '#0b0f12', strap: '#6b3a1e', water: '#4fb0b3', foam: '#ffffff', cord: '#12181b', wire: '#ffcf70', glass: '#bfe9ee' }).map(([k, v]) => [k, lin(v)]));
  // ---- The wardrobe ----
  // Things from hero.js are drawn by the maker of doll.js, with its shapes and materials turned into those of this scene
  let worn = null, ward = false; const known = new Map(), BLACK = [0, 0, 0];
  function keep(key, build) { if (!known.has(key)) { const name = `worn ${known.size}`; known.set(key, name); Clay.SHAPES[name] = () => { const s = build(), n = s.v.length / 8, v = new Float32Array(n * 7); for (let i = 0; i < n; i++) { v.set(s.v.subarray(i * 8, i * 8 + 6), i * 7); v[i * 7 + 6] = 1; } return { v, i: s.i }; }; } return known.get(key); }
  /** Splits what [fn] draws into solid things and glass, placed by [M]. */
  function dress(M, fn, solid, clear) {
    const list = [], D = Doll.maker(list, time, calm.matches, keep); D.group(M, () => fn(D));
    for (const x of list) { if (x.kind === 10 && !x.mat[1]) x.mat = [.8 - .62 * x.mat[0], 0, .3 + 1.1 * x.mat[0], .5]; if (x.kind === 2) clear.push({ mesh: x.mesh, M: x.M, base: x.base, mat: x.mat, kind: 3, alpha: x.a }); else solid.push({ mesh: x.mesh, M: x.M, base: x.kind === 3 ? BLACK : x.base, own: x.glow || (x.mat[1] > .5 ? x.base.map((v) => v * .16) : BLACK), mat: x.kind === 3 ? [.6, 0, 0, 0] : x.mat[1] > .5 ? [x.mat[0], .3, 1.2, x.mat[3]] : x.mat }); }
  }
  const EYE = [0, 3.5, 9.4], PITCH = .262;
  let gl, W = 0, H = 0, unit = 90, VP, shiftX = 0, shiftY = 0, time = 0, before = 0, slow = 0, frames = 0, busyUntil = 0;
  const parts = [], hooks = [];
  // Springs: how flat the duck is, how far it hops, how it leans, and where its goggles sit (0 on the forehead, 1 on the eyes)
  const spring = (v, stiff, damp) => ({ v, to: v, s: 0, stiff, damp });
  const S = { flat: spring(0, 260, 11), hop: spring(0, 120, 7), lean: spring(0, 60, 6), turn: spring(-.34, 30, 7), goggles: spring(0, 190, 17), beak: spring(0, 420, 24) };
  const A = { heat: 1, boil: false, bulb: .5, flash: 0, fire: .1, shake: 0, charge: 0, glow: 0, dx: 0, dy: 0 };

  const F = () => unit * hypot(EYE[1] - 1, EYE[2]);
  const view = () => all(rotX(PITCH), move(-EYE[0], -EYE[1], -EYE[2]));
  /** A point of the workshop in pixels of the page. */
  function project([x, y, z]) { const v = view(), a = v[0] * x + v[4] * y + v[8] * z + v[12], b = v[1] * x + v[5] * y + v[9] * z + v[13], c = v[2] * x + v[6] * y + v[10] * z + v[14]; return { x: shiftX + F() * a / -c, y: shiftY - F() * b / -c }; }
  function lens() { const f = F(), n = 1, r = 40, dx = A.dx, dy = A.dy; return mul([2 * f / W, 0, 0, 0, 0, 2 * f / H, 0, 0, -(2 * (shiftX + dx) / W - 1), -(1 - 2 * (shiftY + dy) / H), -(r + n) / (r - n), -1, 0, 0, -2 * r * n / (r - n), 0], view()); }
  /** [top] and [bottom] are the free part of the page. */
  function layout(top, bottom) {
    W = innerWidth; H = innerHeight; unit = min(W * .9 / 3.72, (bottom - top) / 5.7, 150); shiftX = W / 2; shiftY = 0;
    shiftY = bottom - unit * .16 - project([0, -.5, .75]).y;
    const head = project([0, 2.15, .3]), chest = project([0, 1.35, .4]), bulb = project([0, 3.62, 0]), rim = project([0, 1.25, 1.1]), back = project([0, 1.25, -1.1]), l = project([-1.8, 1, 0]), r = project([1.8, 1, 0]), seat = project([1.18, 1.32, .75]);
    const tub = { left: l.x, right: r.x, top: back.y - unit * .1, bottom: project([0, 0, 1]).y, seat, mid: project([0, 1.05, .9]) };
    const side = W > 900 ? 24 : 6;
    Bubbles.layout({ left: side, right: W - side, top, bottom: back.y + unit * .05 }, [{ x: bulb.x, y: bulb.y + unit * .05, r: unit * .52 }, { x: head.x, y: head.y, r: unit * .98 }, { x: chest.x, y: chest.y, r: unit * .9 }], tub);
    return { tub, rim, unit, head: { x: head.x, y: head.y, r: unit * .95 }, front: project([0, .66, 1.06]) };
  }

  // ---- What flies ----
  const add = (p) => { if (parts.length < 240) parts.push({ age: 0, vx: 0, vy: 0, g: 0, drag: 0, life: 1, kind: 0, a: 0, ...p }); };
  const wake = (s = 1.2) => { busyUntil = max(busyUntil, time + s); };
  function drops(x, y, n, k = 1) { for (let i = 0; i < n; i++) { const a = -PI / 2 + (random() - .5) * 2.1, v = (170 + random() * 300) * k; add({ kind: 5, x: x + (random() - .5) * 30, y, vx: cos(a) * v, vy: sin(a) * v, g: 900, w: 2.5 + random() * 6, life: .6 + random() * .6, color: random() < .55 ? [.95, 1, 1, .95] : [.45, .85, .88, .9] }); } wake(); }
  function sparks(x, y, n, k = 1, color = [1, .72, .2, 1]) { for (let i = 0; i < n; i++) { const a = random() * 2 * PI, v = (120 + random() * 620) * k; add({ kind: 2, x, y, vx: cos(a) * v, vy: sin(a) * v - 80, g: 520, drag: 1.6, w: 9 + random() * 13, h: 1.6 + random() * 1.4, life: .35 + random() * .6, color, along: true }); } wake(); }
  function puff(x, y, n, k = 1, color = [.75, .86, .86, .26]) { for (let i = 0; i < n; i++) { const a = random() * 2 * PI, v = random() * 130 * k; add({ kind: 3, x: x + cos(a) * 14, y: y + sin(a) * 10, vx: cos(a) * v, vy: sin(a) * v * .6 - 40 * k, drag: 1.4, w: (24 + random() * 30) * k, grow: 46 * k, life: 1 + random() * 1.1, color, a: random() * 9 }); } wake(1.6); }
  const ring = (x, y, size, color = [1, .9, .55, .8], life = .5) => add({ kind: 4, x, y, w: 10, grow: size / life, life, color, a: .16 });
  function shake(k) { if (!calm.matches) A.shake = max(A.shake, k); wake(); }
  function flash(k) { A.flash = max(A.flash, calm.matches ? k * .25 : k); wake(); }

  function draw(t) {
    requestAnimationFrame(draw);
    if (document.hidden) { before = t; return; }
    let dt = (t - before) / 1000; const busy = Bubbles.busy || time < busyUntil || A.charge > 0 || Scene.hot;
    // Nobody touches anything: 30 frames a second are enough
    if (!busy && dt < .030) return;
    before = t; dt = min(dt, .05); time += dt;
    if (busy && Scene.eases) { slow += dt; if (++frames === 50) { if (slow / 50 > .034) gl.ease(); slow = frames = 0; } }
    for (const h of [...hooks]) if (h(dt)) hooks.splice(hooks.indexOf(h), 1);
    for (const k in S) { const s = S[k]; for (let i = 0; i < 3; i++) { s.s += ((s.to - s.v) * s.stiff - s.s * s.damp) * dt / 3; s.v += s.s * dt / 3; } }
    Bubbles.step(dt, time);
    const still = calm.matches ? 0 : 1, hot = (A.heat - 1) / 4, ease = (from, to, k) => from + (to - from) * (1 - exp(-k * dt));
    A.fire = ease(A.fire, ward ? 0 : A.boil ? 1.15 : .16 + hot * .78, 3); A.flash *= exp(-5.5 * dt); A.shake *= exp(-6 * dt); if (A.shake < .2) A.shake = 0;
    const flicker = A.charge ? (random() < .35 ? .15 : 1.5) : 1; A.bulb = ease(A.bulb, (ward ? .06 : .42 + hot * .55 + (A.boil ? .2 : 0)) * flicker + A.glow, A.charge ? 40 : 6); A.glow *= exp(-2.4 * dt);
    const jolt = A.shake + A.charge * A.charge * 9; A.dx = (random() - .5) * 2 * jolt * still; A.dy = (random() - .5) * 2 * jolt * still;
    Scene.jolt(A.dx, A.dy);

    // ---- The duck ----
    const bob = sin(time * 1.5) * .028 * still, tremble = A.charge * .05 * (random() - .5) * still, flat = S.flat.v;
    const D = all(move(tremble, 1.02 + bob + S.hop.v, -.06), rotY(S.turn.v + tremble), rotZ(S.lean.v + sin(time * 1.1) * .022 * still), rotX(-.03 + sin(time * 1.5 + 1) * .015 * still), grow(.94 * (1 + flat * .5), .94 * (1 - flat), .94 * (1 + flat * .5)));
    const rubber = [.24, 0, 1, .5], brass = [.2, 1, 1, .1], up = 1 - S.goggles.v, brow = all(D, move(0, 1.16, .5), rotX(-.74 * up + .02));
    const spy = ward ? 1 : Hero.watch(time, calm.matches), RED = [1, .012, .025], lensAt = all(D, move(.290, 1.262, 1.166), rotY(.25), grow(.060, .066, .022)), eye = (x) => all(D, move(x, 1.27, 1.085), rotY(x * .9), rotX(-.1), grow(.150, .195, .095));
    const spot = (x) => all(D, move(x - .045, 1.345, 1.182), grow(.048, .058, .022));
    const quack = S.beak.v, swing = sin(time * .9) * .035 * still + A.shake * .012 * sin(time * 30), H0 = all(move(0, 12, 0), rotZ(swing * .5), move(0, -8.42, 0));
    const at = (m) => [m[12], m[13], m[14]], bulbAt = at(H0), glow = min(1.6, A.bulb + A.flash * .8);
    const feet = [[-.95, .47], [.95, .47], [-.95, -.47], [.95, -.47]];
    const bodies = [
      { mesh: 'tub', M: grow(1), base: C.white, mat: [.12, 0, 1.15, .12] }, ...feet.map(([x, z]) => ({ mesh: 'foot', M: all(move(x, -.42, z), rotY(x > 0 ? .5 : -.5), grow(1.05)), base: C.brass, mat: brass })),
      { mesh: 'burner', M: move(0, -.40, .1), base: C.brass, mat: brass }, { mesh: 'pipes', M: grow(1), base: C.brass, mat: [.3, 1, .9, .1] },
      { mesh: 'duck', M: D, base: C.duck, mat: rubber }, { mesh: 'beak', M: all(D, move(0, 1.0, 1.0), rotX(-quack * .35), grow(1 + quack * .1, 1 + quack * .75, 1 + quack * .08), move(0, -1.0, -1.0)), base: C.beak, mat: rubber }, { mesh: 'plug', M: D, base: C.plug, mat: [.3, 1, .9, .1] }, { mesh: 'cable', M: move(0, 0, 0), base: C.cord, mat: [.6, 0, .4, .2] },
      ...[-.515, .515].map((x) => ({ mesh: 'eye', M: all(D, move(x, 1.03, 1.0), rotY(x * 1.2), grow(.095, .055, .035)), base: C.blush, mat: [.7, 0, .3, .5] })), ...[0, 1, 2, 3].map((i) => { const k = (time * .22 * still + i / 4) % 1; return { mesh: 'eye', M: all(move(...GL3.along(k)), grow(.085)), base: BLACK, own: RED.map((v) => v * (.3 + spy * 1.4) * sin(k * PI)), mat: [.5, 0, 0, 1] }; }),
      { mesh: 'eye', M: eye(-.285), base: C.black, mat: [.06, 0, 1.3, 0] }, { mesh: 'eye', M: eye(.285), base: C.black, mat: [.06, 0, 1.3, 0] }, { mesh: 'eye', M: lensAt, base: BLACK, own: RED.map((v) => v * (.25 + spy * 2.6)), mat: [.3, 0, 1, 0] }, ...[-.285, .285].map((x) => ({ mesh: 'eye', M: spot(x), base: [1, 1, 1], own: [.7, .7, .7], mat: [.5, 0, 0, 1] })),
      { mesh: 'strap', M: all(brow, move(0, .12, 0)), base: C.strap, mat: [.7, 0, .4, .2] }, { mesh: 'goggles', M: all(brow, move(0, .12, .66), rotX(-.06)), base: C.brass, mat: brass },
      { mesh: 'foam', M: all(move(0, 1.10 + bob * .4, 0), grow(.985, .9, .985)), base: C.foam, mat: [.7, 0, .3, .5] }, { mesh: 'cap', M: H0, base: C.brass, mat: brass }, { mesh: 'cord', M: H0, base: C.cord, mat: [.7, 0, .3, .1] }, { mesh: 'wire', M: H0, base: C.wire, own: [3 * glow, 1.7 * glow, .5 * glow], mat: [.5, 0, 0, 0] },
    ];
    const clear = [{ mesh: 'water', M: move(0, 1.0 + bob * .3, 0), base: C.water, mat: [.08, 0, 1.2, .2], kind: 1, alpha: .94 }, { mesh: 'glass', M: all(brow, move(0, .12, .68), rotX(-.06)), base: C.glass, mat: [.05, 0, 1.4, .1], kind: 3, alpha: .16 }, { mesh: 'bulb', M: H0, base: [1, .7, .25], own: [.95 * glow, .48 * glow, .08 * glow], mat: [.05, 0, 1.3, .1], kind: 3, alpha: .16 + .34 * min(1, glow) }];

    if (worn) {
      const swap = (name, next) => { const b = bodies.find((x) => x.mesh === name); if (b) Object.assign(b, next); }, out = (name) => { const list = name === 'glass' ? clear : bodies, i = list.findIndex((x) => x.mesh === name); if (i >= 0) list.splice(i, 1); }, { beak, foam } = worn;
      if (beak.id !== 'orange') swap('beak', { base: lin(beak.c), mat: beak.metal ? [.2, 1, 1, .1] : rubber, own: beak.glow ? lin(beak.c, .7) : beak.metal && beak.id === 'golden' ? lin('#5a3403', .5) : BLACK });
      if (foam.id !== 'white') { out('foam'); if (!ward) dress(move(0, 1.10 + bob * .4, 0), (d) => Hero.foam(d, foam), bodies, clear); }
      if (worn.goggles.id !== 'workshop') { out('goggles'); out('glass'); dress(brow, (d) => Hero.goggles(d, worn.goggles), bodies, clear); }
      if (worn.hat.id !== 'none') dress(D, (d) => Hero.hat(d, worn.hat), bodies, clear);
    }
    // In the Consumer ward the foam is gone
    if (ward) { const i = bodies.findIndex((x) => x.mesh === 'foam'); if (i >= 0) bodies.splice(i, 1); }

    // ---- Steam, fire and light ----
    const steam = still * (.5 + hot * 5 + (A.boil ? 5 : 0) + A.charge * 24) * dt; if (random() < steam) { const p = project([(random() - .5) * 2.8, 1.3, .5 * random()]); add({ kind: 3, x: p.x, y: p.y, vx: (random() - .5) * 20, vy: -34 - random() * 40, w: unit * .16, grow: unit * .2, life: 2 + random(), color: [.72, .9, .9, .13 + hot * .07], a: random() * 9 }); }
    if (A.charge && random() < dt * 40) { const p = project([(random() - .5) * 3, 1.2 + random() * 1.4, .8]); sparks(p.x, p.y, 3, .5, random() < .5 ? [.4, .9, 1, 1] : [1, .8, .3, 1]); }
    const hang = project(bulbAt), front = [], behind = [{ kind: 0, x: hang.x, y: hang.y, w: unit * (1.5 + A.bulb * .9), color: [1, .62, .16, .16 + .30 * min(1.5, glow)] }];
    for (const x of [-.9, -.45, 0, .45, .9]) { const p = project([x, -.26, .1]), h = unit * (.10 + .30 * A.fire) * (1 + .10 * sin(time * 13 + x * 9)); front.push({ kind: 6, x: p.x + A.dx, y: p.y - h * .82, w: unit * .19, h, color: [1, 1, 1, min(1, .45 + A.fire)], a: x + 2 }); }
    front.push({ kind: 0, x: hang.x + A.dx, y: hang.y + A.dy, w: unit * (.62 + A.bulb * .35), color: [1, .66, .20, .30 + .42 * min(1.6, glow)] });
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.age += dt; if (p.age >= p.life) { parts.splice(i, 1); continue; }
      const drag = exp(-p.drag * dt); p.vx *= drag; p.vy = (p.vy + p.g * dt) * drag; p.x += p.vx * dt; p.y += p.vy * dt; if (p.grow) p.w += p.grow * dt; const k = p.age / p.life, fade = p.kind === 3 ? min(1, k * 6) * (1 - k) : 1 - k * k;
      front.push({ ...p, h: p.h, turn: p.along ? Math.atan2(p.vy, p.vx) : 0, color: [p.color[0], p.color[1], p.color[2], p.color[3] * fade] });
    }
    const steamy = front.filter((p) => p.kind === 3), rest = front.filter((p) => p.kind !== 3);
    gl.draw({ time, VP: lens(), eye: EYE, unit, foot: [shiftX + A.dx, project([0, -.5, .2]).y + A.dy], hang: [hang.x, hang.y], bulbAt, bulb: A.bulb, fire: A.fire, flash: A.flash, bodies, clear, behind, front: [...steamy, ...rest.filter((p) => p.kind === 6), ...Bubbles.spots(), ...rest.filter((p) => p.kind !== 6)] });
  }

  // ---- What happens ----
  function start(canvas) {
    gl = GL3.open(canvas); if (!gl) return false;
    requestAnimationFrame((t) => { before = t; draw(t); });
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && W) { S.turn.to = -.34 + (e.clientX / W - .5) * .7; } }, { passive: true });
    return true;
  }
  const mouth = () => { const p = project([0, 1.02, .9]); return { x: p.x + unit * .1, y: p.y }; };
  const land = () => project([.9 * (random() < .5 ? -1 : 1), 1.15, .8]);
  /** Runs [f] with 0 to 1 over some seconds. */
  const over = (sec, f, done) => { let n = 0; hooks.push((dt) => { n = min(1, n + dt / sec); f(n); if (n >= 1) { if (done) done(); return true; } }); wake(sec + .3); };

  root.Scene = {
    start, layout, project, sparks, drops, puff, ring, shake, flash, eases: true, hot: false, jolt() {}, wake,
    get time() { return time; },
    /** What the duck wears, by slot, and whether it sits in the cold grey bath of the Consumer ward. */
    wear(look, cold) { worn = look; if (cold !== ward) { ward = cold; document.body.classList.toggle('ward', cold); } wake(); },
    mood(heat, boil) { A.heat = heat; A.boil = boil; },
    quack() { S.beak.v = 1; S.beak.s = 6; S.flat.s += 2.2; wake(); },
    pop(x, y, r, sort) { ring(x, y, r * 1.3, sort ? [1, .8, .3, .7] : [.7, 1, 1, .7], .3); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI + random() * .3, v = 90 + random() * 150; add({ kind: 5, x: x + cos(a) * r * .8, y: y + sin(a) * r * .8, vx: cos(a) * v, vy: sin(a) * v, g: 500, w: 1.5 + random() * 3, life: .3 + random() * .35, color: sort ? [1, .85, .4, .9] : [.8, 1, 1, .9] }); } wake(); },
    /** A note comes up out of the water. */
    jot(k = 1) { const p = land(); drops(p.x, p.y, 8 + k * 4); S.flat.s += 1.6 + k * .4; S.lean.s += (random() - .5) * 2; A.glow = min(1.4, .35 * k); return p; },
    plop() { const p = project([1.18, 1.1, .8]); drops(p.x, p.y, 14); S.flat.s += 2.4; S.lean.s -= 1.4; S.goggles.to = 1; },
    unplop() { S.goggles.to = 0; },
    genius(k) { const p = project([0, 3.6, 0]); A.glow = 1.6; flash(k > 5 ? 1.3 : .5); ring(p.x, p.y, unit * (k > 5 ? 4 : 2)); sparks(p.x, p.y, k > 5 ? 60 : 22, k > 5 ? 1.2 : .7); shake(k > 5 ? 14 : 5); S.hop.s += k > 5 ? 5 : 2; S.beak.v = 1; },
    /** Two bubbles go down, the bath shakes, and it blows up. */
    fuse(a, b, boom, done) {
      const mid = project([0, 1.1, .9]), from = [a, b].map((x) => ({ x: x.x, y: x.y })), quick = calm.matches; S.goggles.to = 1; Scene.hot = true;
      const go = [a, b]; for (const x of go) { x.loaded = false; x.held = false; }
      over(quick ? .2 : .42, (n) => go.forEach((x, i) => { const side = (i ? 1 : -1) * unit * .35; x.x = from[i].x + (mid.x + side - from[i].x) * n; x.y = from[i].y + (mid.y - from[i].y) * n - sin(n * PI) * unit * .7; x.size = 1 - n * .7; x.vx = x.vy = 0; }), () => {
        for (const x of go) x.sunk = true; drops(mid.x, mid.y, 26); S.flat.s += 4; Scene.charging();
        over(quick ? .3 : 1.25, (n) => { A.charge = quick ? 0 : n; }, () => {
          A.charge = 0; flash(1.6); shake(26); A.glow = 1.6; ring(mid.x, mid.y - unit * .6, unit * 4.4, [1, .85, .45, .9], .6); ring(mid.x, mid.y - unit * .6, unit * 2.8, [.6, .95, 1, .7], .45); sparks(mid.x, mid.y - unit * .5, 70, 1.25); drops(mid.x, mid.y, 46, 1.6); puff(mid.x, mid.y - unit * .5, 14, 1.5, [.55, .66, .66, .42]);
          S.hop.s += 7; S.lean.s += (random() - .5) * 9; S.flat.s -= 5; S.beak.v = 1; boom();
          for (const x of go) { x.sunk = false; x.size = .1; x.x = mid.x; x.y = mid.y; } const kick = Math.min(520, innerWidth * .75); go[0].vx = -kick; go[1].vx = kick; for (const x of go) x.vy = -640;
          over(quick ? .1 : .75, () => {}, () => { S.goggles.to = 0; Scene.hot = false; done(); });
        });
      });
    },
    charging() {},
    /** The plug is pulled. */
    drain() { const p = project([0, 1.05, .9]); for (let i = 0; i < 26; i++) { const a = i / 26 * 4 * PI, r = unit * (1 - i / 26) * .9; add({ kind: 5, x: p.x + cos(a) * r, y: p.y + sin(a) * r * .3, vx: -sin(a) * 120, vy: cos(a) * 40, w: 3 + random() * 3, life: .4 + i * .02, color: [.6, .95, .95, .9] }); } S.flat.s += 3; S.lean.s += 2; wake(); },
    mouth,
  };
})(globalThis);
