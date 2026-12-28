const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
for (const f of ['geom', 'model', 'mindmap', 'diagram', 'sync', 'link', 'qr', 'help']) require(path.join(__dirname, '../js', f + '.js'));
const AC = globalThis.AC;
const note = (id, more) => ({ id, type: 'note', x: 0, y: 0, w: 100, h: 100, text: '', fill: '#f6d97a', z: 1, ...more });
function side(host, els, mode = 'free') {
  const p = { board: new AC.Board(AC.cleanElements(els)) };
  p.sync = new AC.Sync({ board: () => p.board, show: l => p.board.apply(l), host, els, mode });
  p.board.oncommit = l => { p.op = p.sync.local(l); };
  p.edit = (id, set) => { p.board.edit(id, set); p.board.commit(); return p.op; };
  return p;
}

test('two changes to the same element end the same for both, in the order of the relay', () => {
  const els = [note('a')], h = side(true, els), g = side(false, els);
  const one = h.edit('a', { x: 10 }), two = g.edit('a', { x: 20, text: 'g' });
  h.sync.ack(one.oid); g.sync.remote(one, true); h.sync.remote(two, false); g.sync.ack(two.oid);
  for (const p of [h, g]) { assert.equal(p.board.get('a').x, 20); assert.equal(p.board.get('a').text, 'g'); }
});
test('a guest changes nothing while the leader leads, nor what is locked', () => {
  const h = side(true, [note('a')], 'lead'); h.sync.remote({ oid: 'x1', p: [{ id: 'a', set: { x: 5 } }] }, false); assert.equal(h.board.get('a').x, 0);
  const l = side(true, [note('a', { lock: true })]);
  l.sync.remote({ oid: 'x2', p: [{ id: 'a', set: { x: 5, lock: null } }] }, false); l.sync.remote({ oid: 'x3', p: [{ id: 'a', del: true }] }, false);
  assert.equal(l.board.get('a').x, 0); assert.equal(l.board.get('a').lock, true);
});
test('the same change sent twice counts once', () => {
  const h = side(true, [note('a')]), op = { oid: 'x1', p: [{ id: 'a', set: { x: 5 } }] };
  h.sync.remote(op, false); const own = h.edit('a', { x: 9 }); h.sync.ack(own.oid); h.sync.remote(op, false); assert.equal(h.board.get('a').x, 9);
});
test('the invitation link keeps the room, the key and whether copies stay', async () => {
  const r = await AC.live.newRoom();
  for (const keep of [true, false]) { const b = AC.live.fromHash(AC.live.toHash({ ...r, keep })); assert.deepEqual([b.room, b.key, b.keep], [r.room, r.key, keep]); assert.ok(!('secret' in b)); }
  assert.ok(!AC.live.toHash({ ...r, keep: true }).includes(r.secret)); assert.ok(!AC.live.fromHash('#s=scurt.x'));
});
test('a QR code has the size of its version and the three corners', () => {
  const m = AC.qr('https://miliesi.github.io/aletheia-canvas/#s=' + 'A'.repeat(22) + '.' + 'B'.repeat(22)), n = m.length;
  assert.equal(n, 41); for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]]) { assert.ok(m[y][x] && m[y + 3][x + 3] && !m[y + 1][x + 1]); }
  assert.throws(() => AC.qr('x'.repeat(300)));
});
test('the help speaks of live sessions only where they exist', () => {
  assert.ok(!AC.help.topics([]).some(t => t.id === 'live')); assert.ok(AC.help.topics([], true).some(t => t.id === 'live'));
});
