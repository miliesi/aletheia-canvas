// Boards and pictures live in this browser's IndexedDB. Nothing here talks to a server.
(function (AC) {
  'use strict';
  let opening = null;
  function open() {
    return opening || (opening = new Promise((ok, fail) => {
      const r = indexedDB.open('aletheia-canvas', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('boards', { keyPath: 'id' }); r.result.createObjectStore('images', { keyPath: 'id' }); };
      r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
      r.onerror = () => { opening = null; fail(r.error); };
    }));
  }
  // Resolves when the transaction is complete, not only the request.
  async function run(store, mode, fn) {
    const db = await open();
    return new Promise((ok, fail) => {
      const t = db.transaction(store, mode), req = fn(t.objectStore(store));
      t.oncomplete = () => ok(req && req.result);
      t.onerror = t.onabort = () => fail(t.error || new Error('IndexedDB'));
    });
  }
  const S = {
    boards: () => run('boards', 'readonly', s => s.getAll()),
    board: id => run('boards', 'readonly', s => s.get(id)),
    saveBoard: b => run('boards', 'readwrite', s => s.put(b)),
    // Pictures of a session that leaves no copies: a Map while it lasts, otherwise null.
    temp: null,
    image: async id => (S.temp && S.temp.get(id)) || run('images', 'readonly', s => s.get(id)).then(r => r && r.src),
    saveImage: async (id, src) => S.temp ? void S.temp.set(id, src) : run('images', 'readwrite', s => s.put({ id, src })),
    async deleteBoard(id) {
      await run('boards', 'readwrite', s => s.delete(id));
      const used = new Set((await S.boards()).flatMap(b => b.els.filter(e => e.type === 'image').map(e => e.img)));
      const all = await run('images', 'readonly', s => s.getAllKeys());
      for (const k of all) if (!used.has(k)) await run('images', 'readwrite', s => s.delete(k));
    },
  };

  const IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
  async function toFile(boards) {
    const images = {};
    for (const b of boards) for (const e of b.els) if (e.type === 'image' && !images[e.img]) { const s = await S.image(e.img); if (s) images[e.img] = s; }
    return JSON.stringify({ app: 'aletheia-canvas', version: 1, saved: new Date().toISOString(), boards: boards.map(({ seen, left, temp, ...b }) => b), images });
  }
  function fromFile(text) {
    let d;
    try { d = JSON.parse(text); } catch { throw new Error('Fișierul nu poate fi citit. Poate că nu s-a copiat complet.'); }
    if (!d || d.app !== 'aletheia-canvas' || !Array.isArray(d.boards)) throw new Error('Acesta nu este un fișier Aletheia Canvas.');
    if (d.version > 1) throw new Error('Fișierul a fost făcut cu o versiune mai nouă. Reîncarcă pagina și încearcă din nou.');
    const boards = d.boards.filter(b => b && typeof b === 'object').map(b => ({
      id: /^[\w-]{1,64}$/.test(b.id) ? b.id : AC.uid(),
      title: typeof b.title === 'string' ? b.title.slice(0, 200) : 'Tablă',
      created: +b.created || Date.now(), updated: +b.updated || Date.now(), els: AC.cleanElements(b.els),
    }));
    if (!boards.length) throw new Error('Fișierul nu conține nicio tablă.');
    const images = {};
    for (const [k, v] of Object.entries(d.images || {})) if (/^[\w-]{1,64}$/.test(k) && typeof v === 'string' && IMAGE.test(v)) images[k] = v;
    return { boards, images };
  }
  AC.store = Object.assign(S, { toFile, fromFile });
})(globalThis.AC = globalThis.AC || {});
