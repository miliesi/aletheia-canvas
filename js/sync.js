// Keeps the boards of a live session the same. No DOM and no network here.
// The relay puts all changes in one order. `base` is the board after the changes that came back in that order;
// what is on screen is `base` plus the own changes that are still on the way. Everyone applies the same rules
// to the same order, so everyone ends with the same board.
(function (AC) {
  'use strict';
  const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  const MAX = 20000, SEEN = 3000, KEEP = 180000;
  // Who a changed element points to must exist, and the parents of a branch must end at a root.
  function repair(el, get) {
    if (el.type === 'arrow') {
      let out = el;
      for (const k of ['a', 'b']) if (el[k].id) { const t = get(el[k].id); if (!t || t.type === 'arrow') out = { ...out, [k]: { x: el[k].x, y: el[k].y } }; }
      return out;
    }
    if (el.type !== 'node' || !el.parent) return el;
    const seen = new Set([el.id]); let p = el;
    while (p.parent) {
      p = get(p.parent);
      if (!p || p.type !== 'node' || seen.has(p.id)) { const { parent, ...root } = el; return root; }
      seen.add(p.id);
    }
    return el;
  }
  const refers = (e, ids) => (e.type === 'node' && ids.has(e.parent)) || (e.type === 'arrow' && (ids.has(e.a.id) || ids.has(e.b.id)));

  class Sync {
    // board: () => the Board on screen. show(patches): puts changes on it. host: this is the leader.
    constructor({ board, show, host, els = [], mode = 'lead', seen = [], anon }) {
      this.anon = !!anon; // nobody's name is put on what is added
      this.board = board; this.show = show; this.host = !!host; this.mode = mode;
      this.base = new Map(AC.cleanElements(els).map(e => [e.id, e]));
      this.pending = []; this.mine = []; this.merged = new Set(); this.bent = new Set(); this.seen = new Set(seen);
    }
    local(patches) { const op = { oid: AC.uid() + AC.uid(), p: AC.clone(patches) }; this.pending.push(op); return op; }
    // An own change came back in order.
    ack(oid) {
      const i = this.pending.findIndex(o => o.oid === oid);
      if (i < 0) return new Set();
      const [op] = this.pending.splice(i, 1), now = Date.now();
      this.mine.push({ ...op, t: now });
      while (this.mine.length > 300 || (this.mine[0] && now - this.mine[0].t > KEEP)) this.mine.shift();
      return this.take(op, this.host);
    }
    remote(op, fromHost) {
      if (!op || typeof op.oid !== 'string' || op.oid.length > 60 || !Array.isArray(op.p) || op.p.length > MAX) return new Set();
      return this.take(op, fromHost);
    }
    take(op, fromHost) {
      const touched = new Set(op.p.map(p => p && p.id).filter(id => typeof id === 'string'));
      if (!this.seen.has(op.oid)) {
        this.seen.add(op.oid);
        if (this.seen.size > SEEN) this.seen.delete(this.seen.values().next().value);
        if (fromHost || this.mode === 'free') this.write(this.base, op.p, fromHost, touched);
      }
      this.refresh(touched);
      return touched;
    }
    // Only the leader may lock, unlock or change what is locked.
    write(map, patches, trusted, touched) {
      const gone = new Set(), get = id => map.get(id);
      for (const p of patches) {
        if (!p || typeof p.id !== 'string') continue;
        const cur = map.get(p.id);
        if (cur && cur.lock && !trusted) continue;
        if (p.del) { if (map.delete(p.id)) gone.add(p.id); continue; }
        const raw = p.el && typeof p.el === 'object' ? { ...p.el, id: p.id } : cur && p.set && typeof p.set === 'object' ? { ...cur } : null;
        if (!raw || (!cur && map.size >= MAX)) continue;
        if (p.el) { if (!trusted) delete raw.lock; if (this.anon) { delete raw.by; delete raw.who; } } else {
          for (const k of Object.keys(p.set)) { if (k === 'id' || k === 'type' || k === 'who' || (k === 'lock' && !trusted) || (k === 'by' && this.anon)) continue; if (p.set[k] === null) delete raw[k]; else raw[k] = p.set[k]; }
          const before = typeof cur.text === 'string' ? cur.text : '', to = typeof p.set.text === 'string' ? p.set.text.slice(0, 20000) : null;
          // Someone else wrote in the same text meanwhile: both stay.
          if (typeof p.set.text === 'string' && typeof p.was === 'string' && p.was.length <= 20000 && typeof cur.text === 'string' && cur.text !== p.was) { raw.text = AC.mergeText(p.was, p.set.text.slice(0, 20000), cur.text); this.merged.add(p.id); }
          if (to !== null) raw.who = AC.joinWho(before, raw.text.slice(0, 20000), cur.who, to, this.anon ? undefined : AC.cleanWho(p.set.who, to));
        }
        const e = AC.cleanElement(raw);
        if (e) { map.set(p.id, e); gone.delete(p.id); }
      }
      if (gone.size) for (const e of map.values()) if (refers(e, gone)) touched.add(e.id);
      for (const id of touched) { const e = map.get(id), f = e && repair(e, get); if (f && f !== e) map.set(id, f); }
    }
    // Brings the screen to base plus the own changes on the way, for these elements only.
    refresh(ids) {
      const b = this.board(), now = id => (b.tx && b.tx.has(id) ? b.tx.get(id) : b.els.get(id)) || null, want = new Map();
      // What was shown otherwise than it is, because of changes still on the way, is looked at again every time.
      ids = new Set([...ids, ...this.bent]); this.bent.clear();
      // An element that comes back brings back the lines and branches that hang on it.
      const back = new Set([...ids].filter(id => !now(id) && this.base.has(id)));
      if (back.size) for (const e of this.base.values()) if (refers(e, back)) ids.add(e.id);
      for (const id of ids) {
        const one = new Map(), e = this.base.get(id);
        if (e) one.set(id, e);
        for (const op of this.pending) for (const p of op.p) if (p.id === id) this.write(one, [p], true, new Set());
        want.set(id, one.get(id) || null);
      }
      const get = id => (want.has(id) ? want.get(id) : b.els.get(id)) || undefined;
      const lost = new Set([...want].filter(([id, e]) => !e && now(id)).map(([id]) => id));
      if (lost.size) for (const e of b.els.values()) if (!want.has(e.id) && refers(e, lost)) want.set(e.id, now(e.id) && AC.clone(now(e.id)));
      for (const [id, e] of want) if (e) { const f = repair(e, get); if (f !== e) { want.set(id, f); this.bent.add(id); } }
      const out = [];
      for (const [id, e] of want) {
        const was = now(id);
        if (!e) { if (was || (b.els.has(id) && !(b.tx && b.tx.has(id)))) out.push({ id, del: true }); continue; }
        if (!was || was.type !== e.type) { out.push({ id, el: e }); continue; }
        const set = {}; let any = false;
        for (const k of new Set([...Object.keys(was), ...Object.keys(e)])) if (!same(was[k], e[k])) { set[k] = e[k] === undefined ? null : e[k]; any = true; }
        if (any) out.push({ id, set });
      }
      if (out.length) this.show(out);
    }
    snapshot() { return { els: [...this.base.values()], mode: this.mode, seen: [...this.seen], anon: this.anon }; }
    // The leader's board replaces this one. Own changes that the leader has not seen wait to be sent again.
    load({ els, mode, seen, anon }) {
      this.anon = !!anon;
      const ids = new Set([...this.base.keys(), ...this.board().els.keys()]);
      this.base = new Map(AC.cleanElements(els).map(e => [e.id, e])); this.mode = mode === 'free' ? 'free' : 'lead';
      this.seen = new Set((Array.isArray(seen) ? seen : []).filter(s => typeof s === 'string').slice(-SEEN));
      const now = Date.now(), old = this.mine.filter(o => now - o.t <= KEEP).map(({ t, ...o }) => o);
      this.pending = [...old, ...this.pending].filter(o => !this.seen.has(o.oid)); this.mine = this.mine.filter(o => this.seen.has(o.oid));
      for (const id of this.base.keys()) ids.add(id);
      for (const o of this.pending) for (const p of o.p) ids.add(p.id);
      this.refresh(ids);
    }
  }
  AC.Sync = Sync;
})(globalThis.AC = globalThis.AC || {});
