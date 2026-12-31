// Notes, inventions, the heat of the bath, the eurekas and the farm, without any screen code.
if (typeof module !== 'undefined') require('./game.js');
(function (root) {
  const Game = root.Game;
  const MINUTE = 60e3, DAY = 24 * 60 * MINUTE;
  // What something pays before the heat and a flash of genius
  const NOTE = 50, FRESH = 100, FUSION = 100, PATENT = 500, EIGHT = 800;
  const HEAT_MAX = 5, WARM = 10 * MINUTE, BOIL = 8 * MINUTE, IDEAS = 8, LOST = 3 * DAY, LONGEST = 2000;
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (now) => { const d = new Date(now); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const clock = (at) => { const d = new Date(at); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const midnight = (now) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

  const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const newest = (a, b) => b.made - a.made || byId(b, a);
  /** Later than the change before it, even when a clock was set back. */
  const after = (now, before) => Math.max(now, (before || 0) + 1);
  const newId = (now) => `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  const freshState = () => ({ v: 1, items: [], boil: null, found: null, game: Game.fresh() });
  /** What was saved, with anything missing filled in. */
  function revive(text) {
    try {
      const s = JSON.parse(text);
      if (!s || !Array.isArray(s.items)) return freshState();
      const items = s.items.filter((x) => x && typeof x.id === 'string');
      return { ...freshState(), ...s, items: items.sort(byId), game: Game.revive(s.game) };
    } catch { return freshState(); }
  }

  // ---- Notes ----
  const live = (s) => s.items.filter((x) => !x.gone && x.kind !== 'bonus').sort(newest);
  const find = (s, id) => s.items.find((x) => x.id === id && !x.gone);
  const isMix = (x) => x.kind === 'mix';
  const titleOf = (x) => (isMix(x) ? x.name : x.text);
  const clean = (text) => String(text).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, LONGEST);
  const plainText = (text) => clean(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  /** The same thought, written down before. */
  function twin(s, text) { const t = plainText(text); return t ? live(s).find((x) => !isMix(x) && plainText(x.text) === t) : undefined; }

  // ---- Freshness ----
  const SMALL = new Set('the and for with that this from into your you are not but what when who how why its was has have had can could would should about than then them they their there these those just like more very some any all one two out our off own der die das und mit ein eine einen für von den dem des ist nicht auf zum zur bei wie wer was wenn'.split(' '));
  /** The words of a thought that carry it, by their first six letters, so "toaster" and "toasters" are the same. */
  const core = (text) => new Set(plainText(text).split(' ').filter((w) => w.length > 2 && !SMALL.has(w)).map((w) => w.slice(0, 6)));
  function alike(a, b) { const small = Math.min(a.size, b.size); if (!small) return 0; let n = 0; for (const w of a) if (b.has(w)) n++; return n / small; }
  /** Unlike every earlier note: less than half of its words were there before. */
  function isFresh(s, text) { const mine = core(text); return mine.size > 0 && !live(s).some((x) => !isMix(x) && alike(mine, core(x.text)) >= .5); }

  // ---- Heat and eurekas ----
  // Everything follows from the notes, so two devices would agree on it, and draining a note takes its eurekas back.
  const critical = (r) => (r < .01 ? 20 : r < .07 ? 5 : r < .27 ? 2 : 1);
  /** The multiplier of the next note: each one within ten minutes of the last makes the bath hotter, up to 5x. */
  function heat(s, now) {
    const last = live(s).find((x) => x.heat), left = last ? last.made + WARM - now : 0;
    return left > 0 ? { n: Math.min(HEAT_MAX, last.heat + 1), left: Math.min(left, WARM) } : { n: 1, left: 0 };
  }
  function payFor(s, now, base, roll = Math.random) { const { n } = heat(s, now), crit = critical(roll()); return { heat: n, crit, pay: base * n * crit }; }
  const watts = (s) => s.items.reduce((sum, x) => sum + (x.gone ? 0 : (x.pay || 0) + (x.prize || 0)), 0);

  function put(s, item) { s.items = [...s.items, item].sort(byId); return item; }
  /** [more] can hold the note it answers, as from, and the subject of a boil, as topic. */
  function add(s, now, text, more = {}, roll) {
    const words = clean(text);
    if (!words) return null;
    const item = put(s, { id: newId(now), kind: 'note', text: words, made: now, at: now, ...(isFresh(s, words) ? { fresh: true, ...payFor(s, now, FRESH, roll) } : payFor(s, now, NOTE, roll)), ...more });
    if (burns(s) && now < s.boil.from + BOIL) s.boil = { ...s.boil, ids: [...s.boil.ids, item.id] };
    return item;
  }
  /** Two notes become an invention. Both notes stay. */
  function fuse(s, now, a, b, made, roll) {
    return put(s, { id: newId(now), kind: 'mix', name: made.name, words: made.words, pitch: made.pitch, text: '', mix: [a, b], made: now, at: now, patent: 0, prize: 0, ...payFor(s, now, FUSION, roll) });
  }
  function change(s, now, id, next) {
    s.items = s.items.map((x) => (x.id === id && !x.gone ? { ...x, ...next, at: after(now, x.at) } : x));
    return find(s, id);
  }
  /** An invention with an explanation gets its patent, once. */
  function patent(s, now, id) {
    const x = find(s, id);
    if (!x || !isMix(x) || x.patent || !x.text.trim()) return null;
    return change(s, now, id, { patent: now, prize: PATENT * heat(s, now).n });
  }
  const patents = (s) => live(s).filter((x) => x.patent).sort((a, b) => a.patent - b.patent || byId(a, b));
  const patentNo = (s, id) => patents(s).findIndex((x) => x.id === id) + 1;
  /** A mark stays behind, so the other device removes it too. */
  function drain(s, now, id) {
    s.items = s.items.map((x) => (x.id === id ? { id, kind: x.kind, gone: true, at: after(now, x.at) } : x));
  }
  function putBack(s, now, old) { s.items = s.items.map((x) => (x.id === old.id ? { ...old, at: after(now, x.at) } : x)); return find(s, old.id); }
  /** The inventions a note went into. */
  const usedIn = (s, id) => live(s).filter((x) => isMix(x) && x.mix.includes(id));

  // ---- Eight ideas in eight minutes ----
  // A fire is known by the time it was lit. Out, it leaves that time behind, so the other device puts it out too.
  const burns = (s) => !!s.boil && !s.boil.out;
  function light(s, now, topic) { s.boil = { from: after(now, s.boil && s.boil.from), topic: clean(topic || '').slice(0, 80), ids: [] }; }
  /** Null, or how far it is. over tells why it ended: full or late. */
  function boiling(s, now) {
    if (!burns(s)) return null;
    // The clock of the device that lit it may be ahead of this one
    const left = Math.min(BOIL, s.boil.from + BOIL - now), count = s.boil.ids.filter((id) => find(s, id)).length;
    return { topic: s.boil.topic, left: Math.max(0, left), count, over: count >= IDEAS ? 'full' : left <= 0 ? 'late' : '' };
  }
  /** Puts out the fire. Eight ideas pay a bonus, named after the fire, so two devices that both see the end pay it once. */
  function putOut(s, now) {
    const b = boiling(s, now);
    if (!b) return null;
    const { from, topic } = s.boil, id = `8-${from.toString(36)}`;
    s.boil = { from, out: true };
    return b.over === 'full' && !find(s, id) ? put(s, { id, kind: 'bonus', topic, made: now, at: now, pay: EIGHT }) : null;
  }

  // ---- The farm ----
  // The machines harvest ideas. The rank follows from everything ever earned, less one step after a stay in the Consumer ward.
  const RANKS = [['Battery', 0], ['Generator', 10000], ['Power Plant', 60000], ['Reactor', 300000], ['National Grid', 1200000]], SILENT = 3, BACK = 3, FULL = 5;
  const ideas = (s) => s.items.filter((x) => !x.gone && x.kind === 'note');
  /** How many ideas each day had. */
  function perDay(s) { const n = new Map(); for (const x of ideas(s)) { const day = dayKey(x.made); n.set(day, (n.get(day) || 0) + 1); } return n; }
  function daily(s) { const n = perDay(s); return { first: [...n.keys()].sort()[0] || '', of: (day) => ({ v: Math.min(1, (n.get(day) || 0) / FULL), met: n.has(day) }) }; }
  /**
   * Where you stand: { rank 0 to 4, ward, silent, life }. Three days in a row without an idea or a Power Nap lead to the Consumer ward and cost one rank.
   * One idea gets you out, and the rank is back after three days with an idea.
   */
  function farm(s, now) {
    const g = Game.revive(s.game), today = dayKey(now), kinds = Game.streak(g, daily(s), today).kinds, life = Game.wallet(g, watts(s)).life; let silent = 0, lost = false, back = 0, any = false, ward = false;
    for (const [day, kind] of kinds) {
      if (kind === 'met') any = true; if (!any || (g.from && day < g.from)) continue;
      if (kind === 'met') { silent = 0; ward = false; if (lost && ++back >= BACK) { lost = false; back = 0; } } else if (kind === 'miss') { if (++silent >= SILENT) { ward = lost = true; back = 0; } } else if (kind === 'ice') silent = 0;
    }
    const base = RANKS.reduce((r, [, from], i) => (life >= from ? i : r), 0); return { rank: Math.max(0, base - (lost ? 1 : 0)), base, lost, ward, silent, life };
  }
  const POWERED = [['cities', 900], ['toasters', 7], ['robot vacuums', 21], ['traffic lights', 12], ['karaoke machines', 34], ['escalators', 55], ['electric toothbrushes', 3], ['vending machines', 26]];
  /** What the machines did with a day's ideas, or null without one. The two things they powered follow from the date. */
  function harvest(s, day) {
    const list = ideas(s).filter((x) => dayKey(x.made) === day), pay = s.items.reduce((n, x) => n + (x.gone ? 0 : (dayKey(x.made) === day ? x.pay || 0 : 0) + (x.patent && dayKey(x.patent) === day ? x.prize || 0 : 0)), 0); if (!list.length) return null;
    const seed = [...day].reduce((h, c) => h * 31 + c.charCodeAt(0) >>> 0, 7), [thing, each] = POWERED[pay < 900 ? 1 + seed % (POWERED.length - 1) : seed % POWERED.length], best = list.reduce((a, b) => (b.pay > a.pay ? b : a));
    return { day, ideas: list.length, pay, thing, things: Math.max(1, Math.round(pay / each)), thoughts: Math.round(pay * 13.7), best: best.text };
  }
  /** Two notes with nothing in common, jotted on different days. */
  function strangers(s, x) { const [a, b] = x.mix.map((id) => find(s, id)); return !!a && !!b && !isMix(a) && !isMix(b) && dayKey(a.made) !== dayKey(b.made) && alike(core(a.text), core(b.text)) === 0; }
  function feats(s) { const n = perDay(s); return { first: n.size > 0, stream: [...n.values()].some((k) => k >= 25), glitch: live(s).some((x) => isMix(x) && x.patent && strangers(s, x)), thirty: n.size >= 30 }; }

  // ---- Lost and found ----
  /** Once a day an old note comes back up. True when a new one did. An empty id means it was opened. */
  function dredge(s, now, roll = Math.random) {
    const day = dayKey(now);
    if (s.found && s.found.day === day) return false;
    const old = live(s).filter((x) => Math.max(x.at, x.seen || 0) < now - LOST);
    if (!old.length) return false;
    s.found = { day, id: old[Math.min(old.length - 1, Math.floor(roll() * old.length))].id };
    return true;
  }
  const foundOne = (s) => (s.found && s.found.id && find(s, s.found.id)) || null;
  function see(s, now, id) {
    s.items = s.items.map((x) => (x.id === id ? { ...x, seen: now } : x));
    if (s.found && s.found.id === id) s.found = { ...s.found, id: '' };
  }
  /** What floats in the bath: the one that was found, then the newest. */
  function afloat(s, most) {
    const lost = foundOne(s), rest = live(s).filter((x) => x !== lost);
    return (lost ? [lost, ...rest] : rest).slice(0, most);
  }

  // ---- The notebook ----
  const KINDS = { all: () => true, notes: (x) => !isMix(x), pending: (x) => isMix(x) && !x.patent, patents: (x) => !!x.patent };
  /** Every word has to be there, in any order. */
  function search(s, query, kind = 'all') {
    const words = plainText(query).split(' ').filter(Boolean);
    return live(s).filter(KINDS[kind]).filter((x) => { const t = plainText(`${x.name || ''} ${x.text} ${x.pitch || ''} ${x.topic || ''}`); return words.every((w) => t.includes(w)); });
  }
  function days(list) {
    const out = [];
    for (const x of list) { const day = dayKey(x.made); if (out.at(-1)?.day !== day) out.push({ day, made: x.made, items: [] }); out.at(-1).items.push(x); }
    return out;
  }
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /** today, yesterday, 12 days ago, 3 Mar 2026 */
  function when(at, now) {
    const n = Math.round((midnight(now) - midnight(at)) / DAY), d = new Date(at);
    return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 31 ? `${n} days ago` : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }
  /** Everything as text, to paste anywhere. */
  function asText(s) {
    return days(live(s)).map((d) => `## ${d.day}\n\n${d.items.map((x) => {
      const body = (t) => t.split('\n').join('\n  ');
      if (!isMix(x)) return `- ${body(x.text)}${x.topic ? ` (${x.topic})` : ''}`;
      return `- **${x.name}** (${x.words.join(' + ')}${x.patent ? `, patent ${patentNo(s, x.id)}` : ', patent pending'})\n  ${x.pitch}${x.text ? `\n  ${body(x.text)}` : ''}`;
    }).join('\n')}`).join('\n\n');
  }

  /** The day of the last idea, or ''. Android's reminders leave that day in peace. */
  const lastIdea = (s) => [...perDay(s).keys()].sort().at(-1) || '';
  /** What the bubble and the folded tab show, and until when: the fire first, then the heat of the bath. */
  function brief(s, now) {
    const h = heat(s, now), b = boiling(s, now), out = [];
    if (b && !b.over) out.push({ words: `${b.count}/${IDEAS}`, until: now + b.left, span: BOIL, fire: true });
    if (h.left) out.push({ words: `${h.n}x`, until: now + h.left, span: WARM, fire: false });
    return out;
  }

  // ---- Two copies ----
  const plain = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
  // The keys nearly always stand in the same order, and that check is ten times as fast
  const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b) || plain(a) === plain(b);
  /** The newer change of a note. When it was last opened counts for both. */
  function newer(x, y) {
    if (same(x, y)) return x;
    const text = (n) => plain({ ...n, seen: 0 }), won = y.at > x.at || (y.at === x.at && text(y) > text(x)) ? y : x, seen = Math.max(x.seen || 0, y.seen || 0);
    return won.gone || !seen || seen === won.seen ? won : { ...won, seen };
  }
  /** The fire lit last. The ideas of both count, and once out it stays out. */
  function fires(a, b) {
    if (!a || !b || a.from !== b.from) return !b || (a && a.from > b.from) ? a : b;
    if (a.out || b.out) return { from: a.from, out: true };
    return { from: a.from, topic: a.topic > b.topic ? a.topic : b.topic, ids: [...new Set([...a.ids, ...b.ids])].sort() };
  }
  /** One old note a day on both devices, until one of them opens it. */
  const lost = (a, b) => (!a || !b || a.day !== b.day ? (!b || (a && a.day > b.day) ? a : b) : a.id < b.id ? a : b);
  /** Both devices get the same result, whatever the order. [b] may hold only some notes. */
  function merge(a, b) {
    const items = new Map(a.items.map((x) => [x.id, x]));
    for (const y of b.items) { const x = items.get(y.id); items.set(y.id, x ? newer(x, y) : y); }
    return structuredClone({ v: 1, items: [...items.values()].sort(byId), boil: fires(a.boil || null, b.boil || null), found: lost(a.found || null, b.found || null), game: Game.merge(a.game, b.game) });
  }
  /** What [theirs] lacks, or null. Notes it does not hold only count with [all], because a message may hold only some. */
  function missing(merged, theirs, all) {
    const known = new Map(theirs.items.map((x) => [x.id, x]));
    const items = merged.items.filter((x) => (known.has(x.id) ? !same(x, known.get(x.id)) : all));
    return items.length || !same([merged.boil, merged.found], [theirs.boil, theirs.found]) || !Game.agrees(merged.game, theirs.game) ? { ...merged, items } : null;
  }

  root.Logic = {
    MINUTE, DAY, NOTE, FRESH, RANKS, isFresh, ideas, daily, farm, harvest, feats, FUSION, PATENT, EIGHT, WARM, BOIL, IDEAS, LONGEST, dayKey, clock, freshState, revive, live, find, isMix, titleOf, twin, heat, watts, add, fuse, change, patent, patents, patentNo,
    drain, putBack, usedIn, light, boiling, putOut, dredge, foundOne, see, afloat, search, days, when, asText, brief, lastIdea, plain, same, merge, missing,
  };
})(globalThis);
