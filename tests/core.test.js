// Run with: node --test tests/
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
for (const f of ['geom', 'model', 'passage', 'mindmap', 'diagram', 'minimap', 'help']) require(path.join(__dirname, '../js', f + '.js'));
const AC = globalThis.AC;
const { Board, geom: G, passage, mind, diagram, cleanElements } = globalThis.AC;
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m || ''} ${a} != ${b}`);
const shape = (id, x, y, more) => ({ id, type: 'shape', kind: 'rect', x, y, w: 100, h: 60, text: '', fill: 'none', stroke: '#0f1e33', sw: 2, z: 1, ...more });
const arrow = (a, b, more) => ({ id: 'ar', type: 'arrow', a, b, style: 'straight', heads: 'end', sw: 2, color: '#0f1e33', z: 2, ...more });

test('a pinned arrow end stays on its connector after move, resize, rotate and change of shape', () => {
  const b = new Board([shape('s', 0, 0), shape('t', 400, 0), arrow({ id: 's', side: 'e', x: 0, y: 0 }, { id: 't', side: 'w', x: 0, y: 0 })]);
  const end = () => G.arrowGeom(b.get('ar'), b.get).a;
  near(end().x, 100); near(end().y, 30);
  b.edit('s', { x: 50, y: 20 }); near(end().x, 150); near(end().y, 50);
  b.edit('s', { w: 200, h: 100 }); near(end().x, 250); near(end().y, 70);
  b.edit('s', { rot: Math.PI / 2 }); near(end().x, 150); near(end().y, 170);
  for (const kind of globalThis.AC.KINDS) {
    b.edit('s', { kind, rot: null });
    const c = G.connector(b.get('s'), 'e');
    near(end().x, c.x, kind); near(end().y, c.y, kind);
    assert.ok(G.distToPath([...G.outline(b.get('s')), G.outline(b.get('s'))[0]].map(p => G.toWorld(b.get('s'), p)), c) < 0.5, kind + ' connector lies on the outline');
  }
  assert.equal(b.get('ar').a.id, 's');
});
test('an unpinned end leaves through the outline and follows the other element', () => {
  const b = new Board([shape('s', 0, 0), shape('t', 400, 0), arrow({ id: 's', x: 0, y: 0 }, { id: 't', x: 0, y: 0 })]);
  for (const style of ['straight', 'curve', 'elbow']) {
    b.edit('ar', { style }); b.edit('t', { x: 400, y: 0 });
    let g = G.arrowGeom(b.get('ar'), b.get); near(g.a.x, 100, style); near(g.b.x, 400, style);
    b.edit('t', { x: 0, y: 400 }); g = G.arrowGeom(b.get('ar'), b.get); near(g.a.y, 60, style); near(g.b.y, 400, style);
  }
});
test('deleting an element keeps its arrows, and undo attaches them again', () => {
  const b = new Board([shape('s', 0, 0), shape('t', 400, 0), arrow({ id: 's', side: 'e', x: 0, y: 0 }, { id: 't', side: 'w', x: 0, y: 0 })]);
  b.removeMany(['s']); b.commit();
  assert.deepEqual(b.get('ar').a, { x: 100, y: 30 });
  b.undo(); assert.equal(b.get('ar').a.id, 's'); assert.ok(b.get('s'));
  b.redo(); assert.equal(b.get('s'), undefined);
});
test('undo reverts only my fields and keeps what came from elsewhere', () => {
  const b = new Board([shape('s', 0, 0)]);
  b.edit('s', { x: 10 }); b.commit();
  b.apply([{ id: 's', set: { text: 'al altcuiva' } }, { id: 'n', el: shape('n', 1, 1) }]);
  b.undo();
  assert.equal(b.get('s').x, 0); assert.equal(b.get('s').text, 'al altcuiva'); assert.ok(b.get('n'));
});
test('patches bring a second copy to the same state, through undo and redo', () => {
  const a = new Board(), b = new Board(); a.oncommit = p => b.apply(JSON.parse(JSON.stringify(p)));
  const s = a.add(shape('s', 0, 0)); a.commit(); a.edit(s.id, { lock: true, x: 5 }); a.commit(); a.edit(s.id, { lock: null }); a.commit();
  const eq = () => assert.deepEqual([...b.els], JSON.parse(JSON.stringify([...a.els])));
  eq(); a.undo(); eq(); a.undo(); eq(); a.undo(); eq(); assert.equal(b.els.size, 0); a.redo(); a.redo(); a.redo(); eq();
});
test('cancel restores the state and an empty commit adds no undo step', () => {
  const b = new Board([shape('s', 0, 0)]); b.edit('s', { x: 9 }); b.add(shape('q', 1, 1)); b.cancel();
  assert.equal(b.get('s').x, 0); assert.equal(b.els.size, 1); b.edit('s', { x: 0 }); assert.equal(b.commit(), false); assert.equal(b.undoStack.length, 0);
});
test('resizing a rotated element keeps the opposite corner still', () => {
  const el = shape('s', 10, 20, { rot: 0.7 });
  const before = G.toWorld(el, { x: -50, y: -30 });
  const r = { ...el, ...G.resize(el, 'se', { x: 300, y: 260 }, false, 10) };
  const after = G.toWorld(r, { x: -r.w / 2, y: -r.h / 2 }), dragged = G.toWorld(r, { x: r.w / 2, y: r.h / 2 });
  near(before.x, after.x); near(before.y, after.y); near(dragged.x, 300); near(dragged.y, 260);
});
test('mind map: branches do not overlap, sides hold, root stays', () => {
  const n = (id, parent, ord, side) => ({ id, type: 'node', x: 0, y: 0, w: 10, h: 10, text: id, color: '#0f1e33', ord, side, ...(parent ? { parent } : {}) });
  const b = new Board([n('r', null, 0, 1), n('a', 'r', 0, 1), n('b', 'r', 1, 1), n('c', 'r', 2, -1), n('a1', 'a', 0, 1), n('a2', 'a', 1, 1), n('a3', 'a', 2, 1), n('b1', 'b', 0, 1), n('c1', 'c', 0, -1)]);
  mind.layout(b, 'a2', () => ({ w: 80, h: 30 }));
  near(b.get('r').x + 40, 5); near(b.get('r').y + 15, 5);
  const list = [...b.els.values()];
  for (const p of list) for (const q of list) if (p !== q) assert.ok(!G.overlaps(p, q), p.id + ' ' + q.id);
  assert.ok(b.get('c1').x < b.get('c').x && b.get('c').x < b.get('r').x && b.get('a').x > b.get('r').x);
  b.removeMany(['a']); assert.equal(b.els.size, 5);
});
test('passage: verse numbers, other numbers, missing numbers', () => {
  let v = passage.split('1 La început era textul de probă. 2 Au trecut 40 de zile și 3 nopți. 3 Apoi s-a oprit.', 'verses');
  assert.deepEqual(v.map(x => x.num), ['1', '2', '3']); assert.equal(v[1].text, 'Au trecut 40 de zile și 3 nopți.');
  v = passage.split('4 începutul unei fraze 5 care continuă aici', 'verses'); assert.deepEqual(v.map(x => x.num), ['4', '5']);
  v = passage.split('[13] Primul verset. [14] Al doilea, cu 12 oameni. [15] „Al treilea.” https://www.bible.com/x', 'verses');
  assert.deepEqual(v, [{ num: '13', text: 'Primul verset.' }, { num: '14', text: 'Al doilea, cu 12 oameni.' }, { num: '15', text: '„Al treilea.”' }]);
  assert.deepEqual(passage.split('Un rând\nAlt rând', 'verses').map(x => x.text), ['Un rând', 'Alt rând']);
  assert.deepEqual(passage.split('5 Prima propoziție. A doua! 6 A treia?', 'sentences'), [{ num: '5', text: 'Prima propoziție.' }, { num: '', text: 'A doua!' }, { num: '6', text: 'A treia?' }]);
});
test('a damaged or hostile file cannot bring in bad elements', () => {
  const out = cleanElements([null, 5, { id: '<b>', type: 'note' }, { id: 'x', type: 'script' }, { id: 'n1', type: 'note', x: 'a', w: -5, h: Infinity, fill: 'url(x)', text: { a: 1 } },
    { id: 'p', type: 'node', parent: 'q', text: 'p' }, { id: 'q', type: 'node', parent: 'p', text: 'q' }, { id: 'ar', type: 'arrow', a: { id: 'lipsă', x: 1, y: 2 }, b: null }, { id: 'pen', type: 'pen', pts: [] }]);
  const by = Object.fromEntries(out.map(e => [e.id, e]));
  assert.deepEqual(Object.keys(by).sort(), ['ar', 'n1', 'p', 'q']);
  assert.equal(by.n1.x, 0); assert.equal(by.n1.w, 1); assert.equal(by.n1.h, 100); assert.equal(by.n1.fill, '#f6d97a'); assert.equal(by.n1.text, '');
  assert.ok(!by.p.parent || !by.q.parent); assert.deepEqual(by.ar.a, { x: 1, y: 2 });
});
test('font and note border survive a file, and bad values do not', () => {
  const [a, b] = cleanElements([{ id: 'a', type: 'note', font: 'hand', bw: 6, stroke: '#8a2f2f' }, { id: 'b', type: 'note', font: 'url(x)', bw: 'x', stroke: 'red' }]);
  assert.deepEqual([a.font, a.bw, a.stroke], ['hand', 6, '#8a2f2f']);
  assert.deepEqual([b.font, b.bw, b.stroke], [undefined, 1, undefined]);
});
test('every diagram symbol stays inside its box and can be hit on its line', () => {
  for (const [kind, [, w, h]] of Object.entries(diagram.SYM)) {
    for (const [a, b] of [[w, h], [30, 12], [400, 200]]) for (const l of diagram.paths(kind, a, b)) for (const [x, y] of l) assert.ok(x >= -1e-9 && x <= a + 1e-9 && y >= -1e-9 && y <= b + 1e-9, kind);
    const el = { id: 's', type: 'sym', kind, x: 100, y: 50, w, h, rot: 0.4, sw: 2 }, [x, y] = diagram.paths(kind, w, h)[0][0];
    assert.ok(G.hit(el, G.toWorld(el, { x: x - w / 2, y: y - h / 2 }), 1), kind);
  }
});
test('words: order kept, clauses on their own lines, no overlap', () => {
  const { words } = diagram.layoutWords('Dacă ați ales drumul acesta, mergeți până la capăt și nu priviți înapoi niciodată pe cale.', t => ({ w: t.length * 11, h: 26 }), { width: 400 });
  assert.equal(words.map(w => w.text).join(' '), 'Dacă ați ales drumul acesta, mergeți până la capăt și nu priviți înapoi niciodată pe cale.');
  const i = words.findIndex(w => w.text === 'mergeți'); assert.equal(words[i].x, 0); assert.ok(words[i].y > words[i - 1].y);
  for (const p of words) for (const q of words) if (p !== q) assert.ok(!G.overlaps(p, q));
  assert.equal(diagram.verseLabel('Col. 3,1-4', '2'), 'Col. 3,2'); assert.equal(diagram.verseLabel('Coloseni', '2'), '2'); assert.equal(diagram.verseLabel('Col. 3:1', ''), '');
});
test('alignment picks the nearest edge within reach', () => {
  const g = G.align({ x: 103, y: 48, w: 40, h: 20 }, [{ x: 100, y: 70, w: 200, h: 0 }, { x: 500, y: 300, w: 10, h: 10 }], 6);
  assert.deepEqual([g.dx, g.dy, g.x, g.y], [-3, 2, 100, 70]);
  assert.deepEqual(G.align({ x: 0, y: 0, w: 5, h: 5 }, [{ x: 50, y: 50, w: 5, h: 5 }], 6), { dx: 0, dy: 0, x: null, y: null });
});
test('diagram elements survive a file', () => {
  const l = cleanElements([{ id: 's', type: 'sym', kind: 'cross', w: 200, h: 40, t: 0.3, sw: 3 }, { id: 'x', type: 'sym', kind: 'constructor' }, { id: 'w', type: 'text', word: true, pid: 'v1', text: 'har' }, { id: 'l', type: 'arrow', free: true, a: { id: 'w', x: 1, y: 2 }, b: { x: 3, y: 2 } }]);
  assert.deepEqual(l.map(e => e.id), ['s', 'w', 'l']); assert.equal(l[0].t, 0.3); assert.ok(l[1].word && l[1].pid === 'v1'); assert.deepEqual(l[2].a, { x: 1, y: 2 });
});
test('zones: under everything, carry what has its middle inside, grab only by name or edge', () => {
  const z = { id: 'z', type: 'zone', x: 0, y: 0, w: 400, h: 300, z: 9 }, b = new Board([
    { id: 'in', type: 'note', x: 300, y: 100, w: 150, h: 100, z: 1 }, { id: 'out', type: 'note', x: 380, y: 100, w: 150, h: 100, z: 2 }, z,
    { id: 'big', type: 'zone', x: -50, y: -50, w: 600, h: 500, z: 10 }, { id: 'small', type: 'zone', x: 20, y: 60, w: 100, h: 100, z: 0 },
    { id: 'root', type: 'node', x: 100, y: 200, w: 80, h: 40, z: 3 }, { id: 'kid', type: 'node', parent: 'root', x: 700, y: 200, w: 80, h: 40, z: 4 },
  ]);
  assert.deepEqual(b.sorted().map(e => e.id), ['big', 'z', 'small', 'in', 'out', 'root', 'kid']);
  assert.deepEqual(G.inZone(b, z).sort(), ['in', 'kid', 'root', 'small']);
  assert.ok(G.hit(z, { x: 200, y: 15 }, 5)); assert.ok(G.hit(z, { x: 2, y: 200 }, 5)); assert.ok(!G.hit(z, { x: 200, y: 200 }, 5));
});
test('zone, justified text and hand-set size survive a file', () => {
  const [z, n] = cleanElements([{ id: 'z', type: 'zone', text: 'Grupa 1', color: '#3f6b45', w: 300, h: 200, rot: 1 }, { id: 'n', type: 'note', align: 'justify', fit: true, text: 'a' }]);
  assert.deepEqual([z.type, z.text, z.color, z.rot], ['zone', 'Grupa 1', '#3f6b45', undefined]); assert.deepEqual([n.align, n.fit], ['justify', true]);
});
test('card styles survive a file, and bad values do not', () => {
  const good = { bs: 'double', sides: 'tb', corner: 'round', bg: 'grad', ga: 90, sh: 'strong', tt: 'Antet', tl: 'Stânga' };
  const [a, b] = cleanElements([{ id: 'a', type: 'note', ...good }, { id: 'b', type: 'note', bs: 'x', sides: 'bt', corner: 1, bg: 'url(x)', ga: 'x', sh: true, tt: 5, tb: '' }]);
  for (const k in good) assert.equal(a[k], good[k], k);
  assert.deepEqual(Object.keys(b).filter(k => k in good && k !== 'ga'), []); assert.equal(b.ga, 0);
});
test('parallelograms: connectors on the slanted sides, empty corners are outside', () => {
  for (const [kind, m] of [['para', 1], ['paral', -1]]) {
    const el = { id: 'p', type: 'shape', kind, x: 0, y: 0, w: 200, h: 100 };
    const e = G.connector(el, 'e'), w = G.connector(el, 'w');
    assert.ok(Math.abs(e.x - 185) < 0.01 && Math.abs(w.x - 15) < 0.01, kind);
    assert.ok(!G.contains(el, { x: 100 - m * 97, y: 3 })); assert.ok(G.contains(el, { x: 100 + m * 95, y: 3 }));
    assert.equal(cleanElements([el])[0].kind, kind);
  }
});
test('mind map: loose branches stay put, new ones find room, automatic keeps side and order', () => {
  const size = () => ({ w: 80, h: 30 }), n = (id, parent, x, y, more) => ({ id, type: 'node', x, y, w: 80, h: 30, text: id, color: '#0f1e33', ord: 0, side: 1, ...(parent ? { parent } : {}), ...more });
  const b = new Board([n('r', null, 0, 0, { loose: true }), n('a', 'r', 200, 90, { ord: 0 }), n('b', 'r', 210, -70, { ord: 1 }), n('c', 'r', -300, 10, { ord: 2 }), n('a1', 'a', 400, 200)]);
  const spots = () => JSON.stringify([...b.els.values()].map(e => [e.id, e.x, e.y])), before = spots();
  mind.layout(b, 'a', size); assert.equal(spots(), before); assert.equal(b.get('c').side, -1);
  b.add(n('new', 'r', 0, 0, { ord: 3 })); mind.settleNew(b, 'new', size); mind.layout(b, 'r', size);
  for (const e of b.els.values()) if (e.id !== 'new') assert.ok(!G.overlaps(e, b.get('new')), e.id);
  mind.layout(b, 'r', e => ({ w: e.id === 'c' ? 140 : 80, h: 30 })); near(b.get('c').x + 140, -220);
  mind.setLoose(b, 'a1', false, size);
  assert.ok(!b.get('r').loose && b.get('b').y < b.get('a').y && b.get('c').x < b.get('r').x);
  assert.equal(cleanElements([n('q', null, 0, 0, { loose: true })])[0].loose, true);
});
test('layers: one step passes only what overlaps', () => {
  const n = (id, x, z) => ({ id, type: 'note', x, y: 0, w: 100, h: 100, z, text: '' }), order = b => b.sorted().map(e => e.id).join('');
  const b = new Board([n('a', 0, 1), n('b', 500, 2), n('c', 50, 3), n('d', 60, 4)]);
  AC.step(b, new Set(['a']), 1); assert.equal(order(b), 'bcad');
  AC.step(b, new Set(['a']), 1); assert.equal(order(b), 'bcda');
  AC.step(b, new Set(['a']), 1); assert.equal(order(b), 'bcda');
  AC.step(b, new Set(['d', 'a']), -1); assert.equal(order(b), 'bdac');
  const same = new Board([n('a', 0, 0), n('b', 10, 0), n('c', 20, 0)]); AC.step(same, new Set(['a']), 1); assert.equal(order(same), 'bac');
});
test('opacity, hand-drawn and dotted lines survive a file', () => {
  const [a, b, c] = cleanElements([{ id: 'a', type: 'arrow', dash: 'dot', rg: 2, op: 40 }, { id: 'b', type: 'text', rg: 1, op: 0 }, { id: 'c', type: 'shape', rg: 9, op: 100 }]);
  assert.deepEqual([a.dash, a.rg, a.op], ['dot', 2, 40]); assert.deepEqual([b.rg, b.op], [undefined, 10]); assert.deepEqual([c.rg, c.op], [undefined, undefined]);
});
test('small map: a tap picks the element, then what is near, then the zone', () => {
  const b = new Board([{ id: 'z', type: 'zone', x: 0, y: 0, w: 900, h: 600, z: 1, text: '' }, { id: 'a', type: 'note', x: 100, y: 100, w: 100, h: 100, z: 2, text: '' }, { id: 'b', type: 'note', x: 150, y: 100, w: 100, h: 100, z: 3, text: '' }]);
  const at = (x, y, near = 10) => AC.minimap.pick(b, { x, y }, near)?.id;
  assert.equal(at(120, 150), 'a'); assert.equal(at(170, 150), 'b'); assert.equal(at(255, 150), 'b'); assert.equal(at(94, 150), 'a'); assert.equal(at(265, 150), 'z'); assert.equal(at(500, 400), 'z'); assert.deepEqual(b.sorted().map(e => e.id), ['z', 'a', 'b']); assert.equal(at(2000, 0), undefined);
});
test('small map: the whole board fits and stays centered', () => {
  const m = AC.minimap.fitTo({ x: -100, y: 50, w: 1000, h: 200 }, 224, 150, 6);
  assert.ok(Math.abs((-100 - m.x) * m.k - 6) < 1e-6); assert.ok(Math.abs((900 - m.x) * m.k - 218) < 1e-6); assert.ok(Math.abs((150 - m.y) * m.k - 75) < 1e-6);
});
test('help: every entry is complete, every tool is explained, the text is clean', () => {
  const ids = Object.keys(AC.help.TOOL_HELP), src = require('node:fs').readFileSync(path.join(__dirname, '../js/ui.js'), 'utf8');
  const tools = [...src.slice(src.indexOf('const TOOLS = ['), src.indexOf('const HINTS')).matchAll(/\['(\w+)', '([^']+)', '(\w)'/g)].map(m => m.slice(1, 4));
  assert.ok(tools.length > 15); assert.deepEqual(tools.map(t => t[0]).sort(), ids.sort());
  const all = AC.help.topics(tools), items = all.flatMap(t => t.items);
  assert.equal(new Set(all.map(t => t.id)).size, all.length);
  for (const [t, d] of items) { assert.ok(t && d, t); assert.doesNotMatch(t + d, /[\u2014\u2013şţŞŢ]/); }
});
test('help: search ignores marks and case, and needs every word', () => {
  const all = AC.help.topics([]), hit = q => AC.help.search(all, q).flatMap(t => t.items.map(i => i[0]));
  assert.ok(hit('SAGETI').includes('Leagă două elemente')); assert.ok(hit('github').includes('Unde sunt tablele mele')); assert.deepEqual(hit('zzz'), []); assert.deepEqual(hit('  '), []); assert.ok(hit('fisier ipad').length === 1);
});
