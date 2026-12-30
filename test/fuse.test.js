const test = require('node:test'), assert = require('node:assert/strict');
require('../fuse.js'); require('../words.js');
const { words, phrase, vowels, blend, invent } = globalThis.Fuse, { PITCHES } = globalThis.Words;

test('the word that matters is long and late in the sentence', () => {
  assert.equal(words('An app that waters my plants')[0], 'plants');
  assert.equal(words('sandwich')[0], 'sandwich');
  assert.equal(words('what if we just had more of it')[0], 'more');
  assert.equal(words("The neighbour's cat, see https://example.com/umbrella")[0], 'neighbour');
  assert.deepEqual(words('!!!'), []);
});
test('a pitch uses the whole thing, not half of it', () => {
  assert.equal(phrase('a roller coaster', 'coaster'), 'roller coaster');
  assert.equal(phrase('umbrella', 'umbrella'), 'umbrella');
  assert.equal(phrase('an app that waters my plants', 'plants'), 'plants');
  assert.equal(phrase('soup. Dentist chair', 'dentist'), 'dentist chair');
  assert.equal(phrase('A trip to Rome', 'rome'), 'Rome');
  assert.equal(phrase('Breakfast', 'breakfast'), 'breakfast');
  assert.equal(phrase('!!!', 'nothing'), 'nothing');
});
test('a silent e is no vowel, and neither is the u of qu', () => {
  assert.equal(vowels('cake').length, 1);
  assert.equal(vowels('table').length, 2);
  assert.equal(vowels('quilt').length, 1);
  assert.equal(vowels('umbrella').length, 3);
});
test('names sound like one word', () => {
  assert.equal(blend('sandwich', 'umbrella')[0], 'Sandbrella');
  assert.equal(blend('smells', 'elevator')[0], 'Smellevator');
  assert.equal(blend('drone', 'pizza')[0], 'Dronizza');
  assert.equal(blend('chocolate', 'teapot')[0], 'Chocolateapot');
});
test('a name is never one of its own words', () => {
  const list = ['cat', 'spreadsheet', 'ice', 'fire', 'piano', 'elevator', 'yoga', 'taxes', 'x', '42'];
  for (const a of list) for (const b of list) if (a !== b) for (const name of blend(a, b)) assert.ok(![a, b].includes(name.toLowerCase()), `${a} + ${b}: ${name}`);
});
test('every other try brings another name and another pitch', () => {
  const tries = Array.from({ length: 6 }, (_, i) => invent('sandwich', 'umbrella', i, PITCHES));
  assert.equal(new Set(tries.map((x) => x.name)).size, 6);
  for (let i = 1; i < 6; i++) assert.notEqual(tries[i].pitch, tries[i - 1].pitch);
});
test('a pitch has no gaps, also for notes without words', () => {
  for (const [a, b] of [['sandwich', 'umbrella'], ['!!!', '???'], ['42', 'x']]) for (let i = 0; i < PITCHES.length; i++) { const x = invent(a, b, i, PITCHES); assert.ok(x.name && !/[{}]|undefined/.test(x.pitch), x.pitch); }
});
test('the same two notes give the same invention', () => {
  assert.deepEqual(invent('sandwich', 'umbrella', 2, PITCHES), invent('sandwich', 'umbrella', 2, PITCHES));
});
