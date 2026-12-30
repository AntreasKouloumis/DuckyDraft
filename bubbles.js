// The notes as soap bubbles: they drift, push each other away, and can be thrown into the bath or onto each other.
(function (root) {
  const list = [], on = { open() {}, load() {}, fuse() {}, grab() {} };
  let box, area = { left: 0, right: 0, top: 0, bottom: 0 }, posts = [], tub = null, held = null, still = false;
  const pen = document.createElement('canvas').getContext('2d'), SORT = (x) => (!Logic.isMix(x) ? 0 : x.patent ? 2 : 1);
  const alive = () => list.filter((b) => !b.dying);
  const find = (id) => list.find((b) => b.id === id && !b.dying);

  function fit(b) {
    const text = b.text, small = Math.min(1, innerWidth / 390, (area.bottom - area.top) / 380 || 1), r = (text.length <= 12 ? 45 : text.length <= 32 ? 52 : 60) * Math.max(.8, small) * (innerWidth > 900 ? 1.12 : 1);
    // The longest word sets the size of the letters, so that no word breaks
    pen.font = `700 10px ${getComputedStyle(b.el).fontFamily}`; const word = Math.max(...text.split(/\s+/).map((w) => pen.measureText(w.slice(0, 16)).width)) / 10, size = Math.max(10.5, Math.min(17, r * 1.6 / word));
    b.r = r; b.el.style.cssText = `width:${r * 2}px;height:${r * 2}px;font-size:${size.toFixed(1)}px;--edge:${(r * .17).toFixed(1)}px`;
    // Long notes get smaller letters until the corners stay inside the bubble
    const span = b.el.firstChild; for (let s = size - 1; s > 10.5 && span.offsetHeight > r * 1.22; s--) b.el.style.fontSize = `${s.toFixed(1)}px`;
  }
  /** Shows these notes. New ones rise from [from], and what is no longer there pops. */
  function show(items, lost, from) {
    for (const b of alive()) if (!items.some((x) => x.id === b.id)) pop(b);
    for (const x of items) {
      let b = find(x.id); const text = Logic.titleOf(x), label = Logic.isMix(x) ? `${text}, ${x.patent ? 'patented' : 'patent pending'}` : text;
      if (!b) {
        const el = document.createElement('button'); el.type = 'button'; el.append(document.createElement('span'));
        const spot = from || { x: area.left + Math.random() * (area.right - area.left), y: area.top + Math.random() * (area.bottom - area.top) };
        b = { id: x.id, el, x: spot.x, y: spot.y, vx: (Math.random() - .5) * 260, vy: from ? -260 - Math.random() * 160 : 0, size: from ? .05 : .6, phase: Math.random() * 9, hot: 0, text: '' };
        list.push(b); box.append(el); wire(b);
      }
      b.sort = lost && lost.id === x.id ? 3 : SORT(x);
      if (b.text !== text) { b.text = text; b.el.firstChild.textContent = text; fit(b); }
      b.el.className = `bubble s${b.sort}`; b.el.setAttribute('aria-label', label);
    }
  }
  function pop(b) { b.dying = true; b.el.remove(); list.splice(list.indexOf(b), 1); Scene.pop(b.x, b.y, b.r, b.sort); }
  function layout(a, p, t) { area = a; posts = p; tub = t; for (const b of list) fit(b); }
  /** How many fit without a crowd. */
  function room() {
    const taken = posts.reduce((n, p) => n + Math.PI * p.r * p.r, 0), free = Math.max(0, (area.right - area.left) * (area.bottom - area.top) - taken);
    return Math.max(3, Math.min(18, Math.floor(free * .56 / 9000)));
  }

  function wire(b) {
    let start = null, trail = [];
    const el = b.el;
    el.addEventListener('pointerdown', (e) => { if (e.button || b.sunk) return; start = { x: e.clientX, y: e.clientY, dx: b.x - e.clientX, dy: b.y - e.clientY }; trail = []; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (!start) return;
      if (!b.held && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) { b.held = true; b.loaded = false; held = b; el.classList.add('held'); on.grab(b.id); }
      if (!b.held) return;
      b.gx = e.clientX + start.dx; b.gy = e.clientY + start.dy; trail.push({ x: b.gx, y: b.gy, t: e.timeStamp }); if (trail.length > 6) trail.shift();
      b.over = aim(b, b.gx, b.gy);
    });
    const end = (e, off) => {
      if (!start) return; const was = b.held; start = null; b.held = false; held = null; el.classList.remove('held');
      if (!was) return;
      b.moved = true; setTimeout(() => { b.moved = false; }, 0);
      const a = trail[0], z = trail.at(-1), dt = a && z ? Math.max(16, z.t - a.t) / 1000 : 1; b.vx = a ? (z.x - a.x) / dt * .7 : 0; b.vy = a ? (z.y - a.y) / dt * .7 : 0;
      // A throw lands a little further than the finger
      const hit = off ? null : aim(b, b.gx, b.gy) || aim(b, b.gx + b.vx * .16, b.gy + b.vy * .16); b.over = null;
      if (hit === 'tub') on.load(b.id); else if (hit) on.fuse(b.id, hit.id);
    };
    el.addEventListener('pointerup', (e) => end(e)); el.addEventListener('pointercancel', (e) => end(e, true));
    el.addEventListener('click', () => { if (!b.moved && !b.sunk) on.open(b.id); });
  }
  /** What lies under a carried bubble: another one, or the tub. */
  function aim(b, x, y) {
    let best = null, near = 1e9;
    for (const o of list) { if (o === b || o.sunk) continue; const d = Math.hypot(o.x - x, o.y - y); if (d < (o.r + b.r) * .72 && d < near) { near = d; best = o; } }
    if (best) return best;
    return tub && x > tub.left && x < tub.right && y > tub.top && y < tub.bottom ? 'tub' : null;
  }

  function step(dt, time) {
    const midX = (area.left + area.right) / 2, midY = area.top + (area.bottom - area.top) * .45, k = Math.min(dt, .04);
    for (const b of list) {
      const target = b.held && b.over ? 1.12 : b.loaded ? .72 : 1; b.size += (target - b.size) * (1 - Math.exp(-7 * k));
      const warm = held && held !== b && held.over === b ? 1 : b.held ? .35 : 0; b.hot += (warm - b.hot) * (1 - Math.exp(-14 * k));
      if (b.sunk) continue;
      if (b.held) { b.x += (b.gx - b.x) * (1 - Math.exp(-28 * k)); b.y += (b.gy - b.y) * (1 - Math.exp(-28 * k)); continue; }
      if (b.loaded && tub) { b.x += (tub.seat.x - b.x) * (1 - Math.exp(-9 * k)); b.y += (tub.seat.y + Math.sin(time * 2.2) * 3 - b.y) * (1 - Math.exp(-9 * k)); b.vx = b.vy = 0; continue; }
      let fx = (midX - b.x) * .35, fy = (midY - b.y) * .55;
      if (!still) { fx += Math.sin(time * .5 + b.phase * 3) * 13; fy += Math.cos(time * .63 + b.phase * 5) * 13; }
      const r = b.r * b.size;
      for (const o of list) { if (o === b || o.held || o.sunk || o.loaded) continue; const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1, gap = r + o.r * o.size + 5 - d; if (gap > 0) { fx += dx / d * gap * 34; fy += dy / d * gap * 34; } }
      for (const p of posts) { const dx = b.x - p.x || .1, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, gap = r + p.r - d; if (gap > 0) { fx += dx / d * gap * 30; fy += dy / d * gap * 22; } }
      if (b.x - r < area.left) fx += (area.left + r - b.x) * 90; if (b.x + r > area.right) fx -= (b.x + r - area.right) * 90;
      if (b.y - r < area.top) fy += (area.top + r - b.y) * 90; if (b.y + r > area.bottom) fy -= (b.y + r - area.bottom) * 60;
      const drag = Math.exp(-2.6 * k); b.vx = (b.vx + fx * k) * drag; b.vy = (b.vy + fy * k) * drag; const v = Math.hypot(b.vx, b.vy); if (v > 1400) { b.vx *= 1400 / v; b.vy *= 1400 / v; }
      b.x += b.vx * k; b.y += b.vy * k;
    }
    for (const b of list) { b.el.style.transform = `translate(${(b.x - b.r).toFixed(1)}px,${(b.y - b.r).toFixed(1)}px) scale(${b.size.toFixed(3)})`; b.el.style.opacity = b.sunk ? 0 : Math.min(1, b.size * 1.4 - .3).toFixed(2); }
  }
  /** Runs the drift ahead, so the page opens with every bubble in its place. */
  const settle = () => { for (let i = 0; i < 400; i++) step(.03, i * .03); };
  const spots = () => list.filter((b) => !b.sunk).sort((a, b) => (a.held ? 1 : 0) - (b.held ? 1 : 0)).map((b) => ({ kind: 1, x: b.x, y: b.y, w: b.r * b.size, color: [1, 1, 1, 1], a: b.sort, b: b.hot, c: b.phase }));

  root.Bubbles = {
    start(el, calm) { box = el; still = calm.matches; calm.addEventListener('change', () => { still = calm.matches; }); }, on, show, layout, room, step, settle, spots, find,
    get busy() { return !!held || list.some((b) => b.size < .9 && !b.loaded && !b.sunk || Math.hypot(b.vx, b.vy) > 60); },
    clear() { for (const b of [...list]) { b.el.remove(); list.splice(list.indexOf(b), 1); } },
  };
})(globalThis);
