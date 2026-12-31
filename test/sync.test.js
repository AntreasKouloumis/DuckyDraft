const test = require('node:test');
const assert = require('node:assert');
require('../logic.js');
require('../sync.js');
const L = globalThis.Logic, S = globalThis.Sync;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check) { for (let i = 0; i < 1500; i++) { if (check()) return; await wait(10); } assert.fail('Took too long'); }

// The relay in memory: the same rules as the real one, and it keeps what passes through.
function relay() {
  const rooms = {}, seen = [];
  const open = (url) => {
    const [, role, room] = /\/(pc|phone)\/([\w-]{22})$/.exec(url), r = rooms[room] = rooms[room] || {}, other = role === 'pc' ? 'phone' : 'pc';
    const ws = {
      readyState: 0,
      say(data) { setTimeout(() => ws.readyState === 1 && !ws.dead && ws.onmessage({ data })); },
      send(data) { if (ws.dead) return; if (data === 'ping') { ws.say('pong'); return; } seen.push(data); if (r[other]) r[other].say(data.buffer.slice(0)); },
      close(code) { if (ws.readyState === 3) return; ws.readyState = 3; if (r[role] === ws) { delete r[role]; if (r[other]) r[other].say('off'); } setTimeout(() => ws.onclose({ code })); },
    };
    setTimeout(() => {
      if (r[role]) r[role].close(4000);
      r[role] = ws; ws.readyState = 1;
      ws.say(r[other] ? 'on' : 'off');
      if (r[other]) r[other].say('on');
    });
    return ws;
  };
  return { open, seen, rooms };
}
function device(role, link, net, state = L.freshState()) {
  const d = { state, on: false, dropped: false };
  d.sync = S.start({ link, role, open: net.open, get: () => d.state, put: (s) => { d.state = s; }, status: (on) => { d.on = on; }, dropped: () => { d.dropped = true; } });
  // The page changes its state in place, so this does too
  d.do = (what, ...x) => { const r = L[what](d.state, Date.now(), ...x); d.sync.push(); return r; };
  d.has = (text) => L.live(d.state).some((x) => x.text === text);
  return d;
}
const newLink = () => ({ host: 'relay.test', secret: S.secret() });
const two = async (a, b) => {
  const net = relay(), link = newLink(), pc = device('pc', link, net, a), phone = device('phone', link, net, b);
  await until(() => pc.on && phone.on && L.same(pc.state, phone.state));
  return { net, link, pc, phone, end() { pc.sync.stop(); phone.sync.stop(); } };
};
const bath = (...texts) => { const s = L.freshState(); texts.forEach((t, i) => L.add(s, Date.now() - 9000 + i, t)); return s; };

test('two devices meet, exchange what they have and then every change', async () => {
  const { net, pc, phone, end } = await two(bath('sandwich'), bath('umbrella'));
  assert.equal(L.live(pc.state).length, 2);
  phone.do('add', 'karaoke');
  await until(() => pc.has('karaoke'));
  const count = net.seen.length;
  await wait(400);
  assert.equal(net.seen.length, count, 'equal devices stay quiet');
  assert.equal(net.seen.some((d) => Buffer.from(d).toString('latin1').includes('sandwich')), false, 'the relay sees no note');
  end();
});

test('editing, fusing, patenting, draining and putting back arrive in both directions', async () => {
  const { pc, phone, end } = await two();
  for (const [from, to] of [[pc, phone], [phone, pc]]) {
    const same = () => until(() => L.same(from.state, to.state)), a = from.do('add', 'sandwich'), b = from.do('add', 'umbrella');
    const x = from.do('fuse', a.id, b.id, { name: 'Sandbrella', words: ['sandwich', 'umbrella'], pitch: 'Dry lunch.' });
    from.do('change', x.id, { text: 'It keeps lunch dry.' }); from.do('patent', x.id); await same();
    assert.equal(L.patents(to.state).length, 1);
    from.do('drain', a.id); await until(() => !L.find(to.state, a.id));
    from.do('putBack', a); await until(() => L.find(to.state, a.id)); await same();
    assert.equal(L.watts(to.state), L.watts(from.state));
    from.do('drain', a.id); from.do('drain', b.id); from.do('drain', x.id); await same();
  }
  end();
});

test('a fire lit on one burns on the other, and its bonus counts once', async () => {
  const { pc, phone, end } = await two();
  phone.do('light', 'socks');
  await until(() => L.boiling(pc.state, Date.now()));
  for (let i = 0; i < 4; i++) { pc.do('add', `pc ${i}`); phone.do('add', `phone ${i}`); }
  await until(() => [pc, phone].every((d) => L.boiling(d.state, Date.now()).over === 'full'));
  pc.do('putOut'); phone.do('putOut');
  await until(() => L.same(pc.state, phone.state));
  assert.equal(pc.state.items.filter((x) => x.kind === 'bonus').length, 1);
  assert.equal(L.boiling(pc.state, Date.now()), null);
  end();
});

