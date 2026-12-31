const test = require('node:test'), assert = require('node:assert/strict');
require('../logic.js');
const L = globalThis.Logic, T = new Date(2026, 11, 25, 12).getTime(), MIN = L.MINUTE, DAY = L.DAY;
const dull = () => .9;
const bath = (...texts) => { const s = L.freshState(); texts.forEach((t, i) => L.add(s, T + i, t, {}, dull)); return s; };
const made = { name: 'Sandbrella', words: ['sandwich', 'umbrella'], pitch: 'Half sandwich, half umbrella.' };

test('a note is trimmed, and an empty one is no note', () => {
  const s = L.freshState();
  assert.equal(L.add(s, T, '   \n '), null);
  assert.equal(L.add(s, T, '  a   red\n\n\n\nshoe ').text, 'a red\n\nshoe');
  assert.equal(L.live(s).length, 1);
});
test('notes within ten minutes heat the bath up to 5x, then it cools', () => {
  const s = L.freshState(), paid = [];
  for (let i = 0; i < 7; i++) paid.push(L.add(s, T + i * 9 * MIN, `note ${i}`, {}, dull).pay);
  assert.deepEqual(paid, [100, 100, 150, 200, 250, 250, 250], 'only the first one is fresh');
  assert.equal(L.heat(s, T + 54 * MIN + 1).n, 5);
  assert.deepEqual(L.heat(s, T + 65 * MIN), { n: 1, left: 0 });
});
test('a flash of genius pays 2, 5 or 20 times as much', () => {
  assert.deepEqual([.005, .05, .2, .5].map((r) => L.add(L.freshState(), T, 'x', {}, () => r).crit), [20, 5, 2, 1]);
});
test('the watts follow from what is there, so draining takes them back', () => {
  const s = bath('one', 'two');
  assert.equal(L.watts(s), 150);
  const [two] = L.live(s);
  L.drain(s, T + 5, two.id);
  assert.equal(L.watts(s), 50);
  assert.equal(L.find(s, two.id), undefined);
  L.putBack(s, T + 6, two);
  assert.equal(L.watts(s), 150);
  assert.equal(L.find(s, two.id).text, 'two');
});
test('the same thought is found again, whatever its commas', () => {
  const s = bath('Socks, but for birds!');
  assert.ok(L.twin(s, 'socks but for birds'));
  assert.equal(L.twin(s, 'socks for birds'), undefined);
  assert.equal(L.twin(s, '...'), undefined);
});
test('two notes become an invention and stay', () => {
  const s = bath('sandwich', 'umbrella'), [b, a] = L.live(s), x = L.fuse(s, T + 9, a.id, b.id, made, dull);
  assert.equal(L.live(s).length, 3);
  assert.equal(x.pay, 300);
  assert.deepEqual(L.usedIn(s, a.id), [x]);
});
test('an invention gets its patent once, and only with an explanation', () => {
  const s = bath('sandwich', 'umbrella'), [b, a] = L.live(s), x = L.fuse(s, T + 9, a.id, b.id, made, dull);
  assert.equal(L.patent(s, T + 10, x.id), null);
  assert.equal(L.patent(s, T + 10, a.id), null);
  L.change(s, T + 10, x.id, { text: 'Keeps lunch dry.' });
  assert.equal(L.patent(s, T + 11, x.id).prize, 2000);
  assert.equal(L.patentNo(s, x.id), 1);
  assert.equal(L.patent(s, T + 12, x.id), null);
});
test('eight ideas in eight minutes pay a bonus', () => {
  const s = L.freshState();
  L.light(s, T, ' shoes ');
  for (let i = 0; i < 8; i++) L.add(s, T + i, `shoe ${i}`, {}, dull);
  assert.deepEqual(L.boiling(s, T + 8), { topic: 'shoes', left: L.BOIL - 8, count: 8, over: 'full' });
  assert.equal(L.putOut(s, T + 9).pay, L.EIGHT);
  assert.equal(L.boiling(s, T + 9), null);
  assert.equal(L.live(s).length, 8);
});
test('five ideas in eight minutes pay no bonus, and a late note does not count', () => {
  const s = L.freshState();
  L.light(s, T, '');
  for (let i = 0; i < 5; i++) L.add(s, T + i, `shoe ${i}`, {}, dull);
  L.add(s, T + L.BOIL + 1, 'too late', {}, dull);
  assert.equal(L.boiling(s, T + L.BOIL + 1).count, 5);
  assert.equal(L.boiling(s, T + L.BOIL + 1).over, 'late');
  assert.equal(L.putOut(s, T + L.BOIL + 2), null);
});
test('once a day a note older than three days comes back up', () => {
  const s = bath('old', 'older'), later = T + 4 * DAY;
  assert.equal(L.dredge(s, T + DAY), false);
  assert.equal(L.dredge(s, later, () => 0), true);
  const x = L.foundOne(s);
  assert.equal(L.dredge(s, later + 1), false);
  for (let i = 0; i < 3; i++) L.add(s, later + i, `new ${i}`, {}, dull);
  assert.equal(L.afloat(s, 3)[0], x);
  L.see(s, later, x.id);
  assert.equal(L.foundOne(s), null);
  assert.deepEqual(L.afloat(s, 3).map((y) => y.text), ['new 2', 'new 1', 'new 0']);
});
test('the search wants every word, in any order', () => {
  const s = bath('a red shoe', 'a blue shoe'), [b, a] = L.live(s);
  L.fuse(s, T + 9, a.id, b.id, made, dull);
  assert.deepEqual(L.search(s, 'SHOE red').map((x) => x.text), ['a red shoe']);
  assert.equal(L.search(s, '').length, 3);
  assert.equal(L.search(s, '', 'pending')[0].name, 'Sandbrella');
  assert.equal(L.search(s, 'umbrella').length, 1);
  assert.equal(L.search(s, '', 'patents').length, 0);
});
test('dates read like a person would say them', () => {
  assert.equal(L.when(T, T), 'today');
  assert.equal(L.when(T - 13 * 60 * MIN, T), 'yesterday');
  assert.equal(L.when(T - 12 * DAY, T), '12 days ago');
  assert.equal(L.when(new Date(2026, 2, 3).getTime(), T), '3 Mar 2026');
});
test('everything can be copied as text', () => {
  const s = bath('sandwich', 'umbrella'), [b, a] = L.live(s), x = L.fuse(s, T + 9, a.id, b.id, made, dull);
  L.change(s, T + 10, x.id, { text: 'Keeps lunch dry.' }); L.patent(s, T + 11, x.id);
  assert.equal(L.asText(s), '## 2026-12-25\n\n- **Sandbrella** (sandwich + umbrella, patent 1)\n  Half sandwich, half umbrella.\n  Keeps lunch dry.\n- umbrella\n- sandwich');
});
test('the bubble shows the fire first, then the heat, and nothing when the bath is cold', () => {
  const s = L.freshState(); assert.deepEqual(L.brief(s, T), []);
  L.add(s, T, 'one', {}, dull); assert.deepEqual(L.brief(s, T + MIN), [{ words: '2x', until: T + L.WARM, span: L.WARM, fire: false }]);
  L.light(s, T + MIN, 'socks'); L.add(s, T + 2 * MIN, 'two', {}, dull);
  assert.deepEqual(L.brief(s, T + 3 * MIN), [{ words: '1/8', until: T + MIN + L.BOIL, span: L.BOIL, fire: true }, { words: '3x', until: T + 2 * MIN + L.WARM, span: L.WARM, fire: false }]);
  assert.deepEqual(L.brief(s, T + 10 * MIN).map((x) => x.words), ['3x']);
  assert.deepEqual(L.brief(s, T + 12 * MIN), []);
});
/** Both orders have to give the same. */
const both = (a, b) => { const x = L.merge(a, b); assert.deepEqual(x, L.merge(b, a)); assert.deepEqual(L.merge(x, a), x); assert.deepEqual(L.merge(x, b), x); return x; };
test('two copies merge to the same bath, whatever the order', () => {
  const a = bath('one', 'two'), b = structuredClone(a), [two, one] = L.live(a);
  L.change(a, T + 10, one.id, { text: 'one, better' }); L.change(b, T + 9, one.id, { text: 'one, worse' });
  L.drain(b, T + 11, two.id); L.add(b, T + 12, 'three', {}, dull);
  assert.deepEqual(L.live(both(a, b)).map((n) => n.text), ['three', 'one, better']);
  const c = structuredClone(a), d = structuredClone(a); c.items[0].text = 'c'; d.items[0].text = 'd'; c.items[0].seen = 5;
  const x = both(c, d).items[0]; assert.equal(x.text, 'd'); assert.equal(x.seen, 5, 'opening a note is no change of it');
});
test('a fire burns on both, and out on one it is out on both', () => {
  const a = bath('one'); L.light(a, T + MIN, 'socks'); const b = structuredClone(a);
  for (let i = 0; i < 4; i++) { L.add(a, T + MIN + i, `a${i}`, {}, dull); L.add(b, T + MIN + i, `b${i}`, {}, dull); }
  const x = both(a, b), y = structuredClone(x), before = L.watts(x); assert.equal(L.boiling(x, T + 2 * MIN).over, 'full');
  L.putOut(x, T + 2 * MIN); L.putOut(y, T + 3 * MIN); assert.equal(L.watts(both(x, y)), before + L.EIGHT, 'the bonus counts once');
  assert.equal(L.boiling(both(x, a), T + 2 * MIN), null);
  L.light(y, T - MIN, 'later'); assert.equal(L.boiling(both(x, y), T + 2 * MIN).topic, 'later', 'a new one wins, even with a clock set back');
  assert.equal(L.boiling(both(y, L.freshState()), T - 5 * MIN).left, L.BOIL);
});
test('a note pulled out of the fire stops counting until it is back', () => {
  const s = bath(); L.light(s, T, ''); const x = L.add(s, T + 1, 'x', {}, dull);
  L.drain(s, T + 2, x.id); assert.equal(L.boiling(s, T + 3).count, 0); L.putBack(s, T + 4, x); assert.equal(L.boiling(s, T + 5).count, 1);
});
test('both devices show the same lost note, until one of them opens it', () => {
  const a = bath('one', 'two'), b = structuredClone(a), later = T + 4 * DAY;
  L.dredge(a, later, () => 0); L.dredge(b, later, () => .99); assert.notEqual(a.found.id, b.found.id);
  const x = both(a, b), y = structuredClone(x); assert.ok(L.foundOne(x)); L.see(y, later + 1, x.found.id); assert.equal(L.foundOne(both(x, y)), null); assert.equal(L.foundOne(both(b, y)), null);
  L.dredge(b, later + DAY, () => 0); assert.equal(both(b, y).found.day, L.dayKey(later + DAY));
});
test('only what the other one lacks travels', () => {
  const a = bath('one', 'two'), b = structuredClone(a); assert.equal(L.missing(a, b, true), null);
  const x = L.add(a, T + 9, 'three', {}, dull);
  assert.deepEqual(L.missing(a, b, true).items, [x]); assert.equal(L.missing(a, b, false), null, 'a message with some notes says nothing about the rest');
  L.light(b, T, ''); assert.deepEqual(L.missing(L.merge(a, b), a, true).items, []);
});
test('what was saved comes back, and rubbish does not break anything', () => {
  const s = bath('one');
  assert.ok(L.same(L.revive(JSON.stringify(s)), s));
  for (const bad of [null, '', '{', '[]', '{"items":3}', '{"items":[null,{"id":4}]}']) assert.equal(L.live(L.revive(bad)).length, 0);
});

