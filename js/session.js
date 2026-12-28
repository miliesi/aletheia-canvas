// What happens in a live session: who leads, what passes, when a board is sent whole. No DOM here.
// The leader's device holds the true board. While the leader is away nobody can change anything, and when the
// connection returns everyone gets the board again, with their own last changes put back on top.
(function (AC) {
  'use strict';
  const text = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
  const ident = v => typeof v === 'string' && /^[\w-]{1,64}$/.test(v);

  class Session {
    // on: change(), view(rect), title(text), touched(ids), loaded(), image(id, src), has(id), picture(id), stop(why)
    constructor({ url, room, key, secret, keep, name, pid, board, show, els, mode, seen, title, anon, on }) {
      Object.assign(this, { room, key, secret, keep, name, on, pid: pid || AC.uid(), title: title || '' });
      this.host = !!secret; this.status = 'connecting'; this.ids = new Set(); this.names = new Map(); this.sent = new Map(); this.buffer = []; this.seq = 0; this.rect = null; this.want = new Set(); this.asked = new Map(); this.given = new Set();
      this.sync = new AC.Sync({ board, show, host: this.host, els, mode, seen, anon }); this.wished = this.sync.mode;
      this.link = new AC.Link({ url, room, key, secret, on: {
        open: m => this.open(m), message: (m, i) => this.message(m, i), ack: (n, seq) => this.ack(n, seq),
        join: m => { this.ids.add(m.id); if (this.host) this.greet(m.id); this.on.change(); },
        left: m => { this.ids.delete(m.id); this.names.delete(m.id); this.on.change(); },
        host: m => { if (this.host) return; this.buffer = []; this.set(m.on ? 'syncing' : 'waiting'); },
        end: () => this.stop('ended'), down: () => { if (this.status === 'over') return; this.sent.clear(); this.set('offline'); },
        stop: code => this.stop({ 4000: 'ended', 4001: 'replaced', 4003: 'refused', 4009: 'full' }[code]),
      } });
    }
    start() { this.watch = setInterval(() => this.late(), 2000); if (this.watch.unref) this.watch.unref(); return this.link.start(); }
    // A connection may die without a word. A change that nobody confirms shows it sooner than the silence does.
    late() {
      const first = this.sent.values().next().value, wait = first && this.live ? Date.now() - first.at : 0;
      if (wait > 15000) this.link.drop(); else if (wait > 5000) this.link.check();
    }
    set(status) { this.status = status; this.on.change(); }
    get live() { return this.status === 'live'; }
    get mode() { return this.host ? this.wished : this.sync.mode; }
    // A guest may change the board only in free work, with the leader connected.
    get canEdit() { return this.host || (this.live && this.sync.mode === 'free'); }

    open(m) {
      this.sent.clear(); this.buffer = []; this.seq = m.seq; this.ids = new Set(m.ids); this.names.clear(); this.waiting = new Set(); clearTimeout(this.greeting);
      if (!this.host) { this.set(m.host ? 'syncing' : 'waiting'); return; }
      this.status = 'live';
      if (this.ids.size) this.board([...this.ids]);
      this.resend();
      if (this.wished !== this.sync.mode) this.post({ k: 'mode', mode: this.wished });
      this.on.change();
    }
    resend() { for (const op of this.sync.pending) this.post({ k: 'op', ...op }); }
    post(m) { if (this.live) this.sent.set(this.link.all(m), { m, at: Date.now() }); }

    // ---------- the leader sends the whole board ----------
    // Several people come in at once when the code is on the wall, so they get it together.
    greet(id) { this.waiting.add(id); clearTimeout(this.greeting); this.greeting = setTimeout(() => { const l = [...this.waiting].filter(i => this.ids.has(i)); this.waiting.clear(); if (l.length && this.live) this.board(l); }, 120); }
    board(ids) { this.link.some(ids, { k: 'board', n: this.seq, ...this.sync.snapshot(), title: this.title, keep: this.keep, rect: this.rect, name: this.name, names: [...this.names].map(([id, p]) => [id, p.name, p.pid]) }); }

    // ---------- own changes ----------
    local(patches) {
      for (const p of patches) if (p.el && p.el.type === 'image') this.give(p.el.img);
      const op = this.sync.local(patches);
      this.post({ k: 'op', ...op });
    }
    setMode(mode) { this.wished = mode; this.post({ k: 'mode', mode }); this.on.change(); }
    setTitle(t) { this.title = t; if (this.host) this.post({ k: 'title', title: t }); }
    look(rect) { this.rect = rect; if (this.host && this.wished === 'lead' && this.ids.size) this.post({ k: 'view', rect }); }
    async give(id) { this.given.add(id); const src = await this.on.picture(id); if (src) this.post({ k: 'img', id, src }); }

    // ---------- what comes in, in the common order ----------
    ack(n, seq) {
      const s = this.sent.get(n); this.sent.delete(n);
      if (!s) return;
      const m = s.m;
      if (!this.host && !this.live) { this.buffer.push({ seq, own: m }); return; }
      this.seq = seq; this.mineBack(m);
    }
    mineBack(m) {
      if (m.k === 'op') { const t = this.sync.ack(m.oid); if (this.sync.merged.size) this.on.touched(t); }
      else if (m.k === 'mode' && this.host) { this.sync.mode = m.mode; this.on.change(); }
    }
    message(m, i) {
      if (i.seq === undefined) { this.direct(m, i); return; }
      if (!this.host && !this.live) { if (this.status === 'syncing') this.buffer.push({ seq: i.seq, m, i }); return; }
      this.seq = i.seq; this.ordered(m, i);
    }
    ordered(m, i) {
      switch (m.k) {
        case 'op': { const t = this.sync.remote(m, i.host); this.on.touched(t); this.pictures(m.p); return; }
        case 'mode': if (i.host) { this.sync.mode = m.mode === 'free' ? 'free' : 'lead'; this.on.change(); } return;
        case 'view': if (i.host) { this.rect = this.cleanRect(m.rect); if (this.rect) this.on.view(this.rect); } return;
        case 'title': if (i.host) { this.title = text(m.title, 200); this.on.title(this.title); } return;
        case 'who': this.names.set(i.from, { name: text(m.name, 40), pid: text(m.pid, 40) }); this.on.change(); return;
        case 'img': this.receive(m); return;
        case 'want': if (i.host && Array.isArray(m.ids)) for (const id of m.ids.slice(0, 200)) if (this.given.has(id)) this.give(id); return;
      }
    }
    cleanRect(r) { return r && ['x', 'y', 'w', 'h'].every(k => Number.isFinite(r[k])) && r.w > 0 && r.h > 0 ? { x: r.x, y: r.y, w: r.w, h: r.h } : null; }
    direct(m, i) {
      if (m.k === 'img' && i.host) this.receive(m);
      else if (m.k === 'want' && this.host && Array.isArray(m.ids)) for (const id of m.ids.slice(0, 200)) { if (!ident(id)) continue; if (!this.asked.has(id)) this.asked.set(id, new Set()); this.asked.get(id).add(i.from); this.serve(); }
      else if (m.k === 'board' && i.host && this.status === 'syncing' && Array.isArray(m.els)) {
        this.title = text(m.title, 200); this.keep = this.keep && m.keep !== false; this.rect = this.cleanRect(m.rect); this.leader = text(m.name, 40);
        this.names = new Map((Array.isArray(m.names) ? m.names : []).filter(Array.isArray).map(([id, name, pid]) => [id, { name: text(name, 40), pid: text(pid, 40) }]));
        this.sync.load(m); this.seq = m.n; this.status = 'live';
        const later = this.buffer.filter(b => b.seq > m.n); this.buffer = [];
        for (const b of later) { this.seq = b.seq; if (b.own) this.mineBack(b.own); else this.ordered(b.m, b.i); }
        this.post({ k: 'who', name: this.name, pid: this.pid }); this.resend();
        this.pictures([...this.sync.base.values()].map(el => ({ el })));
        this.on.loaded(); this.on.change();
      }
    }
    // Everyone once, although a phone that lost its connection may appear twice for a while.
    people() { const out = new Map(); for (const id of this.ids) { const p = this.names.get(id); if (p) out.set(p.pid || id, p.name || 'Fără nume'); } return [...out.values()]; }

    // ---------- pictures ----------
    receive(m) { if (!ident(m.id) || typeof m.src !== 'string' || m.src.length > 5e6 || !IMAGE.test(m.src)) return; Promise.resolve(this.on.has(m.id)).then(h => { if (!h) return this.on.image(m.id, m.src); }); }
    async pictures(patches) {
      for (const p of patches) { const id = p && p.el && p.el.type === 'image' && p.el.img; if (ident(id) && !await this.on.has(id)) this.want.add(id); }
      if (!this.want.size) return;
      // The picture itself is usually right behind, so ask only for what is still missing after a moment.
      clearTimeout(this.wanting); this.wanting = setTimeout(async () => { const ids = []; for (const id of this.want) if (!await this.on.has(id)) ids.push(id); this.want.clear(); if (ids.length && this.live) this.host ? this.post({ k: 'want', ids }) : this.link.leader({ k: 'want', ids }); }, 700);
    }
    // One picture at a time, to all who miss it, so the relay never holds many of them at once.
    async serve() {
      if (this.serving) return;
      this.serving = true;
      try { await new Promise(r => setTimeout(r, 250)); while (this.asked.size) { const [id, who] = this.asked.entries().next().value; this.asked.delete(id); const src = await this.on.picture(id); if (src) { this.link.some([...who], { k: 'img', id, src }); await new Promise(r => setTimeout(r, 250)); } } } finally { this.serving = false; }
    }

    stop(why) { if (this.status === 'over') return; this.status = 'over'; this.quit(); this.on.stop(why); }
    quit() { clearInterval(this.watch); clearTimeout(this.greeting); clearTimeout(this.wanting); this.link.close(); }
    async end() { this.status = 'over'; const sent = await this.link.finish(), t = setTimeout(() => this.quit(), sent ? 800 : 60000); if (t.unref) t.unref(); }
  }
  AC.Session = Session;
})(globalThis.AC = globalThis.AC || {});
