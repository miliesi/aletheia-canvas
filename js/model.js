// Board data: elements, transactions, undo and validation. No DOM here.
// Every change goes through begin/edit/add/remove/commit and comes out as a list of
// patches. Undo only reverts the fields that this person changed; patches received
// from another tab (and, later, from a live session) never enter this history.
(function (AC) {
  'use strict';
  const clone = o => structuredClone(o);
  const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  const uid = () => {
    const b = crypto.getRandomValues(new Uint8Array(10));
    return Array.from(b, x => (x % 36).toString(36)).join('');
  };

  // ---------- one text, several writers ----------
  // What changed from one text to the other: [from, to, new text], in places of the first one.
  function changes(a, b) {
    if (a === b) return [];
    let p = 0, q = 0; const n = Math.min(a.length, b.length);
    while (p < n && a[p] === b[p]) p++;
    while (q < n - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
    if (p + q === a.length || p + q === b.length) return [[p, a.length - q, b.slice(p, b.length - q)]];
    // The end they share counts only in whole lines: a space at the end of two different rows is not the same space.
    const nl = a.indexOf('\n', a.length - q); q = nl < 0 ? 0 : a.length - nl;
    const x = a.slice(p, a.length - q), y = b.slice(p, b.length - q), whole = [[p, a.length - q, y]];
    const s = x.match(/\s|[^\s]+/g), t = y.match(/\s|[^\s]+/g), w = t.length + 1;
    if (s.length * t.length > 1e6) return whole;
    const len = new Uint32Array((s.length + 1) * w);
    for (let i = s.length - 1; i >= 0; i--) for (let j = t.length - 1; j >= 0; j--) len[i * w + j] = s[i] === t[j] ? len[(i + 1) * w + j + 1] + 1 : Math.max(len[(i + 1) * w + j], len[i * w + j + 1]);
    const out = []; let i = 0, j = 0, at = p, open = null;
    while (i < s.length || j < t.length) {
      if (i < s.length && j < t.length && s[i] === t[j]) { at += s[i].length; i++; j++; open = null; continue; }
      if (!open) out.push(open = [at, at, '']);
      if (j >= t.length || (i < s.length && len[(i + 1) * w + j] >= len[i * w + j + 1])) { at += s[i].length; open[1] = at; i++; } else open[2] += t[j++];
    }
    return out;
  }
  // Puts the change from `was` to `to` on `cur`, which someone else may have changed meanwhile. Everyone does this
  // in the same order, so everyone gets the same text. Lines written at the same time are all kept.
  function mergeText(was, to, cur) {
    if (cur === was || cur === to) return to;
    if (to === was) return cur;
    const A = changes(was, cur), B = changes(was, to), rank = s => (s[0] === '\n' ? 2 : /\s/.test(s[0]) ? 1 : 0), fresh = h => h[0] === h[1];
    const render = (list, from, end) => { let r = '', at = from; for (const [f, t, ins] of list) { r += was.slice(at, f) + ins; at = t; } return r + was.slice(at, end); };
    let out = '', at = 0, i = 0, j = 0;
    while (i < A.length || j < B.length) {
      const a = A[i], b = B[j];
      if (a && b && fresh(a) && fresh(b) && a[0] === b[0]) {
        // At the same place: a word goes on before a space, a space before a new line, otherwise the first to come.
        out += was.slice(at, a[0]) + (rank(b[2]) < rank(a[2]) ? b[2] + a[2] : a[2] + b[2]); at = a[0]; i++; j++; continue;
      }
      if (!b || (a && a[1] <= b[0])) { out += was.slice(at, a[0]) + a[2]; at = a[1]; i++; continue; }
      if (!a || b[1] <= a[0]) { out += was.slice(at, b[0]) + b[2]; at = b[1]; j++; continue; }
      const from = Math.min(a[0], b[0]), la = [], lb = []; let end = from + 1;
      for (let more = true; more;) {
        more = false;
        while (i < A.length && A[i][0] < end) { end = Math.max(end, A[i][1]); la.push(A[i++]); more = true; }
        while (j < B.length && B[j][0] < end) { end = Math.max(end, B[j][1]); lb.push(B[j++]); more = true; }
      }
      // The same words changed twice: the later one stays, but nothing that was only added is lost.
      out += was.slice(at, from) + (la.every(fresh) ? render(lb, from, end) + la.map(h => h[2]).join('') : lb.every(fresh) ? render(la, from, end) + lb.map(h => h[2]).join('') : render(lb, from, end)); at = end;
    }
    return out + was.slice(at);
  }
  AC.mergeText = mergeText;
  // Several small steps of writing become one step for undo, unless someone else wrote between them.
  function fold(list) {
    const out = [], last = new Map();
    for (const p of list) {
      const k = last.get(p.id), a = out[k];
      if (a && !a.del && p.del) { out[k] = p; continue; }
      if (a && !a.del && p.set && (p.was === undefined || (a.el ? a.el.text : a.set.text === undefined ? p.was : a.set.text) === p.was)) {
        if (a.el) { const el = { ...a.el }; for (const f in p.set) { if (p.set[f] === null) delete el[f]; else el[f] = p.set[f]; } out[k] = { id: p.id, el }; }
        else { const was = a.was === undefined ? p.was : a.was; out[k] = { id: p.id, set: { ...a.set, ...p.set }, ...(was === undefined ? {} : { was }) }; }
        continue;
      }
      last.set(p.id, out.length); out.push(p);
    }
    return out;
  }

  class Board {
    constructor(els = []) {
      this.els = new Map(els.map(e => [e.id, e]));
      this.tx = null; this.undoStack = []; this.redoStack = []; this.run = null;
      this.oncommit = null; this.version = 0; this._sorted = null;
      this.get = id => this.els.get(id);
    }
    touch() { this.version++; this._sorted = null; }
    sorted() {
      // Zones lie under everything else, the larger ones under the smaller ones.
      const zone = e => (e.type === 'zone' ? 1 : 0);
      return this._sorted || (this._sorted = [...this.els.values()].sort((a, b) => zone(b) - zone(a) || (zone(a) && b.w * b.h - a.w * a.h) || (a.z || 0) - (b.z || 0) || (a.id < b.id ? -1 : 1)));
    }
    topZ() { let z = 0; for (const e of this.els.values()) z = Math.max(z, e.z || 0); return z + 1; }
    bottomZ() { let z = 0; for (const e of this.els.values()) z = Math.min(z, e.z || 0); return z - 1; }

    begin() { if (!this.tx) this.tx = new Map(); }
    _remember(id) { if (!this.tx.has(id)) { const e = this.els.get(id); this.tx.set(id, e ? clone(e) : null); } }
    add(el) {
      this.begin();
      el = { id: uid(), z: this.topZ(), ...el };
      this._remember(el.id); this.els.set(el.id, el); this.touch();
      return el;
    }
    edit(id, fields) {
      const el = this.els.get(id);
      if (!el) return;
      this.begin(); this._remember(id);
      for (const k in fields) { if (fields[k] === null || fields[k] === undefined) delete el[k]; else el[k] = fields[k]; }
      this.touch();
    }
    remove(id) { if (!this.els.has(id)) return; this.begin(); this._remember(id); this.els.delete(id); this.touch(); }

    // Removes elements together with their mind map branches; arrows that were
    // attached to them stay, with the end left where it was.
    removeMany(ids) {
      const gone = new Set();
      const walk = id => {
        if (gone.has(id)) return;
        gone.add(id);
        for (const e of this.els.values()) if (e.type === 'node' && e.parent === id) walk(e.id);
      };
      for (const id of ids) walk(id);
      for (const ar of [...this.els.values()]) {
        if (ar.type !== 'arrow' || gone.has(ar.id)) continue;
        const ga = gone.has(ar.a.id), gb = gone.has(ar.b.id);
        if (!ga && !gb) continue;
        const g = AC.geom.arrowGeom(ar, this.get), f = {};
        if (ga) f.a = { x: g.a.x, y: g.a.y };
        if (gb) f.b = { x: g.b.x, y: g.b.y };
        this.edit(ar.id, f);
      }
      for (const id of gone) this.remove(id);
    }

    diff() {
      const redo = [], undo = [];
      for (const [id, before] of this.tx) {
        const now = this.els.get(id);
        if (!before && !now) continue;
        if (!before) { redo.push({ id, el: clone(now) }); undo.push({ id, del: true }); continue; }
        if (!now) { redo.push({ id, del: true }); undo.push({ id, el: before }); continue; }
        const f = {}, b = {}; let any = false;
        for (const k of new Set([...Object.keys(before), ...Object.keys(now)])) {
          if (same(before[k], now[k])) continue;
          any = true;
          f[k] = now[k] === undefined ? null : clone(now[k]);
          b[k] = before[k] === undefined ? null : before[k];
        }
        // For a text also what it was, so that it can be joined with what others wrote.
        const both = typeof f.text === 'string' && typeof b.text === 'string';
        if (any) { redo.push({ id, set: f, ...(both ? { was: b.text } : {}) }); undo.push({ id, set: b, ...(both ? { was: f.text } : {}) }); }
      }
      return { undo, redo };
    }
    // quiet: a change that this person did not make and cannot undo. frozen: only watching a live session.
    commit(quiet) {
      if (!this.tx) return false;
      if (this.frozen) { this.cancel(); return false; }
      const d = this.diff();
      this.tx = null;
      if (!d.redo.length) return false;
      if (!quiet) {
        // `run`: writing in one element, sent in small steps but undone at once.
        const r = this.run, top = this.undoStack[this.undoStack.length - 1];
        if (r && r.d && r.d === top) { top.redo = fold([...top.redo, ...d.redo]); top.undo = fold([...d.undo, ...top.undo]); if ([...top.redo, ...top.undo].every(p => p.del)) { this.undoStack.pop(); r.d = null; } }
        else { this.undoStack.push(d); if (r) r.d = d; }
        if (this.undoStack.length > 300) this.undoStack.shift();
        this.redoStack = [];
      }
      if (this.oncommit) this.oncommit(d.redo);
      return true;
    }
    cancel() {
      if (!this.tx) return;
      const d = this.diff();
      this.tx = null;
      this.apply(d.undo);
    }
    apply(patches) {
      for (const p of patches) {
        if (p.el) this.els.set(p.id, clone(p.el));
        else if (p.del) this.els.delete(p.id);
        else {
          const before = this.tx && this.tx.get(p.id);
          const now = this.els.get(p.id), old = before && before.text;
          for (const t of [now, before]) {
            if (!t) continue;
            const text = t.text;
            for (const k in p.set) { if (p.set[k] === null) delete t[k]; else t[k] = clone(p.set[k]); }
            if (typeof p.set.text !== 'string' || typeof text !== 'string') continue;
            if (typeof p.was === 'string') t.text = mergeText(p.was, p.set.text, text);
            // What is being written here right now stays, on top of what came.
            else if (t === now && typeof old === 'string') t.text = mergeText(old, text, p.set.text);
          }
        }
      }
      this.touch();
    }
    undo() { return this._step(this.undoStack, this.redoStack, 'undo'); }
    redo() { return this._step(this.redoStack, this.undoStack, 'redo'); }
    _step(from, to, key) {
      if (this.frozen) return false;
      if (this.tx) this.commit();
      const d = from.pop();
      if (!d) return false;
      // Others may have changed the same elements, so the way back is what this step really does now.
      this.begin(); for (const p of d[key]) this._remember(p.id);
      const tx = this.tx; this.tx = null; this.apply(d[key]); this.tx = tx;
      const done = this.diff(); this.tx = null;
      if (!done.redo.length) return true;
      to.push(key === 'undo' ? { redo: done.undo, undo: done.redo } : done);
      if (this.oncommit) this.oncommit(done.redo);
      return true;
    }
  }

  // --- validation of data that comes from a file ---
  const num = (v, d, lo = -1e7, hi = 1e7) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
  const str = (v, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
  const ident = v => (typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : undefined);
  const color = (v, d) => (typeof v === 'string' && /^(#[0-9a-f]{6}|none)$/i.test(v) ? v : d);
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  const end = e => {
    e = e && typeof e === 'object' ? e : {};
    const r = { x: num(e.x, 0), y: num(e.y, 0) };
    if (ident(e.id)) { r.id = e.id; if (pick(e.side, ['n', 'e', 's', 'w'])) r.side = e.side; }
    return r;
  };
  const KINDS = ['rect', 'round', 'ellipse', 'diamond', 'triangle', 'hexagon', 'para', 'paral'];

  function cleanElement(r) {
    if (!r || typeof r !== 'object' || !ident(r.id)) return null;
    const e = { id: r.id, type: r.type, z: num(r.z, 0) };
    if (r.lock === true) e.lock = true;
    if (ident(r.gid)) e.gid = r.gid;
    if (pick(r.font, ['serif', 'hand'])) e.font = r.font;
    if (r.op !== undefined && num(r.op, 100, 10, 100) < 100) e.op = num(r.op, 100, 10, 100);
    if (['shape', 'note', 'arrow'].includes(r.type) && pick(r.rg, [1, 2])) e.rg = r.rg;
    if (r.type === 'arrow') {
      Object.assign(e, {
        a: end(r.a), b: end(r.b), style: pick(r.style, ['curve', 'straight', 'elbow'], 'curve'), color: color(r.color, '#0f1e33'),
        sw: num(r.sw, 2.5, 0.5, 40), heads: pick(r.heads, ['none', 'end', 'both'], 'end'),
      });
      if (r.dash === true || r.dash === 'dot') e.dash = r.dash;
      if (r.free === true) { e.free = true; for (const k of ['a', 'b']) e[k] = { x: e[k].x, y: e[k].y }; }
      if (r.text) e.text = str(r.text, 2000);
      return e;
    }
    Object.assign(e, { x: num(r.x, 0), y: num(r.y, 0), w: num(r.w, 100, 1, 1e6), h: num(r.h, 100, 1, 1e6) });
    if (num(r.rot, 0)) e.rot = num(r.rot, 0);
    const texty = () => {
      e.text = str(r.text);
      if (r.fs !== undefined) e.fs = num(r.fs, 18, 6, 400);
      if (r.bold === true) e.bold = true;
      if (r.italic === true) e.italic = true;
      if (pick(r.align, ['left', 'center', 'right', 'justify'])) e.align = r.align;
    };
    switch (r.type) {
      case 'zone': texty(); e.color = color(r.color, '#0f1e33'); delete e.rot; return e;
      case 'note': texty(); if (r.fit === true) e.fit = true; e.fill = color(r.fill, '#f6d97a'); if (r.by) e.by = str(r.by, 40); if (r.bw !== undefined) e.bw = num(r.bw, 1, 0, 40); if (color(r.stroke)) e.stroke = r.stroke;
        if (pick(r.bs, ['dashed', 'dotted', 'double'])) e.bs = r.bs;
        if (typeof r.sides === 'string' && /^t?r?b?l?$/.test(r.sides) && r.sides && r.sides !== 'trbl') e.sides = r.sides;
        if (pick(r.corner, ['square', 'round'])) e.corner = r.corner;
        if (pick(r.bg, ['clear', 'grad'])) e.bg = r.bg;
        if (r.ga !== undefined) e.ga = num(r.ga, 0, 0, 360);
        if (pick(r.sh, ['none', 'strong'])) e.sh = r.sh;
        for (const k of ['tt', 'tb', 'tl', 'tr']) if (str(r[k], 200)) e[k] = str(r[k], 200);
        return e;
      case 'text': texty(); e.color = color(r.color, '#0f1e33'); if (r.wfix === true) e.wfix = true; if (r.word === true) e.word = true; if (ident(r.pid)) e.pid = r.pid; return e;
      case 'shape': texty(); if (r.fit === true) e.fit = true; if (r.by) e.by = str(r.by, 40); e.kind = pick(r.kind, KINDS, 'rect'); e.fill = color(r.fill, 'none'); e.stroke = color(r.stroke, '#0f1e33'); e.sw = num(r.sw, 2, 0, 40); if (pick(r.bs, ['dashed', 'dotted', 'double'])) e.bs = r.bs; return e;
      case 'block': texty(); e.color = color(r.color, '#0f1e33'); if (r.num) e.num = str(r.num, 12); if (ident(r.pid)) e.pid = r.pid; return e;
      case 'node':
        texty(); e.color = color(r.color, '#0f1e33'); e.ord = num(r.ord, 0); e.side = r.side === -1 ? -1 : 1;
        if (ident(r.parent)) e.parent = r.parent;
        if (r.loose === true) e.loose = true;
        return e;
      case 'image': if (!ident(r.img)) return null; e.img = r.img; return e;
      case 'sym': if (!Object.hasOwn(AC.diagram.SYM, r.kind)) return null; e.kind = r.kind; e.color = color(r.color, '#0f1e33'); e.sw = num(r.sw, 2, 0.5, 40); if (r.t !== undefined) e.t = num(r.t, 0.5, 0.05, 0.95); return e;
      case 'pen':
        if (!Array.isArray(r.pts) || !r.pts.length) return null;
        e.pts = r.pts.slice(0, 20000).filter(Array.isArray).map(p => [num(p[0], 0, -1, 2), num(p[1], 0, -1, 2)]);
        if (!e.pts.length) return null;
        e.color = color(r.color, '#0f1e33'); e.sw = num(r.sw, 3, 0.5, 60); if (r.hl === true) e.hl = true;
        return e;
      default: return null;
    }
  }
  // Moves the elements in `ids` one step up (dir 1) or down (-1): past the next element that touches them.
  function step(board, ids, dir) {
    const zone = e => e.type === 'zone', list = board.sorted(), mine = list.filter(e => ids.has(e.id) && !zone(e)), G = AC.geom;
    if (!mine.length) return;
    const boxes = mine.map(e => G.bounds(e, board.get)), rest = list.filter(e => !zone(e) && !ids.has(e.id)), edge = dir > 0 ? mine[mine.length - 1] : mine[0], at = list.indexOf(edge);
    const next = (dir > 0 ? rest : [...rest].reverse()).find(e => (list.indexOf(e) - at) * dir > 0 && boxes.some(b => G.overlaps(b, G.bounds(e, board.get))));
    if (!next) return;
    rest.splice(rest.indexOf(next) + (dir > 0 ? 1 : 0), 0, ...mine);
    // Numbers in between are used where there is room; otherwise the whole order is written again.
    const i = rest.indexOf(mine[0]), lo = rest[i - 1], hi = rest[i + mine.length], a = lo ? lo.z : hi ? hi.z - mine.length - 1 : 0, b = hi ? hi.z : a + mine.length + 1;
    if (b - a > 1e-6) mine.forEach((e, k) => board.edit(e.id, { z: a + (b - a) * (k + 1) / (mine.length + 1) }));
    else rest.forEach((e, k) => { if (e.z !== k) board.edit(e.id, { z: k }); });
  }
  AC.step = step;

  function cleanElements(list) {
    const out = new Map();
    for (const r of (Array.isArray(list) ? list : []).slice(0, 50000)) { const e = cleanElement(r); if (e) out.set(e.id, e); }
    for (const e of out.values()) {
      if (e.type === 'arrow') for (const k of ['a', 'b']) if (e[k].id && (!out.has(e[k].id) || out.get(e[k].id).type === 'arrow')) e[k] = { x: e[k].x, y: e[k].y };
      if (e.type === 'node' && e.parent) {
        // The parent must exist, and following the parents must reach a root.
        const seen = new Set([e.id]); let p = e, ok = true;
        while (p.parent) {
          p = out.get(p.parent);
          if (!p || p.type !== 'node' || seen.has(p.id)) { ok = false; break; }
          seen.add(p.id);
        }
        if (!ok) delete e.parent;
      }
    }
    return [...out.values()];
  }

  AC.Board = Board; AC.uid = uid; AC.clone = clone; AC.KINDS = KINDS; AC.cleanElements = cleanElements; AC.cleanElement = cleanElement;
})(globalThis.AC = globalThis.AC || {});
