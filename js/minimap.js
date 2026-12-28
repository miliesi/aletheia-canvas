// The small map of the board: shows everything on it and the part now on screen.
// Dragging moves the view; a tap on an element selects it and brings it to the middle.
(function (AC) {
  'use strict';
  const G = AC.geom, R = AC.render;
  // What a tap means to pick: what is exactly under it, then what is near, then the zone around it.
  function pick(board, p, near) {
    const list = [...board.sorted()].reverse(), things = list.filter(e => e.type !== 'zone');
    // Filled shapes have no tolerance of their own, so nearness is measured to their box; lines measure it to the line.
    const away = e => { if (e.type === 'arrow' || e.type === 'pen') return G.hit(e, p, near, board.get) ? near : Infinity; const b = G.bounds(e, board.get); return Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h)); };
    const closest = els => { let best = null, d = near; for (const e of els) { const n = away(e); if (n < d || (n === d && !best)) { d = n; best = e; } } return best; };
    return things.find(e => G.hit(e, p, 0, board.get)) || closest(things) || list.find(e => e.type === 'zone' && G.contains(e, p)) || null;
  }
  // Places a rectangle of the board in the middle of the map.
  function fitTo(b, w, h, pad) {
    const k = Math.min((w - 2 * pad) / Math.max(1, b.w), (h - 2 * pad) / Math.max(1, b.h));
    return { k, x: b.x - (w / k - b.w) / 2, y: b.y - (h / k - b.h) / 2 };
  }
  function create(A, canvas) {
    const ctx = canvas.getContext('2d');
    let open = false, thumb = null, box = null, map = null, timer = 0, last = '', drag = null;
    const seen = () => { const a = A.world(0, 0), b = A.world(innerWidth, innerHeight); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; };
    function refresh() {
      clearTimeout(timer); timer = 0;
      if (!open) return;
      box = R.sceneBox(A.board);
      thumb = box && R.toCanvas(A.board, { pad: 0, scale: 1, maxSide: 640, image: A.image, background: 'transparent' });
      paint();
    }
    function paint() {
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), v = seen();
      if (!open || !w) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      // The scale holds still during a drag, so the map does not slide from under the finger.
      if (!drag || !map) map = fitTo(box ? G.union([box, v]) : v, w, h, 6);
      const { k, x, y } = map, at = b => [(b.x - x) * k, (b.y - y) * k, b.w * k, b.h * k];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = R.PAPER; ctx.fillRect(0, 0, w, h);
      if (thumb) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(thumb, ...at(box)); }
      const [vx, vy, vw, vh] = at(v);
      ctx.fillStyle = 'rgba(15,30,51,.1)'; ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.rect(vx, vy, vw, vh); ctx.fill('evenodd');
      ctx.strokeStyle = '#b07f1f'; ctx.lineWidth = 1.5;
      for (const id of A.sel) { const e = A.board.get(id); if (!e) continue; const [a, b, c, d] = at(G.bounds(e, A.board.get)); ctx.strokeRect(a - 2, b - 2, c + 4, d + 4); }
      ctx.strokeStyle = '#0f1e33'; ctx.strokeRect(vx, vy, vw, vh);
    }
    const spot = e => { const r = canvas.getBoundingClientRect(); return { x: map.x + (e.clientX - r.left) / map.k, y: map.y + (e.clientY - r.top) / map.k }; };
    canvas.addEventListener('pointerdown', e => {
      if (drag || !map || e.button > 0) return;
      e.preventDefault(); canvas.focus({ preventScroll: true });
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      const p = spot(e), v = seen(), inside = p.x >= v.x && p.x <= v.x + v.w && p.y >= v.y && p.y <= v.y + v.h;
      // Taken by its frame, the view keeps its distance from the finger; elsewhere it jumps under it.
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, p, moved: false, dx: inside ? v.x + v.w / 2 - p.x : 0, dy: inside ? v.y + v.h / 2 - p.y : 0 };
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id || (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5)) return;
      drag.moved = true; const p = spot(e); A.centerOn({ x: p.x + drag.dx, y: p.y + drag.dy });
    });
    canvas.addEventListener('pointerup', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { p, moved } = drag; drag = null;
      if (moved) return paint();
      const el = A.phone ? null : pick(A.board, p, 6 / map.k);
      if (!el) return A.centerOn(p, true);
      A.closeEditor(); if (A.tool !== 'select') A.setTool('select');
      A.select(e.shiftKey || A.multi ? [...A.sel, el.id] : [el.id]);
      const b = G.bounds(el, A.board.get); A.centerOn({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, true);
    });
    canvas.addEventListener('pointercancel', () => { drag = null; paint(); });
    canvas.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
      e.preventDefault(); e.stopPropagation(); const v = seen(); A.centerOn({ x: v.x + v.w * (0.5 + d[0] * 0.15), y: v.y + v.h * (0.5 + d[1] * 0.15) });
    });
    // The view moves often and the picture seldom changes, so the picture is redrawn a little later.
    A.onpaint = () => {
      if (!open) return;
      paint();
      const now = JSON.stringify(A.view), still = now === last; last = now;
      if (!timer) timer = setTimeout(refresh, still ? 150 : 700);
    };
    return { show(on) { open = on; if (on) refresh(); }, refresh };
  }
  AC.minimap = { create, pick, fitTo };
})(globalThis.AC = globalThis.AC || {});
