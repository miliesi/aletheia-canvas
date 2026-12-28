// 40 people in one live session, against the relay on this computer: node tests/live-load.mjs [people]
// or against the published one: node tests/live-load.mjs 40 wss://aletheia-canvas-relay.miliesi.workers.dev
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), people = +process.argv[2] || 40, PORT = 8794, URL_ = process.argv[3] || `ws://127.0.0.1:${PORT}`, ORIGIN = process.argv[3] ? 'https://miliesi.github.io' : 'http://localhost:8791';
for (const f of ['geom', 'model', 'mindmap', 'diagram', 'sync', 'link', 'session']) require(`../js/${f}.js`);
const AC = globalThis.AC, wait = t => new Promise(r => setTimeout(r, t));
// The relay asks where a page comes from; Node sends no origin by itself.
const Real = globalThis.WebSocket; globalThis.WebSocket = class extends Real { constructor(u) { super(u, { headers: { Origin: ORIGIN } }); } };
const relay = process.argv[3] ? null : spawn(process.execPath, ['relay/dev.mjs', PORT], { stdio: ['ignore', 'pipe', 'inherit'] });
if (relay) { process.on('exit', () => relay.kill()); await new Promise(r => relay.stdout.once('data', r)); }
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];
const PIC = 'data:image/png;base64,' + 'QUJD'.repeat(75000);

const room = await AC.live.newRoom();
function person(host, name) {
  const p = { name, pics: new Map(), stopped: null, lag: [] };
  p.board = new AC.Board();
  p.s = new AC.Session({ url: URL_, ...room, secret: host ? room.secret : undefined, keep: true, name, board: () => p.board, show: l => p.board.apply(l), els: [], mode: 'lead', title: 'Proba',
    on: { change() {}, view(r) { p.rect = r; }, title(t) { p.title = t; }, touched() {}, loaded() {}, image(id, src) { p.pics.set(id, src); }, has: id => p.pics.has(id), picture: id => p.pics.get(id), stop(w) { p.stopped = w; } } });
  p.board.oncommit = l => p.s.local(l);
  p.s.start(); return p;
}
const until = async (what, test, ms = 15000) => { const t = Date.now(); while (!test()) { if (Date.now() - t > ms) throw new Error('timeout: ' + what); await wait(10); } return Date.now() - t; };
const state = b => JSON.stringify([...b.els.values()].sort((a, b) => (a.id < b.id ? -1 : 1)).map(e => Object.fromEntries(Object.entries(e).sort(([a], [b]) => (a < b ? -1 : 1)))));
const rows = [];
const note = () => ({ type: 'note', x: rnd() * 2000, y: rnd() * 2000, w: 185, h: 185, text: 'Rugăciune ' + Math.floor(rnd() * 1000), fill: '#f6d97a' });
function act(p) {
  const b = p.board, all = [...b.els.values()], free = all.filter(e => !e.lock), r = rnd();
  if (r < 0.35 || free.length < 5) b.add(note());
  else if (r < 0.45) b.add({ type: 'arrow', a: { id: pick(free).id, x: 0, y: 0 }, b: { x: 5, y: 5 }, style: 'curve', heads: 'end', sw: 2, color: '#0f1e33' });
  else if (r < 0.58) { const n = free.filter(e => e.type === 'node'); b.add({ type: 'node', x: 0, y: 0, w: 110, h: 56, text: 'r', ord: 0, side: 1, color: '#0f1e33', ...(n.length ? { parent: pick(n).id } : {}) }); }
  else if (r < 0.64) { const n = free.filter(e => e.type === 'node' && e.parent), k = pick(n), t = pick(free.filter(e => e.type === 'node')); if (k && t && !AC.mind.subtree(b, k.id).includes?.(t.id)) b.edit(k.id, { parent: t.id }); }
  else if (r < 0.74) b.removeMany([pick(free.filter(e => e.id !== 'lista')).id]);
  else if (r < 0.8) { const t = JSON.stringify(b.undoStack.at(-1) || ''); if (!t.includes('lista')) b.undo(); return; }
  else if (r < 0.9 && b.get('lista')) { const e = b.get('lista'), row = `${p.name} rând ${p.rows = (p.rows || 0) + 1}`; b.edit('lista', { text: e.text + '\n' + row }); rows.push(row); }
  else { const e = pick(free.filter(e => e.id !== 'lista')); if (e.type !== 'arrow') b.edit(e.id, { x: rnd() * 2000, text: p.name + Math.floor(rnd() * 99) }); }
  b.commit();
}
const converge = (what, ms) => until(what, () => { if (!all.every(p => p.s.live && !p.s.sync.pending.length)) return false; const a = state(host.board); return all.every(p => state(p.board) === a); }, ms);
const fail = [], check = (ok, t) => { console.log((ok ? 'ok   ' : 'FAIL ') + t); if (!ok) fail.push(t); };

