// Runs worker.js on this computer, without Cloudflare and without installing anything: node relay/dev.mjs [port]
// It imitates only what the relay uses: the socket pair, attachments and automatic answers. For tests only.
import http from 'node:http';
import { createHash } from 'node:crypto';

class Socket {
  constructor() { this.readyState = 1; this.att = null; this.sock = null; this.ctx = null; this.queue = []; }
  serializeAttachment(v) { const s = structuredClone(v); if (JSON.stringify(s).length > 16384) throw new Error('attachment too large'); this.att = s; }
  deserializeAttachment() { return structuredClone(this.att); }
  frame(op, data) {
    const n = data.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([128 | op, 127, 0, 0, 0, 0]), Buffer.from([n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255])]);
    if (this.sock) { this.sock.write(h); this.sock.write(data); } else this.queue.push([op, data]);
  }
  send(d) { if (this.readyState !== 1) throw new Error('closed'); typeof d === 'string' ? this.frame(1, Buffer.from(d)) : this.frame(2, Buffer.from(d)); }
  close(code = 1000, reason = '') { if (this.readyState > 1) return; this.readyState = 2; this.frame(8, Buffer.concat([Buffer.from([code >> 8, code & 255]), Buffer.from(reason)])); setTimeout(() => this.sock && this.sock.destroy(), 1500).unref(); }
}
globalThis.WebSocketPair = class { constructor() { const s = new Socket(); this[0] = s; this[1] = s; } };
globalThis.WebSocketRequestResponsePair = class { constructor(q, a) { this.q = q; this.a = a; } };
const RealResponse = globalThis.Response;
globalThis.Response = class { constructor(body, o = {}) { if (o.status === 101) return { status: 101, webSocket: o.webSocket }; return new RealResponse(body, o); } };
const { default: worker, Room } = await import('./worker.js');

const rooms = new Map();
const env = { LOCAL: true, ROOMS: { idFromName: n => n, get(n) {
  if (!rooms.has(n)) { const c = { sockets: new Set(), auto: null, acceptWebSocket(w) { w.ctx = c; c.sockets.add(w); }, getWebSockets: () => [...c.sockets], setWebSocketAutoResponse(p) { c.auto = p; } }; c.room = new Room(c); rooms.set(n, c); }
  // A new object for every use, as after hibernation: nothing may depend on memory.
  const c = rooms.get(n); return { fetch: r => new Room(c).fetch(r) };
} } };

const server = http.createServer(async (q, a) => { const r = await worker.fetch(new Request('http://relay' + q.url, { headers: q.headers }), env); a.writeHead(r.status); a.end(await r.text()); });
server.on('upgrade', async (q, sock) => {
  const r = await worker.fetch({ url: 'http://relay' + q.url, headers: { get: k => q.headers[k.toLowerCase()] ?? null } }, env);
  if (r.status !== 101) { sock.end(`HTTP/1.1 ${r.status} Refused\r\n\r\n`); return; }
  const w = r.webSocket, ctx = w.ctx, key = createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.setNoDelay(true); sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${key}\r\n\r\n`);
  w.sock = sock; for (const [o, d] of w.queue.splice(0)) w.frame(o, d);
  let chunks = [], size = 0, need = 2, parts = [], kind = 0, over = false;
  const leave = code => { if (over) return; over = true; w.readyState = 3; ctx.sockets.delete(w); new Room(ctx).webSocketClose(w, code); };
  sock.on('error', () => {}); sock.on('close', () => leave(1006));
  sock.on('data', d => {
    chunks.push(d); size += d.length;
    while (size >= need) {
      let b = chunks.length > 1 ? Buffer.concat(chunks) : chunks[0]; chunks = [b];
      let n = b[1] & 127, at = 2;
      if (n === 126) { if (b.length < 4) { need = 4; return; } n = b.readUInt16BE(2); at = 4; } else if (n === 127) { if (b.length < 10) { need = 10; return; } n = Number(b.readBigUInt64BE(2)); at = 10; }
      if (b.length < at + 4 + n) { need = at + 4 + n; return; }
      const op = b[0] & 15, fin = b[0] & 128, mask = b.subarray(at, at + 4), data = Buffer.from(b.subarray(at + 4, at + 4 + n));
      for (let i = 0; i < n; i++) data[i] ^= mask[i & 3];
      b = b.subarray(at + 4 + n); chunks = [b]; size = b.length; need = 2;
      if (op === 8) { const code = n > 1 ? data.readUInt16BE(0) : 1005; if (w.readyState === 1) w.frame(8, data.subarray(0, 2)); sock.end(); leave(code); return; }
      if (op === 9) { w.frame(10, data); continue; }
      if (op > 9) continue;
      if (op) kind = op; parts.push(data);
      if (!fin) continue;
      const all = Buffer.concat(parts); parts = [];
      if (kind === 1 && ctx.auto && all.toString() === ctx.auto.q) { w.send(ctx.auto.a); continue; }
      if (Math.random() < 0.1) ctx.room = new Room(ctx);
      if (w.readyState === 1) ctx.room.webSocketMessage(w, kind === 1 ? all.toString() : all.buffer.slice(all.byteOffset, all.byteOffset + all.length)).catch?.(e => console.error(e));
    }
  });
});
const port = +process.argv[2] || 8793;
server.listen(port, '127.0.0.1', () => console.log('relay on ' + port));
