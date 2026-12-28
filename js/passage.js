// Splits a pasted Bible passage into verses or sentences. No DOM here.
(function (AC) {
  'use strict';
  const tidy = s => s.replace(/https?:\/\/\S+/g, ' ').replace(/\r/g, '').replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').trim();

  // Verse numbers count up by one, so other numbers in the text ("40 de zile") stay in it.
  function verses(raw) {
    const text = tidy(raw), marks = [];
    const re = /(^|[\s\[(„"“”])(\d{1,3})(?=[\]).:]?\s*[„"“«(\[]?\s*\p{L})/gu;
    const found = [...text.matchAll(re)].map(m => {
      const at = m.index + m[1].length, after = at + m[2].length;
      return {
        n: +m[2], at, after, from: m.index + (/[\[(]/.test(m[1]) ? 0 : m[1].length),
        // A verse number usually follows punctuation or stands before a capital letter; "3 nopți" does neither.
        clear: /[.!?;:,”"»\])]\s*[\[(]?$/.test(text.slice(0, at)) || /^[\]).:]?\s*[„"“«(\[]?\s*\p{Lu}/u.test(text.slice(after)),
      };
    });
    let expect = null;
    found.forEach((k, i) => {
      if (expect === null ? k.at > 3 : k.n !== expect) return;
      if (expect !== null && !k.clear && found.slice(i + 1).some(o => o.n === k.n && o.clear)) return;
      marks.push(k); expect = k.n + 1;
    });
    if (!marks.length) return text.split('\n').filter(Boolean).map(t => ({ num: '', text: t }));
    const out = marks.map((k, i) => ({
      num: String(k.n),
      text: text.slice(k.after, i + 1 < marks.length ? marks[i + 1].from : undefined).replace(/^[\]).:]?\s*/, '').replace(/\s+/g, ' ').trim(),
    }));
    return out.filter(v => v.text);
  }

  function sentences(raw) {
    const out = [];
    for (const v of verses(raw)) {
      const parts = (v.text.match(/[^.!?;]+[.!?;…]*[”"»’)\]]*|[.!?;…]+/g) || [v.text]).map(s => s.trim()).filter(Boolean);
      parts.forEach((t, i) => out.push({ num: i ? '' : v.num, text: t }));
    }
    return out;
  }
  AC.passage = { split: (raw, mode) => (mode === 'sentences' ? sentences(raw) : verses(raw)), verses, sentences };
})(globalThis.AC = globalThis.AC || {});
