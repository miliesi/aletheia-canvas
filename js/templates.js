// Starting content for new boards, placed around (0, 0).
(function (AC) {
  'use strict';
  const C = { navy: '#0f1e33', gold: '#a87a1d', brick: '#8a2f2f', green: '#3f6b45', blue: '#2f6296', plum: '#6b4a86' };
  const make = () => { const out = []; let z = 1; return { out, add: e => { const el = { id: AC.uid(), z: z++, ...e }; out.push(el); return el; } }; };
  const text = (x, y, t, fs, more) => ({ type: 'text', x, y, w: 300, h: fs * 1.32, text: t, fs, color: C.navy, ...more });
  const link = (a, as, b, bs, t) => ({ type: 'arrow', a: { x: 0, y: 0, id: a.id, side: as }, b: { x: 0, y: 0, id: b.id, side: bs }, style: 'curve', heads: 'end', sw: 2.5, color: C.navy, ...(t ? { text: t } : {}) });

  function brainstorm() {
    const { out, add } = make();
    add(text(-400, -330, 'Întrebarea noastră', 34, { bold: true }));
    ['#f6d97a', '#b9d3a0', '#a9c8e0', '#f2b48c'].forEach((fill, i) => add({ type: 'note', x: -400 + i * 205, y: -240, w: 185, h: 185, fill, text: i ? '' : 'Scrie prima idee' }));
    return out;
  }
  function passage() {
    const { out, add } = make();
    add(text(-310, -250, 'Pasajul', 32, { bold: true }));
    [['Observații', '#a9c8e0', -40], ['Întrebări', '#f6d97a', 165], ['Aplicații', '#b9d3a0', 370]].forEach(([t, fill, y]) => add({ type: 'note', x: 400, y: y - 150, w: 185, h: 185, fill, text: t }));
    return out;
  }
  function mind() {
    const { out, add } = make();
    const root = add({ type: 'node', x: -80, y: -30, w: 160, h: 60, text: 'Tema', color: C.navy, ord: 0, side: 1 });
    [['Ramura 1', C.brick, 1], ['Ramura 2', C.blue, 1], ['Ramura 3', C.green, -1], ['Ramura 4', C.gold, -1]].forEach(([t, color, side], i) => add({ type: 'node', x: side * 200, y: i * 40, w: 110, h: 40, text: t, color, side, ord: i, parent: root.id }));
    return out;
  }
  function concept() {
    const { out, add } = make();
    const s = (x, y, t, fill) => add({ type: 'shape', kind: 'round', x, y, w: 190, h: 82, text: t, fill, stroke: C.navy, sw: 2 });
    const a = s(-95, -210, 'Conceptul principal', '#f3dfae'), b = s(-340, 40, 'Concept', '#fffdf8'), c = s(150, 40, 'Concept', '#fffdf8');
    add(link(a, 's', b, 'n', 'duce la')); add(link(a, 's', c, 'n', 'include'));
    return out;
  }
  AC.templates = [
    { id: 'blank', name: 'Tablă goală', about: 'Pornești de la zero', make: () => [] },
    { id: 'brainstorm', name: 'Brainstorming', about: 'Carduri colorate', make: brainstorm },
    { id: 'passage', name: 'Text biblic', about: 'Pasajul împărțit în blocuri', make: passage, then: 'passage' },
    { id: 'mind', name: 'Hartă mentală', about: 'O temă și ramurile ei', make: mind },
    { id: 'concept', name: 'Hartă conceptuală', about: 'Concepte legate prin săgeți', make: concept },
  ];
})(globalThis.AC = globalThis.AC || {});
