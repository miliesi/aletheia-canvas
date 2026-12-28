// Draws elements on a 2D canvas. The screen, PNG export and thumbnails share this code.
(function (AC) {
  'use strict';
  const G = AC.geom;
  const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  const INK = '#0f1e33', PAPER = '#fbf7ee';
  const probe = document.createElement('canvas').getContext('2d');
  // `k` evens out how large the fonts look at the same size; `lh` is the line height.
  const FAMILIES = {
    sans: { css: FONT, k: 1, lh: 1.32 },
    serif: { css: 'Literata, Georgia, "Times New Roman", serif', k: 1.02, lh: 1.36 },
    hand: { css: '"Playwrite RO", "Snell Roundhand", "Segoe Script", cursive', k: 0.86, lh: 1.72 },
  };
  const family = f => FAMILIES[f] || FAMILIES.sans;
  const metrics = (fs, fam) => { const f = family(fam); return { px: fs * f.k, lh: fs * f.k * f.lh, css: f.css }; };
  const font = (fs, weight, italic, fam) => { const m = metrics(fs, fam); return `${italic ? 'italic ' : ''}${weight || 400} ${m.px}px ${m.css}`; };
  // Distance from the middle of a line to its baseline, the same as in the text editor.
  let shifts = {};
  const baseline = (fs, fam) => {
    const key = fam || 'sans';
    if (shifts[key] === undefined) { probe.font = `400 100px ${family(fam).css}`; const m = probe.measureText('A'); shifts[key] = m.fontBoundingBoxAscent ? (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 200 : 0.3635; }
    return shifts[key] * metrics(fs, fam).px;
  };

  let cache = new Map();
  // Breaks only at spaces (never at a hyphen, so "m-a" and "14,6-14" stay whole),
  // or inside a word that is wider than the box.
  function layoutText(text, fs, weight, italic, maxW, fam) {
    const key = `${fam || ''}|${fs}|${weight}|${italic ? 1 : 0}|${Math.round(maxW * 10)}|${text}`;
    let r = cache.get(key);
    if (r) return r;
    probe.font = font(fs, weight, italic, fam);
    const width = s => probe.measureText(s).width;
    const lines = [], last = []; let broken = false, w = 0;
    for (const para of String(text).split('\n')) {
      let line = '';
      for (const word of para.split(' ')) {
        const next = line === '' ? word : line + ' ' + word;
        if (width(next) <= maxW) { line = next; continue; }
        if (line !== '') { lines.push(line); line = ''; }
        if (width(word) <= maxW) { line = word; continue; }
        broken = true;
        for (const ch of word) {
          if (line && width(line + ch) > maxW) { lines.push(line); line = ''; }
          line += ch;
        }
      }
      last[lines.length] = true; lines.push(line);
    }
    for (const l of lines) w = Math.max(w, width(l));
    const lh = metrics(fs, fam).lh;
    r = { lines, last, w, h: lines.length * lh, lh, broken };
    if (cache.size > 6000) cache = new Map();
    cache.set(key, r);
    return r;
  }

  const lum = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const inkOn = fill => (!fill || fill === 'none' || lum(fill) > 0.3 ? INK : '#ffffff');
  const mix = (hex, other, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + parseInt(other.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

  const SHAPE_W = { rect: 0.9, round: 0.9, ellipse: 0.7, diamond: 0.56, triangle: 0.5, hexagon: 0.74, para: 0.68, paral: 0.68 };
  const nodeStyle = d => (d === 0 ? { fs: 21, weight: 700, px: 24, py: 15, max: 300 } : d === 1 ? { fs: 17, weight: 600, px: 17, py: 10, max: 260 } : { fs: 15, weight: 500, px: 13, py: 7, max: 260 });

  // The largest size, up to `fs`, at which the text stays inside its box. It is worked out
  // when drawing, so the text comes back to its own size when the element is made larger.
  function shrink(el, fs, weight, w, h) {
    for (; fs > 3; fs *= 0.94) { const m = layoutText(el.text || '', fs, weight, el.italic, w, el.font); if (m.h <= h + 1 && (!m.broken || fs <= 9)) break; }
    return fs;
  }
  const noteBorder = el => (el.bw === undefined ? 1 : el.bw);
  // Opacity of the element being drawn; every other alpha is a share of it.
  let alpha = 1;

  // ---------- hand-drawn lines ----------
  // Follows `pts` with a slow wobble. The seed is the element's id, so the line does not flicker when it is redrawn.
  function sketch(ctx, pts, closed, el, pass) {
    let seed = 7 + pass * 7919; for (const c of String(el.id)) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), seed | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1; };
    const list = closed ? [...pts, pts[0]] : pts, len = []; let total = 0;
    for (let i = 1; i < list.length; i++) total += len[i] = Math.hypot(list[i].x - list[i - 1].x, list[i].y - list[i - 1].y);
    const amp = Math.min(el.rg === 2 ? 3.6 : 1.7, total / 40), n = Math.max(2, Math.ceil(total / 9)), every = 5, knots = Array.from({ length: Math.ceil(n / every) + 2 }, () => [rnd(), rnd()]);
    ctx.beginPath();
    for (let i = 0, s = 1, done = 0; i <= n; i++) {
      const at = total * i / n;
      while (s < list.length - 1 && done + len[s] < at) done += len[s++];
      const k = len[s] ? Math.min(1, (at - done) / len[s]) : 0, a = list[s - 1], b = list[s], j = Math.floor(i / every), f = (1 - Math.cos(Math.PI * (i % every) / every)) / 2;
      // Open lines meet their ends exactly, so arrows still touch what they point at.
      const ease = closed ? 1 : Math.min(1, at / 24, (total - at) / 24), off = q => (knots[j][q] * (1 - f) + knots[j + 1][q] * f) * amp * ease;
      ctx[i ? 'lineTo' : 'moveTo'](a.x + (b.x - a.x) * k + off(0), a.y + (b.y - a.y) * k + off(1));
    }
  }
  const strokeSketch = (ctx, pts, closed, el, once) => { for (let i = 0; i < (once ? 1 : 2); i++) { sketch(ctx, pts, closed, el, i); ctx.stroke(); } };
  const roundPoints = (x, y, w, h, r) => {
    if (r < 1) return [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
    const out = [];
    for (const [cx, cy, a] of [[x + r, y + r, 2], [x + w - r, y + r, 3], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1]]) for (let i = 0; i <= 6; i++) { const t = (a + i / 6) * Math.PI / 2; out.push({ x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r }); }
    return out;
  };

  // ---------- cards ----------
  const cardFill = el => (el.fill === 'none' ? '#fffdf8' : el.fill);
  const cardStroke = el => el.stroke || mix(cardFill(el), '#000000', 0.32);
  const cardRadius = el => (el.corner === 'square' ? 0 : el.corner === 'round' ? Math.min(90, el.w / 2, el.h / 2) : 5);
  // The strips of a card: header, footer and the labels at its sides. Size of each, 0 when absent.
  function strips(el) {
    const v = Math.min(27, el.h * 0.24), s = Math.min(27, el.w * 0.24);
    return { t: el.tt ? v : 0, b: el.tb ? v : 0, l: el.tl ? s : 0, r: el.tr ? s : 0 };
  }
  // Which strip lies under a board point: 'tt', 'tb', 'tl', 'tr' or null.
  function stripAt(el, p) {
    const q = G.toLocal(el, p), x = q.x + el.w / 2, y = q.y + el.h / 2, s = strips(el);
    return y < s.t ? 'tt' : y > el.h - s.b ? 'tb' : x < s.l ? 'tl' : x > el.w - s.r ? 'tr' : null;
  }
  function drawCard(ctx, el, env) {
    const { w, h } = el, r = cardRadius(el), fill = cardFill(el), line = cardStroke(el), bw = Math.min(noteBorder(el), w / 2, h / 2);
    const body = () => { ctx.beginPath(); ctx.roundRect(0, 0, w, h, r); };
    if (el.bg !== 'clear') {
      ctx.save();
      if (!env.flat && el.sh !== 'none') { const k = el.sh === 'strong' ? 1 : 0; ctx.shadowColor = `rgba(15,30,51,${k ? 0.42 : 0.22})`; ctx.shadowBlur = (k ? 16 : 10) * env.scale; ctx.shadowOffsetX = (k ? 6 : 0) * env.scale; ctx.shadowOffsetY = (k ? 8 : 3) * env.scale; }
      ctx.fillStyle = fill;
      if (el.bg === 'grad') {
        const a = (el.ga || 0) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = (Math.abs(dx) * w + Math.abs(dy) * h) / 2;
        const g = ctx.createLinearGradient(w / 2 - dx * L, h / 2 - dy * L, w / 2 + dx * L, h / 2 + dy * L);
        g.addColorStop(0, mix(fill, '#000000', 0.08)); g.addColorStop(1, mix(fill, '#ffffff', 0.82)); ctx.fillStyle = g;
      }
      body(); ctx.fill(); ctx.restore();
    }
    const s = strips(el);
    if (s.t || s.b || s.l || s.r) {
      ctx.save(); body(); ctx.clip(); ctx.fillStyle = line; ctx.globalAlpha = 0.3 * alpha;
      const mid = h - s.t - s.b;
      ctx.fillRect(0, 0, w, s.t); ctx.fillRect(0, h - s.b, w, s.b); ctx.fillRect(0, s.t, s.l, mid); ctx.fillRect(w - s.r, s.t, s.r, mid);
      ctx.globalAlpha = alpha; ctx.restore();
      const label = (text, len, size, move) => {
        const box = { x: 0, y: 0, w: Math.max(10, len - 16 - (el.corner === 'round' ? r * 0.6 : 0)), h: size }, o = { text, font: el.font };
        ctx.save(); move(); drawText(ctx, o, { ...box, x: -box.w / 2, y: -size / 2, fam: el.font, fs: shrink(o, 14, 700, box.w, size), weight: 700, align: 'center', mid: true, color: el.bg === 'clear' ? INK : inkOn(mix(fill, line, 0.3)) }); ctx.restore();
      };
      if (s.t) label(el.tt, w, s.t, () => ctx.translate(w / 2, s.t / 2));
      if (s.b) label(el.tb, w, s.b, () => ctx.translate(w / 2, h - s.b / 2));
      if (s.l) label(el.tl, mid, s.l, () => { ctx.translate(s.l / 2, s.t + mid / 2); ctx.rotate(-Math.PI / 2); });
      if (s.r) label(el.tr, mid, s.r, () => { ctx.translate(w - s.r / 2, s.t + mid / 2); ctx.rotate(Math.PI / 2); });
    }
    // The border lies inside the edge, so arrows still touch the card at any thickness.
    if (!bw) return;
    ctx.save(); ctx.strokeStyle = line;
    for (const [inset, width] of el.bs === 'double' ? [[bw / 6, bw / 3], [bw * 5 / 6, bw / 3]] : [[bw / 2, bw]]) {
      ctx.lineWidth = width; setDash(ctx, el.bs, width);
      const x1 = w - inset, y1 = h - inset, q = Math.max(0, r - inset);
      if (el.rg) {
        const c = [{ x: inset, y: inset }, { x: x1, y: inset }, { x: x1, y: y1 }, { x: inset, y: y1 }];
        if (!el.sides) strokeSketch(ctx, roundPoints(inset, inset, w - 2 * inset, h - 2 * inset, q), true, el, el.bs);
        else [...'trbl'].forEach((k, i) => { if (el.sides.includes(k)) strokeSketch(ctx, [c[i], c[(i + 1) % 4]], false, { ...el, id: el.id + k }, el.bs); });
        continue;
      }
      if (!el.sides) { ctx.beginPath(); ctx.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, q); ctx.stroke(); continue; }
      // Single sides: each one takes half of the rounded corners next to it.
      const d = Math.PI / 4, tl = [inset + q, inset + q], tr = [x1 - q, inset + q], br = [x1 - q, y1 - q], bl = [inset + q, y1 - q];
      for (const [k, a, b, from] of [['t', tl, tr, 5], ['r', tr, br, 7], ['b', br, bl, 1], ['l', bl, tl, 3]]) {
        if (!el.sides.includes(k)) continue;
        ctx.beginPath(); ctx.arc(a[0], a[1], q, from * d, (from + 1) * d); ctx.arc(b[0], b[1], q, (from + 1) * d, (from + 2) * d); ctx.stroke();
      }
    }
    ctx.restore();
  }
  function setDash(ctx, kind, w) {
    ctx.lineCap = kind === 'dotted' ? 'round' : 'butt';
    ctx.setLineDash(kind === 'dotted' ? [0, w * 2.2] : kind === 'dashed' ? [w * 3, w * 2] : []);
  }

  // The text box of an element, measured from its top-left corner. The editor uses it too.
  function textBox(el, board) {
    const weight = el.bold ? 700 : 400;
    switch (el.type) {
      case 'note': {
        const bw = noteBorder(el), s = strips(el), p = Math.min(15, el.w * 0.1) + bw + (el.corner === 'round' ? cardRadius(el) * 0.25 : 0), y = Math.min(15, el.h * 0.1) + bw, w = Math.max(12, el.w - 2 * p - s.l - s.r), h = Math.max(8, el.h - 2 * y - s.t - s.b - (el.by ? 14 : 0));
        let fs = el.fs;
        if (!fs) for (fs of [30, 26, 22, 19, 17, 15]) { const m = layoutText(el.text, fs, el.bold ? 700 : 500, el.italic, w, el.font); if (m.h <= h && !m.broken) break; }
        fs = shrink(el, fs, el.bold ? 700 : 500, w, h);
        return { fam: el.font, x: p + s.l, y: y + s.t, w, h, fs, weight: el.bold ? 700 : 500, align: el.align || 'center', mid: true, color: el.bg === 'clear' ? INK : inkOn(el.fill) };
      }
      case 'text': return { fam: el.font, x: 0, y: 0, w: el.w, h: el.h, fs: el.fs || 20, weight, align: el.align || 'left', color: el.color };
      case 'shape': {
        const w = el.w * SHAPE_W[el.kind], low = el.kind === 'triangle', h = Math.max(8, low ? el.h * 0.52 : el.h - 12);
        return { fam: el.font, x: (el.w - w) / 2, y: low ? el.h * 0.45 : 6, w, h, fs: shrink(el, el.fs || 18, weight, w, h), weight, align: el.align || 'center', mid: true, color: inkOn(el.fill) };
      }
      case 'block': return { fam: el.font, x: 46, y: 10, w: el.w - 60, h: el.h - 20, fs: el.fs || 19, weight, align: el.align || 'left', color: INK };
      case 'zone': { const h = G.zoneHead(el), w = Math.max(20, el.w - 26); return { fam: el.font, x: 13, y: 0, w, h, fs: shrink(el, el.fs || 18, 700, w, h), weight: 700, align: 'left', mid: true, color: inkOn(el.color) }; }
      case 'node': {
        const d = AC.mind.depth(board, el), s = nodeStyle(d);
        return { fam: el.font, x: s.px, y: s.py, w: el.w - 2 * s.px, h: el.h - 2 * s.py, fs: s.fs, weight: s.weight, align: 'center', mid: true, max: s.max, color: d > 1 ? INK : inkOn(el.color) };
      }
    }
    return null;
  }
  const nodeSize = (el, d) => {
    const s = nodeStyle(d), m = layoutText(el.text || ' ', s.fs, s.weight, false, s.max, el.font);
    return { w: Math.max(d ? 56 : 110, Math.ceil(m.w) + 2 * s.px + 2), h: Math.ceil(m.h) + 2 * s.py };
  };
  // Size changes that an element needs so that its text fits.
  function fitText(el, board) {
    if (el.type === 'text') {
      const fs = el.fs || 20, wt = el.bold ? 700 : 400;
      const m = layoutText(el.text || ' ', fs, wt, el.italic, el.wfix ? el.w : 640, el.font);
      return { w: el.wfix ? el.w : Math.max(el.word ? 8 : 24, Math.ceil(m.w) + 4), h: Math.ceil(m.h) };
    }
    if (el.type === 'note' || el.type === 'shape') {
      // Grows while text is written, unless the size was chosen by hand: then the text shrinks first.
      const own = el.fs || (el.type === 'note' ? 15 : 18), fs = el.fit ? Math.min(9, own) : own; let h = el.h;
      for (let i = 0; i < 6; i++) {
        const t = textBox({ ...el, h, text: '' }, board), m = layoutText(el.text || ' ', fs, t.weight, el.italic, t.w, t.fam);
        if (m.h <= t.h + 1) break;
        h = Math.ceil(el.type === 'note' ? h + m.h - t.h : h * m.h / t.h);
      }
      return h > el.h ? { h } : {};
    }
    const t = textBox(el, board);
    if (!t) return {};
    const m = layoutText(el.text || ' ', t.fs, t.weight, el.italic, t.w, t.fam);
    if (el.type === 'block') return { h: Math.ceil(m.h) + 20 };
    return {};
  }

  function drawText(ctx, el, t) {
    if (!el.text) return;
    const m = layoutText(el.text, t.fs, t.weight, el.italic, t.w, t.fam);
    ctx.font = font(t.fs, t.weight, el.italic, t.fam);
    ctx.fillStyle = t.color; ctx.textAlign = t.align === 'justify' ? 'left' : t.align; ctx.textBaseline = 'alphabetic';
    const x = t.align === 'left' || t.align === 'justify' ? t.x : t.align === 'right' ? t.x + t.w : t.x + t.w / 2;
    let y = t.y + (t.mid ? (t.h - m.h) / 2 : 0) + m.lh / 2 + baseline(t.fs, t.fam);
    m.lines.forEach((l, i) => {
      const parts = t.align === 'justify' && !m.last[i] ? l.split(' ').filter(Boolean) : [];
      if (parts.length < 2) ctx.fillText(l, x, y);
      else {
        // Justified: the free width goes between the words, except on the last line of a paragraph.
        const ws = parts.map(p => ctx.measureText(p).width), gap = (t.w - ws.reduce((a, b) => a + b, 0)) / (parts.length - 1);
        parts.reduce((at, p, j) => { ctx.fillText(p, at, y); return at + ws[j] + gap; }, x);
      }
      y += m.lh;
    });
  }

  // The names of those who wrote, at the first row of every line: right beside the text when all of them have room
  // inside the card or shape, otherwise in the margin. On a map they stand under the branch.
  const WHO = '#8a6212';
  function drawWho(ctx, el, t) {
    const name = (text, x, y, w, align, color = WHO) => drawText(ctx, { text }, { x, y, w, h: 16, fs: 12.5, weight: 600, align, mid: true, color });
    if (el.type === 'node') { const w = Math.max(el.w, 260); name([...new Set(el.who.flat())].join(', '), (el.w - w) / 2, el.h + 2, w, 'center'); return; }
    const m = layoutText(el.text, t.fs, t.weight, el.italic, t.w, t.fam);
    const free = t.align === 'center' ? (t.w - m.w) / 2 : t.align === 'right' ? t.w - m.w : 0, wide = Math.max(...el.who.map(l => layoutText(l.join(', '), 12.5, 600, false, 600).w));
    const inside = wide + 14 <= free, right = inside ? t.x + free - 12 : -10 - (el.type === 'shape' && el.stroke !== 'none' ? el.sw / 2 : 0);
    let y = t.y + (t.mid ? (t.h - m.h) / 2 : 0), line = 0, first = true;
    if (inside) ctx.globalAlpha = 0.72 * alpha;
    m.lines.forEach((l, i) => {
      if (first && el.who[line] && el.who[line].length) name(el.who[line].join(', '), right - 600, y + m.lh / 2 - 8, 600, 'right', inside ? t.color : WHO);
      first = !!m.last[i]; if (first) line++; y += m.lh;
    });
    ctx.globalAlpha = alpha;
  }

  function shapePath(ctx, el) {
    ctx.beginPath();
    if (el.kind === 'ellipse') { ctx.ellipse(el.w / 2, el.h / 2, el.w / 2, el.h / 2, 0, 0, Math.PI * 2); return; }
    if (el.kind === 'round') { ctx.roundRect(0, 0, el.w, el.h, Math.min(22, el.w / 3, el.h / 3)); return; }
    G.outline(el).forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x + el.w / 2, p.y + el.h / 2));
    ctx.closePath();
  }

  function drawPen(ctx, pts, color, sw, hl, op) {
    ctx.save(); if (op) ctx.globalAlpha = op / 100;
    if (hl) ctx.globalAlpha = 0.38 * alpha;
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = sw; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    if (pts.length < 3) {
      const p = pts[0], q = pts[pts.length - 1];
      ctx.moveTo(p.x, p.y); ctx.lineTo(q.x + 0.01, q.y);
    } else {
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    }
    ctx.stroke(); ctx.restore();
  }

  const arrowLabel = (el, g) => {
    const m = layoutText(el.text || ' ', 16, 500, false, 200, el.font);
    return { m, x: g.mid.x - m.w / 2, y: g.mid.y - m.h / 2 };
  };
  function drawArrow(ctx, el, env) {
    const g = G.arrowGeom(el, env.board.get), pts = g.pts, sw = el.sw || 2.5;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = el.color; ctx.lineWidth = sw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const head = 7 + sw * 2.6;
    const tip = (p, from) => {
      const a = Math.atan2(p.y - from.y, p.x - from.x);
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - head * Math.cos(a - 0.42), p.y - head * Math.sin(a - 0.42));
      ctx.lineTo(p.x - head * Math.cos(a + 0.42), p.y - head * Math.sin(a + 0.42));
      ctx.closePath(); ctx.fill();
    };
    // The head takes its direction from a point one head length back along the path.
    const back = list => { for (const p of list) if (Math.hypot(p.x - list[0].x, p.y - list[0].y) >= head * 0.8) return p; return list[list.length - 1]; };
    const rev = [...pts].reverse(), line = pts.map(p => ({ ...p }));
    const pull = (p, from) => { const d = Math.hypot(p.x - from.x, p.y - from.y) || 1, k = Math.min(1, head * 0.7 / d); p.x += (from.x - p.x) * k; p.y += (from.y - p.y) * k; };
    const bFrom = back(rev), aFrom = back(pts);
    if (el.heads !== 'none') { while (line.length > 2 && Math.hypot(line[line.length - 2].x - g.b.x, line[line.length - 2].y - g.b.y) < head * 0.7) line.splice(line.length - 2, 1); pull(line[line.length - 1], bFrom); }
    if (el.heads === 'both') { while (line.length > 2 && Math.hypot(line[1].x - g.a.x, line[1].y - g.a.y) < head * 0.7) line.splice(1, 1); pull(line[0], aFrom); }
    if (el.dash) ctx.setLineDash(el.dash === 'dot' ? [0, sw * 2.4] : [sw * 3, sw * 3]);
    if (el.rg) strokeSketch(ctx, line, false, el, el.dash);
    else { ctx.beginPath(); line.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y)); ctx.stroke(); }
    ctx.setLineDash([]);
    if (el.heads !== 'none') tip(g.b, bFrom);
    if (el.heads === 'both') tip(g.a, aFrom);
    if (el.text && env.editing !== el.id) {
      const l = arrowLabel(el, g);
      ctx.fillStyle = PAPER; ctx.beginPath(); ctx.roundRect(l.x - 7, l.y - 3, l.m.w + 14, l.m.h + 6, 7); ctx.fill();
      drawText(ctx, el, { fam: el.font, x: l.x, y: l.y, w: 200, h: l.m.h, fs: 16, weight: 500, align: 'left', color: INK });
    }
    ctx.restore();
  }

  function drawElement(ctx, el, env) {
    if (!el.op) return drawPlain(ctx, el, env);
    ctx.save(); ctx.globalAlpha = alpha = el.op / 100;
    try { drawPlain(ctx, el, env); } finally { alpha = 1; ctx.restore(); }
  }
  function drawPlain(ctx, el, env) {
    if (el.type === 'arrow') return drawArrow(ctx, el, env);
    if (el.type === 'pen') return drawPen(ctx, G.penPoints(el), el.color, el.sw, el.hl);
    if (el.type === 'node' && el.parent) {
      const p = env.board.get(el.parent);
      if (p) {
        const side = el.x + el.w / 2 >= p.x + p.w / 2 ? 1 : -1;
        let x0 = p.x + (side > 0 ? p.w : 0), y0 = p.y + p.h / 2, x1 = el.x + (side > 0 ? 0 : el.w), y1 = el.y + el.h / 2;
        // In a loose map a branch can lie above or below its parent: the line then leaves from there.
        const flat = (x1 - x0) * side >= 14, down = y1 > y0;
        if (!flat) { x0 = p.x + p.w / 2; x1 = el.x + el.w / 2; y0 = down ? p.y + p.h : p.y; y1 = down ? el.y : el.y + el.h; }
        const m = (x0 + x1) / 2, n = (y0 + y1) / 2;
        ctx.strokeStyle = el.color; ctx.lineWidth = p.parent ? 2 : 3.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y0); flat ? ctx.bezierCurveTo(m, y0, m, y1, x1, y1) : ctx.bezierCurveTo(x0, n, x1, n, x1, y1); ctx.stroke();
      }
    }
    ctx.save();
    ctx.translate(el.x + el.w / 2, el.y + el.h / 2);
    if (el.rot) ctx.rotate(el.rot);
    ctx.translate(-el.w / 2, -el.h / 2);
    const t = textBox(el, env.board);
    switch (el.type) {
      case 'zone':
        ctx.beginPath(); ctx.roundRect(0, 0, el.w, el.h, 12);
        ctx.globalAlpha = 0.1 * alpha; ctx.fillStyle = el.color; ctx.fill(); ctx.globalAlpha = alpha;
        ctx.save(); ctx.clip(); ctx.fillRect(0, 0, el.w, G.zoneHead(el)); ctx.restore();
        ctx.strokeStyle = el.color; ctx.lineWidth = 2; ctx.stroke();
        break;
      case 'note':
        drawCard(ctx, el, env);
        if (el.by) { ctx.globalAlpha = 0.72 * alpha; drawText(ctx, { text: el.by }, { x: 11 + noteBorder(el) + strips(el).l, y: el.h - 24 - noteBorder(el) - strips(el).b, w: el.w - 24, h: 18, fs: 12.5, weight: 600, align: 'left', color: t.color }); ctx.globalAlpha = alpha; }
        break;
      case 'shape':
        shapePath(ctx, el);
        if (el.fill !== 'none') { ctx.fillStyle = el.fill; ctx.fill(); }
        if (el.stroke !== 'none' && el.sw) { ctx.strokeStyle = el.stroke; ctx.lineWidth = el.sw; ctx.lineJoin = 'round'; setDash(ctx, el.bs, el.sw); const edge = el.rg && el.kind === 'round' ? roundPoints(0, 0, el.w, el.h, Math.min(22, el.w / 3, el.h / 3)) : el.rg && G.outline(el).map(p => ({ x: p.x + el.w / 2, y: p.y + el.h / 2 })), draw = () => (edge ? strokeSketch(ctx, edge, true, el, el.bs) : ctx.stroke()); draw(); ctx.setLineDash([]); if (el.bs === 'double') { ctx.strokeStyle = el.fill === 'none' ? PAPER : el.fill; ctx.lineWidth = el.sw / 3; draw(); } }
        // Many shapes have no free corner inside, so the name of the author stands under them.
        if (el.by) { const w = Math.max(el.w, 160); ctx.globalAlpha = 0.72 * alpha; drawText(ctx, { text: el.by }, { x: (el.w - w) / 2, y: el.h + (el.stroke === 'none' ? 0 : el.sw / 2) + 4, w, h: 18, fs: 12.5, weight: 600, align: 'center', color: INK }); ctx.globalAlpha = alpha; }
        break;
      case 'block':
        ctx.fillStyle = el.color === INK ? '#fffdf8' : mix(el.color, '#ffffff', 0.86); ctx.beginPath(); ctx.roundRect(0, 0, el.w, el.h, 6); ctx.fill();
        ctx.strokeStyle = mix(el.color, '#ffffff', 0.55); ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = el.color; ctx.beginPath(); ctx.roundRect(0, 0, 7, el.h, [6, 0, 0, 6]); ctx.fill();
        if (el.num) drawText(ctx, { text: el.num }, { x: 14, y: 10, w: 40, h: 20, fs: 14, weight: 700, align: 'left', color: mix(el.color, '#000000', 0.15) });
        break;
      case 'node': {
        const d = AC.mind.depth(env.board, el);
        ctx.beginPath(); ctx.roundRect(0, 0, el.w, el.h, d ? Math.min(14, el.h / 2) : Math.min(26, el.h / 2));
        ctx.fillStyle = d > 1 ? mix(el.color, '#ffffff', 0.86) : el.color; ctx.fill();
        if (d > 1) { ctx.strokeStyle = el.color; ctx.lineWidth = 1.5; ctx.stroke(); }
        break;
      }
      case 'sym':
        ctx.strokeStyle = el.color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        AC.diagram.paths(el.kind, el.w, el.h, el.t).forEach((l, i) => {
          ctx.lineWidth = i && el.kind.startsWith('fork') ? el.sw / 2 : el.sw;
          ctx.beginPath(); l.forEach(([x, y], j) => ctx[j ? 'lineTo' : 'moveTo'](x, y)); ctx.stroke();
        });
        break;
      case 'image': {
        const im = env.image && env.image(el.img);
        if (im) ctx.drawImage(im, 0, 0, el.w, el.h);
        else { ctx.fillStyle = '#e7dfce'; ctx.fillRect(0, 0, el.w, el.h); }
        break;
      }
    }
    if (t && env.editing !== el.id) drawText(ctx, el, t);
    if (t && env.who && el.who && el.text) drawWho(ctx, el, t);
    ctx.restore();
  }

  // `area` is the visible part of the board in board units; null draws everything.
  function drawScene(ctx, board, env, area) {
    env = { scale: 1, ...env, board };
    for (const el of board.sorted()) {
      if (area) {
        let b = G.bounds(el, board.get);
        if (el.type === 'node' && el.parent && board.get(el.parent)) b = G.union([b, G.bounds(board.get(el.parent), board.get)]);
        const p = (env.who && el.who ? 610 : 40) + (el.sw || 0);
        if (!G.overlaps({ x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p }, area)) continue;
      }
      drawElement(ctx, el, env);
    }
  }
  const sceneBox = (board, els) => G.union((els || board.sorted()).map(e => G.bounds(e, board.get)));

  // Fits the scene into a canvas of at most maxW x maxH pixels.
  function toCanvas(board, { ids, pad = 40, scale = 2, maxSide = 8000, maxArea = 16e6, image, background = PAPER, flat } = {}) {
    let src = board;
    if (ids) {
      src = new AC.Board(board.sorted().filter(e => ids.has(e.id)));
      src.get = board.get;
    }
    const b = sceneBox(src);
    if (!b) return null;
    const w = b.w + 2 * pad, h = b.h + 2 * pad;
    const k = Math.min(scale, maxSide / w, maxSide / h, Math.sqrt(maxArea / (w * h)));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const ctx = c.getContext('2d');
    ctx.fillStyle = background; ctx.fillRect(0, 0, c.width, c.height);
    ctx.scale(k, k); ctx.translate(pad - b.x, pad - b.y);
    drawScene(ctx, src, { image, scale: k, flat });
    return c;
  }

  AC.render = { layoutText, textBox, fitText, nodeSize, drawScene, drawPen, sceneBox, toCanvas, arrowLabel, inkOn, metrics, noteBorder, stripAt, clearCache: () => { cache = new Map(); shifts = {}; }, INK, PAPER, FONT };
})(globalThis.AC = globalThis.AC || {});