// ---- The farm ----
const day = (d, h = 12) => new Date(2026, 10, d, h).getTime();
test('a fresh idea pays double, one like an earlier one does not', () => {
  const s = L.freshState(); assert.equal(L.add(s, day(1), 'a toaster for socks', {}, dull).pay, 100);
  assert.equal(L.add(s, day(2), 'toasters', {}, dull).pay, 50); assert.equal(L.add(s, day(3), 'a museum for bad smells', {}, dull).pay, 100); assert.equal(L.add(s, day(4), '!!!', {}, dull).pay, 50);
  assert.equal(L.add(s, day(5), 'ένα μουσείο για κακές μυρωδιές', {}, dull).pay, 100, 'in any language');
});
test('every new idea wins the day, and five fill its square', () => {
  const s = L.freshState(); for (let i = 0; i < 3; i++) L.add(s, day(1) + i, `idea ${i}`, {}, dull); L.fuse(s, day(2), 'a', 'b', made, dull);
  assert.deepEqual(L.daily(s).of('2026-11-01'), { v: .6, met: true }); assert.equal(L.daily(s).of('2026-11-02').met, false, 'an invention alone is no new idea');
});
test('three silent days cost a rank and end in the Consumer ward, one idea gets you out', () => {
  const s = L.freshState(); s.game.from = '2026-11-01'; const x = L.add(s, day(1), 'a lamp', {}, dull); s.items = [{ ...x, pay: 70000 }];
  assert.deepEqual([L.farm(s, day(2)).rank, L.farm(s, day(2)).ward], [2, false]);
  // The first freeze covers the 2nd, so the silence counts from the 3rd
  assert.equal(L.farm(s, day(5)).ward, false); const f = L.farm(s, day(6)); assert.deepEqual([f.ward, f.rank, f.base], [true, 1, 2]);
  L.add(s, day(6), 'umbrella', {}, dull); assert.deepEqual([L.farm(s, day(6)).ward, L.farm(s, day(6)).rank], [false, 1]);
  L.add(s, day(7), 'karaoke', {}, dull); L.add(s, day(8), 'pillow', {}, dull); assert.equal(L.farm(s, day(8)).rank, 2, 'three days with an idea bring the rank back');
  const old = L.freshState(); old.game.from = '2026-11-20'; L.add(old, day(1), 'a lamp', {}, dull); assert.equal(L.farm(old, day(20)).ward, false, 'nobody starts in the ward');
});
test('the harvest of a day is always the same', () => {
  const s = L.freshState(); assert.equal(L.harvest(s, '2026-11-01'), null); L.add(s, day(1), 'a lamp', {}, dull); L.add(s, day(1) + 9, 'a museum for bad smells', {}, () => .005);
  const h = L.harvest(s, '2026-11-01'); assert.equal(h.ideas, 2); assert.equal(h.pay, 100 + 100 * 2 * 20); assert.equal(h.best, 'a museum for bad smells'); assert.deepEqual(L.harvest(s, '2026-11-01'), h); assert.ok(h.things >= 1);
});
test('the achievements of the farm', () => {
  const s = L.freshState(); assert.equal(L.feats(s).first, false); const a = L.add(s, day(1), 'toaster', {}, dull), b = L.add(s, day(2), 'umbrella', {}, dull); assert.deepEqual(L.feats(s), { first: true, stream: false, glitch: false, thirty: false });
  const m = L.fuse(s, day(2), a.id, b.id, made, dull); L.change(s, day(2), m.id, { text: 'dry toast' }); assert.equal(L.feats(s).glitch, false); L.patent(s, day(2), m.id); assert.equal(L.feats(s).glitch, true);
  for (let i = 0; i < 25; i++) L.add(s, day(3) + i, `n ${i}`, {}, dull); assert.equal(L.feats(s).stream, true);
});

test('the last idea tells the reminders which day to leave in peace', () => {
  const s = L.freshState(); assert.equal(L.lastIdea(s), ''); L.add(s, day(3), 'lamp', {}, dull); L.add(s, day(2), 'pillow', {}, dull); assert.equal(L.lastIdea(s), '2026-11-03');
});
