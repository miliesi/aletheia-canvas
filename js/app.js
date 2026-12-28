// The board on screen: view, pointer and keyboard input, text editing, saving.
(function (AC) {
  'use strict';
  const D = AC.diagram, G = AC.geom, R = AC.render, M = AC.mind, S = AC.store;
  const NOTE_COLORS = [['#f6d97a', 'Galben'], ['#f2b48c', 'Piersică'], ['#efb0b4', 'Roz'], ['#cdbbe0', 'Lila'], ['#a9c8e0', 'Albastru'], ['#b9d3a0', 'Verde'], ['#fffdf8', 'Alb']];
  const INKS = [['#0f1e33', 'Bleumarin'], ['#8a2f2f', 'Cărămiziu'], ['#a87a1d', 'Auriu'], ['#3f6b45', 'Verde'], ['#2f6296', 'Albastru'], ['#6b4a86', 'Mov'], ['#6d6a62', 'Gri']];
  const MIND_COLORS = ['#8a2f2f', '#2f6296', '#3f6b45', '#a87a1d', '#6b4a86', '#1f6f73', '#a3502a'];
  const RESIZE = new Set(['zone', 'note', 'text', 'shape', 'image', 'pen', 'block', 'sym']), ROTATE = new Set(['note', 'text', 'shape', 'image', 'pen', 'sym']);
  const EDIT = new Set(['zone', 'note', 'text', 'shape', 'block', 'node', 'arrow']);
  const phoneQuery = matchMedia('(max-width: 600px), (max-height: 430px) and (pointer: coarse)');

  const canvas = document.getElementById('board'), ctx = canvas.getContext('2d');
  const layer = document.getElementById('editor');
  const A = AC.app = {
    board: new AC.Board(), meta: { id: '', title: '', created: 0 }, view: { x: 0, y: 0, z: 1 }, sel: new Set(), tool: 'select',
    options: { kind: 'round', other: 'triangle', edges: 'round', keep: false, loose: false, sym: 'cross' },
    // What each tool draws with. The style palette changes these, and so does restyling an element.
    style: {
      note: { fill: '#f6d97a', bw: 1 }, shape: { fill: '#fffdf8', stroke: '#0f1e33', sw: 2 }, arrow: { style: 'curve', heads: 'end', color: '#0f1e33', sw: 2.5 }, line: { style: 'straight', heads: 'none', color: '#0f1e33', sw: 2.5 },
      pen: { color: '#0f1e33', sw: 4 }, text: { color: '#0f1e33', fs: 20 }, node: { color: '#0f1e33' }, zone: {}, sym: { color: '#0f1e33', sw: 2 },
    },
    editing: null, NOTE_COLORS, INKS, onchange: () => {}, onstatus: () => {}, onerror: () => {}, ontool: () => {}, onstrip: () => {}, onkey: () => false, onpaint: () => {},
    // During a live session: only watching, not the leader, the first name for new cards.
    readonly: false, guest: false, author: '',
    // The name for new cards and written lines; none in a session without names.
    sign(name) { A.author = A.board.author = name; }, showWho: false,
    get phone() { return phoneQuery.matches; },
  };
  phoneQuery.addEventListener('change', () => { closeEditor(); select([]); setTool('select'); });

  // ---------- view ----------
  let W = 0, H = 0, queued = false;
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } };
  const world = (sx, sy) => ({ x: A.view.x + sx / A.view.z, y: A.view.y + sy / A.view.z });
  const screen = p => ({ x: (p.x - A.view.x) * A.view.z, y: (p.y - A.view.y) * A.view.z });
  function resizeCanvas() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (A.phone && A.editing) A.closeUp();
    draw();
  }
  function zoomAt(sx, sy, factor) {
    const z = Math.max(0.05, Math.min(6, A.view.z * factor)), p = world(sx, sy);
    A.view = { x: p.x - sx / z, y: p.y - sy / z, z };
    viewChanged();
  }
  let viewTimer;
  function viewChanged() {
    draw(); A.onzoom && A.onzoom(A.view.z); A.onview && A.onview();
    if (A.meta.temp) return;
    clearTimeout(viewTimer);
    viewTimer = setTimeout(() => { try { localStorage.setItem('view:' + A.meta.id, JSON.stringify(A.view)); } catch {} }, 300);
  }
  // Bars that cover the canvas, so that "fit" centers on the free area.
  A.toolInsets = { l: 100, t: 80, r: 40, b: 90 };
  const insets = () => A.toolInsets;
  function fit(ids, maxZoom = 1.25) {
    const b = R.sceneBox(A.board, ids && [...ids].map(A.board.get).filter(Boolean)), i = insets();
    // Room for the names in the margin.
    if (b && A.showWho) { b.x -= 110; b.w += 110; }
    const w = Math.max(50, W - i.l - i.r), h = Math.max(50, H - i.t - i.b);
    if (!b) A.view = { x: -(i.l + w / 2), y: -(i.t + h / 2), z: 1 };
    else {
      const z = Math.max(0.05, Math.min(maxZoom, w / (b.w + 40), h / (b.h + 40)));
      A.view = { z, x: b.x + b.w / 2 - (i.l + w / 2) / z, y: b.y + b.h / 2 - (i.t + h / 2) / z };
    }
    viewChanged();
  }

  // ---------- images ----------
  const images = new Map();
  function image(id) {
    const c = images.get(id);
    if (c) return c.ready ? c.im : null;
    const rec = { im: new Image(), ready: false };
    images.set(id, rec);
    rec.done = S.image(id).then(src => { if (!src) return; rec.im.src = src; return rec.im.decode().then(() => { rec.ready = true; draw(); }); }).catch(() => {});
    return null;
  }
  async function imagesReady(els) {
    for (const e of els) if (e.type === 'image') { image(e.img); await images.get(e.img).done; }
  }
  // With `on`, the picture is tied by a line to that element.
  async function addImage(file, at, on) {
    if (A.readonly) return;
    try {
      const url = URL.createObjectURL(file), im = new Image();
      im.src = url;
      try { await im.decode(); } finally { URL.revokeObjectURL(url); }
      const iw = im.naturalWidth || 600, ih = im.naturalHeight || 400, k = Math.min(1, 1800 / Math.max(iw, ih));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k));
      const g = c.getContext('2d');
      const jpeg = () => { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.86); };
      g.drawImage(im, 0, 0, c.width, c.height);
      let src = file.type === 'image/jpeg' ? jpeg() : c.toDataURL('image/png');
      if (src.length > 3e6) src = jpeg();
      const id = AC.uid();
      await S.saveImage(id, src);
      const s = Math.min(1, 420 / Math.max(c.width, c.height)), w = Math.max(24, c.width * s), h = Math.max(24, c.height * s);
      const p = at || freeSpot(w, h);
      const el = A.board.add({ type: 'image', x: p.x - w / 2, y: p.y - h / 2, w, h, img: id });
      if (on && A.board.get(on)) A.board.add({ type: 'arrow', a: { id: on, x: 0, y: 0 }, b: { id: el.id, x: 0, y: 0 }, style: 'curve', heads: 'none', sw: 2, color: A.board.get(on).color || R.INK });
      A.board.commit(); setTool('select'); select([el.id]);
    } catch { A.onerror('Imaginea nu a putut fi adăugată. Încearcă un fișier PNG sau JPG.'); }
  }

  // ---------- drawing ----------
  let drag = null, target = null, cursor = null, guide = null;
  const PAD = 5, DOT = 20, ROT = 48;
  function paint() {
    const dpr = canvas.width / (W || 1), { x, y, z } = A.view;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = R.PAPER; ctx.fillRect(0, 0, W, H);
    let s = 32 * z; while (s < 20) s *= 4;
    ctx.fillStyle = 'rgba(15,30,51,.13)';
    const ox = ((-x * z) % s + s) % s, oy = ((-y * z) % s + s) % s, d = 1.6;
    for (let gx = ox; gx < W; gx += s) for (let gy = oy; gy < H; gy += s) ctx.fillRect(gx - d / 2, gy - d / 2, d, d);
    ctx.setTransform(dpr * z, 0, 0, dpr * z, -x * z * dpr, -y * z * dpr);
    R.drawScene(ctx, A.board, { image, editing: A.editing, scale: z * dpr, who: A.showWho }, { x, y, w: W / z, h: H / z });
    if (drag && drag.type === 'pen') R.drawPen(ctx, drag.pts, A.style.pen.color, A.style.pen.sw, A.style.pen.hl, A.style.pen.op);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    overlay();
    if (A.editing) placeEditor();
    A.onpaint();
  }
  const dot = (p, r, fill, stroke) => { ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.75; ctx.stroke(); };
  const ACCENT = '#b07f1f';
  function frame(el, pad) {
    const a = el.w / 2 + pad / A.view.z, b = el.h / 2 + pad / A.view.z;
    return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => screen(G.toWorld(el, { x, y })));
  }
  function strokePoly(pts) { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y)); ctx.closePath(); ctx.stroke(); }
  const one = () => (A.sel.size === 1 ? A.board.get([...A.sel][0]) : null);
  function handles(el) {
    if (!el || el.lock || A.readonly) return [];
    const out = [];
    if (el.type === 'arrow') {
      const g = G.arrowGeom(el, A.board.get);
      return [{ k: 'end', end: 'a', ...screen(g.a) }, { k: 'end', end: 'b', ...screen(g.b) }];
    }
    if (el.word) return out;
    const f = frame(el, PAD);
    if (el.type === 'sym' && el.kind === 'cross') out.push({ k: 'divide', ...screen(G.toWorld(el, { x: ((el.t || 0.5) - 0.5) * el.w, y: el.h / 2 })) });
    if (RESIZE.has(el.type)) ['nw', 'ne', 'se', 'sw'].forEach((c, i) => out.push({ k: 'corner', corner: c, ...f[i] }));
    if (ROTATE.has(el.type)) out.push({ k: 'rotate', ...screen(G.toWorld(el, { x: 0, y: -el.h / 2 - ROT / A.view.z })) });
    if (el.type !== 'sym') for (const c of G.connectors(el)) { const p = screen(c); out.push({ k: 'connector', side: c.side, x: p.x + c.nx * DOT, y: p.y + c.ny * DOT }); }
    return out;
  }
  function overlay() {
    ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.75;
    for (const id of A.sel) {
      const el = A.board.get(id);
      if (!el) continue;
      if (el.type === 'arrow') {
        if (A.sel.size > 1) { const p = screen(G.arrowGeom(el, A.board.get).mid); dot(p, 5, ACCENT, '#fff'); }
        continue;
      }
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.75; ctx.setLineDash(el.lock ? [5, 4] : []);
      strokePoly(frame(el, PAD)); ctx.setLineDash([]);
    }
    // A dashed frame around each selected group.
    const groups = new Map();
    for (const el of chosen()) if (el.gid) groups.set(el.gid, [...(groups.get(el.gid) || []), el]);
    ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.5; ctx.setLineDash([7, 5]);
    for (const els of groups.values()) { if (els.length < 2) continue; const b = G.union(els.map(e => G.bounds(e, A.board.get))), a = screen(b); ctx.strokeRect(a.x - 14, a.y - 14, b.w * A.view.z + 28, b.h * A.view.z + 28); }
    ctx.setLineDash([]);
    if (!A.editing && !(drag && drag.moved && drag.type === 'move')) for (const h of handles(one())) {
      if (h.k === 'corner') { ctx.fillStyle = '#fff'; ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.75; ctx.beginPath(); ctx.rect(h.x - 5.5, h.y - 5.5, 11, 11); ctx.fill(); ctx.stroke(); }
      else if (h.k === 'rotate') { dot(h, 10, '#fff', ACCENT); ctx.beginPath(); ctx.arc(h.x, h.y, 4.4, -0.4, 4.2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(h.x + 1.4, h.y - 1.2); ctx.lineTo(h.x + 6.8, h.y - 1.2); ctx.lineTo(h.x + 4.3, h.y - 5.6); ctx.closePath(); ctx.fillStyle = ACCENT; ctx.fill(); }
      else if (h.k === 'connector') dot(h, 6, ACCENT, '#fff');
      else dot(h, 8, '#fff', ACCENT);
    }
    if (target && A.board.get(target.id)) {
      const el = A.board.get(target.id);
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 2.5; strokePoly(G.outline(el).map(p => screen(G.toWorld(el, p))));
      for (const c of G.connectors(el)) dot(screen(c), c.side === target.side ? 9 : 6, c.side === target.side ? ACCENT : '#fff', c.side === target.side ? '#fff' : ACCENT);
    }
    if (guide) {
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.beginPath();
      if (guide.x !== null) { const x = screen({ x: guide.x, y: 0 }).x; ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      if (guide.y !== null) { const y = screen({ x: 0, y: guide.y }).y; ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke(); ctx.setLineDash([]);
    }
    if (drag && drag.type === 'marquee' && drag.box) {
      ctx.fillStyle = 'rgba(176,127,31,.12)'; ctx.strokeStyle = ACCENT; ctx.lineWidth = 1;
      const a = screen(drag.box), w = drag.box.w * A.view.z, h = drag.box.h * A.view.z;
      ctx.fillRect(a.x, a.y, w, h); ctx.strokeRect(a.x, a.y, w, h);
    }
  }

  // ---------- selection and tools ----------
  function withGroups(ids) {
    const out = new Set(ids), gids = new Set([...out].map(id => A.board.get(id)?.gid).filter(Boolean));
    if (gids.size) for (const e of A.board.els.values()) if (gids.has(e.gid)) out.add(e.id);
    return out;
  }
  function select(ids) { A.sel = withGroups([...ids].filter(id => A.board.get(id))); draw(); A.onchange(); }
  function setTool(t) {
    if (A.readonly && t !== 'hand') t = 'select';
    closeEditor(); A.tool = t; A.multi = false; target = null;
    if (t !== 'select') A.sel = new Set();
    canvas.dataset.tool = t; draw(); A.ontool(t); A.onchange();
  }
  function hitAt(p, touch) {
    const tol = (touch ? 14 : 7) / A.view.z, list = A.board.sorted();
    for (let i = list.length - 1; i >= 0; i--) if (G.hit(list[i], p, tol, A.board.get)) return list[i];
    return null;
  }
  // What an arrow end would attach to at `p`: a connector if one is near, else the element itself.
  function endAt(p, exclude, touch) {
    const near = (touch ? 26 : 18) / A.view.z, list = A.board.sorted();
    let best = null, dist = near;
    for (const el of list) {
      if (el.type === 'arrow' || el.type === 'sym' || el.id === exclude) continue;
      for (const c of G.connectors(el)) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d <= dist) { dist = d; best = { id: el.id, side: c.side, x: c.x, y: c.y }; } }
    }
    if (best) return best;
    for (let i = list.length - 1; i >= 0; i--) {
      const el = list[i];
      if (el.type !== 'arrow' && el.type !== 'pen' && el.type !== 'sym' && el.id !== exclude && (el.type === 'zone' ? G.hit(el, p, 0) : G.contains(el, p))) return { id: el.id, x: p.x, y: p.y };
    }
    return { x: p.x, y: p.y };
  }

  // ---------- pointer input ----------
  const pointers = new Map();
  let pinch = null, space = false, stylus = false, lastTap = null;
  const at = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    const s = at(e), touch = e.pointerType === 'touch';
    if (e.pointerType === 'pen') stylus = true;
    pointers.set(e.pointerId, s);
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (touch && [...pointers.keys()].length === 2) {
      abortDrag();
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      return;
    }
    if (pinch || drag) return;
    const wasEditing = !!A.editing;
    closeEditor(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    A.onpress && A.onpress();
    const p = world(s.x, s.y);
    drag = { id: e.pointerId, s, p, touch, view: { ...A.view }, moved: false, shift: e.shiftKey, wasEditing };
    if (space) spaceAt = 0;
    if (e.button === 1 || e.button === 2 || space || A.readonly || A.tool === 'hand' || (touch && stylus && ['pen', 'eraser'].includes(A.tool))) { drag.type = 'pan'; canvas.classList.add('panning'); return; }
    startTool(e, s, p, touch);
    draw();
  });

  function startTool(e, s, p, touch) {
    switch (A.tool) {
      case 'pen': drag.type = 'pen'; drag.pts = [p]; return;
      case 'eraser': drag.type = 'erase'; erase(p, touch); return;
      case 'arrow': startArrow(endAt(p, null, touch)); return;
      case 'line': startArrow(endAt(p, null, touch), A.style.line); return;
      case 'shape': drag.type = 'newshape'; return;
      case 'zone': drag.type = 'newzone'; return;
      case 'sym': {
        const line = D.LINES[A.options.sym];
        if (!line) { drag.type = 'newsym'; return; }
        startArrow(line[1].free ? { x: p.x, y: p.y } : endAt(p, null, touch), { style: 'straight', heads: 'end', ...A.style.sym, ...line[1] });
        drag.level = !!line[2]; return;
      }
      case 'note': case 'text': case 'node': case 'word': drag.type = 'place'; return;
    }
    const grab = touch ? 20 : 11;
    let h = null, hd = grab;
    // On a small screen the handles of a little element cover it whole; a finger inside it moves it.
    const small = A.phone && touch && one(), box = small && small.type !== 'arrow' && G.bounds(small, A.board.get);
    const inside = box && Math.min(box.w, box.h) * A.view.z < 72 && G.contains(small, p);
    if (!inside) for (const k of handles(one())) { const d = Math.hypot(k.x - s.x, k.y - s.y); if (d <= hd) { hd = d; h = k; } }
    if (h) {
      const el = one();
      if (h.k === 'connector') { const c = G.connector(el, h.side); startArrow({ id: el.id, side: h.side, x: c.x, y: c.y }); return; }
      Object.assign(drag, { type: h.k, el: AC.clone(el), handle: h });
      return;
    }
    const el = hitAt(p, touch);
    if (el && !el.lock) {
      const has = A.sel.has(el.id);
      if (A.multi) {
        // Several by touch: a tap adds or takes out, a drag moves them all.
        const ids = withGroups([el.id]);
        if (!has) select([...A.sel, ...ids]); else drag.drop = ids;
        drag.type = 'move';
      } else if (e.shiftKey) {
        const ids = withGroups([el.id]);
        select(has ? [...A.sel].filter(i => !ids.has(i)) : [...A.sel, ...ids]);
        drag.type = has ? 'none' : 'move';
      } else if (A.phone && touch && !has) {
        // On a phone the board is mostly covered with elements: the first tap selects, only then a drag moves.
        drag.type = 'pan'; drag.pick = el.id;
      } else { if (!has) select([el.id]); drag.type = 'move'; drag.clicked = has ? el.id : null; }
      return;
    }
    if (el) { select([el.id]); drag.type = touch ? 'pan' : 'none'; return; }
    const more = e.shiftKey || A.multi;
    drag.keep = more ? new Set(A.sel) : new Set();
    if (!more) select([]);
    drag.type = touch && !A.multi ? 'pan' : 'marquee';
  }
  function startArrow(end, look = A.style.arrow) {
    const el = A.board.add({ type: 'arrow', a: end, b: { x: end.x, y: end.y }, ...look });
    Object.assign(drag, { type: 'end', el: AC.clone(el), handle: { end: 'b' }, fresh: true });
    A.sel = new Set([el.id]);
  }

  canvas.addEventListener('pointermove', e => {
    const s = at(e);
    cursor = s;
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, s);
    if (pinch) {
      if (pointers.size < 2) return;
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      A.view.x -= (x - pinch.x) / A.view.z; A.view.y -= (y - pinch.y) / A.view.z;
      zoomAt(x, y, d / pinch.d); pinch = { d, x, y };
      return;
    }
    if (!drag) {
      if (['arrow', 'line'].includes(A.tool) && e.pointerType !== 'touch') { const t = endAt(world(s.x, s.y)); const next = t.id ? t : null; if (next || target) { target = next; draw(); } }
      return;
    }
    if (drag.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(s.x - drag.s.x, s.y - drag.s.y) < (drag.touch ? 9 : 4) && drag.type !== 'pen') return;
    drag.moved = true;
    const p = world(s.x, s.y);
    switch (drag.type) {
      case 'pan': A.view = { ...drag.view, x: drag.view.x - (s.x - drag.s.x) / A.view.z, y: drag.view.y - (s.y - drag.s.y) / A.view.z }; viewChanged(); break;
      case 'marquee': {
        drag.box = G.boxOfPoints([drag.p, p]);
        const ids = [...drag.keep];
        for (const el of A.board.els.values()) { if (el.lock) continue; const b = G.bounds(el, A.board.get); if (el.type === 'zone' ? G.boxOfPoints([{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, drag.p, p]).w <= drag.box.w + 1e-6 && b.y >= drag.box.y && b.y + b.h <= drag.box.y + drag.box.h : G.overlaps(b, drag.box)) ids.push(el.id); }
        A.sel = withGroups(ids); break;
      }
      case 'move': moveBy(p.x - drag.p.x, p.y - drag.p.y, e.shiftKey && !drag.shift, !e.altKey); break;
      case 'corner': {
        const o = drag.el, live = A.board.get(o.id);
        if (!live) break;
        const pad = PAD / A.view.z, c = drag.handle.corner, off = G.rotate((c.includes('e') ? -1 : 1) * pad, (c.includes('s') ? -1 : 1) * pad, o.rot || 0);
        const box = G.resize(o, c, { x: p.x + off.x, y: p.y + off.y }, o.type === 'image' || o.type === 'pen' ? !e.shiftKey : e.shiftKey, o.type === 'pen' || o.type === 'sym' ? 4 : o.type === 'zone' ? 90 : 36);
        if (o.type === 'text' || o.type === 'block') {
          // Text boxes change width; their height follows the text and the top edge stays.
          const probe = { ...o, x: box.x, w: box.w, y: o.y, wfix: true }, h = R.fitText(probe, A.board).h;
          const keep = G.toWorld(o, { x: (c.includes('e') ? -1 : 1) * o.w / 2, y: -o.h / 2 }), r = G.rotate((c.includes('e') ? 1 : -1) * box.w / 2, h / 2, o.rot || 0);
          A.board.edit(o.id, { x: keep.x + r.x - box.w / 2, y: keep.y + r.y - h / 2, w: box.w, ...(o.type === 'text' ? { wfix: true, h } : {}) });
          if (o.type === 'block') growBlock(o.id, h);
        } else A.board.edit(o.id, (o.type === 'note' || o.type === 'shape') && (box.w < o.w - 1 || box.h < o.h - 1) ? { ...box, fit: true } : box);
        break;
      }
      case 'divide': { const o = drag.el, l = G.toLocal(o, p); A.board.edit(o.id, { t: Math.max(0.05, Math.min(0.95, l.x / o.w + 0.5)) }); break; }
      case 'newsym': {
        const b = D.box(A.options.sym, drag.p, p);
        if (!drag.shape) drag.shape = A.board.add(symAt(b)).id; else A.board.edit(drag.shape, b);
        break;
      }
      case 'rotate': {
        const c = G.center(drag.el); let a = Math.atan2(p.y - c.y, p.x - c.x) + Math.PI / 2;
        const step = Math.PI / 12, q = Math.round(a / step) * step;
        if (e.shiftKey || Math.abs(a - Math.round(a / (Math.PI / 2)) * Math.PI / 2) < 0.06) a = e.shiftKey ? q : Math.round(a / (Math.PI / 2)) * Math.PI / 2;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        A.board.edit(drag.el.id, { rot: Math.abs(a) < 1e-6 ? null : a }); break;
      }
      case 'end': {
        const live = A.board.get(drag.el.id); if (!live) break;
        const k = drag.handle.end, other = live[k === 'a' ? 'b' : 'a'], t = live.free ? { x: p.x, y: p.y } : endAt(p, other.id, drag.touch);
        if (!t.id && !other.id && (drag.level || (live.free && Math.abs(t.y - other.y) * A.view.z < 6))) t.y = other.y;
        target = t.id ? t : null; A.board.edit(live.id, { [k]: t }); break;
      }
      case 'pen': {
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
        for (const ev of evs.length ? evs : [e]) { const q = at(ev), w = world(q.x, q.y), l = drag.pts[drag.pts.length - 1]; if (Math.hypot(w.x - l.x, w.y - l.y) * A.view.z > 1.5) drag.pts.push(w); }
        break;
      }
      case 'erase': erase(p, drag.touch); break;
      case 'newzone': {
        const b = G.boxOfPoints([drag.p, p]); b.w = Math.max(90, b.w); b.h = Math.max(90, b.h);
        if (!drag.shape) drag.shape = A.board.add(zoneAt(b)).id; else A.board.edit(drag.shape, b);
        break;
      }
      case 'newshape': {
        const b = G.boxOfPoints([drag.p, p]);
        if (e.shiftKey) b.w = b.h = Math.max(b.w, b.h);
        b.w = Math.max(8, b.w); b.h = Math.max(8, b.h);
        if (!drag.shape) drag.shape = A.board.add(shapeAt(b)).id; else A.board.edit(drag.shape, b);
        break;
      }
    }
    draw();
  });

  // Each new zone takes the color used least so far.
  const zoneAt = b => {
    const used = h => [...A.board.els.values()].filter(e => e.type === 'zone' && e.color === h).length;
    return { type: 'zone', ...b, text: '', color: A.INKS.slice(1).map(i => i[0]).sort((a, c) => used(a) - used(c))[0], ...A.style.zone };
  };
  const withZones = ids => withGroups([...ids].flatMap(id => { const e = A.board.get(id); return e && e.type === 'zone' ? [id, ...G.inZone(A.board, e)] : [id]; }));
  const symAt = b => ({ type: 'sym', kind: A.options.sym, ...b, ...A.style.sym });
  const shapeAt = b => ({ type: 'shape', kind: A.options.kind, ...b, text: '', ...A.style.shape, ...(A.author ? { by: A.author } : {}) });
  function erase(p, touch) {
    const tol = (touch ? 16 : 10) / A.view.z;
    for (const el of [...A.board.els.values()]) if (el.type === 'pen' && !el.lock && G.hit(el, p, tol, A.board.get)) A.board.removeMany([el.id]);
  }

  const inDiagram = e => e.word || e.type === 'sym' || e.free;
  function moveBy(dx, dy, axis, snap) {
    if (axis) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    if (!drag.start) {
      drag.start = new Map();
      const ids = new Set();
      for (const id of withZones([...A.sel].filter(i => !A.board.get(i)?.lock))) { const el = A.board.get(id); if (!el || el.lock) continue; for (const i of el.type === 'node' ? M.subtree(A.board, id) : [id]) ids.add(i); }
      for (const id of ids) drag.start.set(id, AC.clone(A.board.get(id)));
    }
    guide = null;
    if (snap && [...drag.start.values()].every(inDiagram)) {
      // Words and diagram lines settle on the edges of the ones already in view.
      if (!drag.others) {
        const seen = { x: A.view.x, y: A.view.y, w: W / A.view.z, h: H / A.view.z };
        drag.box0 = G.union([...drag.start.values()].map(e => G.bounds(e, A.board.get)));
        drag.others = [...A.board.els.values()].filter(e => inDiagram(e) && !drag.start.has(e.id)).map(e => G.bounds(e, A.board.get)).filter(b => G.overlaps(b, seen));
      }
      const g = G.align({ ...drag.box0, x: drag.box0.x + dx, y: drag.box0.y + dy }, drag.others, 6 / A.view.z);
      if (!axis || dx) dx += g.dx; else g.x = null;
      if (!axis || dy) dy += g.dy; else g.y = null;
      if (g.x !== null || g.y !== null) guide = g;
    }
    for (const [id, o] of drag.start) {
      if (!A.board.get(id)) continue;
      if (o.type === 'arrow') { for (const k of ['a', 'b']) if (!o[k].id) A.board.edit(id, { [k]: { x: o[k].x + dx, y: o[k].y + dy } }); }
      else A.board.edit(id, { x: o.x + dx, y: o.y + dy });
    }
    const n = soleBranch();
    target = null;
    if (n) { const t = nodeUnder(n); if (t) target = { id: t.id }; }
  }
  // A single dragged branch can be reordered or dropped on another node.
  function soleBranch() {
    if (!drag || !drag.start) return null;
    const tops = [...drag.start.values()].filter(e => e.type === 'node' && !(e.parent && drag.start.has(e.parent)));
    return tops.length === 1 && tops[0].parent && A.board.get(tops[0].id) ? A.board.get(tops[0].id) : null;
  }
  function nodeUnder(n) {
    const c = G.center(n), own = new Set(M.subtree(A.board, n.id));
    return A.board.sorted().find(e => e.type === 'node' && !own.has(e.id) && e.id !== n.parent && G.contains(e, c));
  }
  function dropBranches() {
    const n = soleBranch();
    if (n) {
      const over = nodeUnder(n);
      if (over) {
        const old = n.parent, ks = M.kids(A.board, over.id);
        A.board.edit(n.id, { parent: over.id, ord: ks.length ? ks[ks.length - 1].ord + 1 : 0 });
        if (over.parent) for (const id of M.subtree(A.board, n.id)) A.board.edit(id, { color: over.color });
        if (M.isLoose(A.board, over.id)) { A.board.edit(n.id, { side: over.parent ? over.side : G.center(n).x < G.center(over).x ? -1 : 1 }); M.settleNew(A.board, n.id, R.nodeSize); }
        layoutMind(old); layoutMind(over.id);
      } else if (M.isLoose(A.board, n.id)) layoutMind(n.id);
      else {
        const p = A.board.get(n.parent);
        if (!p.parent) A.board.edit(n.id, { side: G.center(n).x < G.center(p).x ? -1 : 1 });
        M.kids(A.board, n.parent).sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2).forEach((k, i) => A.board.edit(k.id, { ord: i }));
        layoutMind(n.id);
      }
      return;
    }
    const roots = new Set([...drag.start.values()].filter(e => e.type === 'node').map(e => M.rootOf(A.board, e.id)?.id));
    for (const r of roots) if (r) layoutMind(r);
  }

  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pinch) { if (!pointers.size) pinch = null; return; }
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag, s = at(e), p = world(s.x, s.y);
    canvas.classList.remove('panning');
    if (e.type === 'pointercancel') { abortDrag(); return; }
    let edit = null, back = false;
    if (d.pick && !d.moved) select([d.pick]);
    switch (d.type) {
      case 'move': if (d.moved && d.start) dropBranches(); else if (d.drop) A.sel = new Set([...A.sel].filter(i => !d.drop.has(i))); break;
      case 'end': {
        const el = A.board.get(d.el.id), g = el && G.arrowGeom(el, A.board.get);
        if (d.fresh && (!d.moved || !g || Math.hypot(g.a.x - g.b.x, g.a.y - g.b.y) * A.view.z < 8)) { A.board.cancel(); A.sel = new Set(); } else back = d.fresh;
        break;
      }
      case 'pen': {
        const b = G.boxOfPoints(d.pts), w = Math.max(1, b.w), h = Math.max(1, b.h);
        const r = v => Math.round(v * 1e4) / 1e4;
        A.board.add({ type: 'pen', x: b.x, y: b.y, w, h, pts: d.pts.map(q => [r((q.x - b.x) / w), r((q.y - b.y) / h)]), ...A.style.pen });
        break;
      }
      case 'newshape': {
        const id = d.shape || A.board.add(shapeAt({ x: p.x - 85, y: p.y - 55, w: 170, h: 110 })).id;
        A.sel = new Set([id]); back = true; edit = d.shape ? null : id; break;
      }
      case 'newzone': {
        const id = d.shape || A.board.add(zoneAt({ x: p.x - 240, y: p.y - 160, w: 480, h: 320 })).id;
        A.sel = new Set([id]); back = true; edit = id; break;
      }
      case 'newsym': A.sel = new Set([d.shape || A.board.add(symAt(D.box(A.options.sym, p, p))).id]); back = true; break;
      case 'place': edit = place(A.tool, p); back = true; break;
    }
    drag = null; target = null; guide = null;
    if (!edit) A.board.commit();
    // With the lock on, the tool stays ready for the next element.
    if (back && A.options.keep) { if (!edit) A.sel = new Set(); }
    else if (back) { const keep = A.sel; A.tool = 'select'; canvas.dataset.tool = 'select'; A.sel = keep; A.ontool('select'); }
    draw(); A.onchange();
    if (edit) { openEditor(edit, true); return; }
    // Double click or double tap, the same for mouse, pen and fingers.
    if (!d.moved && ['move', 'marquee', 'pan', 'none'].includes(d.type) && A.tool === 'select' && !A.multi && !A.readonly) {
      const now = performance.now();
      if (lastTap && now - lastTap.t < 380 && Math.hypot(s.x - lastTap.x, s.y - lastTap.y) < 20) {
        lastTap = null;
        const el = hitAt(p, d.touch);
        const strip = el && el.type === 'note' && !el.lock && R.stripAt(el, p);
        if (strip) { A.onstrip(strip); return; }
        if (el && !el.lock && EDIT.has(el.type)) { A.sel = new Set([el.id]); openEditor(el.id); }
        else if (!el) openEditor(place('text', p), true);
      } else lastTap = { t: now, ...s };
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  function abortDrag() {
    if (!drag) return;
    if (drag.fresh || drag.shape) A.sel = new Set();
    drag = null; target = null; guide = null; A.board.cancel(); canvas.classList.remove('panning'); draw(); A.onchange();
  }

  const fontOf = o => (o.font && o.font !== 'sans' ? { font: o.font } : {});
  function place(type, p) {
    let el;
    if (type === 'word') el = A.board.add({ type: 'text', word: true, x: p.x, y: p.y - 13, w: 24, h: 26, text: '', fs: 20, color: A.style.text.color, ...fontOf(A.style.text) });
    else if (type === 'note') el = A.board.add({ type: 'note', x: p.x - 92, y: p.y - 92, w: 185, h: 185, text: '', ...A.style.note, ...(A.author ? { by: A.author } : {}) });
    else if (type === 'text') { const h = Math.ceil(R.metrics(A.style.text.fs, A.style.text.font).lh); el = A.board.add({ type: 'text', x: p.x, y: p.y - h / 2, w: 24, h, text: '', ...A.style.text }); }
    else { el = A.board.add({ type: 'node', x: p.x - 55, y: p.y - 28, w: 110, h: 56, text: '', ord: 0, side: 1, ...(A.options.loose ? { loose: true } : {}), ...A.style.node }); layoutMind(el.id); }
    A.sel = new Set([el.id]);
    return el.id;
  }
  // A place near the middle of the view where nothing lies underneath.
  function freeSpot(w, h) {
    const c = world(W / 2, H / 2), boxes = [...A.board.els.values()].filter(e => e.type !== 'arrow' && e.type !== 'zone').map(e => G.bounds(e, A.board.get));
    for (let i = 0; i < 400; i++) {
      const r = 34 * Math.sqrt(i), a = i * 2.4, p = { x: c.x + r * Math.cos(a) * 1.4, y: c.y + r * Math.sin(a) };
      if (!boxes.some(b => G.overlaps(b, { x: p.x - w / 2 - 10, y: p.y - h / 2 - 10, w: w + 20, h: h + 20 }))) return p;
    }
    return c;
  }
  function fitIfHidden(id) {
    const b = G.bounds(A.board.get(id), A.board.get), a = screen(b), i = insets(), z = A.view.z;
    const dx = Math.min(0, a.x - i.l) + Math.max(0, a.x + b.w * z - W + i.r), dy = Math.min(0, a.y - i.t) + Math.max(0, a.y + b.h * z - H + i.b);
    if (dx || dy) { A.view = { z, x: A.view.x + dx / z, y: A.view.y + dy / z }; viewChanged(); }
  }

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const s = at(e), unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
    if (e.ctrlKey || e.metaKey) zoomAt(s.x, s.y, Math.exp(-Math.max(-40, Math.min(40, e.deltaY * unit)) * 0.01));
    else { A.view.x += e.deltaX * unit / A.view.z; A.view.y += e.deltaY * unit / A.view.z; viewChanged(); }
  }, { passive: false });
  // Trackpad pinch in Safari arrives as gesture events. On touch screens the pointer code handles it.
  let gesture = 1;
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, e => {
    e.preventDefault();
    if (pointers.size) return;
    if (t === 'gesturechange') { const s = at(e); zoomAt(s.x, s.y, e.scale / gesture); }
    gesture = e.scale || 1;
  }, { passive: false });

  // ---------- text editing ----------
  // known: what was in the writing box when it was last joined with the board. typed: something was written here.
  // A phone or tablet loses the key being pressed if the box changes under it. So what others write goes into the box
  // only in a pause; until then the board has everything and the box only what is written here.
  let area = null, editNew = false, known = '', typed = false, sendTimer = 0, keyAt = 0, calmTimer = 0;
  const soft = matchMedia('(any-pointer: coarse)'), PAUSE = 450;
  function editBox(el) {
    if (el.type !== 'arrow') return { ...R.textBox(el, A.board), cx: el.x + el.w / 2, cy: el.y + el.h / 2, ew: el.w, eh: el.h, rot: el.rot || 0 };
    const m = G.arrowGeom(el, A.board.get).mid;
    return { fam: el.font, x: 0, y: 0, w: 200, h: 22, fs: 16, weight: 500, align: 'center', mid: true, color: R.INK, cx: m.x, cy: m.y, ew: 200, eh: 22, rot: 0, label: true };
  }
  function openEditor(id, isNew) {
    if (A.editing) closeEditor();
    const el = A.board.get(id);
    if (!el || !EDIT.has(el.type) || A.readonly) return;
    A.editing = id; editNew = !!isNew; A.sel = new Set([id]); A.board.run = { id }; A.board.begin();
    area = document.createElement('textarea');
    area.value = known = el.text || ''; typed = false; area.spellcheck = false; area.setAttribute('aria-label', 'Textul elementului');
    area.addEventListener('input', onInput); area.addEventListener('keydown', onEditKey);
    for (const t of ['keydown', 'beforeinput']) area.addEventListener(t, () => { keyAt = performance.now(); });
    const box = area; area.addEventListener('compositionstart', () => { box.composing = true; }); area.addEventListener('compositionend', () => { box.composing = false; if (area === box) onInput(); });
    // The style palette may have opened over the element: bring it out if there is room.
    if (!isNew) { const i = insets(), b = G.bounds(el, A.board.get); if (b.w * A.view.z < W - i.l - i.r && b.h * A.view.z < H - i.t - i.b) fitIfHidden(id); }
    if (A.phone) closeUp(el);
    layer.append(area); placeEditor(); area.focus({ preventScroll: true });
    // A list, or a text that others see, goes on at its end; a short one is ready to be replaced.
    if (!isNew && (A.onpatches || known.includes('\n'))) area.setSelectionRange(known.length, known.length); else area.select();
    draw(); A.onchange();
  }
  // On a phone the text being written must be large enough to read, and the line of the cursor stays above the keyboard.
  // calm: only when that line is not in view.
  function closeUp(el, calm) {
    const t = editBox(el), i = insets(), w = W - i.l - i.r, h = Math.max(40, H - i.t - i.b), least = Math.min(16 / t.fs, w / Math.max(60, t.w));
    const z = calm ? A.view.z : Math.min(6, Math.max(least, Math.min(A.view.z, w / Math.max(60, t.w)))), growing = el.type === 'text' && !el.wfix;
    const size = s => R.layoutText(s || ' ', t.fs, t.weight, el.italic, growing ? 640 : el.type === 'node' ? t.max : t.w, t.fam);
    const all = size(area ? area.value : el.text), m = size(area ? area.value.slice(0, area.selectionEnd) + '|' : el.text), th = Math.max(all.lh, all.h);
    // The bottom of the cursor's line, from the middle of the element.
    const line = t.y + (t.mid ? (t.h - th) / 2 : 0) - t.eh / 2 + Math.max(m.lh, m.h), y = t.cy + line, top = i.t + 4, low = i.t + h - 6;
    if (calm) { const at = (y - A.view.y) * z; if (at - m.lh * z >= top && at <= low) return; }
    let vy = t.cy - (i.t + h / 2) / z;
    if (th * z > h - 10 || calm) vy = Math.min(Math.max(vy, y - low / z), y - (m.lh * z + top) / z);
    A.view = { z, x: calm ? A.view.x : t.cx - (i.l + w / 2) / z, y: vy }; viewChanged();
  }
  function placeEditor() {
    const el = A.board.get(A.editing);
    if (!el || !area) return;
    const t = editBox(el), c = screen({ x: t.cx, y: t.cy });
    const growing = el.type === 'text' && !el.wfix, w = growing ? 640 : el.type === 'node' ? Math.max(t.w + 4, 60) : t.w;
    const m = R.layoutText(area.value || ' ', t.fs, t.weight, el.italic, growing ? 640 : el.type === 'node' ? t.max : t.w, t.fam), h = Math.max(m.lh, m.h), f = R.metrics(t.fs, t.fam);
    const x = el.type === 'node' ? (t.ew - w) / 2 : t.x, y = t.y + (t.mid ? (t.h - h) / 2 : 0);
    layer.style.transform = `translate(${c.x}px, ${c.y}px) rotate(${t.rot}rad) scale(${A.view.z})`;
    Object.assign(area.style, {
      left: x - t.ew / 2 + 'px', top: y - t.eh / 2 + 'px', width: w + 'px', height: h + 4 + 'px', fontSize: f.px + 'px', lineHeight: f.lh + 'px', fontFamily: f.css, fontWeight: t.weight,
      fontStyle: el.italic ? 'italic' : 'normal', textAlign: t.align, color: t.color, caretColor: t.color, background: t.label ? R.PAPER : 'transparent',
    });
  }
  function refit(el) {
    if (el.type === 'node') layoutMind(el.id);
    else if (el.type === 'block') growBlock(el.id, R.fitText(el, A.board).h);
    else if (el.type !== 'arrow') A.board.edit(el.id, R.fitText(el, A.board));
  }
  function onInput() {
    const el = A.board.get(A.editing);
    if (!el) return closeEditor();
    keyAt = performance.now(); typed = typed || area.value !== known;
    A.board.edit(el.id, { text: joined(el) }); known = area.value; adopt(el); refit(el); if (A.phone) closeUp(el, true); draw();
    if (A.onpatches && !sendTimer) sendTimer = setTimeout(sendText, 400);
  }
  // The text of the board with what was written in the box since the last time.
  const joined = el => AC.mergeText(known, area.value, el.text || '');
  // Brings into the box what others wrote in the same text, keeping the place of the cursor.
  function adopt(el) {
    const mine = area.value, next = joined(el), wait = area.composing ? PAUSE : soft.matches ? keyAt + PAUSE - performance.now() : 0;
    clearTimeout(calmTimer);
    if (next === mine) return;
    if (wait > 0) { calmTimer = setTimeout(() => { const e = A.editing && area && A.board.get(A.editing); if (e) { adopt(e); placeEditor(); draw(); } }, wait + 10); return; }
    // Written here but not yet on the board: `known` moves on only together with it.
    if (mine !== known) A.board.edit(el.id, { text: next });
    known = next;
    // Only the parts that differ, found by rows, so that the cursor stays in its own row. Setting the whole value
    // makes Safari on a phone drop the key being pressed.
    for (const [from, to, text] of AC.changes(mine, next).reverse()) area.setRangeText(text, from, to, 'preserve');
    if (A.phone) closeUp(el, true);
  }
  // In a live session the others see the text while it is being written.
  function sendText() {
    clearTimeout(sendTimer); sendTimer = 0;
    if (!A.editing || !area) return;
    // A row that is only "- " or "2. " waits for its first letters: two people often begin the same row at the same
    // moment, and two rows that look the same cannot be told apart.
    const at = area.selectionEnd, v = area.value, row = v.slice(v.lastIndexOf('\n', at - 1) + 1, at), few = (row.match(/\p{L}/gu) || []).length < 2;
    if (area.composing || (few && at === area.selectionStart && performance.now() - keyAt < 3000)) { sendTimer = setTimeout(sendText, 400); return; }
    if (A.onpatches && area.value.trim()) A.board.commit();
  }
  function onEditKey(e) {
    e.stopPropagation();
    if (e.isComposing) return;
    const id = A.editing, el = A.board.get(id), mod = e.metaKey || e.ctrlKey;
    if (!el) return closeEditor();
    if (e.key === 'Escape') { e.preventDefault(); closeEditor(); }
    else if (e.key === 'Enter' && mod && el.type === 'block') { e.preventDefault(); splitBlock(area.selectionStart); }
    else if (e.key === 'Enter' && mod && el.type === 'node') { e.preventDefault(); const empty = !area.value.trim(), beside = e.shiftKey && el.parent; closeEditor(); if (!empty) beside ? addSibling(id) : addChild(id); }
    else if (e.key === 'Enter' && mod) { e.preventDefault(); closeEditor(); }
    else if (e.key === 'Enter' && !e.shiftKey && el.type === 'node') { e.preventDefault(); const empty = !area.value.trim(); closeEditor(); if (!empty && el.parent) addSibling(id); }
    else if (e.key === 'Enter' && !e.shiftKey && (el.type === 'arrow' || el.type === 'zone')) { e.preventDefault(); closeEditor(); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const empty = !area.value.trim();
      if (el.type === 'block') { indent([id], e.shiftKey ? -1 : 1); draw(); return; }
      closeEditor();
      if (empty || e.shiftKey) return;
      if (el.type === 'node') addChild(id); else if (el.type === 'note') noteBeside(id);
    }
  }
  function closeEditor() {
    if (!A.editing) return;
    const el = A.board.get(A.editing);
    clearTimeout(sendTimer); clearTimeout(calmTimer); sendTimer = 0;
    typed = typed || area.value !== known;
    const value = (el ? joined(el) : area.value).replace(/\s+$/, '');
    A.editing = null; area.remove(); area = null;
    if (el) {
      if (!value && (el.type === 'text' || (el.type === 'node' && editNew && (el.parent || !M.kids(A.board, el.id).length)))) {
        const parent = el.parent; A.board.removeMany(commentLine && editNew ? [commentLine, el.id] : [el.id]); A.sel.delete(el.id);
        if (parent) { A.sel = new Set([parent]); layoutMind(parent); }
      } else if (typed || !value) {
        A.board.edit(el.id, { text: el.type === 'arrow' && !value ? null : value }); if (!el.fit) refit(el);
      }
    }
    commentLine = null; A.board.commit(); A.board.run = null; draw(); A.onchange();
  }
  function noteBeside(id) {
    const o = A.board.get(id), boxes = [...A.board.els.values()].filter(e => e.type !== 'arrow' && e.id !== id).map(e => G.bounds(e, A.board.get));
    let x = o.x + o.w + 20, y = o.y;
    for (let i = 0; i < 60 && boxes.some(b => G.overlaps(b, { x: x + 2, y: y + 2, w: 181, h: 181 })); i++) x += 205;
    const el = A.board.add({ type: 'note', x, y, w: 185, h: 185, text: '', fill: o.fill, ...Object.fromEntries(['bw', 'stroke', 'bs', 'sides', 'corner', 'bg', 'ga', 'sh', 'rg', 'op', 'align', 'bold'].filter(k => o[k] !== undefined).map(k => [k, o[k]])), ...fontOf(o) });
    fitIfHidden(el.id); openEditor(el.id, true);
  }

  // ---------- mind maps ----------
  const layoutMind = id => M.layout(A.board, id, R.nodeSize);
  const layoutNew = (el, after) => { if (M.isLoose(A.board, el.id)) M.settleNew(A.board, el.id, R.nodeSize, after); layoutMind(el.id); };
  function addChild(id) {
    const p = A.board.get(id), ks = M.kids(A.board, id), left = ks.filter(k => k.side === -1).length;
    const el = A.board.add({ type: 'node', x: p.x, y: p.y, w: 60, h: 32, text: '', parent: id, ord: ks.length ? ks[ks.length - 1].ord + 1 : 0, side: p.parent ? p.side : ks.length - left <= left ? 1 : -1, color: p.parent ? p.color : MIND_COLORS[ks.length % MIND_COLORS.length], ...fontOf(p) });
    layoutNew(el); fitIfHidden(el.id); openEditor(el.id, true);
  }
  function addSibling(id) {
    const n = A.board.get(id);
    if (!n || !n.parent) return addChild(id);
    const p = A.board.get(n.parent), ks = M.kids(A.board, n.parent);
    const el = A.board.add({ type: 'node', x: n.x, y: n.y, w: 60, h: 32, text: '', parent: n.parent, ord: n.ord + 0.5, side: n.side, color: p.parent ? p.color : MIND_COLORS[ks.length % MIND_COLORS.length], ...fontOf(n) });
    M.kids(A.board, n.parent).forEach((k, i) => { if (k.ord !== i) A.board.edit(k.id, { ord: i }); });
    layoutNew(el, n); fitIfHidden(el.id); openEditor(el.id, true);
  }

  // Tab-free movement between the branches of a map.
  function step(n, dir) {
    const c = e => e.y + e.h / 2, near = l => l.sort((a, b) => Math.abs(c(a) - c(n)) - Math.abs(c(b) - c(n)))[0];
    if (dir === 'ArrowLeft' || dir === 'ArrowRight') {
      const s = dir === 'ArrowRight' ? 1 : -1;
      if (n.parent && n.side !== s) return A.board.get(n.parent);
      return near(M.kids(A.board, n.id).filter(k => k.side === s || n.parent));
    }
    const root = M.rootOf(A.board, n.id), d = M.depth(A.board, n), up = dir === 'ArrowUp';
    return near(M.subtree(A.board, root.id).map(A.board.get).filter(e => e.id !== n.id && e.side === n.side && M.depth(A.board, e) === d && (up ? c(e) < c(n) : c(e) > c(n))));
  }
  function reorder(n, by) {
    const ks = M.kids(A.board, n.parent).filter(k => A.board.get(n.parent).parent || k.side === n.side), i = ks.findIndex(k => k.id === n.id), o = ks[i + by];
    if (!o || n.lock) return;
    const a = n.ord, b = o.ord;
    A.board.edit(n.id, { ord: b === a ? a + by : b }); A.board.edit(o.id, { ord: a }); layoutMind(n.id); A.board.commit(); draw(); A.onchange();
  }
  // A small italic remark tied to an element. An empty one disappears together with its line.
  let commentLine = null;
  function addComment(id) {
    const o = A.board.get(id), b = G.bounds(o, A.board.get), w = 220, h = 60;
    const others = [...A.board.els.values()].filter(e => e.type !== 'arrow' && e.id !== id).map(e => G.bounds(e, A.board.get));
    const spots = [[b.x + b.w + 56, b.y], [b.x - 56 - w, b.y], [b.x, b.y + b.h + 48], [b.x, b.y - 48 - h]];
    for (let i = 1; i < 12; i++) spots.push([b.x + b.w + 56, b.y + i * 80]);
    const [x, y] = spots.find(([x, y]) => !others.some(q => G.overlaps(q, { x, y, w, h }))) || spots[0];
    const el = A.board.add({ type: 'text', x, y, w, h: 22, wfix: true, text: '', fs: 16, italic: true, color: '#6d6a62', ...fontOf(o) });
    commentLine = A.board.add({ type: 'arrow', a: { id, x: 0, y: 0 }, b: { id: el.id, x: 0, y: 0 }, style: 'straight', heads: 'none', dash: true, sw: 1.5, color: '#6d6a62' }).id;
    fitIfHidden(el.id); openEditor(el.id, true);
  }

  // ---------- Bible passage blocks ----------
  const INDENT = 44, GAP = 8;
  // Gives a block its height and moves the blocks under it by the same amount.
  function growBlock(id, h) {
    const el = A.board.get(id), d = h - el.h;
    if (Math.abs(d) < 0.5) return;
    const bottom = el.y + el.h;
    A.board.edit(id, { h });
    if (el.pid) for (const b of [...A.board.els.values()]) if (b.id !== id && b.pid === el.pid && !b.lock && b.y >= bottom - 2 && b.x < el.x + el.w && b.x + b.w > el.x) A.board.edit(b.id, { y: b.y + d });
  }
  function splitBlock(pos) {
    const el = A.board.get(A.editing); if (joined(el) !== area.value) return;
    const head = area.value.slice(0, pos).trim(), tail = area.value.slice(pos).trim();
    if (!head || !tail) return;
    const pid = el.pid || AC.uid();
    if (!el.pid) A.board.edit(el.id, { pid });
    area.value = head; A.board.edit(el.id, { text: head });
    growBlock(el.id, R.fitText(el, A.board).h);
    const probe = { ...AC.clone(el), text: tail }, h = R.fitText(probe, A.board).h, y = el.y + el.h + GAP;
    for (const b of [...A.board.els.values()]) if (b.id !== el.id && b.pid === pid && !b.lock && b.y >= y - 2 && b.x < el.x + el.w && b.x + b.w > el.x) A.board.edit(b.id, { y: b.y + h + GAP });
    const next = A.board.add({ type: 'block', x: el.x, y, w: el.w, h, text: tail, color: el.color, pid, ...(el.fs ? { fs: el.fs } : {}), ...fontOf(el) });
    closeEditor(); select([next.id]);
  }
  function indent(ids, dir) { for (const id of ids) { const b = A.board.get(id); if (b && b.type === 'block' && !b.lock) A.board.edit(id, { x: b.x + dir * INDENT }); } }
  function addPassage(ref, parts) {
    closeEditor();
    const els = A.board.sorted(), title = els.find(e => e.type === 'text' && e.text === 'Pasajul'), w = 620, pid = AC.uid();
    let x, y;
    if (title) { x = title.x; y = title.y + 62; if (ref) { A.board.edit(title.id, { text: ref }); refit(title); } }
    else {
      const box = R.sceneBox(A.board), c = world(W / 2, H / 2);
      x = box ? box.x + box.w + 80 : c.x - w / 2; y = box ? box.y : c.y - 200;
      if (ref) { const t = A.board.add({ type: 'text', x, y, w: 100, h: 42, text: ref, fs: 32, bold: true, color: R.INK }); refit(t); y += 62; }
    }
    const ids = [];
    for (const p of parts) {
      const el = A.board.add({ type: 'block', x, y, w, h: 45, text: p.text, color: R.INK, pid, ...(p.num ? { num: p.num } : {}) });
      const h = R.fitText(el, A.board).h; A.board.edit(el.id, { h }); y += h + GAP; ids.push(el.id);
    }
    A.board.commit(); A.sel = new Set(); fit(title ? null : ids, 1); A.onchange();
  }

  // Each word becomes an element of its own; the words of a verse share a pid.
  function addWords(ref, parts) {
    closeEditor();
    const title = A.board.sorted().find(e => e.type === 'text' && e.text === 'Pasajul'), box = R.sceneBox(A.board), c = world(W / 2, H / 2), font = fontOf(A.style.text);
    const x = title ? title.x : box ? box.x + box.w + 80 : c.x - 310; let y = title ? title.y : box ? box.y : c.y - 200;
    const ids = [], measure = t => R.fitText({ type: 'text', word: true, text: t, fs: 20, ...font }, A.board);
    if (title) A.board.remove(title.id);
    if (ref) { const t = A.board.add({ type: 'text', x, y, w: 100, h: 34, text: ref, fs: 26, bold: true, color: R.INK, ...font }); refit(t); ids.push(t.id); y += 58; }
    for (const p of parts) {
      const pid = AC.uid(), label = D.verseLabel(ref, p.num);
      if (label) { const t = A.board.add({ type: 'text', word: true, x, y, w: 40, h: 20, text: label, fs: 15, bold: true, color: '#a87a1d', pid }); refit(t); ids.push(t.id); y += 32; }
      const l = D.layoutWords(p.text, measure, { x, y });
      for (const w of l.words) ids.push(A.board.add({ type: 'text', word: true, ...w, fs: 20, color: R.INK, pid, ...font }).id);
      y = l.bottom + 12;
    }
    A.board.commit(); A.sel = new Set(); fit(ids, 1); A.onchange();
  }
  // Turns passage blocks into words, each where it stood in the block.
  function explode() {
    closeEditor(); const made = [], blocks = free().filter(e => e.type === 'block' && e.text.trim());
    for (const b of blocks) {
      const t = R.textBox(b, A.board), m = R.layoutText(b.text, t.fs, t.weight, b.italic, t.w, t.fam), pid = AC.uid();
      const base = { type: 'text', word: true, fs: t.fs, color: b.color, pid, ...fontOf(b), ...(b.bold ? { bold: true } : {}), ...(b.italic ? { italic: true } : {}) };
      const width = s => R.layoutText(s, t.fs, t.weight, b.italic, Infinity, t.fam).w;
      if (b.num) { const n = A.board.add({ ...base, x: b.x + 14, y: b.y + 10, w: 30, h: 20, text: b.num, fs: 14, bold: true }); refit(n); made.push(n.id); }
      m.lines.forEach((line, i) => {
        for (const w of line.matchAll(/\S+/g)) { const e = A.board.add({ ...base, x: b.x + t.x + width(line.slice(0, w.index)), y: b.y + t.y + i * m.lh, w: 20, h: 20, text: w[0] }); refit(e); made.push(e.id); }
      });
    }
    A.board.removeMany(blocks.map(b => b.id)); A.board.commit(); select(made);
  }
  // Turns the selection as one piece around its middle.
  function turn(a) {
    closeEditor(); const els = free().filter(e => ROTATE.has(e.type) || e.type === 'arrow'); if (!els.length) return;
    const b = R.sceneBox(A.board, els), c = { x: b.x + b.w / 2, y: b.y + b.h / 2 }, spin = q => { const r = G.rotate(q.x - c.x, q.y - c.y, a); return { x: c.x + r.x, y: c.y + r.y }; };
    for (const e of els) {
      if (e.type === 'arrow') { for (const k of ['a', 'b']) if (!e[k].id) A.board.edit(e.id, { [k]: spin(e[k]) }); continue; }
      const m = spin(G.center(e)), r = (e.rot || 0) + a, n = Math.atan2(Math.sin(r), Math.cos(r));
      A.board.edit(e.id, { x: m.x - e.w / 2, y: m.y - e.h / 2, rot: Math.abs(n) < 1e-6 ? null : n });
    }
    A.board.commit(); draw(); A.onchange();
  }

  // ---------- commands on the selection ----------
  const chosen = () => [...A.sel].map(A.board.get).filter(Boolean);
  const free = () => chosen().filter(e => !e.lock);
  function change(fn) { closeEditor(); for (const el of free()) { const f = fn(el); if (f) { A.board.edit(el.id, f); if (['text', 'fs', 'bold', 'italic', 'kind', 'font', 'bw', 'corner', 'tt', 'tb', 'tl', 'tr'].some(k => k in f)) refit(el); } } A.board.commit(); draw(); A.onchange(); }
  function copies(els, dx, dy) {
    const ids = new Map(els.map(e => [e.id, AC.uid()])), groups = new Map();
    const re = g => { if (!groups.has(g)) groups.set(g, AC.uid()); return groups.get(g); };
    let z = A.board.topZ();
    return [...els].sort((a, b) => a.z - b.z).map(o => {
      const e = AC.clone(o); e.id = ids.get(o.id); e.z = z++;
      if (e.gid) e.gid = re(e.gid);
      if (e.pid) e.pid = re(e.pid);
      delete e.lock;
      if (e.type === 'arrow') {
        for (const k of ['a', 'b']) {
          if (e[k].id && ids.has(e[k].id)) e[k].id = ids.get(e[k].id);
          else { delete e[k].id; delete e[k].side; }
          e[k].x += dx; e[k].y += dy;
        }
      } else { e.x += dx; e.y += dy; }
      if (e.parent) { if (ids.has(e.parent)) e.parent = ids.get(e.parent); else delete e.parent; }
      return e;
    });
  }
  // Selected elements with their branches; arrow ends carry their current position.
  function snapshot() {
    const ids = new Set();
    for (const e of [...withZones(A.sel)].map(A.board.get)) for (const i of e.type === 'node' ? M.subtree(A.board, e.id) : [e.id]) ids.add(i);
    return [...ids].map(id => {
      const e = AC.clone(A.board.get(id));
      if (e.type === 'node' && e.parent && !ids.has(e.parent) && M.isLoose(A.board, id)) e.loose = true;
      if (e.type === 'arrow') { const g = G.arrowGeom(e, A.board.get); for (const k of ['a', 'b']) { e[k].x = g[k].x; e[k].y = g[k].y; } }
      return e;
    });
  }
  function insert(els, dx, dy) {
    const list = copies(els, dx, dy);
    for (const e of list) A.board.add(e);
    for (const e of list) if (e.type === 'node' && !e.parent) layoutMind(e.id);
    A.board.commit(); select(list.map(e => e.id));
  }
  const cmd = A.cmd = {
    undo() { closeEditor(); if (drag) return; A.board.undo(); A.sel = new Set([...A.sel].filter(A.board.get)); draw(); A.onchange(); },
    redo() { closeEditor(); if (drag) return; A.board.redo(); A.sel = new Set([...A.sel].filter(A.board.get)); draw(); A.onchange(); },
    remove() {
      closeEditor(); const els = free(), roots = els.filter(e => e.type === 'node' && e.parent).map(e => M.rootOf(A.board, e.id)?.id);
      A.board.removeMany(els.map(e => e.id)); for (const r of roots) if (A.board.get(r)) layoutMind(r);
      A.board.commit(); select([]);
    },
    duplicate() { closeEditor(); if (A.sel.size) insert(snapshot(), 28, 28); },
    all() { closeEditor(); select([...A.board.els.values()].filter(e => !e.lock).map(e => e.id)); },
    group() { const g = AC.uid(); if (free().length > 1) { A.multi = false; change(() => ({ gid: g })); select(A.sel); } },
    // A named, colored zone around the selected elements.
    zone() {
      closeEditor(); const b = R.sceneBox(A.board, chosen()); if (!b) return;
      A.multi = false;
      const el = A.board.add(zoneAt({ x: b.x - 26, y: b.y - 34 - 26, w: Math.max(200, b.w + 52), h: b.h + 34 + 52 }));
      A.board.commit(); openEditor(el.id, true);
    },
    inside() { const z = chosen().filter(e => e.type === 'zone'); select(z.flatMap(e => G.inZone(A.board, e))); },
    multi() { closeEditor(); A.multi = !A.multi; draw(); A.onchange(); },
    ungroup() { change(e => (e.gid ? { gid: null } : null)); },
    lock() { if (A.guest) return; closeEditor(); const on = chosen().some(e => !e.lock); for (const e of chosen()) A.board.edit(e.id, { lock: on || null }); A.board.commit(); draw(); A.onchange(); },
    front() { let z = A.board.topZ(); const m = new Map(free().sort((a, b) => a.z - b.z).map(e => [e.id, z++])); change(e => ({ z: m.get(e.id) })); },
    back() { let z = A.board.bottomZ(); const m = new Map(free().sort((a, b) => b.z - a.z).map(e => [e.id, z--])); change(e => ({ z: m.get(e.id) })); },
    raise(dir) { closeEditor(); AC.step(A.board, new Set(free().map(e => e.id)), dir); A.board.commit(); draw(); A.onchange(); },
    nudge(dx, dy) { closeEditor(); drag = {}; moveBy(dx, dy); dropNudge(); },
    indent(dir) { closeEditor(); indent(A.sel, dir); A.board.commit(); draw(); },
    addChild() { const n = one(); if (n && n.type === 'node') { closeEditor(); if (A.board.get(n.id)) addChild(n.id); } },
    addSibling() { const n = one(); if (n && n.type === 'node') { closeEditor(); if (A.board.get(n.id)) addSibling(n.id); } },
    noteBeside() { const n = one(); if (n && n.type === 'note') { closeEditor(); noteBeside(n.id); } },
    loose(on) { closeEditor(); for (const e of chosen()) if (e.type === 'node') M.setLoose(A.board, e.id, on, R.nodeSize); A.board.commit(); draw(); A.onchange(); },
    comment() { const n = one(); if (n && n.type !== 'arrow' && n.type !== 'pen' && n.type !== 'zone') { closeEditor(); addComment(n.id); } },
    explode, turn,
    verse() { const p = new Set(chosen().map(e => e.word && e.pid).filter(Boolean)); if (p.size) select([...A.sel, ...[...A.board.els.values()].filter(e => p.has(e.pid)).map(e => e.id)]); },
    branch() { const ids = chosen().filter(e => e.type === 'node').flatMap(e => M.subtree(A.board, e.id)); if (ids.length) select([...A.sel, ...ids]); },
    // Shows a value while a slider moves; `change` with the same value then makes it one undo step.
    live(fn) { for (const el of free()) { const f = fn(el); if (f) { A.board.edit(el.id, f); if (['bw', 'tt', 'tb', 'tl', 'tr'].some(k => k in f)) refit(el); } } draw(); },
    keep() { A.board.commit(); },
    edit() { const n = one(); if (n && !n.lock) openEditor(n.id); },
    fit() { fit(A.sel.size ? A.sel : null); }, fitAll() { fit(null); },
    zoom(k) { zoomAt(W / 2, H / 2, k); }, zoom100() { zoomAt(W / 2, H / 2, 1 / A.view.z); },
  };
  function dropNudge() {
    const branch = [...drag.start.values()].some(e => e.type === 'node' && e.parent && !drag.start.has(e.parent) && !M.isLoose(A.board, e.id));
    if (branch) A.board.cancel(); else { for (const e of drag.start.values()) if (e.type === 'node' && e.parent) layoutMind(e.id); A.board.commit(); }
    drag = null; target = null; guide = null; draw(); A.onchange();
  }

  // ---------- keyboard and clipboard ----------
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || !!document.querySelector('dialog[open]');
  document.addEventListener('keydown', e => {
    if (typing(e)) return;
    const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase(), stop = () => e.preventDefault();
    if (A.readonly && !(mod ? 'so=+-0' : ' ?!1=+-0').includes(k)) return;
    if (mod) {
      if (k === 'z') { stop(); e.shiftKey ? cmd.redo() : cmd.undo(); }
      else if (k === 'y') { stop(); cmd.redo(); }
      else if (k === 'd') { stop(); cmd.duplicate(); }
      else if (k === 'a') { stop(); cmd.all(); }
      else if (k === 'g') { stop(); e.shiftKey ? cmd.ungroup() : cmd.group(); }
      else if (k === 's') { stop(); A.onsave && A.onsave(); }
      else if (k === 'o') { stop(); A.onopen && A.onopen(); }
      else if (k === '=' || k === '+') { stop(); cmd.zoom(1.2); }
      else if (k === '-') { stop(); cmd.zoom(1 / 1.2); }
      else if (k === '0') { stop(); cmd.zoom100(); }
      else if (k === ']' || k === '}') { stop(); e.shiftKey ? cmd.front() : cmd.raise(1); }
      else if (k === '[' || k === '{') { stop(); e.shiftKey ? cmd.back() : cmd.raise(-1); }
      return;
    }
    if (e.altKey) return;
    if (e.key === ' ') { if (e.target.tagName !== 'BUTTON') { stop(); if (!e.repeat) spaceAt = performance.now(); space = true; canvas.classList.add('hand'); } return; }
    if (e.key === 'Escape') { if (drag) abortDrag(); else if (A.multi) { A.multi = false; A.onchange(); } else if (A.tool !== 'select') setTool('select'); else select([]); return; }
    if (e.target.tagName === 'BUTTON' && ['Enter', 'Tab'].includes(e.key)) return;
    const n = one();
    if (e.key === 'Delete' || e.key === 'Backspace') { stop(); cmd.remove(); }
    else if (e.key === 'Tab' && n && n.type === 'node') { stop(); if (e.shiftKey) { if (n.parent) select([n.parent]); } else addChild(n.id); }
    else if (e.key === 'Tab' && chosen().some(b => b.type === 'block')) { stop(); cmd.indent(e.shiftKey ? -1 : 1); }
    else if (e.key === 'Enter' && n) { stop(); if (n.type === 'node' && n.parent && !n.lock) addSibling(n.id); else cmd.edit(); }
    else if (e.key === 'F2' && n) { stop(); cmd.edit(); }
    else if (e.key === 'Enter' && !A.sel.size && !A.board.els.size) { stop(); const c = world(W / 2, H / 2); openEditor(place('node', c), true); }
    else if (e.key.startsWith('Arrow') && n && n.type === 'node' && !e.shiftKey) { stop(); const to = step(n, e.key); if (to) { select([to.id]); fitIfHidden(to.id); } }
    else if (['ArrowUp', 'ArrowDown'].includes(e.key) && n && n.type === 'node' && n.parent && !M.isLoose(A.board, n.id)) { stop(); reorder(n, e.key === 'ArrowUp' ? -1 : 1); }
    else if ((e.key === ',' || e.key === '.') && A.sel.size) { stop(); turn((e.key === ',' ? -1 : 1) * Math.PI / 12); }
    else if (k === 'c' && e.shiftKey && n) { stop(); cmd.comment(); }
    else if (k === 'b' && e.shiftKey) { stop(); cmd.branch(); }
    else if (e.key.startsWith('Arrow') && A.sel.size) { stop(); const d = e.shiftKey ? 20 : 2; cmd.nudge({ ArrowLeft: -d, ArrowRight: d }[e.key] || 0, { ArrowUp: -d, ArrowDown: d }[e.key] || 0); }
    else if (e.shiftKey && e.code === 'Digit1') { stop(); cmd.fitAll(); }
    else if (e.key === '?') { stop(); A.onhelp && A.onhelp(); }
    else if (!e.shiftKey && A.onkey(k)) stop();
  });
  // A tap on Space writes in the selected element; holding it moves the board.
  let spaceAt = 0;
  document.addEventListener('keyup', e => {
    if (e.key !== ' ') return;
    const tap = space && spaceAt && performance.now() - spaceAt < 260; space = false; canvas.classList.remove('hand');
    if (tap && !typing(e) && !drag) cmd.edit();
    spaceAt = 0;
  });
  window.addEventListener('blur', () => { space = false; canvas.classList.remove('hand'); });

  const CLIP = 'aletheia-clip'; let held = null;
  function onCopy(e) {
    if (typing(e) || !A.sel.size) return;
    e.preventDefault();
    const els = snapshot(), text = els.map(x => x.text).filter(Boolean).join('\n\n') || `[Aletheia Canvas: ${els.length}]`;
    e.clipboardData.setData('text/plain', text);
    // From a session that leaves no copies, the clipboard stays in memory too.
    held = A.meta.temp ? { text, els } : null;
    if (!held) try { localStorage.setItem(CLIP, JSON.stringify({ text, els })); } catch {}
    if (e.type === 'cut' && !A.readonly) cmd.remove();
  }
  document.addEventListener('copy', onCopy); document.addEventListener('cut', onCopy);
  document.addEventListener('paste', e => {
    if (typing(e) || A.readonly) return;
    e.preventDefault();
    const files = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')), text = e.clipboardData.getData('text/plain').replace(/\r\n/g, '\n');
    const p = cursor ? world(cursor.x, cursor.y) : world(W / 2, H / 2);
    if (files.length && !text) {
      const n = one(), on = n && n.type === 'node' ? n.id : null;
      (async () => { for (const f of files) await addImage(f, files.length === 1 && !on ? p : null, on); })();
      return;
    }
    let clip = null;
    if (held && held.text === text) clip = held; else try { clip = JSON.parse(localStorage.getItem(CLIP)); } catch {}
    if (clip && clip.text === text) {
      const els = AC.cleanElements(clip.els), b = R.sceneBox(new AC.Board(els));
      if (b) insert(els, p.x - b.x - b.w / 2, p.y - b.y - b.h / 2);
    } else if (text.trim()) {
      const el = A.board.add({ type: 'text', x: p.x, y: p.y, w: 24, h: 26, text: text.trim().slice(0, 20000), fs: 20, color: R.INK });
      refit(el); A.board.commit(); setTool('select'); select([el.id]);
    }
  });
  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop', e => {
    e.preventDefault();
    if (A.readonly) return;
    const s = at(e), files = [...(e.dataTransfer?.files || [])];
    files.forEach((f, i) => { if (f.type.startsWith('image/')) addImage(f, world(s.x + i * 30, s.y + i * 30)); else if (/json/.test(f.type) || /\.json$/i.test(f.name)) A.onfile && A.onfile(f); });
  });

  // ---------- saving and tabs ----------
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('aletheia-canvas') : null;
  let dirty = false, timer = null, saving = null;
  const record = () => ({ ...A.meta, ...(A.seen ? { seen: A.seen() } : {}), els: [...A.board.els.values()].map(AC.clone) });
  function markDirty() { dirty = true; A.meta.updated = Date.now(); A.onstatus('saving'); clearTimeout(timer); timer = setTimeout(flush, 350); }
  function flush() {
    clearTimeout(timer);
    if (!dirty) return saving || Promise.resolve(true);
    dirty = false;
    if (A.meta.temp) { A.onstatus('temp'); return Promise.resolve(true); }
    saving = S.saveBoard(record()).then(() => { if (!dirty) A.onstatus('saved'); return true; }, () => { dirty = true; A.onstatus('failed'); timer = setTimeout(flush, 5000); return false; });
    return saving;
  }
  function useBoard(rec) {
    A.board = new AC.Board(rec.els.map(AC.clone));
    A.meta = { id: rec.id, title: rec.title, created: rec.created, updated: rec.updated, ...(rec.temp ? { temp: true } : {}), ...(rec.left ? { left: rec.left } : {}) };
    A.board.oncommit = patches => { markDirty(); tell({ patches }); A.onpatches && A.onpatches(patches); };
    A.sel = new Set(); A.tool = 'select'; canvas.dataset.tool = 'select';
    if (!rec.temp) try { sessionStorage.setItem('last', rec.id); localStorage.setItem('last', rec.id); } catch {}
    let v = null;
    try { v = JSON.parse(localStorage.getItem('view:' + rec.id)); } catch {}
    if (v && [v.x, v.y, v.z].every(Number.isFinite) && v.z > 0) { A.view = v; viewChanged(); } else fit(null);
    A.ontool('select'); A.ontitle && A.ontitle(rec.title); A.onstatus(rec.temp ? 'temp' : 'saved'); A.onchange();
  }
  async function openBoard(id) {
    if (A.onleave && !await A.onleave()) return false;
    closeEditor(); await flush();
    const rec = await S.board(id);
    if (rec) useBoard(rec);
    return !!rec;
  }
  async function newBoard(tpl, title) {
    if (A.onleave && !await A.onleave()) return false;
    closeEditor(); await flush();
    const b = new AC.Board(tpl.make()), now = Date.now();
    b.begin();
    for (const e of [...b.els.values()]) if (e.type === 'text') b.edit(e.id, R.fitText(e, b)); else if (e.type === 'node' && !e.parent) M.layout(b, e.id, R.nodeSize);
    b.commit();
    const rec = { id: AC.uid(), title, created: now, updated: now, els: [...b.els.values()] };
    useBoard(rec); fit(null, 1); dirty = true; flush(); return true;
  }
  function rename(title) { A.meta.title = title.trim().slice(0, 200) || 'Tablă fără nume'; markDirty(); tell({ title: A.meta.title }); A.onrename && A.onrename(A.meta.title); return A.meta.title; }
  const tell = m => { if (channel && !A.guest) channel.postMessage({ board: A.meta.id, ...m }); };
  // Changes made elsewhere: in another tab or by someone in the session.
  function receive(patches) {
    A.board.apply(patches); A.sel = new Set([...A.sel].filter(A.board.get));
    if (A.editing) { const el = A.board.get(A.editing); if (!el) closeEditor(); else { adopt(el); placeEditor(); } }
    draw(); A.onchange();
  }
  // Two people may add a branch in the same place; the leader's device then arranges the map again.
  let layTimer; const lay = new Set(), grown = new Set();
  function relayout(ids, joined = []) {
    // A text joined from two has another size than either of them.
    for (const id of joined) grown.add(id);
    for (const id of ids) if (A.board.get(id)?.type === 'node') lay.add(id);
    clearTimeout(layTimer); if (!lay.size && !grown.size) return;
    layTimer = setTimeout(() => {
      if ((A.board.tx && A.board.tx.size) || drag) return relayout([]);
      const roots = new Set([...lay].map(id => A.board.get(id) && M.rootOf(A.board, id)?.id).filter(Boolean)); lay.clear();
      for (const r of roots) layoutMind(r);
      for (const id of grown) { const el = A.board.get(id); if (el && el.type !== 'node' && !el.fit) refit(el); } grown.clear();
      A.board.commit(true); draw();
    }, 250);
  }
  if (channel) channel.onmessage = e => {
    const m = e.data || {};
    if (m.board !== A.meta.id) return;
    // The board of a guest belongs to the session, not to the other tabs.
    if (A.guest) return;
    if (m.patches) { receive(m.patches); A.onpatches && A.onpatches(m.patches); }
    if (m.title) { A.meta.title = m.title; A.ontitle && A.ontitle(m.title); }
    if (m.gone) { dirty = false; clearTimeout(timer); A.ongone && A.ongone(); }
    if (m.replaced) { dirty = false; clearTimeout(timer); S.board(A.meta.id).then(r => r && useBoard(r)); }
  };
  const settle = () => { if (A.editing || A.board.tx) { if (!drag) A.board.commit(); } flush(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); });
  window.addEventListener('pagehide', settle);

  new ResizeObserver(resizeCanvas).observe(canvas);
  // A page opened in the background hears from the observer only when it is shown, so measure at once.
  resizeCanvas();
  Object.assign(A, {
    redraw: draw,
    // Brings a point of the board to the middle of the screen, or of the part that no bar covers.
    centerOn(p, free) { const z = A.view.z, i = free ? insets() : { l: 0, r: 0, t: 0, b: 0 }; A.view = { z, x: p.x - (i.l + W - i.r) / 2 / z, y: p.y - (i.t + H - i.b) / 2 / z }; viewChanged(); },
    reveal: id => fitIfHidden(id), showSel() { const l = chosen(); if (!l.length) return; const b = R.sceneBox(A.board, l), i = insets(), z = A.view.z; if (b.w * z > W - i.l - i.r || b.h * z > H - i.t - i.b) fit(A.sel, z); else if (b.x < A.view.x + i.l / z || b.y < A.view.y + i.t / z || b.x + b.w > A.view.x + (W - i.r) / z || b.y + b.h > A.view.y + (H - i.b) / z) A.centerOn({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, true); }, closeUp() { const el = A.editing && A.board.get(A.editing); if (el) closeUp(el); }, draw, fit, select, setTool, change, chosen, one, addImage, addPassage, addWords, withZones, openBoard, newBoard, rename, flush, record, closeEditor, imagesReady, image, world, screen, toolOption(o) { Object.assign(A.options, o); A.onchange(); draw(); },
    useBoard, receive, relayout, tell, markDirty,
    // Ends whatever is being done, before the board becomes read-only.
    still() { closeEditor(); if (drag) abortDrag(); if (A.board.tx) A.board.commit(); },
    refreshImage(id) { images.delete(id); draw(); },
    // The part of the board that no bar covers.
    visible() { const i = insets(), z = A.view.z; return { x: A.view.x + i.l / z, y: A.view.y + i.t / z, w: Math.max(50, W - i.l - i.r) / z, h: Math.max(50, H - i.t - i.b) / z }; },
    viewOf(r) { const i = insets(), w = Math.max(50, W - i.l - i.r), h = Math.max(50, H - i.t - i.b), z = Math.max(0.05, Math.min(6, w / r.w, h / r.h)); return { z, x: r.x + r.w / 2 - (i.l + w / 2) / z, y: r.y + r.h / 2 - (i.t + h / 2) / z }; },
    setView(v) { A.view = v; viewChanged(); },
    announce: m => channel && channel.postMessage(m), forget() { dirty = false; clearTimeout(timer); },
  });
})(globalThis.AC = globalThis.AC || {});
