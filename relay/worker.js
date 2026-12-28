// The relay of the live sessions: a Cloudflare Worker with one Durable Object per room.
// It passes on messages that it cannot read (the key stays in the invitation link) and stores nothing.
//
// The name of a room is the hash of the leader's secret. Whoever knows the secret is the leader, so the
// relay can check that without remembering anything.
//
// Frames from a participant: [1][number u32][data] to everyone, [2][count u8][ids u16…][data] from the leader
// to some, [3][data] to the leader. Frames to a participant: [1][order u32][sender u16][leader u8][data] and
// [2][sender u16][leader u8][data]. Everything else is JSON text.
const ORIGINS = ['https://miliesi.github.io'];
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const MAX_PEOPLE = 60, MAX_FRAME = 6 * 1024 * 1024, MAX_RATE = 240;
const ROOM = /^\/r\/([\w-]{22})$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url), room = ROOM.exec(url.pathname), origin = request.headers.get('Origin') || '';
    if (!room) return new Response('Aletheia Canvas', { status: url.pathname === '/' ? 200 : 404 });
    if (!ORIGINS.includes(origin) && !(env.LOCAL && LOCAL.test(origin))) return new Response('Forbidden', { status: 403 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    return env.ROOMS.get(env.ROOMS.idFromName(room[1])).fetch(request);
  },
};

export async function roomOf(secret) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))).subarray(0, 16);
  return btoa(String.fromCharCode(...h)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export class Room {
  constructor(ctx) {
    this.ctx = ctx; this.rates = new Map();
    // Answered without waking the object, so an idle session costs nothing.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async fetch(request) {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ room: ROOM.exec(new URL(request.url).pathname)[1] });
    if (this.ctx.getWebSockets().length > MAX_PEOPLE) server.close(4009, 'full');
    return new Response(null, { status: 101, webSocket: client });
  }
  // The object may sleep between two messages, so who is here is always read from the sockets.
  people() { return this.ctx.getWebSockets().filter(w => w.readyState === 1).map(ws => ({ ws, ...ws.deserializeAttachment() })).filter(p => p.id); }
  send(ws, data) { try { ws.send(typeof data === 'string' || data instanceof Uint8Array ? data : JSON.stringify(data)); } catch { /* it is leaving */ } }

  async webSocketMessage(ws, message) {
    const me = ws.deserializeAttachment() || {};
    if (!me.id) return this.enter(ws, me, message);
    const now = Date.now(), r = this.rates.get(ws);
    if (!r || now - r.t > 2000) this.rates.set(ws, { t: now, n: 1 }); else if (++r.n > MAX_RATE) return ws.close(4008, 'rate');
    if (typeof message === 'string') {
      if (me.host && message === '{"t":"end"}') for (const p of this.people()) { this.send(p.ws, { t: 'end' }); p.ws.close(4000, 'end'); }
      return;
    }
    const b = new Uint8Array(message);
    if (b.length < 2 || b.length > MAX_FRAME) return ws.close(4010, 'size');
    const all = this.people(), host = all.find(p => p.host);
    if (b[0] === 1 && b.length > 5) {
      // Without the leader nobody keeps the true board, so nothing passes; the sender tries again later.
      if (!host) return;
      const seq = (host.seq || 0) + 1, { ws: hostWs, ...rest } = host;
      hostWs.serializeAttachment({ ...rest, seq });
      const out = new Uint8Array(b.length + 3), v = new DataView(out.buffer);
      out[0] = 1; v.setUint32(1, seq); v.setUint16(5, me.id); out[7] = me.host ? 1 : 0; out.set(b.subarray(5), 8);
      for (const p of all) if (p.id !== me.id) this.send(p.ws, out);
      this.send(ws, { t: 'ack', n: new DataView(b.buffer, b.byteOffset).getUint32(1), seq });
    } else if (b[0] === 2 && me.host) {
      const count = b[1], at = 2 + count * 2, v = new DataView(b.buffer, b.byteOffset), ids = new Set();
      if (b.length <= at) return;
      for (let i = 0; i < count; i++) ids.add(v.getUint16(2 + i * 2));
      const out = this.direct(me, b.subarray(at));
      for (const p of all) if (ids.has(p.id)) this.send(p.ws, out);
    } else if (b[0] === 3 && host) this.send(host.ws, this.direct(me, b.subarray(1)));
  }
  direct(me, data) {
    const out = new Uint8Array(data.length + 4);
    out[0] = 2; new DataView(out.buffer).setUint16(1, me.id); out[3] = me.host ? 1 : 0; out.set(data, 4);
    return out;
  }
  async enter(ws, me, message) {
    let m = null;
    try { m = JSON.parse(message); } catch { /* refused below */ }
    if (!m || m.t !== 'hi') return ws.close(4003, 'refused');
    const host = typeof m.secret === 'string';
    if (host && await roomOf(m.secret.slice(0, 100)) !== me.room) return ws.close(4003, 'refused');
    if (ws.readyState !== 1) return;
    const all = this.people(), old = all.find(p => p.host), ids = new Set(all.map(p => p.id));
    let id; do id = 1 + crypto.getRandomValues(new Uint16Array(1))[0] % 65534; while (ids.has(id));
    const seq = old ? old.seq || 0 : 0;
    ws.serializeAttachment({ room: me.room, id, host, ...(host ? { seq } : {}) });
    const others = all.filter(p => !(host && p.host));
    this.send(ws, { t: 'welcome', id, seq, host: host || !!old, ids: others.map(p => p.id) });
    if (host && old) { old.ws.serializeAttachment({ room: me.room }); old.ws.close(4001, 'replaced'); }
    for (const p of others) this.send(p.ws, host ? { t: 'host', on: true } : { t: 'join', id });
  }
  webSocketClose(ws, code) { this.gone(ws); try { ws.close(code >= 3000 ? code : 1000); } catch { /* already closed */ } }
  webSocketError(ws) { this.gone(ws); }
  gone(ws) {
    this.rates.delete(ws);
    const me = ws.deserializeAttachment() || {};
    if (!me.id) return;
    ws.serializeAttachment({ room: me.room });
    for (const p of this.people()) if (p.ws !== ws) this.send(p.ws, me.host ? { t: 'host', on: false } : { t: 'left', id: me.id });
  }
}
