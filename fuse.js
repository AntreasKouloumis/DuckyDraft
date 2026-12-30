// Finds the word that matters in a note and melts two of them into one: sandwich and umbrella become Sandbrella.
(function (root) {
  const DULL = new Set(`a about after again all also am an and any app are as at back be because been before being best better big but by can come could did do does doing done down each else even ever every
    few find for from get give go going good great had has have having he her here him his how i idea ideas if im in into is it its ive just keep kind know less let lets like little look lot made make makes making many
    may maybe me might more most much must my need needs never new next no not note now of off on once one only or other our out over own people please put really remember same say see she should so some something
    still such sure take than that the their them then there these they thing things think this those through to too try two under until up us use used using very want wants was way we well were what when where
    which while who why will with within without wont would yes yet you your`.split(/\s+/));
  const ONSETS = new Set('b c d f g h j k l m n p q r s t v w x y z bl br ch cl cr dr dw fl fr gh gl gr kn ph pl pr qu rh sc sch scr sh shr sk sl sm sn sp spl spr squ st str sw th thr tr tw wh wr'.split(' '));
  const CODAS = new Set('b c d f g h k l m n p r s t v w x z ch ck ct ff ft gh ld lf lk ll lm lp ls lt mb mp nch nd ng nk ns nt ph pt rb rd rf rg rk rl rm rn rp rs rst rt sh sk sp ss st tch th tt zz'.split(' '));
  const VOWEL = /[aeiouyαεηιουω]/;
  const bare = (c) => c.normalize('NFD')[0].toLowerCase();

  /** The words of a note that say something, the best one first: long, and late in the sentence. */
  function words(text) {
    const all = (String(text).replace(/https?:\/\/\S+/g, ' ').match(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu) || []).map((w) => w.toLowerCase().replace(/['’]s?$/, '').replace(/['’]/g, ''));
    const list = all.filter((w) => w.length > 2 && !DULL.has(w) && !/^\d+$/.test(w)), use = list.length ? list : all;
    return [...new Set(use.map((w, i) => ({ w, n: Math.min(w.length, 9) + (w.length > 13 ? -4 : 0) + i / 100 })).sort((a, b) => b.n - a.n).map((x) => x.w))];
  }

  /** The word with the ones it belongs to: coaster in "a roller coaster" gives roller coaster. */
  function phrase(text, word) {
    for (const part of String(text).split(/[^\p{L}\p{N}\s'’]+/u)) {
      const all = part.split(/\s+/).filter(Boolean), key = all.map((w) => w.toLowerCase().replace(/['’]s?$/, '').replace(/['’]/g, '')), at = key.indexOf(word); if (at < 0) continue;
      let from = at, to = at + 1; const fits = (i) => key[i] && !DULL.has(key[i]) && !/['’]/.test(all[i]);
      while (fits(from - 1) && all.slice(from - 1, to).join(' ').length <= 28) from--;
      while (fits(to) && all.slice(from, to + 1).join(' ').length <= 28) to++;
      // Names keep their capital, the first word of a sentence does not
      return all.slice(from, to).map((w, i) => (/['’]/.test(w) || from + i === 0 && /^.[^\p{Lu}]*$/u.test(w) ? key[from + i] : w)).join(' ');
    }
    return word;
  }

  /** Where the vowels are, as [start, end). A silent e at the end is none, and neither is the u after a q. */
  function vowels(word) {
    const w = [...word].map(bare), out = [];
    w.forEach((c, i) => {
      const y = c === 'y' && i === 0, qu = c === 'u' && w[i - 1] === 'q';
      const silent = c === 'e' && i === w.length - 1 && i > 1 && !VOWEL.test(w[i - 1]) && !(w[i - 1] === 'l' && !VOWEL.test(w[i - 2])) && w.slice(0, i).some((x) => VOWEL.test(x));
      if (!VOWEL.test(c) || y || qu || silent) return;
      if (out.length && out.at(-1)[1] === i) out.at(-1)[1] = i + 1; else out.push([i, i + 1]);
    });
    return out;
  }
  /** The front parts a word can lend: up to a vowel, or with the consonants after it. */
  function heads(word) {
    const v = vowels(word), out = [];
    v.forEach(([, end], i) => {
      const stop = v[i + 1] ? v[i + 1][0] : word.length;
      let coda = 0;
      for (let k = end + 1; k <= stop; k++) if (CODAS.has(word.slice(end, k).toLowerCase())) coda = k;
      if (coda) out.push({ part: word.slice(0, coda), closed: true });
      out.push({ part: word.slice(0, end), closed: false });
    });
    if (!out.some((x) => x.part === word)) out.push({ part: word, closed: !VOWEL.test(bare(word.at(-1))) });
    return out;
  }
  /** The end parts: from a vowel, or with the consonants before it. */
  function tails(word) {
    const v = vowels(word), out = [];
    v.forEach(([start], i) => {
      const from = i ? v[i - 1][1] : 0;
      let onset = start;
      for (let k = start - 1; k >= from; k--) if (ONSETS.has(word.slice(k, start).toLowerCase())) onset = k;
      if (onset < start) out.push({ part: word.slice(onset), open: true });
      if (start > 0) out.push({ part: word.slice(start), open: false });
    });
    if (!out.some((x) => x.part === word)) out.push({ part: word, open: !VOWEL.test(bare(word[0])) });
    return out;
  }

  const capital = (w) => w.charAt(0).toUpperCase() + w.slice(1).replace(/ς(?=\p{L})/gu, 'σ');
  /** All names two words can make, the best first. */
  function blend(a, b) {
    const seen = new Map(), aim = (a.length + b.length) / 2 + 1;
    for (const h of heads(a)) for (const t of tails(b)) {
      const share = h.part.length / a.length + t.part.length / b.length;
      let name = h.part + t.part, n = share - Math.abs(name.length - aim) * .1;
      if (h.part === a && a.length > 4) n -= .45;
      if (t.part === b && b.length > 4) n -= .45;
      if (h.part.length < 3) n -= .35;
      if (t.part.length < 3) n -= .5;
      // A front that stops at a vowel sounds cut off, and two vowels in a row stumble
      if (!h.closed) n -= t.open ? .3 : .6;
      if (h.closed && !t.open) n -= .08;
      if (h.closed && t.open && h.part.length + t.part.length > 11) n -= .15;
      if (h.part.at(-1) === t.part[0]) { name = h.part + t.part.slice(1); n += .25; }
      if (a.includes(name) || b.includes(name) || name.length < 4) continue;
      if (!seen.has(name) || seen.get(name) < n) seen.set(name, n);
    }
    // A shared pair of letters in the middle is the best joint there is
    for (let i = 2; i < a.length - 1; i++) for (let j = 1; j < b.length - 2; j++) {
      if (a.slice(i, i + 2) !== b.slice(j, j + 2)) continue;
      const name = a.slice(0, i) + b.slice(j), n = i / a.length + (b.length - j) / b.length + .3 - Math.abs(name.length - aim) * .1;
      if (!a.includes(name) && !b.includes(name) && name.length > 3 && (!seen.has(name) || seen.get(name) < n)) seen.set(name, n);
    }
    const list = [...seen].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).map(([w]) => capital(w));
    return list.length ? list : [capital(a) + b];
  }

  /**
   * Try number [turn] for two notes: the words it used, a name and a pitch. The first tries use the best words,
   * then the names turn around, then other words get a chance.
   */
  function invent(one, two, turn, pitches) {
    const a = words(one), b = words(two), A = a[0] || 'nothing', B = b[0] || 'nothing', names = [];
    const some = (x, y, n) => blend(x, y).slice(0, n).map((name) => ({ name, words: [x, y] }));
    const best = some(A, B, 4), back = some(B, A, 3).map((x) => ({ ...x, words: [A, B] }));
    best.forEach((x, i) => { names.push(x); if (back[i]) names.push(back[i]); });
    if (b[1]) names.push(...some(A, b[1], 2)); if (a[1]) names.push(...some(a[1], B, 2)); if (a[1] && b[1]) names.push(...some(a[1], b[1], 2));
    const list = names.filter((x, i) => names.findIndex((y) => y.name === x.name) === i), { name, words: [x, y] } = list[turn % list.length];
    const seed = [...x + y].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7), pitch = pitches[(seed + turn * 7) % pitches.length];
    const p = phrase(one, x), q = phrase(two, y);
    return { name, words: [x, y], pitch: pitch.replaceAll('{a}', p).replaceAll('{b}', q).replaceAll('{A}', capital(p)).replaceAll('{B}', capital(q)) };
  }

  root.Fuse = { words, phrase, vowels, heads, tails, blend, invent };
})(globalThis);