test('typing sends a few messages, and the last letter arrives', async () => {
  const { net, pc, phone, end } = await two(bath('x')), { id } = L.live(pc.state)[0], count = net.seen.length;
  for (let i = 0; i < 60; i++) { pc.do('change', id, { text: 'y'.repeat(i + 1) }); await wait(5); }
  await until(() => phone.has('y'.repeat(60)));
  assert.ok(net.seen.length - count < 8, `${net.seen.length - count} messages`);
  end();
});

test('a change on this side survives a message that arrives in the same moment', async () => {
  const { pc, phone, end } = await two();
  phone.do('add', 'one'); await wait(240); pc.do('add', 'two');
  await until(() => pc.has('one') && phone.has('two') && L.same(pc.state, phone.state));
  end();
});

test('a device that was away catches up, and two equal ones only compare', async () => {
  const { net, link, pc, phone } = await two(bath('x'.repeat(1500)));
  phone.sync.stop();
  await until(() => !pc.on);
  net.seen.length = 0;
  let back = device('phone', link, net, phone.state);
  await until(() => pc.on && back.on); await wait(100);
  assert.ok(net.seen.length === 2 && net.seen.every((d) => d.length < 200), 'nothing but two short greetings');
  back.sync.stop(); await until(() => !pc.on);
  pc.do('add', 'later'); await wait(300);
  back = device('phone', link, net, back.state);
  await until(() => back.has('later'));
  pc.sync.stop(); back.sync.stop();
});

test('years of notes travel in parts', async () => {
  const s = L.freshState(); s.items = Array.from({ length: 1500 }, (_, i) => ({ id: `n${String(i).padStart(5, '0')}`, kind: 'note', text: `ä"🦆${i}`.repeat(40), made: i, at: i, heat: 1, crit: 1, pay: 50 }));
  const { net, phone, end } = await two(structuredClone(s));
  assert.ok(L.same(phone.state.items, s.items));
  assert.ok(net.seen.length > 4 && net.seen.every((d) => d.length < 1e6), 'no message is over a megabyte');
  end();
});

test('a phone whose connection died in its sleep gets the change once it wakes', async () => {
  const { net, pc, phone, end } = await two();
  Object.values(net.rooms)[0].phone.dead = true;
  pc.do('add', 'x');
  await wait(400);
  assert.equal(phone.has('x'), false, 'the dead connection swallowed it');
  phone.sync.hurry();
  await until(() => phone.has('x'));
  end();
});

test('a scanned code pairs once and gives a new secret', async () => {
  const net = relay();
  let pc, phone, failed;
  const offer = S.offer('relay.test', (l) => { pc = l; }, net.open);
  S.accept(offer.code, (l) => { phone = l; }, (e) => { failed = e; }, net.open);
  await until(() => pc && phone);
  assert.deepEqual(pc, phone);
  assert.equal(offer.code.includes(pc.secret), false);
  for (const bad of ['https://example.com', offer.code.replace('duckydraft', 'habithell')]) { failed = ''; S.accept(bad, () => {}, (e) => { failed = e; }, net.open); assert.equal(failed, 'That is not a DuckyDraft code.'); }
  offer.stop();
});

test('a message with the wrong key changes nothing, and unpairing reaches the other side', async () => {
  const { net, pc, phone } = await two(), room = Object.values(net.rooms)[0], before = JSON.stringify(pc.state);
  room.pc.say(crypto.getRandomValues(new Uint8Array(200)).buffer);
  await wait(30);
  assert.equal(JSON.stringify(pc.state), before);
  phone.sync.forget();
  await until(() => pc.dropped);
  await wait(450);
  pc.sync.stop();
});

test('each device learns the name of the other', async () => {
  const net = relay(), link = newLink(), heard = {};
  const side = (role, name) => S.start({ link, role, name, open: net.open, get: () => L.freshState(), put() {}, status() {}, dropped() {}, named: (n) => { heard[role] = n; } });
  const pc = side('pc', 'MSI'), phone = side('phone', 'x'.repeat(60));
  await until(() => heard.pc && heard.phone);
  assert.deepEqual(heard, { phone: 'MSI', pc: 'x'.repeat(40) });
  pc.stop(); phone.stop();
});

test('what is bought in the wardrobe arrives, again and again', async () => {
  const { pc, phone, end } = await two();
  for (const [from, to, id] of [[pc, phone, 'crown'], [phone, pc, 'laser'], [phone, pc, 'gum']]) { from.state.game.own[id] = { price: 1, at: Date.now() }; from.sync.push(); await until(() => to.state.game.own[id]); }
  end();
});
