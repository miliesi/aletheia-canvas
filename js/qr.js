// QR codes for the invitation link, made here so that the link is not given to any service.
// Bytes only, correction level M, versions 1 to 10 (up to 213 characters).
(function (AC) {
  'use strict';
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  function raw(v) { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n; }
  const capacity = v => (raw(v) >> 3) - ECC[v] * BLOCKS[v];
  function divisor(n) { const r = new Array(n).fill(0); r[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = mul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
  function rest(data, div) { const r = div.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r; }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => (x * y) % 2 + (x * y) % 3, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2];

  // Rows of true (dark) and false.
  function qr(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1; while (v < 11 && 4 + (v > 9 ? 16 : 8) + bytes.length * 8 > capacity(v) * 8) v++;
    if (v > 10) throw new Error('QR: text too long');
    const bits = [], put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }, cap = capacity(v) * 8;
    put(4, 4); put(bytes.length, v > 9 ? 16 : 8); for (const b of bytes) put(b, 8);
    put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) put(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // Blocks, each with its correction bytes, then read across.
    const total = raw(v) >> 3, nb = BLOCKS[v], ecc = ECC[v], short = nb - total % nb, len = Math.floor(total / nb), div = divisor(ecc), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + len - ecc + (i < short ? 0 : 1)); k += d.length; const e = rest(d, div); if (i < short) d.push(null); blocks.push(d.concat(e)); }
    const words = []; for (let i = 0; i < blocks[0].length; i++) for (const b of blocks) if (b[i] !== null) words.push(b[i]);

    const size = v * 4 + 17, m = Array.from({ length: size }, () => new Array(size).fill(false)), fixed = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = !!on; fixed[y][x] = true; } };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); }
    if (v > 1) {
      const n = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, at = [6]; for (let p = size - 7; at.length < n; p -= step) at.splice(1, 0, p);
      at.forEach((x, i) => at.forEach((y, j) => { if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    }
    if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const on = (b >>> i) & 1, a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, on); set(c, a, on); } }
    const format = mask => {
      let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((mask << 10) | r) ^ 0x5412, on = i => (b >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, on(i)); set(8, 7, on(6)); set(8, 8, on(7)); set(7, 8, on(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, on(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, on(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, on(i)); set(8, size - 8, true);
    };
    format(0);
    for (let right = size - 1, i = 0; right >= 1; right -= 2) { if (right === 6) right = 5; for (let k = 0; k < size; k++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - k : k; if (!fixed[y][x] && i < words.length * 8) { m[y][x] = !!((words[i >> 3] >>> (7 - (i & 7))) & 1); i++; } } }
    const flip = k => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASK[k](x, y) === 0) m[y][x] = !m[y][x]; };
    let best = 0, low = Infinity;
    for (let k = 0; k < 8; k++) { flip(k); format(k); const p = penalty(m, size); if (p < low) { low = p; best = k; } flip(k); }
    flip(best); format(best);
    return m;
  }
  function penalty(m, n) {
    let p = 0, dark = 0;
    for (const get of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < n; a++) {
      let run = 0, line = '';
      for (let b = 0; b < n; b++) { const c = get(a, b); line += c ? 1 : 0; run = b && c === get(a, b - 1) ? run + 1 : 1; if (run === 5) p += 3; else if (run > 5) p++; }
      for (let i = 0; i + 11 <= n; i++) { const s = line.slice(i, i + 11); if (s === '10111010000' || s === '00001011101') p += 40; }
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (m[y][x]) dark++; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3; }
    return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  }
  AC.qr = qr;
})(globalThis.AC = globalThis.AC || {});
