// Pure geometry: element outlines, connectors and arrow paths. No DOM here.
(function (AC) {
  'use strict';
  const SIDES = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  const rotate = (x, y, a) => {
    if (!a) return { x, y };
    const c = Math.cos(a), s = Math.sin(a);
    return { x: x * c - y * s, y: x * s + y * c };
  };
  const center = el => ({ x: el.x + el.w / 2, y: el.y + el.h / 2 });
  const toLocal = (el, p) => {
    const c = center(el);
    return rotate(p.x - c.x, p.y - c.y, -(el.rot || 0));
  };
  const toWorld = (el, p) => {
    const c = center(el), r = rotate(p.x, p.y, el.rot || 0);
    return { x: r.x + c.x, y: r.y + c.y };
  };

  // Outline as a polygon around the element's center.
  function outline(el) {
    const a = el.w / 2, b = el.h / 2;
    switch (el.type === 'shape' ? el.kind : 'rect') {
      case 'ellipse': {
        const pts = [];
        for (let i = 0; i < 64; i++) {
          const t = i / 64 * Math.PI * 2;
          pts.push({ x: a * Math.cos(t), y: b * Math.sin(t) });
        }
        return pts;
      }
      case 'diamond': return [{ x: 0, y: -b }, { x: a, y: 0 }, { x: 0, y: b }, { x: -a, y: 0 }];
      case 'triangle': return [{ x: 0, y: -b }, { x: a, y: b }, { x: -a, y: b }];
      case 'hexagon': {
        const k = Math.min(a, b * 0.6);
        return [{ x: -a + k, y: -b }, { x: a - k, y: -b }, { x: a, y: 0 }, { x: a - k, y: b }, { x: -a + k, y: b }, { x: -a, y: 0 }];
      }
      case 'para': case 'paral': {
        // Leans to the right; 'paral' is its mirror image.
        const k = Math.min(a * 0.6, b * 0.6), m = el.kind === 'para' ? 1 : -1, pts = [{ x: -a + k, y: -b }, { x: a, y: -b }, { x: a - k, y: b }, { x: -a, y: b }];
        return m > 0 ? pts : pts.map(p => ({ x: -p.x, y: p.y })).reverse();
      }
      default: return [{ x: -a, y: -b }, { x: a, y: -b }, { x: a, y: b }, { x: -a, y: b }];
    }
  }

  // Where a ray from the center towards (dx, dy) leaves the outline.
  function rayHit(poly, dx, dy) {
    let best = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const ex = q.x - p.x, ey = q.y - p.y;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = (p.x * ey - p.y * ex) / den;
      const u = (p.x * dy - p.y * dx) / den;
      if (t > best && u >= -1e-6 && u <= 1 + 1e-6) best = t;
    }
    return { x: dx * best, y: dy * best };
  }

  // A connector is stored by the name of its side, so it is recomputed from
  // the current outline whenever the element moves, resizes, rotates or changes kind.
  function connector(el, side) {
    const [dx, dy] = SIDES[side];
    const p = toWorld(el, rayHit(outline(el), dx, dy));
    const n = rotate(dx, dy, el.rot || 0);
    return { x: p.x, y: p.y, nx: n.x, ny: n.y, side };
  }
  const connectors = el => Object.keys(SIDES).map(s => connector(el, s));

  function insidePoly(poly, p) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  const contains = (el, p) => insidePoly(outline(el), toLocal(el, p));

  function distToPath(pts, p) {
    let best = Infinity;
    if (pts.length === 1) return Math.hypot(pts[0].x - p.x, pts[0].y - p.y);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
      const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
      best = Math.min(best, Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y));
    }
    return best;
  }

  const unit = (x, y) => { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; };

  function resolveEnd(end, other, style, get) {
    const el = end.id && get(end.id);
    if (!el) return { x: end.x, y: end.y, nx: 0, ny: 0 };
    if (end.side) return connector(el, end.side);
    if (style === 'straight') {
      const l = toLocal(el, other);
      const q = (l.x || l.y) ? rayHit(outline(el), l.x, l.y) : { x: 0, y: 0 };
      const p = toWorld(el, q), n = unit(other.x - p.x, other.y - p.y);
      return { x: p.x, y: p.y, nx: n.x, ny: n.y };
    }
    let best = null, score = Infinity;
    for (const c of connectors(el)) {
      const dx = other.x - c.x, dy = other.y - c.y;
      const s = Math.hypot(dx, dy) + (dx * c.nx + dy * c.ny < 0 ? 1e5 : 0);
      if (s < score) { score = s; best = c; }
    }
    return best;
  }

  function arrowGeom(ar, get) {
    const style = ar.style || 'curve';
    const ref = e => {
      const el = e.id && get(e.id);
      return el ? (e.side ? connector(el, e.side) : center(el)) : { x: e.x, y: e.y };
    };
    const a = resolveEnd(ar.a, ref(ar.b), style, get);
    const b = resolveEnd(ar.b, ref(ar.a), style, get);
    const pts = [];
    if (style === 'straight') {
      pts.push({ x: a.x, y: a.y }, { x: b.x, y: b.y });
    } else {
      const dx = b.x - a.x, dy = b.y - a.y;
      const flat = Math.abs(dx) >= Math.abs(dy);
      const dirA = (a.nx || a.ny) ? { x: a.nx, y: a.ny } : flat ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
      const dirB = (b.nx || b.ny) ? { x: b.nx, y: b.ny } : flat ? { x: -(Math.sign(dx) || 1), y: 0 } : { x: 0, y: -(Math.sign(dy) || 1) };
      if (style === 'elbow') {
        const g = Math.min(24, Math.hypot(dx, dy) / 3);
        const p = { x: a.x + dirA.x * g, y: a.y + dirA.y * g }, q = { x: b.x + dirB.x * g, y: b.y + dirB.y * g };
        const hA = Math.abs(dirA.x) >= Math.abs(dirA.y), hB = Math.abs(dirB.x) >= Math.abs(dirB.y);
        pts.push({ x: a.x, y: a.y }, p);
        if (hA && hB) { const m = (p.x + q.x) / 2; pts.push({ x: m, y: p.y }, { x: m, y: q.y }); }
        else if (!hA && !hB) { const m = (p.y + q.y) / 2; pts.push({ x: p.x, y: m }, { x: q.x, y: m }); }
        else pts.push(hA ? { x: q.x, y: p.y } : { x: p.x, y: q.y });
        pts.push(q, { x: b.x, y: b.y });
      } else {
        const k = Math.max(16, Math.min(220, Math.hypot(dx, dy) * 0.42));
        const c1 = { x: a.x + dirA.x * k, y: a.y + dirA.y * k }, c2 = { x: b.x + dirB.x * k, y: b.y + dirB.y * k };
        for (let i = 0; i <= 28; i++) {
          const t = i / 28, u = 1 - t;
          pts.push({
            x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
            y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y,
          });
        }
      }
    }
    return { pts, a, b, mid: midPoint(pts) };
  }

  function midPoint(pts) {
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    let left = len / 2;
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (d >= left && d > 0) {
        const t = left / d;
        return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t };
      }
      left -= d;
    }
    return { x: pts[0].x, y: pts[0].y };
  }

  const boxOfPoints = pts => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) {
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  function bounds(el, get) {
    if (el.type === 'arrow') return boxOfPoints(arrowGeom(el, get).pts);
    if (!el.rot) return { x: el.x, y: el.y, w: el.w, h: el.h };
    const a = el.w / 2, b = el.h / 2;
    return boxOfPoints([[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => toWorld(el, { x, y })));
  }
  function union(boxes) {
    if (!boxes.length) return null;
    return boxOfPoints(boxes.flatMap(b => [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y + b.h }]));
  }
  const overlaps = (a, b) => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;

  // Pen points are stored in 0..1 of the element's box, so resizing scales them.
  const penPoints = el => el.pts.map(([u, v]) => toWorld(el, { x: (u - 0.5) * el.w, y: (v - 0.5) * el.h }));

  function hit(el, p, tol, get) {
    if (el.type === 'arrow') return distToPath(arrowGeom(el, get).pts, p) <= tol + (el.sw || 2) / 2;
    if (el.type === 'pen') return distToPath(penPoints(el), p) <= tol + (el.sw || 3) / 2;
    if (el.type === 'sym') return AC.diagram.paths(el.kind, el.w, el.h, el.t).some(l => distToPath(l.map(([x, y]) => toWorld(el, { x: x - el.w / 2, y: y - el.h / 2 })), p) <= tol + (el.sw || 2) / 2);
    if (el.type === 'zone') {
      // Only the name strip and the edge, so what lies inside stays free to work with.
      const q = toLocal(el, p), dx = el.w / 2 - Math.abs(q.x), dy = el.h / 2 - Math.abs(q.y);
      return dx >= -tol && dy >= -tol && (Math.min(dx, dy) <= tol || q.y <= -el.h / 2 + zoneHead(el));
    }
    return contains(el, p);
  }
  const zoneHead = el => (el.fs || 18) * 1.9;

  // What a zone carries along: everything with its middle inside, mind maps as a whole.
  function inZone(board, z) {
    const out = [], has = b => b.x + b.w / 2 >= z.x && b.x + b.w / 2 <= z.x + z.w && b.y + b.h / 2 >= z.y && b.y + b.h / 2 <= z.y + z.h;
    for (const e of board.els.values()) {
      if (e.id === z.id) continue;
      const b = bounds(e.type === 'node' ? AC.mind.rootOf(board, e.id) || e : e, board.get);
      if (e.type === 'zone' ? b.x >= z.x && b.y >= z.y && b.x + b.w <= z.x + z.w && b.y + b.h <= z.y + z.h : has(b)) out.push(e.id);
    }
    return out;
  }

  // How far to shift a moving box so that one of its edges lines up with a box in `others`.
  // Returns the shift and the lines to show.
  function align(box, others, tol) {
    const axis = (p, s) => {
      let best = null;
      for (const o of others) for (const a of [box[p], box[p] + box[s]]) for (const b of [o[p], o[p] + o[s]]) {
        const d = b - a;
        if (Math.abs(d) <= tol && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, at: b };
      }
      return best;
    };
    const x = axis('x', 'w'), y = axis('y', 'h');
    return { dx: x ? x.d : 0, dy: y ? y.d : 0, x: x ? x.at : null, y: y ? y.at : null };
  }

  // New box when a corner is dragged to `p`; the opposite corner stays in place.
  function resize(el, corner, p, keepRatio, min) {
    const sx = corner.includes('e') ? 1 : -1, sy = corner.includes('s') ? 1 : -1;
    const fixed = toWorld(el, { x: -sx * el.w / 2, y: -sy * el.h / 2 });
    const d = rotate(p.x - fixed.x, p.y - fixed.y, -(el.rot || 0));
    let w = Math.max(min, d.x * sx), h = Math.max(min, d.y * sy);
    if (keepRatio) {
      const k = Math.max(w / el.w, h / el.h, min / Math.min(el.w, el.h));
      w = el.w * k; h = el.h * k;
    }
    const c = rotate(sx * w / 2, sy * h / 2, el.rot || 0);
    return { x: fixed.x + c.x - w / 2, y: fixed.y + c.y - h / 2, w, h };
  }

  AC.geom = { SIDES, rotate, center, toLocal, toWorld, outline, rayHit, connector, connectors, contains, distToPath, arrowGeom, bounds, union, overlaps, penPoints, hit, zoneHead, inZone, align, resize, boxOfPoints };
})(globalThis.AC = globalThis.AC || {});
