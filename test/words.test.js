const test = require('node:test'), assert = require('node:assert/strict');
require('../words.js');
const W = globalThis.Words, all = [...Object.values(W.LINES).flat(), ...W.QUESTIONS.map((q) => q.text), ...W.PITCHES];

test('nobody says the same thing twice in a row', () => {
  for (let i = 0, before = ''; i < 60; i++) { const now = W.line('jot'); assert.notEqual(now, before); before = now; }
  const q = W.QUESTIONS[0].text;
  for (let i = 0; i < 60; i++) assert.notEqual(W.ask(q).text, q);
});
test('the gaps get filled', () => {
  assert.equal(W.line('twin', { when: 'yesterday' }), 'You had that idea yesterday. It floats right there.');
  assert.match(W.line('late', { n: 5 }), /5 of 8/);
});
test('every line fits on the bath and has no dash', () => {
  for (const t of all) { assert.ok(!/[–—]/.test(t), t); assert.ok(t.length <= 90, t); }
  for (const p of W.PITCHES) assert.ok(/\{a\}|\{A\}/.test(p) && /\{b\}|\{B\}/.test(p), p);
});
