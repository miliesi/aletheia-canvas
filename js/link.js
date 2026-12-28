// The encrypted connection of a live session. Messages are encrypted here with the key from the invitation link,
// which never reaches the relay. Everything is handled strictly in the order in which it came.
(function (AC) {
  'use strict';
  const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const random = n => b64(crypto.getRandomValues(new Uint8Array(n)));
  async function newRoom() {
    const secret = random(16), h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)));
    return { secret, room: b64(h.subarray(0, 16)), key: random(16) };
  }
  // The part after # is not sent to any server.
  const toHash = s => `#s=${s.room}.${s.key}${s.keep ? '' : '.0'}`;
  function fromHash(h) { const m = /^#s=([\w-]{22})\.([\w-]{22})(\.0)?$/.exec(h || ''); return m ? { room: m[1], key: m[2], keep: !m[3] } : null; }

  class Link {
    // on: { open, message, ack, join, left, host, end, down, stop }
    constructor({ url, room, key, secret, on }) { Object.assign(this, { url, room, secret, on }); this.keyText = key; this.ws = null; this.tries = 0; this.closed = false; this.inq = this.outq = Promise.resolve(); this.n = 0; }
    async start() {
      this.key = await crypto.subtle.importKey('raw', un64(this.keyText), 'AES-GCM', false, ['encrypt', 'decrypt']);
      this.aad = new TextEncoder().encode(this.room); this.connect();
    }
    connect() {
      if (this.closed) return;
      clearTimeout(this.retry);
      const ws = this.ws = new WebSocket(`${this.url}/r/${this.room}`); ws.binaryType = 'arraybuffer'; this.ready = false; this.heard = Date.now();
      ws.onopen = () => ws.send(JSON.stringify(this.secret ? { t: 'hi', secret: this.secret } : { t: 'hi' }));
      ws.onmessage = e => { this.heard = Date.now(); if (e.data !== 'pong') this.inq = this.inq.then(() => this.ws === ws && this.take(e.data)).catch(err => console.error(err)); };
      ws.onclose = e => { this.inq = this.inq.then(() => this.lost(ws, e.code)); };
      clearInterval(this.beat);
      this.beat = setInterval(() => { if (Date.now() - this.heard > 25000) this.drop(); else if (ws.readyState === 1) ws.send('ping'); }, 10000);
    }
    lost(ws, code) {
      if (this.ws !== ws) return;
      this.ws = null; this.ready = false; clearInterval(this.beat);
      if (this.closed) return;
      if ([4000, 4001, 4003, 4009].includes(code)) { this.closed = true; this.on.stop(code); return; }
      this.on.down(); this.again();
    }
    again() { clearTimeout(this.retry); this.retry = setTimeout(() => this.connect(), Math.min(5000, 500 * 2 ** this.tries++) * (0.7 + Math.random() * 0.6)); }
    // A connection that only looks open (the phone slept, the Wi-Fi changed) is given up at once.
    drop() { const ws = this.ws; if (!ws) return; this.inq = this.inq.then(() => this.lost(ws, 1006)); try { ws.close(); } catch { /* it never opened */ } }
    check() {
      if (this.closed) return;
      if (!this.ws) { this.tries = 0; this.connect(); return; }
      const at = Date.now(), ws = this.ws;
      if (ws.readyState === 1) ws.send('ping');
      setTimeout(() => { if (this.ws === ws && this.heard < at) { this.tries = 0; this.drop(); } }, 4000);
    }
    async take(data) {
      if (typeof data === 'string') {
        const m = JSON.parse(data);
        if (m.t === 'welcome') { this.ready = true; this.tries = 0; if (this.ending) { this.ws.send('{"t":"end"}'); return; } this.on.open(m); }
        else if (m.t === 'ack') this.on.ack(m.n, m.seq);
        else if (['join', 'left', 'host', 'end'].includes(m.t)) this.on[m.t](m);
        return;
      }
      const b = new Uint8Array(data), v = new DataView(data), wide = b[0] === 1, at = wide ? 8 : 4;
      const info = wide ? { seq: v.getUint32(1), from: v.getUint16(5), host: b[7] === 1 } : { from: v.getUint16(1), host: b[3] === 1 };
      let m = null;
      try { m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(at, at + 12), additionalData: this.aad }, this.key, b.subarray(at + 12)))); } catch { /* not from this session */ }
      this.on.message(m && typeof m === 'object' ? m : {}, info);
    }
    write(head, m) {
      const ws = this.ws, text = new TextEncoder().encode(JSON.stringify(m));
      if (!ws || !this.ready) return;
      this.outq = this.outq.then(async () => {
        const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: this.aad }, this.key, text));
        const out = new Uint8Array(head.length + 12 + c.length); out.set(head); out.set(iv, head.length); out.set(c, head.length + 12);
        if (this.ws === ws && ws.readyState === 1) ws.send(out);
      }).catch(err => console.error(err));
    }
    // To everyone. The number comes back in `ack` with the place in the common order.
    all(m) { const n = this.n = (this.n + 1) >>> 0, h = new Uint8Array(5); h[0] = 1; new DataView(h.buffer).setUint32(1, n); this.write(h, m); return n; }
    some(ids, m) { for (let i = 0; i < ids.length; i += 200) { const l = ids.slice(i, i + 200), h = new Uint8Array(2 + l.length * 2), v = new DataView(h.buffer); h[0] = 2; h[1] = l.length; l.forEach((id, k) => v.setUint16(2 + k * 2, id)); this.write(h, m); } }
    leader(m) { this.write(new Uint8Array([3]), m); }
    // Without a connection, the end is sent as soon as there is one again. True when it has gone already.
    finish() { this.ending = true; return this.outq.then(() => { const ok = this.ready && !!this.ws && this.ws.readyState === 1; if (ok) this.ws.send('{"t":"end"}'); return ok; }); }
    close() { this.closed = true; clearTimeout(this.retry); clearInterval(this.beat); const ws = this.ws; this.ws = null; if (ws) try { ws.close(1000); } catch { /* already closed */ } }
  }
  // Where the relay is. Where this is empty, the app shows no live sessions at all.
  AC.RELAY = globalThis.location && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'ws://127.0.0.1:8793' : globalThis.location && location.origin === 'https://miliesi.github.io' ? 'wss://aletheia-canvas-relay.miliesi.workers.dev' : '';
  AC.Link = Link; AC.live = { newRoom, toHash, fromHash };
})(globalThis.AC = globalThis.AC || {});
