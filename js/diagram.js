// Symbols for sentence diagrams, as polylines inside a w x h box. No DOM here.
(function (AC) {
  'use strict';
  const curve = (x0, x1, h) => Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [x0 + (x1 - x0) * 4 * t * (1 - t), t * h]; });
  const fork = (w, h) => Math.min(h / 2, w * 0.6);
  const leg = w => Math.min(14, w / 3);
  // name, default size, where the writing line lies (0 = top, 1 = bottom), the lines
  const SYM = {
    cross: ['Subiect și predicat', 260, 44, 0.5, (w, h, t) => [[[0, h / 2], [w, h / 2]], [[w * t, 0], [w * t, h]]]],
    tick: ['Complement direct', 150, 18, 1, (w, h) => [[[0, 0], [0, h], [w, h]]]],
    slant: ['Nume predicativ', 150, 18, 1, (w, h) => [[[0, 0], [Math.min(h, w / 2), h], [w, h]]]],
    rise: ['Linie cu ramură în sus', 150, 44, 1, (w, h) => [[[0, h], [w, h]], [[w * 0.25, h], [Math.min(w, w * 0.25 + h), 0]]]],
    angle: ['Unghi', 150, 44, 1, (w, h) => [[[Math.min(h, w), 0], [0, h], [w, h]]]],
    ell: ['Colț', 150, 44, 1, (w, h) => [[[0, 0], [0, h], [w, h]]]],
    mod: ['Determinant sau prepoziție', 150, 48, 1, (w, h) => [[[0, 0], [Math.min(h, w * 0.7), h], [w, h]]]],
    equal: ['Apoziție', 26, 9, 0.5, (w, h) => [[[0, 0], [w, 0]], [[0, h], [w, h]]]],
    infin: ['Infinitiv', 170, 44, 0.5, (w, h) => [[[0, 0], [0, h]], [[0, h / 2], [w, h / 2]], [[Math.min(12, w / 3), h * 0.27], [Math.min(12, w / 3), h * 0.73]]]],
    double: ['Participiu', 150, 22, 1, (w, h) => [[[0, 0], [0, h], [w, h]], [[Math.min(11, w / 3), 0], [Math.min(11, w / 3), h]]]],
    forkl: ['Elemente coordonate, deschis la dreapta', 110, 104, 0.5, (w, h) => [[[w, 0], [fork(w, h), 0], [0, h / 2], [fork(w, h), h], [w, h]], [[fork(w, h), 0], [fork(w, h), h]]]],
    forkr: ['Elemente coordonate, deschis la stânga', 110, 104, 0.5, (w, h) => [[[0, 0], [w - fork(w, h), 0], [w, h / 2], [w - fork(w, h), h], [0, h]], [[w - fork(w, h), 0], [w - fork(w, h), h]]]],
    standd: ['Suport, cu linia sus', 150, 48, 0, (w, h) => { const a = leg(w), k = Math.min(a, h / 2); return [[[w, 0], [a, 0], [a, h - k], [0, h]], [[a, h - k], [2 * a, h]]]; }],
    standu: ['Suport, cu linia jos', 150, 48, 1, (w, h) => { const a = leg(w), k = Math.min(a, h / 2); return [[[0, 0], [a, k], [a, h], [w, h]], [[2 * a, 0], [a, k]]]; }],
    brl: ['Paranteză dreaptă, stânga', 14, 70, 0.5, (w, h) => [[[w, 0], [0, 0], [0, h], [w, h]]]],
    brr: ['Paranteză dreaptă, dreapta', 14, 70, 0.5, (w, h) => [[[0, 0], [w, 0], [w, h], [0, h]]]],
    parl: ['Paranteză rotundă, stânga', 14, 70, 0.5, (w, h) => [curve(w, 0, h)]],
    parr: ['Paranteză rotundă, dreapta', 14, 70, 0.5, (w, h) => [curve(0, w, h)]],
  };
  // Plain lines are ordinary arrows; `free` ones never stick to the words above them.
  const LINES = {
    line: ['Linie orizontală', { heads: 'none', free: true }, true], diag: ['Linie oblică', { heads: 'none', free: true }], arrow: ['Săgeată orizontală', { heads: 'end' }, true], arrowd: ['Săgeată', { heads: 'end' }],
    dots: ['Linie întreruptă orizontală', { heads: 'none', free: true, dash: true }, true], dashd: ['Linie întreruptă oblică', { heads: 'none', free: true, dash: true }],
  };
  const paths = (kind, w, h, t = 0.5) => SYM[kind][4](w, h, t);
  // The box for a new symbol: `a` is where the pointer went down, `b` where it came up.
  function box(kind, a, b) {
    const [, w0, h0, base] = SYM[kind];
    const w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y), x = Math.min(a.x, b.x), small = w < 12 && h < 12;
    if (small) return { x: a.x, y: a.y - h0 * base, w: w0, h: h0 };
    if (h < 14) return { x, y: a.y - h0 * base, w: Math.max(8, w), h: h0 };
    return { x, y: Math.min(a.y, b.y), w: Math.max(8, w < 8 ? w0 : w), h };
  }

  // Word positions for a diagram: one line per clause, with room for lines under the words.
  // `measure(word)` returns { w, h }.
  function layoutWords(text, measure, { x = 0, y = 0, width = 620, gap = 7, pitch = 54 } = {}) {
    const out = []; let cx = x, line = y;
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const m = measure(word);
      if (cx > x && cx + m.w > x + width) { cx = x; line += pitch; }
      out.push({ text: word, x: cx, y: line, w: m.w, h: m.h });
      cx += m.w + gap;
      if (/[,;:.!?…][”"»’)\]]*$/.test(word) && cx - x > 150) { cx = x; line += pitch; }
    }
    return { words: out, bottom: out.length ? out[out.length - 1].y + pitch : y };
  }
  // "Col. 3,1-4" and verse 2 give "Col. 3,2".
  function verseLabel(ref, num) {
    if (!num) return '';
    const m = /^(.*\d\s*[,:.])\s*\d/.exec(ref || '');
    return m ? m[1] + num : num;
  }
  AC.diagram = { SYM, LINES, paths, box, layoutWords, verseLabel };
})(globalThis.AC = globalThis.AC || {});
