// Notes, inventions, the heat of the bath and the watts, without any screen code.
(function (root) {
  const MINUTE = 60e3, DAY = 24 * 60 * MINUTE;
  // What something pays before the heat and a flash of genius
  const NOTE = 50, FUSION = 100, PATENT = 500, EIGHT = 800;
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

  const freshState = () => ({ v: 1, items: [], boil: null, found: null });
  /** What was saved, with anything missing filled in. */
  function revive(text) {
    try {
      const s = JSON.parse(text);
      if (!s || !Array.isArray(s.items)) return freshState();
      const items = s.items.filter((x) => x && typeof x.id === 'string');
      return { ...freshState(), ...s, items: items.sort(byId) };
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

  // ---- Heat and watts ----
  // Everything follows from the notes, so two devices would agree on it, and draining a note takes its watts back.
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
    const item = put(s, { id: newId(now), kind: 'note', text: words, made: now, at: now, ...payFor(s, now, NOTE, roll), ...more });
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
    return structuredClone({ v: 1, items: [...items.values()].sort(byId), boil: fires(a.boil || null, b.boil || null), found: lost(a.found || null, b.found || null) });
  }
  /** What [theirs] lacks, or null. Notes it does not hold only count with [all], because a message may hold only some. */
  function missing(merged, theirs, all) {
    const known = new Map(theirs.items.map((x) => [x.id, x]));
    const items = merged.items.filter((x) => (known.has(x.id) ? !same(x, known.get(x.id)) : all));
    return items.length || !same([merged.boil, merged.found], [theirs.boil, theirs.found]) ? { ...merged, items } : null;
  }

  root.Logic = {
    MINUTE, DAY, NOTE, FUSION, PATENT, EIGHT, WARM, BOIL, IDEAS, LONGEST, dayKey, clock, freshState, revive, live, find, isMix, titleOf, twin, heat, watts, add, fuse, change, patent, patents, patentNo,
    drain, putBack, usedIn, light, boiling, putOut, dredge, foundOne, see, afloat, search, days, when, asText, brief, plain, same, merge, missing,
  };
})(globalThis);