const host = person(true, 'Conducător'); await until('leader', () => host.s.live);
for (let i = 0; i < 30; i++) host.board.add(note()); host.board.commit();
host.pics.set('poza1', PIC); host.board.add({ type: 'image', x: 0, y: 0, w: 100, h: 100, img: 'poza1' }); host.board.commit();
const guests = Array.from({ length: people - 1 }, (_, i) => person(false, 'P' + i)), all = [host, ...guests];
const t0 = await until('all in', () => all.every(p => p.s.live)); check(true, `${people} connected in ${t0} ms`);
await converge('first board'); await until('names', () => host.s.people().length === people - 1); check(true, 'everyone has the board, the leader sees all names');
await until('picture', () => guests.every(p => p.pics.has('poza1'))); check(true, 'everyone has the picture');

const before = state(host.board); guests[0].board.add(note()); guests[0].board.commit(); await wait(300);
await converge('lead'); check(state(host.board) === before, 'while the leader leads, a guest change does not pass');
host.s.look({ x: 1, y: 2, w: 3, h: 4 }); await until('view', () => guests.every(p => p.rect && p.rect.w === 3)); check(true, 'guests follow the view of the leader');
host.s.setMode('free'); await until('free', () => guests.every(p => p.s.canEdit)); check(true, 'free work reaches everyone');

const g = guests[1]; g.board.add({ type: 'note', x: 0, y: 0, w: 9, h: 9, text: 'x', fill: '#f6d97a', id: 'lag' }); const s0 = performance.now(); g.board.commit();
await until('lag', () => all.every(p => p.board.get('lag'))); const lag = Math.round(performance.now() - s0); check(lag < 500, `one change reaches all in ${lag} ms`);
const locked = [...host.board.els.values()].find(e => e.type === 'note'); host.board.edit(locked.id, { lock: true }); host.board.commit(); await converge('lock');
g.board.edit(locked.id, { x: 9999, lock: null }); g.board.commit(); g.board.remove(locked.id); g.board.commit(); await converge('locked');
check(host.board.get(locked.id)?.lock && host.board.get(locked.id).x !== 9999 && g.board.get(locked.id)?.lock === true, 'a guest cannot change, unlock or delete what the leader locked');

host.board.add({ type: 'text', x: 0, y: 0, w: 300, h: 40, text: 'Lista grupei', id: 'lista', fs: 20, color: '#0f1e33' }); host.board.commit(); await converge('list');
let n = 0; for (let k = 0; k < 25; k++) { for (const p of all) if (rnd() < 0.6) { act(p); n++; } await wait(30); }
let t = await converge('storm'); check(true, `${n} changes at once: all boards the same after ${t} ms (${host.board.els.size} elements)`);
const kept = () => rows.filter(r => !`${host.board.get('lista').text}\n`.includes(`\n${r}\n`)).length; check(rows.length > 20 && !kept(), `${rows.length} rows written in the same list by everyone, ${kept()} lost`);
const roots = [...host.board.els.values()].every(e => e.type !== 'node' || AC.mind.rootOf(host.board, e.id)); check(roots, 'no branch hangs in the air');

// Some lose the connection while they work, then the leader does.
for (let k = 0; k < 20; k++) { if (k % 4 === 0) for (const p of guests.slice(0, 8)) if (rnd() < 0.5) p.s.link.drop(); for (const p of all) if (p.s.canEdit && rnd() < 0.5) act(p); await wait(30); }
t = await converge('guests drop', 30000); check(true, `guests dropped and returned: the same after ${t} ms`);
g.board.add({ type: 'note', x: 0, y: 0, w: 9, h: 9, text: 'chiar înainte', fill: '#f6d97a', id: 'last' }); g.board.commit(); host.s.link.drop(); host.board.add({ type: 'note', x: 0, y: 0, w: 9, h: 9, text: 'fără legătură', fill: '#f6d97a', id: 'off' }); host.board.commit();
await wait(50); t = await converge('leader drops', 30000); check(all.every(p => p.board.get('last') && p.board.get('off')), `leader dropped and returned: nothing lost, the same after ${t} ms`);

// A connection that died without a word: nothing goes out and nothing comes in, but it looks open.
for (const p of [g, host]) { const ws = p.s.link.ws; ws.onmessage = null; ws.onclose = null; ws.send = () => {}; }
g.board.add({ type: 'note', x: 0, y: 0, w: 9, h: 9, text: 'mut', fill: '#f6d97a', id: 'mute' }); g.board.commit(); host.board.add({ type: 'note', x: 0, y: 0, w: 9, h: 9, text: 'mut', fill: '#f6d97a', id: 'mute2' }); host.board.commit();
await wait(1000); t = await converge('silent death', 30000); check(all.every(p => p.board.get('mute') && p.board.get('mute2')), `dead connections noticed: the same after ${t} ms`);

const spy = new WebSocket(`${URL_}/r/${room.room}`); let refused = 0; spy.onclose = e => { refused = e.code; }; spy.onopen = () => spy.send(JSON.stringify({ t: 'hi', secret: 'ghicit' })); await until('refused', () => refused); check(refused === 4003, 'nobody becomes leader without the secret');
host.s.link.drop(); await wait(30); await host.s.end(); await until('end', () => guests.every(p => p.stopped === 'ended')); check(true, 'the end reaches everyone, even when the leader had lost the connection');
console.log(fail.length ? `\n${fail.length} FAILED` : '\nall good'); process.exit(fail.length ? 1 : 0);
