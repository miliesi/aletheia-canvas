// The live session on the screen: starting it, the QR code, coming in, the switch and leaving.
(function (AC) {
  'use strict';
  const A = AC.app, S = AC.store, { $, svg, el, button, words, toast, ask, openLatest } = AC.ui;
  const HOST = 'live-host', GUEST = 'live-guest', DAY = 12 * 3600e3;
  let s = null, me = null, follow = true, still = false, seenMode = null, release = null, gliding = 0;
  const load = (store, k) => { try { return JSON.parse(store.getItem(k)); } catch { return null; } };
  const keep = (store, k, v) => { try { v ? store.setItem(k, JSON.stringify(v)) : store.removeItem(k); } catch { /* private window */ } };
  const myName = v => { try { if (v !== undefined) localStorage.setItem('name', v); return localStorage.getItem('name') || ''; } catch { return v || ''; } };
  const link = () => location.origin + location.pathname + AC.live.toHash(me);

  // ---------- pictures ----------
  // Large pictures travel smaller, so that forty phones do not wait for them.
  async function picture(id) {
    const src = await S.image(id);
    if (!src || src.length < 9e5) return src;
    const im = new Image(); im.src = src; await im.decode();
    const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  }

  // ---------- the session ----------
  function begin(els, mode, seen) {
    follow = true; seenMode = null;
    s = new AC.Session({
      url: AC.RELAY, ...me, board: () => A.board, els, mode, seen, title: A.meta.title,
      show: patches => { A.receive(patches); A.markDirty(); A.tell({ patches }); },
      on: {
        change: update, title: t => { A.meta.title = t; A.ontitle(t); A.markDirty(); },
        view: r => { if (follow && s.mode === 'lead') glide(r); },
        touched: ids => { if (s.host) A.relayout(ids, s.sync.merged); s.sync.merged.clear(); },
        loaded() { A.sign(s.sync.anon ? '' : me.name); A.meta.title = s.title || 'Sesiune live'; A.ontitle(A.meta.title); if (s.mode === 'lead' && s.rect && follow) glide(s.rect); else if (!me.entered) A.cmd.fitAll(); me.entered = true; },
        has: async id => !!await S.image(id).catch(() => null), picture: id => picture(id).catch(() => null),
        image: async (id, src) => { await S.saveImage(id, src); A.refreshImage(id); },
        stop: over,
      },
    });
    A.sign(me.anon ? '' : me.name); A.onpatches = p => s && s.local(p); A.onrename = t => s && s.setTitle(t); A.onleave = leave;
    if (s.host) A.seen = () => [...s.sync.seen];
    $('title').readOnly = !s.host;
    s.start().catch(() => { toast('Sesiunea nu a putut porni. Reîncarcă pagina și încearcă din nou.'); close(); });
    if (s.host) looked();
    update();
  }
  function close() {
    if (s) s.quit();
    s = null; me = null; cancelAnimationFrame(gliding); A.onpatches = A.onrename = A.onleave = A.seen = null; A.sign(''); $('title').readOnly = false;
    if (release) { release(); release = null; }
    $('live-dlg').close(); update();
  }
  // Only one tab of this browser may lead the session.
  const hold = () => !navigator.locks ? Promise.resolve(true) : new Promise(ok => { navigator.locks.request('aletheia-live', { ifAvailable: true }, l => { ok(!!l); return l ? new Promise(r => { release = r; }) : null; }).catch(() => ok(true)); });

  async function lead() {
    if (!await hold()) return toast('O sesiune este deja pornită în altă filă a acestui browser.');
    A.closeEditor(); await A.flush();
    me = { ...await AC.live.newRoom(), keep: $('live-keep').checked, anon: !$('live-names').checked, name: myName($('live-name').value.trim()), pid: AC.uid(), board: A.meta.id };
    keep(localStorage, HOST, { ...me, at: Date.now(), mode: 'lead' });
    begin(A.record().els, 'lead', []); show();
  }
  async function enter(inv, name, pid) {
    const id = 'live-' + inv.room, old = inv.keep ? await S.board(id).catch(() => null) : null, now = Date.now();
    // Work done in the copy after the session stays, as a board of its own.
    if (old && old.left && old.updated > old.left + 1000) await S.saveBoard({ ...old, id: AC.uid(), left: undefined, title: (old.title + ' (copia mea)').slice(0, 200) });
    A.closeEditor(); await A.flush();
    if (!inv.keep) S.temp = new Map();
    me = { room: inv.room, key: inv.key, keep: inv.keep, name, pid }; keep(sessionStorage, GUEST, me); A.guest = true;
    A.useBoard({ id, title: old ? old.title : 'Sesiune live', created: old ? old.created : now, updated: now, els: old ? old.els : [], temp: !inv.keep });
    begin([], 'lead', []);
  }

  // ---------- leaving ----------
  // Asked before another board opens. True when it may.
  async function leave() {
    if (!s) return true;
    if (s.host) { if (!await ask('Închei sesiunea live?', 'Sesiunea se încheie pentru toți. Tabla rămâne la tine.', [['Rămân', false], ['Încheie sesiunea', true, true]])) return false; await end(); return true; }
    if (!await ask('Ieși din sesiune?', me.keep ? 'Tabla rămâne pe acest dispozitiv, în „Tablele mele”.' : 'Din această sesiune nu rămâne nicio copie pe acest dispozitiv.', [['Rămân', false], ['Ieși', true, true]])) return false;
    await part(); return true;
  }
  async function end() { const live = s; keep(localStorage, HOST, null); s = null; close(); await live.end(); await A.flush(); toast('Sesiunea s-a încheiat. Tabla a rămas la tine.', true); }
  async function part() {
    const temp = !me.keep; keep(sessionStorage, GUEST, null); close(); A.guest = false;
    if (temp) { A.forget(); S.temp = null; } else { A.meta.left = Date.now(); A.markDirty(); A.meta.updated = A.meta.left; await A.flush(); }
    update();
  }
  async function over(why) {
    if (s.host) { if (why !== 'replaced') keep(localStorage, HOST, null); close(); toast(why === 'replaced' ? 'Sesiunea este condusă acum din altă parte.' : 'Sesiunea s-a încheiat.'); return; }
    const kept = me.keep, id = A.meta.id, was = s.sync.base.size > 0; A.still(); await part();
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    const why2 = { full: 'Sesiunea este plină.', refused: 'Linkul nu mai este valabil.' }[why];
    if (!kept) { await openLatest(); await ask(why2 || 'Sesiunea s-a încheiat', 'Din această sesiune nu a rămas nicio copie pe acest dispozitiv.', [['Am înțeles', true, true]]); return; }
    if (!was) { A.forget(); await S.deleteBoard(id); await openLatest(); return toast(why2 || 'Sesiunea s-a încheiat.'); }
    if (await ask(why2 || 'Sesiunea s-a încheiat', 'Tabla a rămas pe acest dispozitiv, în „Tablele mele”. O poți păstra sau șterge.', [['Șterge de pe acest dispozitiv', 'del'], ['Păstrează tabla', 'keep', true]]) === 'del') { A.forget(); await S.deleteBoard(id); await openLatest(); toast('Tabla a fost ștearsă de pe acest dispozitiv.', true); }
  }
  async function guestLeaves() { const temp = !me.keep; if (await leave() && temp) await openLatest(); }

  // ---------- following the leader ----------
  const moved = r => { still = true; A.setView(r); still = false; };
  function glide(rect) {
    cancelAnimationFrame(gliding);
    const from = { ...A.view }, to = A.viewOf(rect), t0 = performance.now(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || document.hidden) return moved(to);
    const step = now => {
      const k = Math.min(1, (now - t0) / 220), z = from.z * (to.z / from.z) ** k, W = innerWidth, H = innerHeight, mix = (a, b) => a + (b - a) * k;
      const cx = mix(from.x + W / 2 / from.z, to.x + W / 2 / to.z), cy = mix(from.y + H / 2 / from.z, to.y + H / 2 / to.z);
      moved(k === 1 ? to : { z, x: cx - W / 2 / z, y: cy - H / 2 / z }); if (k < 1) gliding = requestAnimationFrame(step);
    };
    gliding = requestAnimationFrame(step);
  }
  let lookTimer = 0;
  function looked() { if (!lookTimer) lookTimer = setTimeout(() => { lookTimer = 0; if (s && s.host) s.look(A.visible()); }, 200); }
  A.onview = () => {
    if (!s || still) return;
    if (s.host) looked();
    else if (s.mode === 'lead' && s.live && follow) { follow = false; cancelAnimationFrame(gliding); bar(); }
  };
  addEventListener('resize', () => { if (s && s.host) looked(); else if (s && follow && s.mode === 'lead' && s.rect) setTimeout(() => s && s.rect && glide(s.rect), 60); });

  // ---------- on the screen ----------
  function update() {
    const ro = !!s && !s.canEdit;
    A.guest = !!s && !s.host;
    if (ro !== A.readonly) { if (ro) A.still(); A.readonly = ro; document.body.classList.toggle('viewer', ro); A.setTool('select'); }
    A.board.frozen = ro;
    if (s && !s.host && s.live && s.mode !== seenMode) {
      if (seenMode) toast(s.mode === 'free' ? 'Lucru liber: acum poți adăuga și modifica și tu.' : 'Conducătorul conduce. Îi urmărești ecranul.', true);
      seenMode = s.mode; if (s.mode === 'lead') { follow = true; if (s.rect) glide(s.rect); }
    }
    document.body.classList.toggle('live-on', !!s); bar(); people(); A.onchange();
  }
  function bar() {
    const b = $('live'); b.hidden = !s;
    if (!s) return b.replaceChildren();
    b.classList.toggle('off', !s.live);
    const text = t => el('span', { textContent: t });
    if (s.host) {
      const n = s.ids.size, who = button('people', s.live ? `${n === 1 ? 'Un participant' : n + ' participanți'}. Arată codul QR` : 'Fără legătură. Încerc din nou.', show); who.className = 'who'; who.append(el('span', { textContent: s.live ? n : 'Fără legătură' }));
      const mode = (m, t, l) => words(t, l, () => setMode(m), s.mode === m);
      b.replaceChildren(who, mode('lead', 'Conduc eu', 'Doar tu modifici, iar grupa îți urmărește ecranul'), mode('free', 'Lucru liber', 'Toți pot modifica tabla'));
      return;
    }
    const said = { connecting: 'Se conectează…', syncing: 'Se deschide tabla…', waiting: 'Așteptăm conducătorul…', offline: 'Fără legătură. Încerc din nou…' }[s.status] || (s.mode === 'free' ? 'Lucru liber' : `Conduce ${s.leader || 'conducătorul'}`);
    b.replaceChildren(text(said), ...(s.live && s.mode === 'lead' && !follow ? [Object.assign(words('Urmărește', 'Urmărește din nou ecranul conducătorului', () => { follow = true; if (s.rect) glide(s.rect); bar(); }), { className: 'follow' })] : []), s.live || !me.keep || !s.sync.base.size ? words('Ieși', 'Ieși din sesiune', guestLeaves) : words('Continuă singur', 'Ieși din sesiune și lucrează pe copia ta', guestLeaves));
  }
  function setMode(m) { s.setMode(m); const h = load(localStorage, HOST); if (h) keep(localStorage, HOST, { ...h, mode: m }); if (m === 'lead') s.look(A.visible()); }
  function people() {
    if (!s || !s.host) return;
    const l = s.people().sort((a, b) => a.localeCompare(b, 'ro'));
    $('live-count').textContent = !s.ids.size ? 'Încă nu a intrat nimeni' : s.ids.size === 1 ? 'Un participant' : `${s.ids.size}${s.ids.size > 19 ? ' de' : ''} participanți`; $('live-people').textContent = l.join(', ');
  }
  function show() {
    const on = !!s && s.host; $('live-new').hidden = on; $('live-on').hidden = !on;
    if (s && !s.host) return toast('Ești deja într-o sesiune. Ieși din ea ca să pornești una nouă.');
    if (!on) { $('live-name').value = myName(); $('live-keep').checked = $('live-names').checked = true; }
    else {
      const m = AC.qr(link()), k = 8, q = 4, c = $('live-qr'), g = c.getContext('2d'); c.width = c.height = (m.length + 2 * q) * k;
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#0f1e33'; m.forEach((r, y) => r.forEach((d, x) => d && g.fillRect((x + q) * k, (y + q) * k, k, k)));
      $('live-share').hidden = !navigator.share; $('live-local').hidden = !AC.RELAY.startsWith('ws:'); $('live-kept').textContent = me.keep ? 'Participanții păstrează o copie a tablei.' : 'La participanți nu rămâne nicio copie. Capturile de ecran nu pot fi împiedicate.'; if (me.anon) $('live-kept').textContent += ' Pe tablă nu apar numele celor care scriu.'; people();
    }
    if (!$('live-dlg').open) $('live-dlg').showModal();
  }
  A.onlive = () => { A.closeEditor(); if (!(globalThis.crypto && crypto.subtle)) return toast('Sesiunile live merg doar pe adresa https a aplicației.'); show(); };
  // The dialog stays open and turns into the QR code.
  $('live-new').addEventListener('submit', e => { e.preventDefault(); lead().catch(() => toast('Sesiunea nu a putut porni. Încearcă din nou.')); });
  $('live-copy').onclick = async () => { try { await navigator.clipboard.writeText(link()); $('live-copy').textContent = 'Link copiat'; setTimeout(() => { $('live-copy').textContent = 'Copiază linkul'; }, 2000); } catch { await ask('Linkul sesiunii', link(), [['Închide', true, true]]); } };
  $('live-share').onclick = () => navigator.share({ title: 'Aletheia Canvas', url: link() }).catch(() => {});
  $('live-end').onclick = leave;

  function invite() {
    const inv = AC.live.fromHash(location.hash);
    if (!inv) return false;
    // The key does not stay in the address bar or in the history.
    history.replaceState(null, '', location.pathname + location.search);
    if (!AC.RELAY || !(globalThis.crypto && crypto.subtle)) { toast('Sesiunile live nu sunt disponibile aici.'); return true; }
    if (s && s.room === inv.room) return true;
    $('join-name').value = myName(); $('join-note').textContent = inv.keep ? 'Tabla rămâne și pe acest dispozitiv. O poți șterge la sfârșit.' : 'Din această sesiune nu rămâne nicio copie pe acest dispozitiv.'; $('join-note').textContent += ' Prenumele poate apărea lângă ce scrii.';
    $('join-dlg').querySelector('form').onsubmit = async e => { const name = $('join-name').value.trim(); if (!name) { e.preventDefault(); return; } if (A.onleave && !await A.onleave()) return; enter(inv, myName(name), AC.uid()).catch(() => toast('Nu am putut intra în sesiune. Deschide din nou linkul.')); };
    $('join-dlg').showModal(); $('join-name').focus(); return true;
  }
  A.onready = async () => {
    if (!AC.RELAY || invite()) return;
    const g = load(sessionStorage, GUEST), h = load(localStorage, HOST);
    if (g && g.room) return enter(g, g.name, g.pid).catch(() => {});
    if (!h || !h.secret) return;
    const rec = Date.now() - h.at < DAY && await S.board(h.board);
    if (!rec) return keep(localStorage, HOST, null);
    if (!await hold()) return;
    if (A.meta.id !== h.board) await A.openBoard(h.board);
    const { at, mode, ...rest } = h; me = rest; begin(A.record().els, mode, rec.seen || []); toast('Sesiunea live continuă.', true);
  };
  addEventListener('hashchange', invite);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && s) s.link.check(); });
  addEventListener('online', () => s && s.link.check());
})(globalThis.AC = globalThis.AC || {});
