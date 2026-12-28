// Mind map layout: the root stays where it is, branches are placed around it.
// A root with `loose` keeps every branch where the user puts it.
(function (AC) {
  'use strict';
  const HGAP = 64, VGAP = 14;
  const kids = (board, id) => [...board.els.values()].filter(e => e.type === 'node' && e.parent === id).sort((a, b) => a.ord - b.ord || (a.id < b.id ? -1 : 1));
  const rootOf = (board, id) => { let e = board.get(id); while (e && e.parent && board.get(e.parent)) e = board.get(e.parent); return e; };
  const depth = (board, el) => { let d = 0; while (el.parent && board.get(el.parent)) { el = board.get(el.parent); d++; } return d; };
  function subtree(board, id) {
    const out = [id];
    for (let i = 0; i < out.length; i++) for (const k of kids(board, out[i])) out.push(k.id);
    return out;
  }

  // `size(el, depth)` returns the node's width and height for its text.
  function layout(board, id, size) {
    const root = rootOf(board, id);
    if (!root) return;
    const set = (el, f) => { for (const k in f) if (Math.abs((el[k] || 0) - f[k]) > 0.01) { board.edit(el.id, f); return; } };
    if (root.loose) return settle(board, root, size, set);
    const dims = new Map(), total = new Map();
    const measure = (el, d) => {
      const s = size(el, d); dims.set(el.id, s);
      const ks = kids(board, el.id); ks.forEach(k => measure(k, d + 1));
      const sum = list => list.reduce((a, k) => a + total.get(k.id), 0) + Math.max(0, list.length - 1) * VGAP;
      total.set(el.id, Math.max(s.h, sum(ks)));
    };
    measure(root, 0);
    const r = dims.get(root.id), cx = root.x + root.w / 2, cy = root.y + root.h / 2;
    set(root, { x: cx - r.w / 2, y: cy - r.h / 2, w: r.w, h: r.h });
    const place = (parent, list, side) => {
      let y = parent.y + parent.h / 2 - (list.reduce((a, k) => a + total.get(k.id), 0) + Math.max(0, list.length - 1) * VGAP) / 2;
      for (const k of list) {
        const s = dims.get(k.id), t = total.get(k.id);
        set(k, { x: side > 0 ? parent.x + parent.w + HGAP : parent.x - HGAP - s.w, y: y + t / 2 - s.h / 2, w: s.w, h: s.h, side });
        place(k, kids(board, k.id), side);
        y += t + VGAP;
      }
    };
    const first = kids(board, root.id);
    place(root, first.filter(k => k.side !== -1), 1);
    place(root, first.filter(k => k.side === -1), -1);
  }
  // A loose map only follows the text: a node grows away from its parent and nothing else moves.
  const mid = e => e.x + e.w / 2, sideOf = (el, p) => (mid(el) < mid(p) ? -1 : 1);
  function settle(board, root, size, set) {
    const walk = (el, d) => {
      const s = size(el, d), p = d ? board.get(el.parent) : null, side = p ? sideOf(el, p) : el.side;
      set(el, { x: !p ? mid(el) - s.w / 2 : side > 0 ? el.x : el.x + el.w - s.w, y: el.y + el.h / 2 - s.h / 2, w: s.w, h: s.h, side });
      for (const k of kids(board, el.id)) walk(k, d + 1);
    };
    walk(root, 0);
  }
  // Finds room in a loose map for a new or re-attached branch: beside its parent, under `after` or the last branch there.
  function settleNew(board, id, size, after) {
    const el = board.get(id), p = board.get(el.parent), own = subtree(board, id), s = size(el, depth(board, el));
    const others = subtree(board, rootOf(board, id).id).filter(i => !own.includes(i)).map(board.get);
    const beside = kids(board, p.id).filter(k => k.id !== id && sideOf(k, p) === el.side), last = after || beside.sort((a, b) => a.y + a.h - b.y - b.h).pop();
    const near = last ? (el.side > 0 ? last.x : last.x + last.w - s.w) : el.side > 0 ? p.x + p.w + HGAP : p.x - HGAP - s.w;
    const box = { x: near, y: last ? last.y + last.h + VGAP : p.y + p.h / 2 - s.h / 2, w: s.w, h: s.h };
    for (let hit; (hit = others.find(o => G().overlaps(o, box)));) box.y = hit.y + hit.h + VGAP;
    const dx = el.side > 0 ? box.x - el.x : box.x + s.w - el.x - el.w, dy = box.y + s.h / 2 - el.y - el.h / 2;
    for (const i of own) { const e = board.get(i); board.edit(i, { x: e.x + dx, y: e.y + dy }); }
  }
  // Switches a whole map. Back to automatic, branches keep the side and the order they have on the board.
  function setLoose(board, id, on, size) {
    const root = rootOf(board, id);
    if (!root || !!root.loose === on) return;
    if (!on) for (const i of subtree(board, root.id)) {
      const p = board.get(i);
      kids(board, i).sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2).forEach((k, ord) => board.edit(k.id, { ord, side: sideOf(k, p) }));
    }
    board.edit(root.id, { loose: on || null });
    layout(board, root.id, size);
  }
  const G = () => AC.geom, isLoose = (board, id) => !!rootOf(board, id)?.loose;
  AC.mind = { kids, rootOf, depth, subtree, layout, settleNew, setLoose, isLoose };
})(globalThis.AC = globalThis.AC || {});
