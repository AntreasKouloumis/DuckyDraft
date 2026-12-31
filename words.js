// What the duck says, asks and promises. {a} and {b} are the two words of an invention.
(function (root) {
  const LINES = {
    hello: ["Sorry I'm late. What are we inventing?", 'I had it a second ago. Write yours down.', 'Good morning. Or evening. The clock exploded.', "Don't touch the red wire. Which one is red?", 'I invented the snooze button. Hence the time.'],
    empty: ['Empty bath, empty head. Throw something in.'],
    one: ['One note is a bath toy. Two are an accident.'],
    two: ['Now drag one onto the other. Stand back.'],
    jot: [
      'Brilliant. Or soap in my eye.', 'That one floats.', "I was about to say that. Eventually.", "Rome wasn't built in a bath. Amateurs.", "If it's stupid and it floats, it isn't stupid.",
      "Necessity is the mother of invention. I'm the weird uncle.", 'A bird in the bath is worth two in the bush.', 'Slippery. The good ones are.', 'Great minds think alike. Yours types faster.', 'Write it down before it writes you off.',
      'My lawyer will want to see this.', "Don't throw that one out with the bathwater.", 'I think, therefore I drip.', 'Noted. Soaked. Noted again.',
    ],
    heat: ['', '', 'Lukewarm. Like my reviews.', 'Warmer. Somebody open a window.', 'Hot. Strike while the bath is hot.', "Boiling! Jot it like it's hot!"],
    genius: ["Eureka! I'm not even wearing a towel!", 'Eureka! Somebody run through the streets!'],
    fresh: ['Nobody thought of that before. We checked.', 'Original. The machines are purring.', 'A small town just lit up.', 'Harvested. Delicious.'],
    ward: ['It is cold in here. One idea, please.'],
    out: ['Warm water! You are a genius again.'],
    good: ['Ooh. Say that again, slower.', 'That bulb was not even plugged in.'],
    twin: ['You had that idea {when}. It floats right there.'],
    loaded: ['One in. Throw me another.'],
    charge: ['Goggles on. Insurance off.', 'This worked in my head.', 'Stand back. Further. No, further.', "What's the worst that could happen? I kept a list."],
    alive: ["It's alive! It's also due Thursday.", 'Nobody asked for this. Perfect.', 'No bad ideas. Several explosions.', "That's not a bug, that's the lid."],
    patent: ["Patented. Nobody can steal it. Nobody would.", 'Signed, sealed, slightly singed.', "If at first you don't succeed, patent it anyway."],
    drain: ["Down the drain. We don't talk about it."],
    back: ['It crawled back up. They do that.'],
    found: ['Found this behind the boiler.', '1% inspiration, 99% "where did I write that". Here.'],
    nothing: ['Ask you what? Give me a note first.'],
    boil: ['Eight minutes. No thinking, only typing.'],
    eight: ['Eight ideas! I ran out of feathers to count on.'],
    late: ["Time's up. {n} of 8. I was late too."],
    stopped: ['Fire out. {n} of 8. We never speak of the others.'],
  };
  // Seven ways to push an idea around, after SCAMPER by Bob Eberle, which grew out of Alex Osborn's checklist
  const ASKS = {
    Substitute: ['Swap the most expensive part for something from your kitchen. What is it now?', 'Who else could do this job? A child, a goose, a robot?', 'Which part would you replace if it broke today?'],
    Combine: ['Glue it to the last thing you bought. What does it do now?', 'Which two steps could be one?', 'Who already sells the other half of this?'],
    Adapt: ['How did people manage this a hundred years ago?', 'Which animal already does this, and better?', 'Where else has this been solved, in a trade that has nothing to do with yours?'],
    Modify: ['Make it ten times bigger. What breaks first?', 'Make it fit in a pocket. What stays?', 'Do it in a tenth of the time. What do you skip?'],
    'Put to another use': ['Who would misuse this, and is that the better idea?', 'What is it good for after it breaks?', 'What would a school do with it?'],
    Eliminate: ['Remove the part you are proudest of. Does it still work?', 'You may keep one thing about it. Which one?', 'What is in there only because it always was?'],
    Reverse: ['Do it backwards. Who is suddenly happy?', 'How would you make it fail on purpose?', 'What if they came to you, instead of you to them?'],
  };
  const PITCHES = [
    '{A} called in sick. {B} took the shift.', '{A} for people who are afraid of {b}.', '{A} by day, {b} by night.', 'All the joy of {a}, all the paperwork of {b}.',
    'Half {a}, half {b}, fully uninsured.', 'Step one: {a}. Step two: {b}. Step three: run.', '{A} goes in, {b} comes out. Do not stand behind it.', 'Remember {b}? Now with 40% more {a}.',
    'It looks like {b}. It behaves like {a}. It bites.', 'First came {b}. Then came {a}. Then came the fire brigade.', 'Nobody asked for {a} with built-in {b}. Nobody asked for fire either.', 'It is just {b}, but {a} got the budget.',
    'A subscription for {a}, paid in {b}.', '{A}, but only when {b} is not looking.', 'Insert {b}, receive {a}. Returns are version two.', 'Everything you hate about {b}, solved by {a}.',
    'The first {b} you can trust with {a}.', '{A} so good that {b} filed a complaint.',
  ];
  // While a day has no idea yet, the duck gets needier. The same three lines stand in Nags.kt.
  const NAGS = ['Any ideas?', 'Any ideas now?', 'It is fine. I will ask the toaster.'];
  const pick = (list, roll = Math.random) => list[Math.min(list.length - 1, Math.floor(roll() * list.length))];
  const last = {};
  /** A line for a moment, never the same one twice in a row. */
  function line(kind, fill = {}, roll) {
    const all = LINES[kind], list = all.length > 1 ? all.filter((x) => x !== last[kind]) : all, text = pick(list, roll);
    last[kind] = text;
    return text.replace(/\{(\w+)\}/g, (_, k) => fill[k] ?? '');
  }
  const QUESTIONS = Object.entries(ASKS).flatMap(([way, list]) => list.map((text) => ({ way, text })));
  /** A question, another one than [not]. */
  const ask = (not, roll) => pick(QUESTIONS.filter((q) => q.text !== not), roll);
  root.Words = { LINES, NAGS, ASKS, PITCHES, QUESTIONS, line, ask };
})(globalThis);
