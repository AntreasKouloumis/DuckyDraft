// The rubber duck in its bathtub, with a camera in one eye and a cable in its back, and everything it can wear. No page here, so Node can test it.
// The things are drawn twice: here in the wardrobe, and by scene.js in the big bath. Both use the same places, where the duck's head is a ball around (0, 1.16, .5).
(function (root) {
  const L = root.Logic;
  // A thing without a price is won with a streak or an achievement.
  const items = [
    { id: 'none', slot: 'hat', name: 'Bare Genius' },
    { id: 'egg', slot: 'hat', name: 'Eggshell', badge: 'first' },
    { id: 'shower', slot: 'hat', name: 'Shower Cap', streak: 10, tier: 'rare' },
    { id: 'propeller', slot: 'hat', name: 'Propeller Cap', price: 8000 },
    { id: 'thinking', slot: 'hat', name: 'Thinking Cap', price: 25000, tier: 'rare' },
    { id: 'cage', slot: 'hat', name: 'Faraday Cage', badge: 'thirty', tier: 'epic' },
    { id: 'tower', slot: 'hat', name: 'Radio Tower', price: 80000, tier: 'epic' },
    { id: 'crown', slot: 'hat', name: 'Lightning Crown', streak: 1000, tier: 'epic' },
    { id: 'workshop', slot: 'goggles', name: 'Workshop Goggles' },
    { id: 'night', slot: 'goggles', name: 'Night Vision', price: 8000 },
    { id: 'glitch', slot: 'goggles', name: 'Glitch Glasses', badge: 'glitch', tier: 'rare' },
    { id: 'swirl', slot: 'goggles', name: 'Hypno Specs', price: 25000, tier: 'rare' },
    { id: 'laser', slot: 'goggles', name: 'Laser Visor', price: 80000, tier: 'epic' },
    { id: 'plasma', slot: 'goggles', name: 'Plasma Goggles', streak: 365, tier: 'epic' },
    { id: 'orange', slot: 'beak', name: 'Classic Orange', c: '#ff7a14' },
    { id: 'gum', slot: 'beak', name: 'Bubblegum Beak', price: 8000, c: '#ff5fb0' },
    { id: 'steel', slot: 'beak', name: 'Stainless Beak', price: 25000, tier: 'rare', c: '#cfd8e0', metal: true },
    { id: 'golden', slot: 'beak', name: 'Golden Beak', streak: 100, tier: 'epic', c: '#ffd35a', metal: true },
    { id: 'neon', slot: 'beak', name: 'Neon Beak', price: 80000, tier: 'epic', c: '#38ffe0', glow: true },
    { id: 'white', slot: 'foam', name: 'Bath Foam', c: ['#ffffff'] },
    { id: 'berry', slot: 'foam', name: 'Strawberry Foam', price: 8000, c: ['#ff9cc4', '#ffc4dc'] },
    { id: 'toxic', slot: 'foam', name: 'Reactor Foam', price: 25000, tier: 'rare', c: ['#a8ff3a', '#6fe01a'], glow: true },
    { id: 'rainbow', slot: 'foam', name: 'Rainbow Stream', badge: 'stream', tier: 'epic', c: ['#ff5a5a', '#ffa53a', '#ffe14a', '#5ade6a', '#4aa8ff', '#b06aff'] },
    { id: 'gold', slot: 'foam', name: 'Gold Foam', price: 80000, tier: 'epic', c: ['#ffc23d', '#ffdf7a'], metal: true },
  ];
  const cache = new WeakMap(), feats = (s, c) => { if (!cache.has(c)) cache.set(c, L.feats(s)); return cache.get(c); };
  const badges = [
    { id: 'first', name: 'Free Range', how: 'Write your first idea.', pay: 500, test: (s, c) => feats(s, c).first },
    { id: 'glitch', name: 'Glitch', how: 'Patent an invention made of two unrelated ideas from different days.', pay: 4000, test: (s, c) => feats(s, c).glitch },
    { id: 'stream', name: 'Stream of Consciousness', how: 'Write 25 ideas in one day.', pay: 10000, test: (s, c) => feats(s, c).stream },
    { id: 'thirty', name: 'Unharvestable', how: 'Have an idea on 30 days.', pay: 30000, test: (s, c) => feats(s, c).thirty },
  ];

  // ---- What it wears, in the frame of its head ----
  function hat(D, { id }) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, spin = D.calm ? 20 : D.t * 500;
    if (id === 'none') return;
    D.group(all(move(0, 1.79, .34), rotX(-13)), () => {
      if (id === 'egg') { D.turn([0, -.12, 0], [[.52, .02], [.5, .18], [.4, .36], [.2, .5], [0, .54]], M.dots('#fff6e4', '#f0dcb8'), grow(1), true); for (let i = 0; i < 9; i++) D.cone([Math.cos(i * .7) * .5, -.08, Math.sin(i * .7) * .5], .13, .18, M.matt('#fff6e4'), rotX(180)); }
      if (id === 'shower') { D.ball([0, .08, 0], [.68, .42, .66], M.dots('#8ad8f2', '#ffffff')); for (let i = 0; i < 18; i++) D.ball([Math.cos(i * .35) * .62, -.1 + Math.sin(i * 2.1) * .015, Math.sin(i * .35) * .6], .1, M.shiny('#4fb4dc')); }
      if (id === 'propeller') { D.ball([0, .02, 0], [.5, .33, .5], M.stripes('#e8392f', '#ffd21f', .3)); D.box([0, -.07, .5], [.5, .05, .34], M.shiny('#2a62d8'), grow(1), .05, .02); D.rod([[0, .3, 0], [0, .5, 0]], .035, M.metal()); D.group(all(move(0, .5, 0), rotY(spin)), () => D.pair((s) => D.ball([s * .26, 0, 0], [.27, .02, .09], M.shiny(s > 0 ? '#2a62d8' : '#e8392f')))); }
      if (id === 'thinking') { D.ball([0, 0, 0], [.52, .3, .52], M.metal('#aab6c0')); for (let i = 0; i < 6; i++) { const a = i * 1.047, on = D.calm || Math.sin(D.t * 5 + i * 1.7) > -.2, p = [Math.cos(a) * .36, .26, Math.sin(a) * .36]; D.rod([[Math.cos(a) * .3, .14, Math.sin(a) * .3], p], .04, M.metal('#d8a040')); D.ball([p[0] * 1.08, p[1] + .1, p[2] * 1.08], .095, M.light('#ffd35a', on ? 2 : .35)); } D.rod([[0, .26, 0], [0, .42, 0]], .05, M.metal('#d8a040')); D.ball([0, .55, 0], .15, M.light('#fff0a0', 2)); }
      if (id === 'cage') { const m = M.gold(); for (let i = 0; i < 5; i++) D.group(rotY(i * 36), () => D.rod(Array.from({ length: 13 }, (_, k) => { const a = k / 12 * Math.PI; return [Math.cos(a) * .82, -.52 + Math.sin(a) * 1.02, 0]; }), .022, m, false)); D.ring([0, -.5, 0], .82, .035, m); D.ring([0, -.1, 0], .75, .022, m); D.ball([0, .53, 0], .06, M.light('#7ffff2', 2)); }
      if (id === 'tower') { const m = M.shiny('#e2332a'), w = M.shiny('#ffffff'); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) D.rod([[x * .24, -.12, z * .24], [x * .03, .92, z * .03]], .028, m); for (let i = 0; i < 4; i++) { const r = .22 - i * .048, y = .04 + i * .2; D.rod([[-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r], [-r, y, r]], .02, i % 2 ? m : w, false); } D.ball([0, .98, 0], .055, M.light('#ff4a3a', D.calm || Math.sin(D.t * 5) > 0 ? 2.4 : .4)); for (let i = 0; i < 3; i++) { const k = D.calm ? (i + 1) / 3 : (D.t * .6 + i / 3) % 1; D.ring([0, .98, 0], .12 + k * .42, .012, M.light('#ffd35a', 1.6 * (1 - k * .8)), rotX(90)); } }
      if (id === 'crown') { D.turn([0, -.02, 0], [[.5, -.1], [.54, -.1], [.54, .1], [.5, .1]], M.gold(), grow(1), true); for (let i = 0; i < 7; i++) { const a = i * .8976, j = D.calm ? 0 : Math.sin(D.t * 23 + i * 5) * .035, at = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]; const p = (r, y, t) => [Math.cos(a + t) * r, y, Math.sin(a + t) * r]; D.rod([p(.52, .08, 0), p(.56, .26 + j, .13), p(.53, .3, -.05), p(.6, .56 + (i % 2) * .12 + j, .04)], .035, M.light('#ffe04a', 2), false); D.ball(at(.53, 0), .05, M.light('#7ffff2', 1.6)); } D.group(rotY(D.calm ? 0 : D.t * 90), () => D.ring([0, .42, 0], .46, .012, M.light('#bff9ff', 2), rotX(8))); }
    });
  }
  /** Lenses and frames, where (0, .12, .66) is the middle between the eyes. The strap and the default pair are clay, see the two scenes. */
  function goggles(D, { id }) {
    const { M, all, move, rotX, rotZ, grow } = D;
    D.group(all(move(0, .12, .66), rotX(-4)), () => {
      const round = (s, r, frame, lens) => { D.ring([s * .31, 0, 0], r, .055, frame, rotX(90)); D.ball([s * .31, 0, 0], [r, r, .05], lens); };
      if (id === 'night') { D.pair((s) => { D.turn([s * .3, 0, -.02], [[.23, 0], [.23, .3], [.19, .34], [.16, .3], [0, .29]], M.matt('#2b3a2a'), rotX(90), true); D.ball([s * .3, 0, .3], [.155, .155, .05], M.light('#4dff5a', 1.7)); }); D.box([0, .02, .06], [.34, .16, .16], M.matt('#2b3a2a')); }
      if (id === 'glitch') { D.box([0, .02, .02], [1.16, .46, .06], M.matt('#f4f6f8'), grow(1), .1, .02); D.pair((s) => D.box([s * .29, 0, .05], [.44, .32, .03], M.light(s < 0 ? '#ff2a3a' : '#22d8ff', 1.2), grow(1), .05, .01)); for (let i = 0; i < 3; i++) D.box([(D.calm ? .1 : Math.sin(D.t * 13 + i * 4) * .16) + (i - 1) * .3, -.16 + i * .16, .085], [.3, .035, .02], M.light(['#22d8ff', '#ffffff', '#ff2a3a'][i], 1.6)); }
      if (id === 'swirl') D.pair((s) => { round(s, .26, M.shiny('#17131f'), M.matt('#ffffff')); D.group(all(move(s * .31, 0, .055), rotZ((D.calm ? 0 : D.t * -200) * s)), () => D.rod(Array.from({ length: 22 }, (_, i) => [Math.cos(i * .62 * s) * .01 * i, Math.sin(i * .62 * s) * .01 * i, 0]), .017, M.matt('#17131f'), false)); });
      if (id === 'laser') { const x = D.calm ? 0 : Math.sin(D.t * 2.4) * .36; D.box([0, 0, .0], [1.24, .32, .16], M.metal('#d6dde6'), grow(1), .14, .05); D.box([0, 0, .08], [1.08, .13, .04], M.matt('#22060a'), grow(1), .06, .01); D.ball([x, 0, .1], [.15, .055, .03], M.light('#ff2236', 2.6)); }
      if (id === 'plasma') D.pair((s) => { round(s, .26, M.gold(), M.light('#7a2aff', .7)); for (let i = 0; i < 4; i++) { const a = i * 1.57 + (D.calm ? 0 : D.t * 2.2 * s), j = D.calm ? 0 : Math.sin(D.t * 27 + i * 3) * .5; D.rod([[s * .31, 0, .06], [s * .31 + Math.cos(a + j) * .12, Math.sin(a + j) * .12, .075], [s * .31 + Math.cos(a) * .23, Math.sin(a) * .23, .05]], .014, M.light('#ff9cff', 2.2), false); } D.ball([s * .31, 0, .06], .05, M.light('#ffffff', 2)); });
    });
  }
  /** The colour of a beak or of foam as a material of Doll. */
  const paint = (D, it, c) => (it.metal ? (c === '#cfd8e0' ? D.M.metal(c) : D.M.gold(c)) : it.glow ? D.M.lit(c, .75) : D.M.shiny(c));
  /** Foam in several colours lies around the edge in heaps. Even gold foam is dull, because metal would mirror the green tiles. */
  function foam(D, it) { for (let i = 0; i < 44; i++) { const w = i * 2.399, r = .16 + .1 * ((i * 7) % 5) / 4, top = i % 3 === 0; D.ball([Math.cos(w) * (top ? 1.38 : 1.5), top ? .17 : .05, Math.sin(w) * (top ? .72 : .8)], [r, r * .85, r], it.glow ? paint(D, it, it.c[Math.floor(((w / 6.283) % 1) * it.c.length)]) : D.M.cloth(it.c[Math.floor(((w / 6.283) % 1) * it.c.length)])); } }

  // The clay of the big bath, turned into the points Doll reads. Made once. Its light becomes the depth of a fold.
  const clay = (name) => () => { const s = root.GL3.shape(name), n = s.v.length / 7, v = new Float32Array(n * 8); for (let i = 0; i < n; i++) { v.set(s.v.subarray(i * 7, i * 7 + 6), i * 8); v[i * 8 + 6] = (1 - s.v[i * 7 + 6]) * .9; } return { v, i: s.i }; };
  /** How bright the camera behind one of its eyes glows. It wakes up for a moment and then the duck is only a duck again. */
  const watch = (t, calm) => { const k = calm ? .5 : t % 7 / 1.6; return calm ? .8 : k < 1 ? Math.sin(k * Math.PI) ** .5 : .12; };
  function figure(D, look, { win = 0, sad = 0, state, still, solo }) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, ward = !still && state?.items && L.farm(state, (root.Hero.now || Date.now)()).ward, sway = Math.sin(D.t * 1.5), put = (name, m, N = grow(1)) => D.shape('clay ' + name, clay(name), m, N), rubber = M.paint(ward ? '#b3aa84' : '#ffb800', ward ? '#8f8768' : '#ff7a14', 1), spy = ward ? 1 : watch(D.t, D.calm), ink = M.shiny('#0b0f14');
    D.group(all(move(0, -.62, 0), grow(.66)), () => {
      put('tub', M.shiny(ward ? '#9aa3a6' : '#e9eef0')); D.pair((s) => { put('foot', ward ? M.metal('#8a9296') : M.gold('#f0913a'), all(move(s * .95, -.42, .47), rotY(s * 29), grow(1.05))); });
      D.ball([0, 1.0, 0], [1.58, .03, .92], ward ? M.shiny('#6f7d82') : M.shiny('#4fb0b3'));
      if (look.foam.id !== 'white') D.group(move(0, 1.1 + sway * .01, 0), () => foam(D, look.foam)); else if (!ward) put('foam', M.cloth('#f4fbfc'), all(move(0, 1.1 + sway * .01, 0), grow(.985, .9, .985)));
      // The cable that leads from its back over the rim and into the dark
      put('cable', M.matt('#14181e')); for (let i = 0; i < 4; i++) { const k = D.calm ? i / 4 : (D.t * .22 + i / 4) % 1; D.ball(root.GL3.along(k), [.085, .085, .085], M.light('#ff2a3a', (.4 + spy * 1.6) * Math.sin(k * Math.PI))); }
      D.group(all(move(0, 1.02 + sway * .028 + win * Math.abs(Math.sin(D.t * 8)) * .22 - sad * .08, -.06), rotY(-14), rotZ(sway * 1.2 + win * Math.sin(D.t * 9) * 6), rotX(-2 + sad * 9), grow(1.04)), () => {
        put('duck', rubber); put('plug', M.metal('#8d98a4')); const talk = win > .1 ? Math.abs(Math.sin(D.t * 12)) : 0;
        put('beak', paint(D, look.beak, ward ? '#a08a78' : look.beak.c), all(move(0, 1, 1), rotX(-talk * 16), grow(1, 1 + talk * .6, 1), move(0, -1, -1)));
        // Two friendly eyes. One of them is a camera
        D.pair((s) => { D.ball([s * .285, 1.27, 1.085], [.150, sad > .4 || ward ? .085 : .195, .095], ink, rotY(s * 14)); D.ball([s * .285 - .045, 1.345, 1.182], [.048, .058, .022], M.light('#ffffff', ward ? .3 : 1.5)); D.ball([s * .285 + .05, 1.20, 1.178], [.022, .026, .014], M.light('#ffffff', ward ? .2 : .9)); D.ball([s * .515, 1.03, 1.0], [.095, .055, .035], M.paint(ward ? '#9a8a78' : '#ff8a2a', null, .2), rotY(s * 34)); if (sad > .4 || ward) D.rod([[s * .14, 1.49, 1.10], [s * .44, 1.40, 1.03]], .025, M.matt('#7a5a10')); });
        const squint = sad > .4 || ward ? .5 : 1; D.ball([.290, 1.262, 1.166], [.060 * (.4 + squint * .6), .066 * squint, .022], M.light('#ff1a2a', .25 + spy * 2.1), rotY(14)); D.ring([.290, 1.262, 1.170], .088, .010, M.light('#ff3a46', .1 + spy * 1.2), all(rotY(14), rotX(90)));
        hat(D, look.hat);
        D.group(all(move(0, 1.16, .5), rotX(-41)), () => { put('strap', M.matt('#6b3a1e'), move(0, .12, 0)); if (look.goggles.id === 'workshop') { put('goggles', M.gold('#f0913a'), all(move(0, .12, .66), rotX(-3))); D.pair((s) => D.ball([s * .31, .12, .68], [.23, .23, .06], M.glass('#bfe9ee', .2))); } else goggles(D, look.goggles); });
      });
    });
  }

  const nice = (n) => Math.round(n).toLocaleString('en-US');
  /** The currency for the top bar: a golden bulb that is lit. */
  function currency(D) {
    const { M, rotY } = D;
    D.turn([0, 0, 0], [[0, 1], [.38, .92], [.66, .6], [.68, .28], [.5, -.1], [.33, -.34], [.3, -.44, .5]], M.mint(.06, { sky: .05, lit: [.30, .25, .08] }));
    // The wire inside shows as a raised line, in front and behind
    for (const a of [0, 180]) D.group(rotY(a), () => D.rod([[-.12, -.3, .36], [-.2, .02, .58], [-.3, .3, .61], [-.17, .42, .66], [-.1, .2, .69], [0, .1, .70], [.1, .2, .69], [.17, .42, .66], [.3, .3, .61], [.2, .02, .58], [.12, -.3, .36]], .06, M.mint(-.30, { sky: .1 })));
    D.ring([0, -.42, 0], .34, .07, M.mint(.1)); for (const y of [-.57, -.71, -.85]) D.ring([0, y, 0], .26, .075, M.mint(-.06));
    D.turn([0, 0, 0], [[.27, -.42, .8], [.25, -.9, .6], [.14, -1], [0, -1.03]], M.mint(-.22), undefined, true);
  }
  root.Hero = {
    money: currency, shine: 1.7,
    name: 'The Rubber Duck', color: '#ffd21f', ink: '#2b1c00', night: '#052a30', low: '#1b6a72', coin: 'eurekas', goal: 'one new idea.', view: { at: [0, .16], zoom: .92 }, small: { zoom: 1.75, at: [0, .7] },
    slots: [{ id: 'hat', name: 'Hats', view: { at: [0, 1.0], zoom: 1.3 } }, { id: 'goggles', name: 'Goggles', view: { at: [0, .82], zoom: 1.9 } }, { id: 'beak', name: 'Beaks', view: { at: [-.12, .62], zoom: 2.3 } }, { id: 'foam', name: 'Bath foam', view: { at: [0, .22], zoom: 1.02, tilt: 24 } }],
    items, badges, hat, goggles, foam, watch, earned: (s) => L.watts(s), daily: (s) => L.daily(s), figure, freeze: { name: 'Power Nap', a: 'a', price: 4000, how: 'The machines run on your dreams.' },
    heat: { name: 'Power Grid', colors: ['#5a4a0c', '#947a10', '#d3ab14', '#ffe04a'], miss: '#041e22' },
    facts(s, now) { const f = L.farm(s, now), next = L.RANKS[f.base + 1]; return [['Your rank in the farm', f.ward ? 'Consumer ward' : L.RANKS[f.rank][0]], ...(f.lost && !f.ward ? [['One rank down', 'Back after 3 days with an idea']] : []), ['Harvested in total', `${nice(f.life)} eurekas`], ...(next ? [[`Next: ${next[0]}`, `at ${nice(next[1])}`]] : []), ['Patents', nice(L.patents(s).length)]]; },
    day(s, day, q) { const h = L.harvest(s, day); return h ? `${h.ideas} ${h.ideas === 1 ? 'idea' : 'ideas'}, ${nice(h.pay)} eurekas, ${nice(h.things)} ${h.thing} powered` : q.kind === 'open' ? 'no idea yet' : 'dark'; },
  };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Hero;
