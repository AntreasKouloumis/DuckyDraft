// The screen: jotting, the bath, the cards, the fire, the notebook and the settings.
(function () {
  const L = Logic, KEY = 'duckydraft', SOUND = 'duckydraft-sound';
  // The Android and the Windows app put this object in. In the Windows app the settings stand in a window of their own.
  const phone = window.DuckyDraftApp || null, onPc = !!phone && phone.kind() === 'pc';
  let away = null; const $ = (id) => document.getElementById(id) || (away && away.document.getElementById(id));
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)');
  let lab = false, offset = 0, luck = null, state, loaded = null, fusing = false, pair = [], taken = null, takenTimer, shown = 0, where = null, sync = null, linkOn = false;
  const now = () => Date.now() + offset, roll = () => { const r = luck ?? Math.random(); luck = null; return r; };
  const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, load = () => L.revive(stored());
  const store = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { say('Not saved. The storage is full or switched off.'); } };
  function save() { if (lab) return; store(state); if (sync) sync.push(); }
  const buzz = (pattern) => { if (phone) phone.buzz(String(pattern)); };
  const make = (tag, name, text) => { const e = document.createElement(tag); if (name) e.className = name; if (text != null) e.textContent = text; return e; };
  const number = (n) => Math.round(n).toLocaleString('en-US');
  const short = (text, n = 60) => { const t = text.replace(/\s+/g, ' '); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

  // ---- What the duck says ----
  function say(text) { const p = $('line'); p.textContent = text; p.style.setProperty('--say', `${Math.max(14, Math.min(23, (where ? where.unit : 90) * (text.length > 52 ? .165 : text.length > 30 ? .19 : .215))).toFixed(1)}px`); p.classList.remove('new'); void p.offsetWidth; p.classList.add('new'); }
  const quote = (kind, fill) => say(Words.line(kind, fill));

  // ---- Drawing the page ----
  function layout() {
    const top = document.querySelector('#app > header').getBoundingClientRect().bottom + 6, bottom = $('desk').getBoundingClientRect().top - 6;
    where = Scene.layout(top, bottom);
    const d = $('duck').style, h = where.head; d.width = d.height = `${h.r * 2}px`; d.transform = `translate(${h.x - h.r}px,${h.y - h.r}px)`;
    const wide = where.unit * 2.5, f = $('front').style; f.width = `${wide}px`; f.transform = `translate(${where.front.x - wide / 2}px,${where.front.y}px) translateY(-50%)`;
  }
  function paint(from) {
    const all = L.live(state), most = Math.max(3, Bubbles.room()); let list = L.afloat(state, most);
    // One in the bath, or two that explode, stay in sight however old they are
    if (loaded && !L.find(state, loaded)) loaded = null;
    for (const id of [loaded, ...pair]) { const x = id && !list.some((y) => y.id === id) && L.find(state, id); if (x) list = [x, ...list.slice(0, most - 1)]; }
    Bubbles.show(list, L.foundOne(state), from); $('count').textContent = all.length || '';
    $('book').setAttribute('aria-label', `Notebook, ${all.length} ${all.length === 1 ? 'note' : 'notes'}`); $('try').hidden = !!all.length; $('undo').hidden = !taken;
    gauge(); harvest(); game.update(); dressUp();
  }
  /** The duck in the big bath wears what the wardrobe says. */
  let ward = false, look = '';
  function dressUp() { const g = Game.revive(state.game), f = L.farm(state, now()), wear = Game.look(g, Hero, Game.streak(g, L.daily(state), L.dayKey(now())).best), key = Object.values(wear).map((x) => x.id).join() + f.ward; ward = f.ward; if (key !== look) { look = key; Scene.wear(wear, f.ward); } }
  const HEAT = ['', 'Cold', 'Lukewarm', 'Warm', 'Hot', 'Boiling'];
  /** The heat, the fire and the eurekas, which change with time. */
  function gauge() {
    const t = now(), h = L.heat(state, t), b = L.boiling(state, t);
    $('warm').textContent = HEAT[h.n]; $('times').textContent = `${h.n}x`; $('cool').style.transform = `scaleX(${(h.left / L.WARM).toFixed(3)})`;
    Scene.mood(h.n, !!b);
    document.body.classList.toggle('boiling', !!b);
    if ($('eights').hidden !== !b) { $('eights').hidden = !b; layout(); }
    if (b) {
      const s = Math.ceil(b.left / 1000); $('ticker').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('ticker').classList.toggle('last', s <= 60);
      $('topic').textContent = b.topic || 'Anything goes'; [...$('eights').querySelectorAll('li')].forEach((li, i) => li.classList.toggle('lit', i < b.count));
      $('said').placeholder = `Idea ${Math.min(L.IDEAS, b.count + 1)} of ${L.IDEAS}`; $('boil').setAttribute('aria-label', 'Put out the fire'); $('boil').title = 'Put out the fire'; $('boil').lastChild.textContent = 'Stop';
      // Out of sight it waits, so nobody misses the end
      if (s <= 10 && s > 0 && !document.hidden) Sound.tick(s === 1);
      if (b.over && !document.hidden) endBoil(b);
    } else { $('said').placeholder = 'Jot it down'; $('boil').setAttribute('aria-label', 'Eight ideas in eight minutes'); $('boil').title = 'Eight ideas in eight minutes'; $('boil').lastChild.textContent = '8 in 8'; }
    tell();
  }
  let told = '';
  /** The heat for the bubble or the folded tab. The test lab keeps its own to itself. */
  let toldDay = null;
  function tell() { if (!phone || lab) return; const s = JSON.stringify(L.brief(state, now())); if (s !== told) { told = s; phone.brief(s); } const day = L.lastIdea(state); if (phone.idea && day !== toldDay) { toldDay = day; phone.idea(day); } }
  let counting = 0;
  /** What can be spent. The wardrobe takes from it, the ideas fill it. */
  const purse = () => Game.wallet(Game.revive(state.game), L.watts(state)).have;
  function count() { const to = purse(), from = shown, t0 = performance.now(), me = ++counting; const step = (t) => { if (me !== counting) return; const k = Math.min(1, (t - t0) / 700); shown = from + (to - from) * (1 - (1 - k) ** 3); $('watts').textContent = Game.short(shown); if (k < 1) requestAnimationFrame(step); }; if (from === to || calm.matches) { shown = to; $('watts').textContent = Game.short(to); } else requestAnimationFrame(step); }
  /** Eurekas fly from a place on the page into the score. */
  function gain(n, x, y, note = '') {
    const e = make('div', n >= 1000 ? 'gain big' : 'gain', `+${number(n)}${note}`), to = $('watts').getBoundingClientRect(); document.body.append(e);
    const w = e.offsetWidth / 2, sx = Math.max(8, Math.min(innerWidth - w * 2 - 8, x - w)), at = (a, b, s) => `translate(${a}px,${b}px) scale(${s})`;
    const fly = e.animate([{ transform: at(sx, y, .3), opacity: 0 }, { transform: at(sx, y - 46, 1.15), opacity: 1, offset: .16 }, { transform: at(sx, y - 60, 1), opacity: 1, offset: .62 }, { transform: at(to.left, to.top, .5), opacity: 0 }], { duration: calm.matches ? 500 : 1350, easing: 'ease-in-out' });
    fly.onfinish = () => { e.remove(); count(); };
  }
  function slam(text, size) {
    const e = $('stamp'); e.textContent = text; e.hidden = false; e.style.fontSize = size || `min(84px, ${(150 / Math.max(6, text.length)).toFixed(1)}vw)`;
    e.animate([{ transform: 'translate(-50%,-50%) scale(4) rotate(-14deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.92) rotate(-5deg)', opacity: 1, offset: .16 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-5deg)', opacity: 1, offset: .24 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-5deg)', opacity: 1, offset: .86 }, { transform: 'translate(-50%,-60%) scale(.9) rotate(-5deg)', opacity: 0 }], { duration: 1500, easing: 'ease-out' }).onfinish = () => { e.hidden = true; };
  }

  /** Every machine on Earth lights up: rows of windows, from the bulb outwards. */
  function lights() {
    if (calm.matches) return; const c = $('grid'), q = c.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, step = Math.max(15, Math.sqrt(W * H / 900)), all = []; c.width = W * k; c.height = H * k; c.hidden = false; q.scale(k, k);
    for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) all.push([x, y, Math.hypot(x - W / 2, y - H * .3) / Math.hypot(W, H) + Math.random() * .1, .4 + Math.random() * .6]);
    const t0 = performance.now(), frame = (t) => { const age = (t - t0) / 1000; q.clearRect(0, 0, W, H); if (age > 2.4) { c.hidden = true; return; } for (const [x, y, d, b] of all) { const on = age - d * 1.3; if (on < 0) continue; const a = Math.min(1, on * 9) * b * Math.min(1, (2.4 - age) * 1.6), flash = Math.max(0, 1 - on * 4); q.fillStyle = `rgb(255 ${210 + flash * 45} ${90 + flash * 165} / ${a * .8})`; const s = step * (.2 + flash * .22); q.fillRect(x - s / 2, y - s / 2, s, s); } requestAnimationFrame(frame); }; requestAnimationFrame(frame);
  }
  const flashOut = () => { Scene.flash(.7); Scene.shake(6); const m = Scene.mouth(); Scene.drops(m.x, m.y, 30, 1.3); };

  // ---- The farm ----
  /** The Harvest Report of the last day with an idea, or the way into the Consumer ward. Each device tells it once. */
  const seen = {}; const mark = (name, value) => { if (lab) { const old = seen[name]; seen[name] = value; return old; } try { const old = localStorage.getItem(`${KEY}.${name}`); localStorage.setItem(`${KEY}.${name}`, value); return old; } catch { const old = seen[name]; seen[name] = value; return old; } };
  function harvest() {
    const t = now(), today = L.dayKey(t), f = L.farm(state, t);
    // After a stay in the ward nobody wants the report of last week
    if (f.ward) mark('report', today);
    if (mark('ward', f.ward ? '1' : '0') === '0' && f.ward) { game.tell({ top: 'Consumer ward', title: 'Your mind was declared ordinary', text: ['Three days without an idea. The machines cooled your bath and turned it grey.', 'One idea proves them wrong.'], rows: f.base ? [['Your rank', L.RANKS[f.rank][0]]] : [], close: 'I have an idea', mood: 'sad', tone: '#9fb0b5' }); return; }
    const was = mark('report', today); if (was === today || !was) return;
    const days = L.ideas(state).filter((x) => L.dayKey(x.made) < today && L.dayKey(x.made) >= was).map((x) => L.dayKey(x.made)).sort(), h = days.length && L.harvest(state, days.at(-1)); if (!h) return;
    const when = L.when(new Date(`${h.day}T12:00`).getTime(), t);
    game.tell({ top: 'Harvest Report', title: `${when[0].toUpperCase()}${when.slice(1)} you powered ${number(h.things)} ${h.thing}`, text: `And ${number(h.thoughts)} shower thoughts. The machines say thank you.`, rows: [['Ideas', String(h.ideas)], ['Eurekas', number(h.pay)], ['Your rank', L.RANKS[f.rank][0]], ['Tastiest', short(h.best, 26)]], close: 'You are welcome', mood: 'win' });
  }
  /** The duck asks when a day has no idea yet: at most three times, and only when it may. */
  let nags = true; try { nags = localStorage.getItem(KEY + '.nags') !== 'off'; } catch { /* storage is off */ }
  function nag() { const day = L.dayKey(now()); if (!nags || !L.live(state).length || L.daily(state).of(day).met) return false; const [d, n] = (mark('asked', '') || ' ').split(' '), k = d === day ? Number(n) : 0; mark('asked', `${day} ${Math.min(3, k + 1)}`); if (k >= 3) return false; say(Words.NAGS[k]); return true; }

  // ---- Jotting ----
  /** True when the note went in. */
  function jot(text, more) {
    const t = now(), old = L.twin(state, text);
    if (old) { quote('twin', { when: L.when(old.made, t) }); const b = Bubbles.find(old.id); if (b) { b.vy -= 420; b.hot = 1; Scene.wake(); } else Scene.quack(); Sound.quack(); return true; }
    const cold = ward, x = L.add(state, t, text, more, roll); if (!x) return false;
    save(); const b = L.boiling(state, t), from = Scene.jot(x.heat); paint(from);
    Sound.jot(x.heat); buzz(x.crit > 1 ? '30,50,30,50,120' : 12); gain(x.pay, from.x, from.y - 30, x.crit > 1 ? `, ${x.crit}x` : '');
    if (x.crit > 1) { Scene.genius(x.crit); Sound.genius(x.crit); if (x.crit === 20) { slam('Stroke of Genius', 'min(64px, 11.5vw)'); lights(); } }
    if (b && !b.over) say(Words.ask($('line').textContent).text);
    else if (!b) { const n = L.live(state).length; if (cold && !ward) { quote('out'); Sound.genius(5); flashOut(); } else if (x.crit >= 5) quote('genius'); else if (x.crit > 1) quote('good'); else if (n === 1) quote('one'); else if (n === 2) quote('two'); else if (x.heat > 1 && Math.random() < .4) say(Words.LINES.heat[x.heat]); else if (x.fresh && Math.random() < .5) quote('fresh'); else quote('jot'); game.mood('win', x.crit > 1 ? 1 : .5); }
    return true;
  }
  $('jot').addEventListener('submit', (e) => { e.preventDefault(); Sound.ready(); if (fusing) return; if (jot($('said').value)) $('said').value = ''; else { Scene.quack(); Sound.quack(); } grow(); $('said').focus(); });
  $('said').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('jot').requestSubmit(); } });
  let deskHigh = 0; const grow = () => { const h = $('desk').offsetHeight; if (h !== deskHigh) { deskHigh = h; layout(); } }; $('said').addEventListener('input', grow);
  // Start typing anywhere and it lands in the note
  addEventListener('keydown', (e) => { if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ' && document.activeElement === document.body && !document.querySelector('dialog[open]')) $('said').focus(); });
  $('try').addEventListener('click', () => { Sound.ready(); jot('sandwich'); setTimeout(() => { jot('umbrella'); quote('two'); }, calm.matches ? 0 : 420); });

  // ---- The bath ----
  Bubbles.on.grab = (id) => { Sound.grab(); buzz(8); if (id === loaded) { loaded = null; Scene.unplop(); } if (!loaded && L.live(state).length > 1) say('Throw it in, or onto another one.'); };
  Bubbles.on.open = (id) => openItem(id);
  Bubbles.on.load = throwIn; Bubbles.on.fuse = fuse;
  function throwIn(id) {
    if (fusing) return;
    if (loaded && loaded !== id && L.find(state, loaded)) { fuse(loaded, id); return; }
    loaded = id; paint(); const b = Bubbles.find(id); if (b) b.loaded = true; Scene.plop(); Sound.plop(); buzz(20); quote('loaded');
  }
  const seed = (id, word) => { const x = L.find(state, id); return x ? L.titleOf(x) : word; };
  function fuse(one, two) {
    if (fusing || one === two) return;
    fusing = true; loaded = null; pair = [one, two]; paint(); const a = Bubbles.find(one), b = Bubbles.find(two);
    if (!a || !b) { fusing = false; pair = []; Scene.unplop(); return; }
    // The other device may drain one of them meanwhile
    let x; const words = [one, two].map((id) => seed(id)); quote('charge'); Scene.charging = () => Sound.charge(1.25);
    Scene.fuse(a, b, () => {
      Sound.boom(); buzz('90,40,160'); x = L.fuse(state, now(), one, two, Fuse.invent(...words, 0, Words.PITCHES), roll); save();
      const tub = where.tub.mid; paint({ x: tub.x, y: tub.y }); slam(x.name); gain(x.pay, tub.x, tub.y - 60, x.crit > 1 ? `, ${x.crit}x` : ''); quote('alive');
    }, () => { fusing = false; pair = []; if (L.find(state, x.id)) setTimeout(() => openMix(x.id), calm.matches ? 0 : 500); });
  }
  function drain(id) {
    const old = L.find(state, id); if (!old) return;
    if (loaded === id) { loaded = null; Scene.unplop(); }
    taken = old; L.drain(state, now(), id); save(); Scene.drain(); Sound.drain(); buzz('25,40,25'); quote('drain'); paint(); count();
    clearTimeout(takenTimer); takenTimer = setTimeout(() => { taken = null; $('undo').hidden = true; }, 8000);
  }
  $('undo').addEventListener('click', () => { if (!taken) return; L.putBack(state, now(), taken); taken = null; save(); paint(Scene.jot(1)); Sound.jot(1); quote('back'); count(); $('said').focus({ preventScroll: true }); });

  // ---- Cards ----
  let open = null, first = '', question = null;
  const show = (d) => { for (const o of document.querySelectorAll('dialog[open]')) if (o !== d) o.close(); if (!d.open) d.showModal(); };
  const openItem = (id) => { const x = L.find(state, id); if (!x) return; if (state.found && state.found.id === id) { L.see(state, now(), id); save(); } if (L.isMix(x)) openMix(id); else openNote(id); };
  const link = (id, text) => { const b = make('button', '', short(text, 44)); b.type = 'button'; b.addEventListener('click', () => openItem(id)); return b; };
  function openNote(id) {
    const x = L.find(state, id); open = id; first = x.text; $('noteWhen').textContent = `Jotted ${L.when(x.made, now())} at ${L.clock(x.made)}${x.topic ? `, about ${short(x.topic, 30)}` : ''}`; $('noteText').value = x.text;
    const from = x.from && L.find(state, x.from), used = L.usedIn(state, id);
    $('noteFrom').hidden = !from; $('noteFrom').replaceChildren('It answers a question about ', from ? link(from.id, L.titleOf(from)) : ''); $('noteUsed').hidden = !used.length; $('noteUsed').replaceChildren('It exploded into ', ...used.flatMap((u, i) => [i ? ', ' : '', link(u.id, u.name)]));
    show($('note')); if (touch.matches) $('note').focus();
  }
  const bigName = () => { $('mixName').style.setProperty('--big', `${Math.max(22, Math.min(52, 760 / Math.max(8, $('mixName').value.length))).toFixed(0)}px`); };
  function openMix(id) {
    const x = L.find(state, id); open = id; first = x.text; const done = !!x.patent;
    $('mixNo').textContent = done ? `Patent No. ${L.patentNo(state, id)}` : 'Patent pending'; $('mixName').value = x.name; bigName(); $('mixPitch').textContent = x.pitch; $('mixText').value = x.text;
    $('mixOf').replaceChildren(...x.mix.flatMap((m, i) => { const y = L.find(state, m); return [i ? ' + ' : '', y ? link(m, L.titleOf(y)) : make('span', '', x.words[i])]; }));
    $('mixAgain').hidden = $('mixPatent').hidden = done; $('seal').hidden = !done; $('seal').classList.remove('slam'); ready();
    show($('mix')); if (!touch.matches && !done) $('mixText').focus(); else $('mix').focus();
  }
  const ready = () => { $('mixPatent').disabled = !$('mixText').value.trim(); };
  const edit = (next) => { if (open && L.find(state, open)) { L.change(state, now(), open, next); save(); } };
  // Everything is saved while you type. A note without words keeps the old ones.
  $('noteText').addEventListener('input', (e) => { const t = e.target.value.trim(); edit({ text: t || first }); });
  $('mixText').addEventListener('input', (e) => { edit({ text: e.target.value.trim() }); ready(); });
  $('mixName').addEventListener('input', (e) => { const t = e.target.value.trim(), x = L.find(state, open); if (t && x) edit({ name: t, named: true }); bigName(); });
  $('mixName').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('mixText').focus(); });
  for (const id of ['note', 'mix']) $(id).addEventListener('close', () => paint());
  $('noteDrain').addEventListener('click', () => { const id = open; $('note').close(); drain(id); }); $('mixDrain').addEventListener('click', () => { const id = open; $('mix').close(); drain(id); });
  $('noteThrow').addEventListener('click', () => { const id = open; $('note').close(); throwIn(id); }); $('mixThrow').addEventListener('click', () => { const id = open; $('mix').close(); throwIn(id); });
  $('noteAsk').addEventListener('click', () => { const id = open; $('note').close(); askAbout(id); });
  $('mixAgain').addEventListener('click', () => {
    const x = L.find(state, open), turn = (x.turn || 0) + 1, made = Fuse.invent(seed(x.mix[0], x.words[0]), seed(x.mix[1], x.words[1]), turn, Words.PITCHES);
    edit(x.named ? { turn, pitch: made.pitch } : { turn, ...made }); $('mixName').value = L.find(state, open).name; bigName(); $('mixPitch').textContent = made.pitch; Sound.pop(); Sound.quack();
    if (!calm.matches) $('mix').animate([{ transform: 'translate(-9px,3px) rotate(-1.4deg)' }, { transform: 'translate(8px,-4px) rotate(1.2deg)' }, { transform: 'translate(-5px,2px) rotate(-.6deg)' }, { transform: 'none' }], { duration: 260 });
  });
  $('mixPatent').addEventListener('click', () => {
    const x = L.patent(state, now(), open); if (!x) return; save(); openMix(x.id); $('seal').classList.add('slam');
    setTimeout(() => { Sound.stamp(); buzz(60); Scene.shake(12); if (!calm.matches) $('mix').animate([{ transform: 'translateY(9px)' }, { transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 220 }); }, calm.matches ? 0 : 230);
    quote('patent'); $('mix').addEventListener('close', () => { const m = Scene.mouth(); gain(x.prize, m.x, m.y - 40); Scene.quack(); }, { once: true });
  });

  // ---- Ask the duck ----
  function askAbout(id) { const x = L.find(state, id); if (!x) return; open = id; $('askAbout').textContent = `About: ${short(L.titleOf(x), 120)}`; $('askText').value = ''; pose(); show($('ask')); if (touch.matches) $('ask').focus(); else $('askText').focus(); }
  function pose() { question = Words.ask(question && question.text); $('askWay').textContent = question.way; $('askLine').textContent = question.text; }
  $('duck').addEventListener('click', () => {
    Sound.quack(); Scene.quack(); if (fusing) return; const all = L.live(state);
    if (!all.length) { quote('nothing'); return; }
    // In a boil a new question is enough. Otherwise the duck picks a note, more often an older one.
    if (L.boiling(state, now())) { say(Words.ask($('line').textContent).text); return; }
    setTimeout(() => askAbout(all[Math.floor(Math.sqrt(Math.random()) * all.length)].id), calm.matches ? 0 : 330);
  });
  $('askNext').addEventListener('click', () => { pose(); Sound.quack(); });
  const answer = () => { const text = $('askText').value; if (!text.trim()) { Sound.quack(); return; } const from = open; $('ask').close(); jot(text, { from }); };
  $('askJot').addEventListener('click', answer); $('askText').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); answer(); } });

  // ---- Eight in eight ----
  for (let i = 0; i < L.IDEAS; i++) $('eights').querySelector('ol').append(make('li'));
  $('boil').addEventListener('click', () => { Sound.ready(); const b = L.boiling(state, now()); if (!b) { $('lightTopic').value = ''; show($('light')); return; } L.putOut(state, now()); save(); quote('stopped', { n: b.count }); paint(); layout(); });
  $('light').addEventListener('close', () => { if ($('light').returnValue !== 'light') return; $('light').returnValue = ''; L.light(state, now(), $('lightTopic').value); save(); Sound.fire(); Scene.shake(5); quote('boil'); paint(); layout(); $('said').focus(); });
  $('lightTopic').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('light').close('light'); } });
  function endBoil(b) {
    const bonus = L.putOut(state, now()); save();
    if (bonus) { const m = Scene.mouth(); setTimeout(() => { slam('8 in 8'); Scene.genius(20); Sound.genius(20); gain(bonus.pay, m.x, m.y - 60); quote('eight'); }, 500); } else { quote('late', { n: b.count }); Sound.drain(); }
    paint(); layout();
  }

  // ---- The notebook ----
  let kind = 'all';
  function leaf() {
    const list = L.search(state, $('query').value, kind), t = now(), box = $('pages'); for (const b of $('kinds').children) b.setAttribute('aria-pressed', b.dataset.kind === kind);
    box.replaceChildren(...L.days(list.slice(0, 400)).flatMap((d) => {
      const ul = make('ul'); for (const x of d.items) { const li = make('li', L.isMix(x) ? 'mix' : ''), b = make('button'); b.type = 'button'; b.append(make('span', '', L.titleOf(x))); if (L.isMix(x)) b.append(make('small', '', `${x.patent ? `Patent No. ${L.patentNo(state, x.id)}` : 'Patent pending'}: ${x.text ? short(x.text, 90) : x.words.join(' + ')}`)); else if (x.topic) b.append(make('small', '', x.topic)); b.addEventListener('click', () => openItem(x.id)); li.append(b); ul.append(li); }
      const when = L.when(d.made, t); return [make('h3', '', when[0].toUpperCase() + when.slice(1)), ul];
    }));
    if (!list.length) box.append(make('p', '', L.live(state).length ? 'Not here. Maybe behind the boiler.' : 'Nothing yet. The duck is waiting.'));
  }
  $('book').addEventListener('click', () => { $('query').value = ''; kind = 'all'; leaf(); show($('notebook')); if (touch.matches) $('notebook').focus(); });
  $('query').addEventListener('input', leaf); $('kinds').addEventListener('click', (e) => { if (e.target.dataset.kind) { kind = e.target.dataset.kind; leaf(); } });

  // ---- Settings ----
  let sound = true; try { sound = localStorage.getItem(SOUND) !== 'off'; } catch { /* storage is off */ } Sound.on = sound;
  const tabs = [...document.querySelectorAll('#settings [role=tab]')];
  const turnTo = (tab) => { for (const t of tabs) { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1; $(t.getAttribute('aria-controls')).classList.toggle('on', t === tab); } };
  tabs.forEach((t, i) => { t.addEventListener('click', () => turnTo(t)); t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; turnTo(n); n.focus(); } }); });
  // Switches only count once they are saved. `was` is what they said when the window opened.
  const read = () => ({ bubble: $('bubble').checked, startup: $('startup').checked, big: $('big').checked, place: JSON.stringify({ corner: $('corner').value, x: Math.round($('padX').value) || 0, y: Math.round($('padY').value) || 0 }) });
  const freePlace = () => { $('padX').disabled = $('padY').disabled = $('corner').value === 'Free'; }; $('corner').addEventListener('change', freePlace);
  let was = null;
  function openSettings() {
    if ($('settings').open) return;
    $('sound').checked = sound; $('nags').checked = phone && phone.nags ? phone.nags() : nags; $('backup').value = ''; $('copyNote').textContent = 'Loading a backup adds its notes. Nothing of yours is lost.'; $('labToggle').textContent = lab ? 'Leave' : 'Open';
    if (phone) $('bubble').checked = phone.bubble();
    if (onPc) { const p = phone.place(); $('corner').value = p.corner; $('padX').value = p.x; $('padY').value = p.y; freePlace(); $('startup').checked = phone.startup(); $('big').checked = phone.big(); }
    if (onPc) { $('relay').value = phone.relay(); $('relayRow').hidden = false; $('relayField').hidden = true; }
    was = read(); turnTo(tabs[0]); openPane($('settings'));
  }
  $('gear').addEventListener('click', () => openSettings());
  $('settings').addEventListener('close', ({ target: d }) => { if (d.returnValue === 'save') { d.returnValue = ''; keepSettings(); } });
  function keepSettings() {
    sound = $('sound').checked; Sound.on = sound; try { localStorage.setItem(SOUND, sound ? 'on' : 'off'); } catch { /* storage is off */ }
    nags = $('nags').checked; try { localStorage.setItem(KEY + '.nags', nags ? 'on' : 'off'); } catch { /* storage is off */ } if (phone && phone.setNags) phone.setNags(nags);
    const next = read(), old = was, changed = (name) => next[name] !== old[name]; was = next;
    if (changed('bubble')) phone.setBubble(next.bubble);
    if (changed('startup')) phone.setStartup(next.startup);
    if (changed('place')) phone.setPlace(JSON.parse(next.place));
    if (changed('big')) phone.setBig(next.big);
    if (onPc) {
      // "https://relay.name.workers.dev/" becomes "relay.name.workers.dev". Empty means the one LaunchWick uses.
      const host = $('relay').value.trim().toLowerCase().replace(/^(https?|wss?):\/\//, '').split('/')[0];
      if (host !== phone.relay() && /^([a-z0-9.-]+(:\d+)?)?$/.test(host)) phone.setRelay(host);
    }
  }
  // The Windows app shows the settings and the pairing code as a real window. The element moves there and back, so everything tied to it keeps working.
  const PANES = { settings: 680, pair: 328 };
  function openPane(d) {
    for (const id of Object.keys(PANES)) if ($(id).open) $(id).close();
    const win = onPc ? window.open('', '_blank') : null;
    if (!win) { show(d); return; }
    away = win;
    win.document.head.innerHTML = `<base href="${location.origin}/"><link rel="stylesheet" href="style.css">`;
    win.document.body.className = 'window'; win.document.body.append(d); d.show(); d.focus();
    // As tall as what is in it
    const fit = () => { if (!d.open || !win.document.querySelector('link').sheet) return; const body = d.querySelector('.body'), at = body.scrollTop; d.style.height = 'auto'; const tall = d.offsetHeight; d.style.height = ''; body.scrollTop = at; phone.fitPane(PANES[d.id], tall); };
    win.document.querySelector('link').onload = fit; win.addEventListener('resize', fit);
    const grown = new win.MutationObserver(fit); grown.observe(d, { childList: true, subtree: true });
    win.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); d.close(); } });
    d.addEventListener('close', () => { grown.disconnect(); document.body.append(d); if (away === win) away = null; win.close(); }, { once: true });
    win.addEventListener('pagehide', () => { if (d.open) d.close(); });
  }
  // The clipboard belongs to the window you are in. Android's WebView has none, so the app copies there.
  const copy = async (text, note) => { try { if (phone && phone.copy) { if (!phone.copy(text)) throw new Error('refused'); } else await (away || window).navigator.clipboard.writeText(text); $('copyNote').textContent = note; } catch { $('backup').value = text; $('backup').select(); $('copyNote').textContent = 'Copying is not allowed here. Copy it from the field above.'; } };
  $('copyText').addEventListener('click', () => copy(L.asText(state), 'All notes are copied as text.')); $('copyAll').addEventListener('click', () => copy(JSON.stringify({ v: state.v, items: state.items }), 'The backup is copied. Keep it somewhere safe.'));
  $('loadBackup').addEventListener('click', () => { let other = null; try { const x = JSON.parse($('backup').value); if (x && Array.isArray(x.items)) other = L.revive(JSON.stringify(x)); } catch { /* not a backup */ } if (!other) { $('copyNote').textContent = 'That is not a backup of DuckyDraft.'; return; } const before = L.live(state).length; state = L.merge(state, other); save(); paint(); count(); const n = L.live(state).length - before; $('backup').value = ''; $('copyNote').textContent = n > 0 ? `${n} ${n === 1 ? 'note' : 'notes'} added.` : 'You already had all of these.'; });
  for (const d of document.querySelectorAll('dialog')) { d.querySelector('.shut').addEventListener('click', () => d.close()); d.addEventListener('click', (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }); if (!PANES[d.id]) d.tabIndex = -1; }

  // ---- The phone and the PC ----
  let sure = 0;
  function drawLink() {
    clearTimeout(sure); sure = 0;
    const link = phone.link() && JSON.parse(phone.link()), on = onPc ? linkOn : phone.online();
    $('link').textContent = link ? 'Unpair' : 'Pair with PC';
    $('pairRow').hidden = $('relayCard').hidden = !onPc; $('linkRow').hidden = onPc && !link;
    $('linkInfo').textContent = !link ? 'Keeps the same notes on both.' : (link.name || (onPc ? 'Phone' : 'Your PC')) + (on ? ', connected' : '');
  }
  /** Keeps the PC equal to its phone. On the phone sync.html does this, so it goes on while the app is closed. */
  function joinPhone() {
    if (sync) sync.stop();
    sync = null; linkOn = false;
    const link = phone.link();
    if (link) sync = Sync.start({
      link: JSON.parse(link), role: 'pc', name: phone.name(), get: () => (lab ? load() : state),
      put(next) { if (lab) store(L.merge(load(), next)); else { store(next); absorb(next); } },
      status(on) { linkOn = on; drawLink(); },
      dropped() { phone.setLink(''); joinPhone(); },
      named(name) { const old = phone.link() && JSON.parse(phone.link()); if (old && old.name !== name) phone.setLink(JSON.stringify({ ...old, name })); },
    });
    drawLink();
  }
  /** Lets the paired phone go. Both keep their notes. */
  function unpair() { if (sync) { const old = sync; sync = null; old.forget(); } }
  function showCode() {
    const host = phone.relay();
    openPane($('pair')); $('code').hidden = !host;
    if (!host) { $('pairHelp').textContent = 'There is no relay yet. Enter an address under Relay, or pair your phone with LaunchWick once, which sets one up.'; return; }
    $('pairHelp').textContent = 'On your phone, open the settings of DuckyDraft, tap PC, then Pair with PC, and point it here.';
    // A new phone takes the place of the old one
    const offer = Sync.offer(host, (link) => { unpair(); phone.setLink(JSON.stringify(link)); $('pair').close(); joinPhone(); say('Your phone is in the tub now.'); });
    Qr.draw($('code'), offer.code); $('pair').addEventListener('close', offer.stop, { once: true });
  }
  $('link').addEventListener('click', () => {
    if (!onPc) { if (phone.link()) phone.forget(); else { keepSettings(); $('settings').close(); phone.scan(); } return; }
    // Android asks in a window of its own. On the PC the second press within four seconds does it.
    if (!sure) { $('link').textContent = 'Press again'; $('linkInfo').textContent = 'Both keep their notes.'; sure = setTimeout(drawLink, 4000); return; }
    unpair(); phone.setLink(''); joinPhone();
  });
  $('pairNew').addEventListener('click', () => { keepSettings(); showCode(); });
  $('relayChange').addEventListener('click', () => { $('relayRow').hidden = true; $('relayField').hidden = false; $('relay').focus(); });

  // ---- Test lab: made-up notes that are never saved ----
  const SAMPLES = ['a museum for bad smells', 'karaoke', 'elevator', 'socks that know their partner', 'toaster', 'a bicycle that is afraid of hills', 'What if plants could text you?', 'pillow'];
  function enter(yes) {
    lab = yes; offset = 0; luck = null; loaded = null; taken = null; Scene.unplop(); Bubbles.clear(); $('lab').hidden = !yes; state = yes ? L.freshState() : load();
    if (yes) { SAMPLES.forEach((t, i) => L.add(state, now() - 3 * 60 * L.MINUTE - (SAMPLES.length - i) * 20 * L.MINUTE, t, {}, () => .9)); const [k, e] = ['karaoke', 'elevator'].map((t) => L.twin(state, t)); const x = L.fuse(state, now() - 2 * 60 * L.MINUTE, k.id, e.id, Fuse.invent(k.text, e.text, 0, Words.PITCHES), () => .9); L.change(state, now(), x.id, { text: 'It only opens after the second chorus.' }); L.patent(state, now() - 100 * L.MINUTE, x.id); }
    $('settings').close(); layout(); paint(); Bubbles.settle(); count(); quote('hello');
  }
  $('labToggle').addEventListener('click', () => enter(!lab)); $('labLeave').addEventListener('click', () => enter(false));
  $('labGenius').addEventListener('click', () => { luck = 0; say('The next one is a Stroke of Genius. Jot something.'); $('said').focus(); });
  $('labWarm').addEventListener('click', () => { offset += 10 * L.MINUTE; paint(); say('Ten minutes later. I fell asleep.'); }); $('labLost').addEventListener('click', () => { offset += 4 * L.DAY; morning(); paint(); });

  // ---- The character ----
  const game = Play.open({
    hero: Hero, name: 'DuckyDraft', place: $('heroSpot'), get: () => state, save, now, lab: () => lab, changed: () => { count(); dressUp(); },
    sound: { key: () => Sound.pop(), buy: () => Sound.genius(5), win: () => Sound.genius(20), no: () => Sound.quack() },
  });
  Hero.now = now;

  // ---- Start ----
  /** The old note of the day comes up. */
  function morning() { if (L.dredge(state, now())) { quote('found'); save(); return true; } save(); return false; }
  Scene.jolt = (x, y) => { $('app').style.transform = x || y ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` : ''; };
  state = load(); Game.begin(state.game, L.dayKey(now())); Bubbles.start($('bath'), calm); if (!Scene.start($('scene'))) document.body.classList.add('flat');
  layout(); const lost = morning(); paint(); Bubbles.settle(); shown = purse(); count(); deskHigh = $('desk').offsetHeight;
  if (!lost) { const n = L.live(state).length; if (ward) quote('ward'); else if (!nag()) quote(n === 0 ? 'empty' : n === 1 ? 'one' : 'hello'); }
  addEventListener('resize', () => { layout(); paint(); }); setInterval(gauge, 1000);
  /** What another tab, the sheet over another app or the other device holds. No note is lost. */
  function absorb(other) {
    if (lab) return;
    const next = L.merge(other, state), had = state, card = ['note', 'mix'].find((id) => $(id).open), before = card && L.find(had, open);
    if (!L.same(next, other)) store(next);
    if (L.same(next, had)) return;
    state = next; if (loaded && !L.find(state, loaded)) { loaded = null; Scene.unplop(); }
    if (card) { const x = L.find(state, open); if (!x) $(card).close(); else if (!L.same(x, before)) openItem(open); }
    if ($('notebook').open) leaf();
    paint(); count();
  }
  addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) absorb(load()); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (sync) sync.hurry(); absorb(load()); if (morning()) paint(); else if (!ward) nag(); gauge(); if (onPc) type(); });

  // ---- Inside the Android and the Windows app ----
  /** Ready to write, with the keyboard up on a phone. */
  function type() { if (document.querySelector('dialog[open]')) return; $('said').focus(); if (phone && phone.keys) phone.keys(); }
  window.DuckyDraft = {
    type, settings: openSettings,
    /** Something outside the page changed: the window or the link. The title bar of the small window has a gear of its own. */
    dress() { document.body.classList.toggle('barred', onPc && !phone.big()); drawLink(); },
    /** How much of the page lies behind Android's navigation bar, in CSS pixels. */
    bar(px) { document.documentElement.style.setProperty('--bar', `${px}px`); layout(); paint(); },
    /** True when there was something to close. */
    back() { if (game.close()) return true; const d = document.querySelector('dialog[open]'); if (d) d.close(); return !!d; },
  };
  if (phone) {
    $('bubbleRow').hidden = $('linkTab').hidden = false; $('linkTab').lastChild.textContent = onPc ? 'Phone app' : 'PC'; $('pageLink').setAttribute('aria-label', onPc ? 'Phone app' : 'PC'); DuckyDraft.dress();
    if (onPc) {
      joinPhone();
      $('startupRow').hidden = $('place').hidden = false; $('bubbleRow').querySelector('span').textContent = 'Tab on the screen';
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) phone.hide(); });
    }
    phone.ready();
  }
  if (!touch.matches) $('said').focus();
})();
