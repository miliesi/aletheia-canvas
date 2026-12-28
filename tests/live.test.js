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
test('cards and shapes keep the name of the author, at a limited length', () => {
  const s = { id: 's', type: 'shape', kind: 'diamond', x: 0, y: 0, w: 100, h: 60, by: 'Ana' };
  assert.equal(AC.cleanElement(s).by, 'Ana'); assert.equal(AC.cleanElement({ ...s, by: 'x'.repeat(99) }).by.length, 40); assert.equal(AC.cleanElement(note('n', { by: 'Ion' })).by, 'Ion');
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

test('texts written at the same time are joined', () => {
  const m = AC.mergeText;
  assert.equal(m('1.', '1. b', '1. a'), '1. a b');
  assert.equal(m('L\n1. a', 'L\n1. abc', 'L\n1. a\n2. x'), 'L\n1. abc\n2. x');
  assert.equal(m('L\n1. a', 'L\n1. a\n2. x', 'L\n1. abc'), 'L\n1. abc\n2. x');
  assert.equal(m('unu doi trei', 'unu trei', 'unu doi trei patru'), 'unu trei patru');
  assert.equal(m('unu doi trei', 'UNU doi trei', 'unu doi TREI'), 'UNU doi TREI');
  assert.equal(m('a', 'b', 'a'), 'b'); assert.equal(m('a', 'a', 'c'), 'c'); assert.equal(m('', 'x', ''), 'x');
  assert.equal(m('sterge tot', '', 'sterge tot\nrand nou'), '\nrand nou');
});
test('a text sent while it is written is undone at once, and keeps what others wrote', () => {
  const b = new AC.Board([note('a', { text: 'L' })]); b.run = {};
  for (const t of ['L\n1', 'L\n1.', 'L\n1. a']) { b.edit('a', { text: t }); b.commit(); }
  assert.equal(b.undoStack.length, 1); assert.deepEqual(b.undoStack[0].redo, [{ id: 'a', set: { text: 'L\n1. a' }, was: 'L' }]);
  b.apply([{ id: 'a', set: { text: 'L\n1. a\n2. altul' } }]);
  b.edit('a', { text: 'L\n1. abc\n2. altul' }); b.commit(); b.run = null;
  assert.equal(b.undoStack.length, 1); b.undo(); assert.equal(b.get('a').text, 'L\n2. altul'); b.redo(); assert.equal(b.get('a').text, 'L\n1. abc\n2. altul');
  b.run = {}; b.add(note('n')); b.edit('n', { text: 'x' }); b.commit(); const n = b.undoStack.length; b.removeMany(['n']); b.commit(); assert.equal(b.undoStack.length, n - 1);
});
test('several people write in one list at once: nothing is lost and all see the same', () => {
  let seed = 5; const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
  for (let round = 0; round < 60; round++) {
    const els = [note('a', { text: 'Lista' })], ps = [0, 1, 2].map(i => side(i === 0, els)), order = [], at = [0, 0, 0], want = [];
    ps.forEach((p, i) => { p.line = `\n${i}. om${i} scrie rândul lui`; p.done = 0; want.push(p.line); p.queue = []; p.board.oncommit = l => p.queue.push(p.sync.local(l)); });
    // Each keeps the end of the own row, as a cursor would, and types a few letters at a time.
    const type = (p, i) => { const t = p.board.get('a').text, had = p.line.slice(0, p.done), k = p.done ? t.indexOf(had) + had.length : t.length; assert.ok(!p.done || t.includes(had), `row broken: ${JSON.stringify(t)}`); const add = p.line.slice(p.done, p.done += (p.done ? 1 : 5) + rnd(4)); p.board.edit('a', { text: t.slice(0, k) + add + t.slice(k) }); p.board.commit(); };
    for (let step = 0; step < 4000; step++) {
      const i = rnd(3), p = ps[i], what = rnd(3);
      if (what === 0 && p.done < p.line.length) type(p, i);
      else if (what === 1 && p.queue.length) order.push({ from: i, op: p.queue.shift() });
      else if (at[i] < order.length) { const o = order[at[i]++]; if (o.from === i) p.sync.ack(o.op.oid); else p.sync.remote(o.op, o.from === 0); }
    }
    const texts = ps.map(p => p.board.get('a').text); assert.equal(new Set(texts).size, 1); for (const w of want) assert.ok(texts[0].includes(w), JSON.stringify(texts[0]));
  }
});
test('two branches hung on each other at once: everyone ends with the same map', () => {
  const node = (id, parent) => ({ id, type: 'node', x: 0, y: 0, w: 110, h: 56, text: id, ord: 0, side: 1, color: '#0f1e33', ...(parent ? { parent } : {}) });
  const els = [node('r'), node('a', 'r'), node('b', 'r')], host = side(true, els), g = side(false, els);
  const first = host.edit('a', { parent: 'b' }), second = g.edit('b', { parent: 'a' });
  host.sync.ack(first.oid); g.sync.remote(first, true); host.sync.remote(second, false); g.sync.ack(second.oid);
  for (const id of ['a', 'b']) { assert.deepEqual(g.board.get(id), host.board.get(id)); assert.deepEqual(g.board.get(id), g.sync.base.get(id)); }
  assert.equal(host.board.get('a').parent, 'b');
});

test('every line keeps the names of those who wrote it', () => {
  const s = AC.signLines, A = ['Ana'], I = ['Ion'];
  assert.deepEqual(s('', 'Lista\n1. pâine\n2. ', undefined, 'Ana'), [A, A]);
  assert.deepEqual(s('Lista\n1. \n2. ', 'Lista\n1. \n2. vin', [A], 'Ion'), [A, [], I]);
  assert.deepEqual(s('Rugăciune\nPost', 'Rugăciune zilnică\nPost', [A, I], 'Ion'), [['Ana', 'Ion'], I]);
  assert.deepEqual(s('Pace și bucurie\nPost', 'Pace\n și bucurie\nPost', [A, I], 'Dan'), [A, A, I]);
  assert.deepEqual(s('Unu\nDoi\nTrei', 'Unu\nTrei', [A, I, A], 'Dan'), [A, A]);
  assert.deepEqual(s('Unu\nDoi', 'Zero\nUnu\nDoi', [A, I], ''), [[], A, I]);
  assert.equal(s('fără', 'fără nume', undefined, ''), undefined);
});
test('names from the net are checked', () => {
  const e = AC.cleanElement(note('n', { text: 'a\nb', who: [['x'.repeat(99), 5, 'Ion', 'Ion'], 'rău', ['Dan']] }));
  assert.deepEqual(e.who, [['x'.repeat(40), 'Ion']]);
  for (const who of [[], [[]], {}, 'x', [[''], null]]) assert.ok(!('who' in AC.cleanElement(note('n', { text: 'a\nb', who }))));
});
test('written at the same time, each line has its own name, and undo gives the names back', () => {
  const els = [note('a', { text: 'Lista' })], h = side(true, els), g = side(false, els); h.board.author = 'Ana'; g.board.author = 'Ion';
  const swap = (x, y) => { h.sync.ack(x.oid); g.sync.remote(x, true); h.sync.remote(y, false); g.sync.ack(y.oid); };
  swap(h.edit('a', { text: 'Lista\npâine' }), g.edit('a', { text: 'Lista\nvin' }));
  const all = p => p.board.get('a').text.split('\n').map((l, i) => l + ':' + ((p.board.get('a').who || [])[i] || []).join('+'));
  assert.deepEqual(all(h), ['Lista:', 'pâine:Ana', 'vin:Ion']); assert.deepEqual(all(g), all(h));
  const cut = h.edit('a', { text: 'Lista' }); h.sync.ack(cut.oid); g.sync.remote(cut, true); assert.deepEqual(all(g), ['Lista:']);
  h.board.undo(); h.sync.ack(h.op.oid); g.sync.remote(h.op, true);
  assert.deepEqual(all(h), ['Lista:', 'pâine:Ana', 'vin:Ion']); assert.deepEqual(all(g), all(h));
});
test('in a session without names nobody can put one on the board', () => {
  const h = side(true, [note('a', { text: 'x' })]); h.sync.anon = true;
  h.sync.remote({ oid: 'o1', p: [{ id: 'b', el: note('b', { text: 'y', by: 'Ion', who: [['Ion']] }) }, { id: 'a', set: { text: 'x\nz', who: [[], ['Ion']], by: 'Ion' }, was: 'x' }] }, false);
  for (const id of ['a', 'b']) { const e = h.board.get(id); assert.ok(!('by' in e) && !('who' in e)); } assert.equal(h.board.get('a').text, 'x\nz');
  assert.equal(h.sync.snapshot().anon, true);
});
test('a row deleted while others add rows that begin the same way takes nothing of theirs', () => {
  const m = AC.mergeText;
  assert.equal(m('L\n- vin', 'L', 'L\n- pâine\n- vin\n- miere'), 'L\n- pâine\n- miere');
  assert.equal(m('L\n1.', 'L\n1. abc', 'L\n1. x\n2. y'), 'L\n1. x abc\n2. y');
  assert.equal(m('x\ny', 'y', 'w\nx\ny'), 'w\ny'); assert.equal(m('x\ny', 'y', 'x\ny\nz'), 'y\nz');
});
