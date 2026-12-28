// Bars, option panel, dialogs, files and start-up.
(function (AC) {
  'use strict';
  const A = AC.app, S = AC.store, R = AC.render, $ = id => document.getElementById(id);
  const P = {
    select: '<path d="M5 3l14 8-6 2-2 6z"/>', hand: '<path d="M8 12V6a1.5 1.5 0 013 0v5-7a1.5 1.5 0 013 0v7-5a1.5 1.5 0 013 0v8c0 4-2 7-6 7-3 0-4-1-6-4l-2-4c-.6-1.4 1.200-2.200 2.200-1z"/>',
    note: '<path d="M4 4h16v10l-6 6H4z"/><path d="M20 14h-6v6"/>', text: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', shape: '<rect x="3" y="3" width="11" height="11" rx="1"/><circle cx="15.500" cy="15.500" r="5.500"/>',
    arrow: '<path d="M4 20C6 10 12 6 20 5M14 3l6 2-3 6"/>', pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', eraser: '<path d="M8 20l-5-5L14 4l6 6-10 10zM8 9l7 7M10 20h10"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M4 18l5-4 3 2 4-4 5 5"/>', passage: '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>',
    node: '<rect x="2" y="9" width="8" height="6" rx="2"/><path d="M10 12h3M13 12c2 0 1-7 4-7M13 12c2 0 1 7 4 7M13 12h4"/><path d="M18 5h4M18 12h4M18 19h4"/>',
    undo: '<path d="M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-4"/>', redo: '<path d="M16 5l4 4-4 4M20 9H10a5 5 0 000 10h4"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', minus: '<path d="M5 12h14"/>', plus: '<path d="M5 12h14M12 5v14"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017-2.500"/>', front: '<rect x="8" y="8" width="12" height="12" rx="1" fill="currentColor"/><path d="M5 15H4V4h11v1"/>', back: '<rect x="4" y="4" width="12" height="12" rx="1" fill="currentColor"/><path d="M19 9h1v11H9v-1"/>',
    group: '<path d="M3 7V3h4M21 7V3h-4M3 17v4h4M21 17v4h-4"/><rect x="7" y="7" width="6" height="6"/><rect x="12" y="12" width="5" height="5"/>', left: '<path d="M4 6h16M4 12h10M4 18h13"/>', center: '<path d="M4 6h16M7 12h10M5 18h14"/>', right: '<path d="M4 6h16M10 12h10M7 18h13"/>', justify: '<path d="M4 6h16M4 12h16M4 18h16"/>', zone: '<rect x="3" y="4" width="18" height="16" rx="2.500"/><path d="M3 9h18"/><path d="M6 6.500h6"/>',
    in: '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M4 9l3 3-3 3"/>', out: '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M7 9l-3 3 3 3"/>', dash: '<path d="M3 12h4M10 12h4M17 12h4"/>', marker: '<path d="M9 14l-3 3 1 2H4M9 14l8-10 4 3-8 10zM9 14l4 3"/>',
    curve: '<path d="M4 19C4 9 20 15 20 5"/>', straight: '<path d="M4 19L20 5"/>', elbow: '<path d="M4 19h8V5h8"/>', h0: '<path d="M4 12h16"/>', h1: '<path d="M4 12h16M14 6l6 6-6 6"/>', h2: '<path d="M4 12h16M14 6l6 6-6 6M10 6l-6 6 6 6"/>',
    rect: '<rect x="3" y="5" width="18" height="14"/>', round: '<rect x="3" y="5" width="18" height="14" rx="5"/>', ellipse: '<ellipse cx="12" cy="12" rx="9.500" ry="7"/>', diamond: '<path d="M12 3l9 9-9 9-9-9z"/>', triangle: '<path d="M12 4l9 16H3z"/>', hexagon: '<path d="M7 5h10l4 7-4 7H7l-4-7z"/>',
    para: '<path d="M7 6h15l-5 12H2z"/>', paral: '<path d="M17 6H2l5 12h15z"/>',
    people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5a3.500 3.500 0 010 6.600M18 14.500c2.200.8 3.500 2.700 3.500 5.500"/>', comment: '<path d="M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12h5"/>', width: '<path d="M4 6h16" stroke-width="1.2"/><path d="M4 11.500h16" stroke-width="2.600"/><path d="M4 18h16" stroke-width="5"/>', branch: '<path d="M4 12h5M9 12c3 0 2-6 6-6h5M9 12c3 0 2 6 6 6h5"/>',
    dl: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M6.500 8v8" stroke-width="4"/>', dr: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M17.500 8v8" stroke-width="4"/>', dt: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 7.500h10" stroke-width="4"/>', db: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 16.500h10" stroke-width="4"/>',
    ungroup: '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/>', tl: '<path d="M5 5v5h5"/><path d="M5 10a8 8 0 111 7"/>', tr: '<path d="M19 5v5h-5"/><path d="M19 10a8 8 0 10-1 7"/>', words: '<rect x="3" y="5" width="8" height="5" rx="1"/><rect x="14" y="5" width="7" height="5" rx="1"/><rect x="3" y="14" width="6" height="5" rx="1"/><rect x="12" y="14" width="9" height="5" rx="1"/>',
    box: '<rect x="4.500" y="4.500" width="15" height="15" rx="2"/>', circle: '<circle cx="12" cy="12" r="8"/>', h1r: '<path d="M4 12h16M14 6l6 6-6 6"/>', letter: '<path d="M5 19L12 5l7 14M7.700 14h8.600"/>', solid: '<path d="M4 12h16" stroke-width="2.400"/>', dotted: '<path d="M4 12h.01M8 12h.01M12 12h.01M16 12h.01M20 12h.01" stroke-width="2.800"/>', doubled: '<path d="M4 9.500h16M4 14.500h16"/>',
    rough0: '<path d="M4 16L20 8"/>', rough1: '<path d="M4 15c3-5 5-4 6-2s3 2 5-1 3-4 5-4"/>', rough2: '<path d="M4 16c3-6 5-5 6-2s3 2 5-1 3-5 5-5M4 13c3-3 5-4 7-1s4 3 9-3"/>', edge0: '<path d="M5 19V5h14"/><path d="M19 9v.01M19 13v.01M19 17v.01M9 19h.01M13 19h.01M17 19h.01"/>', edge1: '<path d="M5 19V8a3 3 0 013-3h11"/><path d="M19 9v.01M19 13v.01M19 17v.01M9 19h.01M13 19h.01M17 19h.01"/>', edge2: '<path d="M5 19v-3A11 11 0 0116 5h3"/><path d="M19 9v.01M19 13v.01M19 17v.01M9 19h.01M13 19h.01M17 19h.01"/>',
    sidet: '<rect x="5" y="5" width="14" height="14" stroke-dasharray="1 3.600"/><path d="M5 5h14" stroke-width="3.400"/>', sider: '<rect x="5" y="5" width="14" height="14" stroke-dasharray="1 3.600"/><path d="M19 5v14" stroke-width="3.400"/>', sideb: '<rect x="5" y="5" width="14" height="14" stroke-dasharray="1 3.600"/><path d="M5 19h14" stroke-width="3.400"/>', sidel: '<rect x="5" y="5" width="14" height="14" stroke-dasharray="1 3.600"/><path d="M5 5v14" stroke-width="3.400"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', tofront: '<path d="M5 4h14M12 20V8M7 13l5-5 5 5"/>', toback: '<path d="M5 20h14M12 4v12M7 11l5 5 5-5"/>',
    style: '<path d="M12 3.500c-5 0-9 3.700-9 8.500s3.800 8.500 8.300 8.500c1.500 0 2.200-1 1.900-2.200-.4-1.600.5-2.800 2.200-2.800H18c2 0 3-1.500 3-3.700 0-4.700-4-8.300-9-8.300z"/><g fill="currentColor" stroke="none"><circle cx="7.500" cy="11.500" r="1.400"/><circle cx="10.500" cy="7.700" r="1.400"/><circle cx="15" cy="7.900" r="1.400"/><circle cx="17.600" cy="11.300" r="1.400"/></g>', diagram: '<path d="M3 9h18M10 4v10M14 9l5 9M6 19h6"/>',
    who: '<circle cx="6.500" cy="8" r="2.800"/><path d="M2 18.500c0-3 2-4.700 4.500-4.700s4.500 1.700 4.500 4.700M14 7h8M14 12h8M14 17h5"/>', help: '<path d="M8.500 9a3.500 3.500 0 1 1 5.200 3.100c-1.100.6-1.700 1.300-1.700 2.700"/><path d="M12 18.600v.1" stroke-width="2.800"/>', map: '<path d="M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500zM9 4v13.500M15 6.500V20"/>', blank: '<rect x="4" y="4" width="16" height="16" rx="2"/>',
  };
  const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const button = (icon, label, fn, pressed) => { const b = el('button', { type: 'button', title: label, onclick: fn }); b.innerHTML = svg(icon); b.setAttribute('aria-label', label); if (pressed !== undefined) b.setAttribute('aria-pressed', pressed); return b; };
  const words = (text, label, fn, pressed) => { const b = el('button', { type: 'button', title: label, textContent: text, onclick: fn }); b.setAttribute('aria-label', label); if (pressed !== undefined) b.setAttribute('aria-pressed', pressed); return b; };
  const swatch = (hex, label, on, fn) => { const b = el('button', { type: 'button', className: 'swatch' + (hex === 'none' ? ' none' : ''), title: label, onclick: fn }), dot = el('b'); if (hex !== 'none') dot.style.background = hex; b.append(dot); b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', on); return b; };
  const sep = () => el('i');

  // ---------- tools ----------
  // Id, name, key, icon. A null starts a new group.
  const TOOLS = [
    ['keep', 'Păstrează unealta după desenare', 'Q', 'unlock'], null, ['hand', 'Mută tabla', 'M'], ['select', 'Selectează', 'S'], null,
    ['rect', 'Dreptunghi', 'D', 'box'], ['diamond', 'Romb', 'O'], ['ellipse', 'Elipsă', 'E', 'circle'], ['shapes', 'Alte forme', 'F', 'shape'], null,
    ['arrow', 'Săgeată', 'A', 'h1r'], ['line', 'Linie', 'L', 'minus'], ['pen', 'Desen', 'N'], ['text', 'Text', 'T', 'letter'], null,
    ['note', 'Card', 'C'], ['node', 'Hartă mentală', 'H'], ['zone', 'Zonă cu nume', 'Z'], ['image', 'Imagine', 'I'], null, ['eraser', 'Radieră', 'R'], null, ['passage', 'Text biblic', 'B'],
  ];
  const HINTS = {
    zone: 'Trage peste partea de tablă pe care vrei să o delimitezi, apoi scrie-i numele.',
    note: 'Apasă pe tablă ca să pui un card. Tab, după ce ai scris, îl adaugă pe următorul.', text: 'Apasă pe tablă și scrie.', shape: 'Trage pe tablă ca să desenezi forma. Cu ⇧ apăsat iese cu laturi egale.', arrow: 'Trage de la un element la altul. Săgeata rămâne prinsă de ele.', line: 'Trage pe tablă. Linia se prinde de elementele pe care le atinge.',
    sym: 'Apasă pe tablă sau trage cât să fie de lung. Colțurile îl ajustează după aceea.', word: 'Apasă pe tablă și scrie cuvântul.', hand: 'Trage ca să muți tabla. Merge și cu Spațiu ținut apăsat sau cu rotița.',
    node: 'Apasă pe tablă și scrie tema. Tab adaugă o ramură, Enter adaugă una alături.', eraser: 'Trage peste desenele de mână pe care vrei să le ștergi.',
  };
  function pickShape(kind) { Object.assign(A.options, { kind }, ['rect', 'round'].includes(kind) ? { edges: kind } : ['ellipse', 'diamond'].includes(kind) ? {} : { other: kind }); A.setTool('shape'); }
  function useTool(id) {
    if (id === 'keep') { A.options.keep = !A.options.keep; markTools(); }
    else if (id === 'image') pickImage(); else if (id === 'passage') passageDialog();
    else if (id === 'rect') pickShape(A.options.edges); else if (id === 'diamond' || id === 'ellipse') pickShape(id); else if (id === 'shapes') pickShape(A.options.other);
    else A.setTool(id);
  }
  function markTools() {
    const k = A.options.kind, now = A.tool === 'shape' ? ({ round: 'rect', rect: 'rect', ellipse: 'ellipse', diamond: 'diamond' }[k] || 'shapes') : A.tool;
    for (const b of $('tools').querySelectorAll('[data-tool]')) if (b.dataset.tool !== 'keep') b.setAttribute('aria-pressed', b.dataset.tool === now);
    const lock = $('tools').querySelector('[data-tool=keep]'); lock.setAttribute('aria-pressed', A.options.keep); lock.querySelector('svg').outerHTML = svg(A.options.keep ? 'lock' : 'unlock');
  }
  const toolButton = (icon, name, key, fn) => { const b = button(icon, `${name} (${key})`, fn); b.dataset.key = key; b.append(el('small', { textContent: key })); b.lastChild.setAttribute('aria-hidden', 'true'); b.setAttribute('aria-keyshortcuts', key); return b; };
  for (const t of TOOLS) {
    if (!t) { $('tools').append(sep()); continue; }
    const b = toolButton(t[3] || t[0], t[1], t[2], () => useTool(t[0])); b.dataset.tool = t[0]; $('tools').append(b);
  }
  A.onkey = k => {
    const t = TOOLS.find(i => i && i[2].toLowerCase() === k);
    if (t) useTool(t[0]); else if (k === 'p') toggleEasel(); else if (k === 'g') showPalette(!paletteOpen); else return false;
    return true;
  };

  // Names appear under the pointer, or for a moment after a touch.
  const tip = $('tip'); let tipTimer;
  const hideTip = () => { clearTimeout(tipTimer); tip.hidden = true; };
  function showTip(b) {
    if (b.title) { b.dataset.tip = b.title; b.removeAttribute('title'); }
    const text = b.dataset.tip; if (!text || b.disabled) return hideTip();
    const m = text.match(/^(.*?)(?: \(([^()]+)\))?$/); tip.replaceChildren(m[1]); if (m[2]) tip.append(el('kbd', { textContent: m[2] }));
    tip.hidden = false; tip.style.left = tip.style.top = '0px';
    const r = b.getBoundingClientRect(), q = tip.getBoundingClientRect(), side = b.closest('.tools:not(.flat), .palette:not(.flat)');
    let x = r.left + r.width / 2 - q.width / 2, y = r.bottom + 8;
    if (side) { y = r.top + r.height / 2 - q.height / 2; x = r.right + 8 + q.width < innerWidth ? r.right + 8 : r.left - 8 - q.width; }
    else if (y + q.height > innerHeight - 8) y = r.top - 8 - q.height;
    tip.style.left = Math.round(Math.max(8, Math.min(innerWidth - 8 - q.width, x))) + 'px'; tip.style.top = Math.round(y) + 'px';
  }
  const tipped = e => e.target.closest && e.target.closest('.bar button, .bar .own, .easel');
  document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const b = tipped(e); if (b && !e.buttons) showTip(b); else hideTip(); });
  document.addEventListener('pointerdown', e => { hideTip(); const b = e.pointerType === 'touch' && e.target.closest && e.target.closest('.tools button'); if (b && !b.classList.contains('grip')) { setTimeout(() => { showTip(b); tipTimer = setTimeout(hideTip, 1300); }, 60); } }, true);
  document.addEventListener('focusin', e => { const b = tipped(e); if (b && b.matches(':focus-visible')) showTip(b); else hideTip(); });
  // ---------- moving and folding the tool bar ----------
  const bar = $('tools'), EDGES = { left: ['dl', 'La stânga'], right: ['dr', 'La dreapta'], top: ['dt', 'Sus'], bottom: ['db', 'Jos'] };
  let dock = { edge: 'top', at: 0.5, open: true };
  try { const d = JSON.parse(localStorage.getItem('toolbar')); if (d && EDGES[d.edge]) dock = { edge: d.edge, at: Math.max(0, Math.min(1, +d.at || 0)), open: d.open !== false }; } catch {}
  const grip = el('button', { type: 'button', className: 'grip', title: 'Trage ca să muți bara de unelte' });
  grip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.700"/><circle cx="15" cy="6" r="1.700"/><circle cx="9" cy="12" r="1.700"/><circle cx="15" cy="12" r="1.700"/><circle cx="9" cy="18" r="1.700"/><circle cx="15" cy="18" r="1.700"/></g></svg>';
  grip.setAttribute('aria-label', 'Mută bara de unelte. Folosește săgețile pentru stânga, dreapta, sus și jos.');
  const fold = el('button', { type: 'button', className: 'fold' });
  fold.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9h10l-5 7z" fill="currentColor"/></svg>';
  fold.setAttribute('aria-controls', 'tools');
  bar.prepend(el('div', { className: 'tools-head' }, grip, fold));
  const KIT = 164, safe = n => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;
  // Where the tools may lie. On the left they stop above the easel.
  function room() { const gap = 12, top = gap + safe('--safe-t'), W = innerWidth, H = innerHeight, under = gap + safe('--safe-b') + (dock.edge === 'left' || dock.edge === 'right' ? 64 : 0) + (dock.edge === 'right' && document.body.classList.contains('live-up') ? 56 : 0); return { top, gap, W, H, roomW: W - 2 * gap, roomH: H - top - under }; }
  // On a phone everything about the tools is at the bottom, in reach of the thumb: the tools, the symbols and the
  // actions for the selection, one above the other. While writing, only the actions stay, above the keyboard.
  const quick = $('quick');
  let sheet = false;
  function keyboard() { const v = window.visualViewport; const k = v ? Math.round(innerHeight - v.height - v.offsetTop) : 0; return A.editing ? Math.max(0, k) : 0; }
  function placePhone() {
    const kit = $('easel-box'), W = innerWidth, H = innerHeight, low = H < 430, writing = !!A.editing, kb = keyboard(), v = window.visualViewport;
    // Some browsers make the page itself shorter for the keyboard, others only cover it. So this goes by the writing.
    document.body.classList.toggle('writing', writing);
    document.body.dataset.dock = 'bottom'; bar.classList.remove('folded', 'compact', 'snug', 'two'); bar.classList.add('flat'); palette.classList.add('flat');
    for (const n of [bar, palette, kit, mapBox]) n.style.cssText = '';
    for (const k of ['--drop', '--lift-l', '--lift-r']) document.body.style.removeProperty(k);
    more.setAttribute('aria-expanded', paletteOpen); palette.hidden = !paletteOpen; quick.hidden = !quick.childElementCount || (!kit.hidden && !A.editing);
    let y = 8 + (kb || (writing ? 0 : safe('--safe-b')));
    for (const n of writing ? [quick] : [bar, palette, quick]) if (!n.hidden) { n.style.bottom = y + 'px'; y += n.offsetHeight + 6; }
    const top = document.querySelector('.corner').getBoundingClientRect().bottom + 8;
    if (!kit.hidden) {
      if (low) { kit.style.top = kit.style.bottom = '8px'; kit.style.maxHeight = 'none'; }
      else { kit.style.bottom = y + 'px'; kit.style.maxHeight = Math.round(Math.min(H * 0.46, H - y - top)) + 'px'; y += kit.offsetHeight + 6; }
    }
    A.toolInsets = { l: 14, t: (writing ? 8 + (v ? v.offsetTop : 0) + (v && v.offsetTop ? 0 : safe('--safe-t')) : top + 4), r: !kit.hidden && low ? kit.offsetWidth + 18 : 14, b: Math.min(y + 8, H - top - 90) };
  }
  // The keyboard comes up a moment after the text field opens, and tells only through the visible part of the page.
  const refit = () => { if (A.phone && A.editing) { placeTools(); A.closeUp(); } };
  if (window.visualViewport) for (const t of ['resize', 'scroll']) visualViewport.addEventListener(t, refit);
  function placeTools() {
    const flat = dock.edge === 'top' || dock.edge === 'bottom', b = document.body;
    b.dataset.dock = dock.edge; bar.classList.toggle('flat', flat); bar.classList.toggle('folded', !dock.open); bar.classList.remove('compact', 'snug', 'two');
    fold.setAttribute('aria-expanded', dock.open); fold.title = dock.open ? 'Închide uneltele' : 'Deschide uneltele'; fold.setAttribute('aria-label', fold.title);
    const kit = $('easel-box');
    b.classList.remove('live-up');
    if (A.phone) return placePhone();
    // The bar of the live session stands between the buttons on the left and the help, where it has room.
    const live = $('live'), help = $('help-corner'), session = !live.hidden;
    b.style.setProperty('--help-w', help.offsetWidth + 'px'); b.style.setProperty('--row-h', help.offsetHeight + 'px');
    const liveUp = session && document.querySelector('.corner').offsetWidth + live.offsetWidth + help.offsetWidth + 24 + 16 > innerWidth;
    b.classList.toggle('live-up', liveUp);
    // Watching a session: no tools on the screen, so the whole of it is free.
    if (A.readonly) { quick.hidden = true; for (const n of [kit, mapBox]) n.style.cssText = ''; for (const k of ['--drop', '--lift-l', '--lift-r']) b.style.removeProperty(k); A.toolInsets = { l: 24, t: 24, r: 24, b: 84 }; return; }
    // Nothing stays from the places they had at the width of a phone.
    quick.hidden = true; quick.style.bottom = bar.style.bottom = palette.style.bottom = '';
    const { top, gap, W, H, roomW, roomH } = room();
    // Measured from the corner, because a bar near the right edge would wrap too early.
    bar.style.left = gap + 'px'; bar.style.top = top + 'px'; if (paletteOpen) palette.style.left = gap + 'px';
    bar.style.maxWidth = roomW + 'px'; bar.style.maxHeight = roomH + 'px';
    if (!flat && bar.scrollHeight > bar.clientHeight + 1) bar.classList.add('compact');
    // Where one row is too long, the buttons get a little narrower; below 36 px they go into two even rows instead.
    const wraps = () => more.offsetTop > bar.firstChild.offsetTop + 20;
    if (flat && dock.open && wraps()) {
      const tools = bar.querySelectorAll(':scope > button').length, lines = bar.querySelectorAll(':scope > i').length, w = Math.min(40, Math.floor((roomW - 52 - 3 * lines) / tools));
      if (w >= 36) { bar.classList.add('snug'); bar.style.setProperty('--tool', w + 'px'); }
      if (w < 36 || wraps()) { bar.classList.remove('snug'); bar.classList.add('two'); }
    }
    const r = bar.getBoundingClientRect(), x = flat ? gap + dock.at * (roomW - r.width) : dock.edge === 'left' ? gap : W - gap - r.width;
    const y = flat ? (dock.edge === 'top' ? top : top + roomH - r.height) : top + dock.at * (roomH - r.height);
    bar.style.left = Math.round(x) + 'px'; bar.style.top = Math.round(y) + 'px';
    more.setAttribute('aria-expanded', paletteOpen); palette.hidden = !paletteOpen; palette.classList.toggle('flat', flat);
    let side = 0;
    if (paletteOpen) {
      palette.style.maxHeight = (flat ? roomH - r.height - 8 : roomH) + 'px'; palette.style.maxWidth = roomW + 'px';
      const q = palette.getBoundingClientRect(), hold = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      side = (flat ? q.height : q.width) + 8;
      palette.style.left = Math.round(flat ? hold(x + (r.width - q.width) / 2, gap, W - gap - q.width) : dock.edge === 'left' ? x + r.width + 8 : x - 8 - q.width) + 'px';
      palette.style.top = Math.round(flat ? (dock.edge === 'top' ? y + r.height + 8 : y - 8 - q.height) : hold(y, top, top + roomH - q.height)) + 'px';
    }
    // The easel, undo and zoom share the bottom left corner. They move up only when the tools lie across that corner.
    const corner = document.querySelector('.corner'), size = corner.offsetWidth, on = !kit.hidden, over = dock.edge === 'bottom' && Math.min(x, paletteOpen ? palette.getBoundingClientRect().left : x) < gap + size + 8;
    b.style.setProperty('--lift-l', over ? r.height + side + 10 + 'px' : '0px');
    // The help button, in the other corner, does the same.
    const end = Math.max(x + r.width, paletteOpen ? palette.getBoundingClientRect().right : 0), overR = dock.edge === 'bottom' && end > W - gap - help.offsetWidth - 8 - (session && !liveUp ? live.offsetWidth + 8 : 0);
    b.style.setProperty('--lift-r', overR ? r.height + side + 10 + 'px' : '0px');
    // The menu of the easel opens upwards, beside the tools when they are on the left.
    const kitX = dock.edge === 'left' ? gap + r.width + side + 8 : gap, kitLeft = on || styleOpen ? kitX + KIT : 0;
    let y0 = top, y1 = corner.getBoundingClientRect().top - 8;
    if (flat) for (const q of [bar, palette]) { const t = q.getBoundingClientRect(); if (q.hidden || t.left > kitX + KIT + 8) continue; if (dock.edge === 'top') y0 = Math.max(y0, t.bottom + 8); else y1 = Math.min(y1, t.top - 8); }
    kit.style.left = kitX + 'px'; kit.style.bottom = Math.round(H - y1) + 'px'; kit.style.maxHeight = Math.max(160, y1 - y0) + 'px';
    // The small map opens above the zoom, past the menu of the easel when that is open.
    if (!mapBox.hidden) {
      const from = Math.max(document.querySelector('.zoom').getBoundingClientRect().left, on ? kitX + KIT + 8 : dock.edge === 'left' ? kitX : gap), end = W - gap - (dock.edge === 'right' ? r.width + side + 8 : 0);
      mapBox.style.left = Math.round(Math.max(gap, Math.min(from, end - mapBox.offsetWidth))) + 'px'; mapBox.style.bottom = Math.round(H - y1) + 'px';
    }
    b.style.setProperty('--drop', dock.edge === 'top' ? r.height + side + 10 + 'px' : '0px');
    A.toolInsets = { l: Math.max(40, dock.edge === 'left' ? r.width + side + 24 : 0, kitLeft + 24), r: Math.max(40, dock.edge === 'right' ? r.width + side + 24 : 0), t: top + 14 + (dock.edge === 'top' ? r.height + side + 8 : 0), b: 90 + (dock.edge === 'bottom' ? r.height + side + 8 : 0) };
  }
  // It comes, goes and changes its width with the state of the session.
  new ResizeObserver(() => placeTools()).observe($('live'));
  const mapBox = $('minimap'), mini = AC.minimap.create(A, mapBox.firstChild);
  function showMap(open) { mapBox.hidden = !open; $('zoom-map').setAttribute('aria-expanded', open); try { localStorage.setItem('minimap', open ? '1' : '0'); } catch {} placeTools(); mini.show(open); }
  function setDock(d) { Object.assign(dock, d); placeTools(); try { localStorage.setItem('toolbar', JSON.stringify(dock)); } catch {} }
  fold.onclick = () => setDock({ open: !dock.open });
  let hold = null;
  grip.addEventListener('pointerdown', e => { e.preventDefault(); grip.focus({ preventScroll: true }); grip.setPointerCapture(e.pointerId); const r = grip.getBoundingClientRect(), t = bar.getBoundingClientRect(); hold = { x: e.clientX, y: e.clientY, moved: false, dx: r.left + r.width / 2 - t.left, dy: r.top + r.height / 2 - t.top }; bar.classList.add('moving'); });
  grip.addEventListener('pointermove', e => {
    if (!hold || (!hold.moved && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 6)) return;
    hold.moved = true;
    const W = innerWidth, H = innerHeight, d = { left: e.clientX, right: W - e.clientX, top: e.clientY, bottom: H - e.clientY };
    // The current edge is a little stickier, so the bar does not flicker in the corners.
    d[dock.edge] -= 30;
    const edge = Object.keys(d).sort((a, b) => d[a] - d[b])[0], flat = edge === 'top' || edge === 'bottom', turned = flat !== (dock.edge === 'top' || dock.edge === 'bottom');
    dock.edge = edge; if (turned) placeTools();
    const r = bar.getBoundingClientRect(), q = room(), free = flat ? q.roomW - r.width : q.roomH - r.height, pos = flat ? e.clientX - 20 - q.gap : e.clientY - 20 - q.top;
    setDock({ at: free > 1 ? Math.max(0, Math.min(1, pos / free)) : 0 });
  });
  for (const t of ['pointerup', 'pointercancel']) grip.addEventListener(t, () => { hold = null; bar.classList.remove('moving'); });
  grip.addEventListener('keydown', e => { const edge = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'top', ArrowDown: 'bottom' }[e.key]; if (edge) { e.preventDefault(); e.stopPropagation(); setDock({ edge, at: edge === 'left' || edge === 'right' ? 0 : 0.5 }); } });
  window.addEventListener('resize', () => { hideTip(); placeTools(); });

  // ---------- sentence diagram palette ----------
  const D = AC.diagram, palette = $('palette');
  let paletteOpen = false;
  try { paletteOpen = localStorage.getItem('palette') === '1'; } catch {}
  function symbolIcon(kind) {
    const straight = { line: 'M3 12H25', diag: 'M5 3L23 21', arrow: 'M3 12H19M18 7.500V16.500L25 12Z', arrowd: 'M5 3L18 16M20.500 11L13.500 18L24 21.500Z', dots: 'M3 12H25', dashd: 'M5 3L23 21' }[kind];
    let d = straight;
    if (!d) {
      const [w, h] = { equal: [11, 5], tick: [22, 7], slant: [22, 6], double: [22, 9], cross: [22, 14], infin: [22, 16], brl: [8, 18], brr: [8, 18], parl: [6, 20], parr: [6, 20], forkl: [20, 19], forkr: [20, 19] }[kind] || [22, 14];
      const k = Math.max(w, 34), s = w / k, x = (28 - w) / 2, y = (24 - h) / 2;
      d = D.paths(kind, k, h / s).map(l => l.map(([a, b], i) => `${i ? 'L' : 'M'}${(x + a * s).toFixed(1)} ${(y + b * s).toFixed(1)}`).join('')).join('');
    }
    return `<svg viewBox="0 0 28 24" aria-hidden="true"><path d="${d}"${/^dots|^dashd/.test(kind) ? ' stroke-dasharray="3.500 3.500"' : ''}${/^arrow/.test(kind) ? ' fill="currentColor"' : ''}/></svg>`;
  }
  const symbol = (kind, name) => { const b = el('button', { type: 'button', title: name, onclick: () => { A.options.sym = kind; A.setTool('sym'); } }); b.innerHTML = symbolIcon(kind); b.setAttribute('aria-label', name); b.dataset.sym = kind; return b; };
  palette.append(button('group', 'Leagă elementele selectate, ca să se miște împreună', A.cmd.group), button('ungroup', 'Dezleagă elementele', A.cmd.ungroup));
  for (const [k, v] of Object.entries(D.LINES)) palette.append(symbol(k, v[0]));
  for (const [k, v] of Object.entries(D.SYM)) palette.append(symbol(k, v[0]));
  { const r = button('rect', 'Chenar', () => pickShape('rect')), t = el('button', { type: 'button', title: 'Cuvânt nou', textContent: 'A', className: 'letter', onclick: () => A.setTool('word') }); r.dataset.sym = 'rect'; t.dataset.sym = 'word'; t.setAttribute('aria-label', 'Cuvânt nou'); palette.append(r, t); }
  const more = toolButton('diagram', 'Unelte pentru diagrame biblice', 'G', () => showPalette(!paletteOpen));
  more.classList.add('opens');
  more.setAttribute('aria-controls', 'palette'); bar.append(more);
  function showPalette(open) { paletteOpen = open; try { localStorage.setItem('palette', open ? '1' : '0'); } catch {} placeTools(); }

  const setIcon = (id, n) => { $(id).innerHTML = svg(n); };
  for (const [id, n] of [['undo', 'undo'], ['redo', 'redo'], ['menu-btn', 'menu'], ['zoom-out', 'minus'], ['zoom-in', 'plus'], ['zoom-fit', 'fit'], ['zoom-map', 'map'], ['who-btn', 'who'], ['help-btn', 'help']]) setIcon(id, n);
  document.querySelectorAll('.icon.close').forEach(b => { b.innerHTML = svg('close'); });
  document.querySelectorAll('dialog .close').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('pointerdown', e => { if (e.target === d && d.id !== 'ask-dlg' && d.id !== 'passage-dlg') { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }));

  // ---------- style palette ----------
  // The painter's palette: what the chosen tool draws with, or how the selected elements look.
  const SHAPES = [['round', 'Dreptunghi rotunjit'], ['rect', 'Dreptunghi'], ['ellipse', 'Elipsă'], ['diamond', 'Romb'], ['triangle', 'Triunghi'], ['hexagon', 'Hexagon'], ['para', 'Paralelogram spre dreapta'], ['paral', 'Paralelogram spre stânga']];
  const FILLS = [['none', 'Fără umplere'], ['#fffdf8', 'Alb'], ['#f3dfae', 'Auriu deschis'], ['#ecc4bd', 'Roz'], ['#c5d9ea', 'Albastru deschis'], ['#cfe0bf', 'Verde deschis'], ['#0f1e33', 'Bleumarin'], ['#8a2f2f', 'Cărămiziu']];
  const FONTS = [['sans', 'Sans', 'Font fără serife (Inter)'], ['serif', 'Serif', 'Font cu serife (Literata)'], ['hand', 'Cursiv', 'Scris de mână (Playwrite România)']];
  // Ready-made looks for cards. Each one sets every style field, so looks never mix by accident.
  const PLAIN = { bw: 1, stroke: null, bs: null, sides: null, corner: null, bg: null, ga: null, sh: null };
  const LOOKS = [
    ['Simplu', {}], ['Fără chenar', { bw: 0 }], ['Umbră', { sh: 'strong' }], ['Întrerupt', { bw: 3, bs: 'dashed' }], ['Punctat', { bw: 3, bs: 'dotted' }], ['Dublu', { bw: 6, bs: 'double' }],
    ['Rotunjit', { bw: 2, corner: 'round' }], ['Drept', { bw: 2, corner: 'square', sh: 'none' }], ['Linie laterală', { bw: 6, sides: 'l', corner: 'square' }], ['Sus și jos', { bw: 4, sides: 'tb', corner: 'square', sh: 'none' }], ['Degrade', { bg: 'grad', ga: 180 }], ['Transparent', { bw: 2, bg: 'clear' }],
  ].map(([n, f]) => [n, { ...PLAIN, ...f }]);
  const bare = f => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== null && v !== undefined));
  const wears = (e, f) => Object.entries(f).every(([k, v]) => (k === 'bw' ? R.noteBorder(e) : e[k] ?? null) === v);
  function lookButton(name, f, fill, on, fn) {
    const b = el('button', { type: 'button', className: 'look', title: 'Card: ' + name.toLowerCase(), onclick: fn }), c = R.toCanvas(new AC.Board([{ id: 'look', type: 'note', x: 0, y: 0, w: 58, h: 36, text: '', fill, ...bare(f) }]), { pad: 8, scale: 2, background: '#fffdf8' });
    c.setAttribute('aria-hidden', 'true'); b.append(c); b.setAttribute('aria-label', 'Card: ' + name.toLowerCase()); b.setAttribute('aria-pressed', on);
    return b;
  }
  const STRIPS = [['tt', 'Antet'], ['tb', 'Subsol'], ['tl', 'Stânga'], ['tr', 'Dreapta']];
  // Field, limits and the five ready-made widths of each kind of line.
  const LINE = { note: ['bw', 0, 24, [0, 1, 3, 6, 12]], shape: ['sw', 0, 24, [0, 1, 2, 4, 8]], arrow: ['sw', 1, 16, [1, 2.5, 4, 7, 11]], sym: ['sw', 1, 16, [1, 2, 3, 5, 8]], pen: ['sw', 1, 48, [2, 4, 8, 16, 28]] };
  const TOOL_TYPE = { line: 'arrow', word: 'text' }, NAMES = { note: 'Card', shape: 'Formă', arrow: 'Săgeată', line: 'Linie', pen: 'Desen', text: 'Text', word: 'Cuvânt', node: 'Hartă', zone: 'Zonă', sym: 'Diagramă', block: 'Bloc biblic', image: 'Imagine' };
  // What an element teaches the tool that made it, so the next one looks the same.
  const KEEP = { note: ['fill', 'font', 'align', 'bold', 'rg', 'op', ...Object.keys(PLAIN)], shape: ['fill', 'stroke', 'sw', 'bs', 'rg', 'op', 'font', 'align', 'bold'], arrow: ['color', 'sw', 'dash', 'style', 'rg', 'op'], line: ['color', 'sw', 'dash', 'style', 'rg', 'op'], pen: ['color', 'sw', 'hl', 'op'], text: ['color', 'font', 'fs', 'align', 'bold', 'italic', 'op'], node: ['font', 'op'], zone: [], sym: ['color', 'sw', 'op'] };
  // styleOpen: the styles come up by themselves. menuOpen: the menu of the board is unfolded above them.
  let styleOpen = true, menuOpen = false, moreOpen = false;
  const easel = $('easel'), easelBox = $('easel-box');
  easel.innerHTML = svg('style') + '<small aria-hidden="true">P</small>'; easel.title = 'Paletă și meniu (P)'; easel.setAttribute('aria-label', 'Paletă și meniu (P)'); easel.setAttribute('aria-keyshortcuts', 'P');
  try { styleOpen = localStorage.getItem('style') !== '0'; } catch {}
  function merge(key, f) { const s = { ...A.style[key], ...f }; A.style[key] = bare(s); }
  function styleSections(els, tool) {
    const live = els.length > 0, type = live ? null : TOOL_TYPE[tool] || tool, list = live ? els.filter(e => !e.lock) : [{ kind: A.options.kind, ...A.style[tool === 'word' ? 'text' : tool], type }];
    const all = (...t) => list.every(e => t.includes(e.type)), every = (k, v) => list.every(e => (e[k] ?? null) === v), out = [];
    const set = fn => {
      if (!live) { merge(tool === 'word' ? 'text' : tool, fn(list[0])); A.toolOption({}); return; }
      for (const e of list) { const key = e.type === 'arrow' && e.heads === 'none' ? 'line' : e.word ? null : e.type, f = key && KEEP[key] && fn(e); if (f) merge(key, Object.fromEntries(Object.entries(f).filter(([k]) => KEEP[key].includes(k)))); }
      A.change(fn);
    };
    const section = (name, ...kids) => { const b = el('div', { className: 'kit' }, ...kids), s = el('section', {}, el('h4', { textContent: name }), b); b.setAttribute('role', 'group'); b.setAttribute('aria-label', name); out.push(s); return s; };
    // A color of the user's own, next to the ready-made ones.
    const own = (name, now, known, field, fn) => {
      const mine = /^#/.test(now || '') && !known.some(([h]) => h === now), input = el('input', { type: 'color', value: /^#/.test(now || '') ? now : '#8a2f2f' }), box = el('label', { className: 'swatch own', title: name + ': altă culoare' }, input);
      input.setAttribute('aria-label', name + ': altă culoare'); if (mine) { box.style.setProperty('--own', now); box.classList.add('on'); }
      input.oninput = () => { if (live) A.cmd.live(e => fn(input.value, e)); }; input.onchange = () => set(e => fn(input.value, e));
      return box;
    };
    const colors = (name, known, field, fn, first = []) => {
      const now = list.every(e => field(e) === field(list[0])) ? field(list[0]) ?? null : undefined;
      section(name, ...first.map(([t, l, v]) => words(t, l, () => set(e => fn(v, e)), now === v)), ...known.map(([h, n]) => swatch(h, `${name}: ${n.toLowerCase()}`, now === h, () => set(e => fn(h, e)))), own(name, now, known, field, fn));
    };
    const slider = (name, min, max, step, value, unit, fn) => {
      const range = el('input', { type: 'range', min, max, step, value }), o = el('output', { textContent: value + unit });
      range.setAttribute('aria-label', name); range.oninput = () => { o.textContent = range.value + unit; if (live) A.cmd.live(e => fn(+range.value, e)); }; range.onchange = () => set(e => fn(+range.value, e));
      return el('div', { className: 'slide' }, range, o);
    };
    const inked = e => e.type === 'shape' || e.type === 'note', width = e => (e.type === 'note' ? R.noteBorder(e) : e.sw), thick = (e, n) => ({ [LINE[e.type][0]]: Math.max(n, width(e)) });

    if (all('note')) {
      const grid = el('div', { className: 'looks' });
      for (const [n, f] of LOOKS) grid.append(lookButton(n, f, list[0].fill, list.every(e => wears(e, f)), () => set(() => f)));
      section('Stil de card', grid);
    }
    if (all('shape')) section('Formă', ...SHAPES.map(([k, n]) => button(k, n, () => { if (live) A.change(() => ({ kind: k })); else pickShape(k); }, every('kind', k))));
    if (all('node')) { const l = live ? list.map(e => AC.mind.isLoose(A.board, e.id)) : [A.options.loose], go = on => (live ? A.cmd.loose(on) : A.toolOption({ loose: on })); section('Aliniere', words('Automată', 'Aliniere automată: ramurile se așază singure', () => go(false), !l.some(Boolean)), words('Liberă', 'Aliniere liberă: ramurile rămân unde le pui', () => go(true), l.every(Boolean))); }
    if (all('note')) colors('Fundal', A.NOTE_COLORS, e => e.fill, h => ({ fill: h }));
    if (all('shape')) colors('Fundal', FILLS, e => e.fill, h => ({ fill: h }));
    if (all('shape', 'note')) colors(all('note') ? 'Chenar' : 'Contur', A.INKS, e => e.stroke, (h, e) => ({ stroke: h, ...(h ? thick(e, 1) : {}) }), all('note') ? [['Auto', 'Chenar în nuanța cardului', null]] : []);
    else if (!list.some(e => e.type === 'image')) colors('Culoare', A.INKS, e => (inked(e) ? e.stroke : e.color), (h, e) => (inked(e) ? { stroke: h } : { color: h }), !live && type === 'zone' ? [['Auto', 'Fiecare zonă primește altă culoare', null]] : []);
    if (list.every(e => LINE[e.type])) {
      const l = LINE[list[0].type], lo = Math.max(...list.map(e => LINE[e.type][1])), hi = Math.min(...list.map(e => LINE[e.type][2])), now = width(list[0]), put = (n, e) => ({ [LINE[e.type][0]]: n });
      section('Grosime', ...l[3].filter(n => n >= lo && n <= hi).map((n, i) => { const b = button('minus', n ? `Grosime ${n} px` : 'Fără linie', () => set(e => put(n, e)), list.every(e => width(e) === n)); b.innerHTML = n ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" stroke-width="${[1, 1.6, 2.8, 4.8, 7.5][i]}"/></svg>` : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.500"/><path d="M7.500 16.500l9-9"/></svg>'; return b; }), slider('Grosime, în pixeli', lo, hi, all('arrow', 'sym') ? 0.5 : 1, Math.round(now * 10) / 10, ' px', put));
      if (all('shape', 'note', 'arrow')) {
        const style = e => (e.type === 'arrow' ? { true: 'dashed', dot: 'dotted' }[e.dash] : e.bs) || null, kinds = [[null, 'solid', 'Linie continuă', 1], ['dashed', 'dash', 'Linie întreruptă', 2], ['dotted', 'dotted', 'Linie punctată', 3], ...(all('arrow') ? [] : [['double', 'doubled', 'Linie dublă', 5]])];
        section('Stilul liniei', ...kinds.map(([k, i, n, w]) => button(i, n, () => set(e => (e.type === 'arrow' ? { dash: { dashed: true, dotted: 'dot' }[k] || null } : { bs: k, ...thick(e, w) })), list.every(e => style(e) === k))));
        section('Trasare', ...[[null, 'rough0', 'Linie precisă'], [1, 'rough1', 'Ușor schițată, ca de mână'], [2, 'rough2', 'Schițată, ca de mână']].map(([k, i, n]) => button(i, n, () => set(() => ({ rg: k })), every('rg', k))));
      }
    }
    if (all('arrow')) {
      section('Traseu', ...[['curve', 'Curbă'], ['straight', 'Dreaptă'], ['elbow', 'În unghi']].map(([k, n]) => button(k, 'Traseu: ' + n.toLowerCase(), () => set(() => ({ style: k })), every('style', k))));
      if (tool !== 'line' || live) section('Vârfuri', ...[['none', 'h0', 'Fără vârf'], ['end', 'h1', 'Vârf la capăt'], ['both', 'h2', 'Vârf la ambele capete']].map(([k, i, n]) => button(i, n, () => set(() => ({ heads: k })), every('heads', k))));
    }
    if (all('pen')) section('Tip', words('Creion', 'Creion', () => set(e => (e.hl ? { hl: null, sw: Math.max(1, Math.round(e.sw / 5)) } : {})), !list.some(e => e.hl)), words('Evidențiator', 'Evidențiator, lat și transparent', () => set(e => (e.hl ? {} : { hl: true, sw: Math.min(48, e.sw * 5) })), list.every(e => e.hl)));
    if (all('note')) section('Colțuri', ...[['square', 'edge0', 'Colțuri drepte'], [null, 'edge1', 'Colțuri fine'], ['round', 'edge2', 'Colțuri rotunjite']].map(([k, i, n]) => button(i, n, () => set(() => ({ corner: k })), every('corner', k))));
    if (list.every(e => e.type === 'shape' && ['rect', 'round'].includes(e.kind))) section('Colțuri', ...[['rect', 'edge0', 'Colțuri drepte'], ['round', 'edge2', 'Colțuri rotunjite']].map(([k, i, n]) => button(i, n, () => { A.options.edges = k; if (live) A.change(() => ({ kind: k })); else pickShape(k); }, every('kind', k))));

    if (all('text', 'shape', 'block', 'note', 'zone', 'node')) {
      section('Font', ...FONTS.map(([k, t, n]) => { const b = words(t, n, () => set(() => ({ font: k === 'sans' ? null : k })), list.every(e => (e.font || 'sans') === k)); b.classList.add('font-' + k); return b; }));
      if (!all('node') && (live || tool === 'text')) {
        const size = k => A.change(e => { const now = R.textBox(e, A.board).fs, to = Math.round(now * k); return { fs: Math.max(6, Math.min(200, to === Math.round(now) ? to + Math.sign(k - 1) : to)), fit: null }; });
        section('Mărimea textului', ...(all('note') ? [words('Auto', 'Mărime automată, după card', () => set(() => ({ fs: null, fit: null })), every('fs', null))] : []), ...[['S', 14, 'mic'], ['M', 20, 'mediu'], ['L', 28, 'mare'], ['XL', 40, 'foarte mare']].map(([t, n, l]) => words(t, 'Text ' + l, () => set(() => ({ fs: n, fit: null })), every('fs', n))), ...(live ? [words('A−', 'Text puțin mai mic', () => size(1 / 1.15)), words('A+', 'Text puțin mai mare', () => size(1.15))] : []));
      }
      if (all('text', 'shape', 'block', 'note') && !list.some(e => e.word) && tool !== 'word') {
        const at = e => e.align || (e.type === 'text' || e.type === 'block' ? 'left' : 'center'), bold = list.every(e => e.bold), it = list.every(e => e.italic), B = words('B', 'Îngroșat', () => set(() => ({ bold: bold ? null : true })), bold), I = words('I', 'Cursiv (înclinat)', () => set(() => ({ italic: it ? null : true })), it);
        B.style.fontWeight = 700; I.style.fontStyle = 'italic';
        section('Alinierea textului', ...[['left', 'Aliniat la stânga'], ['center', 'Centrat'], ['right', 'Aliniat la dreapta'], ['justify', 'Aliniat la ambele margini (justified)']].map(([k, n]) => button(k, n, () => set(() => ({ align: k })), list.every(e => at(e) === k))));
        section('Accent', B, ...(all('text') ? [I] : []));
      }
    }
    if (list.length) section('Opacitate', slider('Opacitate, în procente', 10, 100, 5, list[0].op || 100, '%', n => ({ op: n < 100 ? n : null })));
    if (live && !list.some(e => e.type === 'zone')) section('Straturi', button('toback', 'Trimite în spatele tuturor (⇧ ⌘/Ctrl [)', A.cmd.back), button('down', 'Un strat mai în spate (⌘/Ctrl [)', () => A.cmd.raise(-1)), button('up', 'Un strat mai în față (⌘/Ctrl ])', () => A.cmd.raise(1)), button('tofront', 'Adu în fața tuturor (⇧ ⌘/Ctrl ])', A.cmd.front));
    if (all('note')) {
      const d = el('button', { type: 'button', className: 'disclose', textContent: 'Laturi, umbră, antet', onclick: () => { moreOpen = !moreOpen; panel(); } }); d.setAttribute('aria-label', d.textContent); d.setAttribute('aria-expanded', moreOpen); out.push(d);
      if (moreOpen) {
        const sides = e => e.sides || 'trbl';
        section('Laturile chenarului', ...[['t', 'Sus'], ['r', 'Dreapta'], ['b', 'Jos'], ['l', 'Stânga']].map(([k, n]) => { const on = list.every(e => sides(e).includes(k) && R.noteBorder(e) > 0); return button('side' + k, 'Latura: ' + n.toLowerCase(), () => set(e => { const s = [...'trbl'].filter(c => (c === k ? !on : sides(e).includes(c) && R.noteBorder(e) > 0)).join(''); return s ? { sides: s === 'trbl' ? null : s, ...thick(e, 1) } : { sides: null, bw: 0 }; }), on); }));
        section('Umbră', ...[['none', 'Fără'], [null, 'Fină'], ['strong', 'Mare']].map(([k, n]) => words(n, 'Umbră: ' + n.toLowerCase(), () => set(() => ({ sh: k })), every('sh', k))));
        if (list[0].bg === 'grad') section('Direcția degradeului', slider('Direcția degradeului, în grade', 0, 315, 45, list[0].ga || 0, '°', n => ({ ga: n })));
        if (live && list.length === 1) section('Antet, subsol, etichete', ...STRIPS.map(([k, n]) => {
          const input = el('input', { type: 'text', value: list[0][k] || '', maxLength: 200, placeholder: n }); input.setAttribute('aria-label', 'Text: ' + n.toLowerCase()); input.dataset.strip = k;
          input.oninput = () => A.cmd.live(() => ({ [k]: input.value.trim() ? input.value : null }));
          // The palette is redrawn a moment later, once the focus has reached the next field.
          input.onchange = () => { A.cmd.keep(); setTimeout(panel); };
          input.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); input.blur(); } };
          return input;
        }));
      }
    }
    return out;
  }
  function showStyle(open) { if (A.phone) { sheet = open; menuOpen = false; panel(); if (open) A.showSel(); return; } styleOpen = open; if (!open) menuOpen = false; try { localStorage.setItem('style', open ? '1' : '0'); } catch {} panel(); }
  // With something to style, the easel opens the styles; otherwise the menu.
  function toggleEasel() {
    // On a phone it is always the menu; the styles have a button of their own, by the selection.
    if (A.phone) { sheet = false; menu(!menuOpen); return; }
    if (easelBox.hidden) { const els = A.chosen(); menuOpen = !styled(els) && !actions(els).length; showStyle(true); }
    else if ($('style').hidden) menu(false); else showStyle(false);
  }
  easel.onclick = e => { toggleEasel(); if (!e.detail && !$('menu').hidden) $('menu').firstChild.focus(); };
  A.onstrip = k => { moreOpen = true; showStyle(true); A.reveal(A.one().id); const i = document.querySelector(`[data-strip=${k}]`); if (i) { i.scrollIntoView({ block: 'nearest' }); i.focus(); i.select(); } };
  // Both panels are rebuilt after every change, so focus and scrolling go back to where they were.
  function refill(box, kids) {
    const label = box.contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : null, roll = box.id === 'style' ? $('easel-scroll') : box, top = roll.scrollTop;
    box.replaceChildren(...kids); box.hidden = !kids.length;
    roll.scrollTop = top;
    if (label) { const same = [...box.querySelectorAll('button, input')].find(b => b.getAttribute('aria-label') === label); if (same) { same.focus({ preventScroll: true }); if (same.type === 'text') same.select(); } }
  }
  // What the styles are for: the type of the selection or the tool. Null when there is nothing to style.
  function styled(els) {
    const free = els.filter(e => !e.lock), type = free.length ? (free.every(e => e.type === free[0].type) ? free[0].type : 'mix') : els.length ? null : A.tool;
    return !A.readonly && !A.multi && type && (free.length || A.style[TOOL_TYPE[type] || type] || A.style[type]) ? type : null;
  }
  function stylePanel(els) {
    const box = $('style'), free = els.filter(e => !e.lock), type = styled(els), was = easelBox.hidden, acts = actions(els), ready = A.phone ? type : type || acts.length, show = (A.phone ? sheet && !menuOpen : styleOpen) && ready, kids = [];
    if (!ready && !menuOpen) sheet = false;
    if (show) {
      const name = !free.length && els.length ? (els.length > 1 ? 'Elemente blocate' : 'Element blocat') : A.multi && !free.length ? 'Alegere' : free.length > 1 ? `${free.length} elemente` : type === 'arrow' && free.length && free[0].heads === 'none' ? 'Linie' : NAMES[type];
      const close = button('close', 'Închide paleta (P)', () => showStyle(false)), head = el('div', { className: 'style-head' }); head.innerHTML = svg('style'); head.append(el('h3', { textContent: name }), close);
      kids.push(head);
      if (acts.length && !A.phone) { const kit = el('div', { className: 'kit' }, ...acts.filter(b => b.textContent), el('i', { className: 'turn' }), ...acts.filter(b => !b.textContent)); kit.setAttribute('role', 'group'); kit.setAttribute('aria-label', 'Acțiuni'); kids.push(el('section', {}, el('h4', { textContent: 'Acțiuni' }), kit)); }
      if (type) kids.push(...styleSections(free, A.tool));
      // A long list starts from the top again only when something else is being styled.
      const key = els.map(e => e.id).join() || type || 'multi'; refill(box, kids); if (box.dataset.for !== key) { box.dataset.for = key; $('easel-scroll').scrollTop = 0; }
    } else refill(box, []);
    // The second click of a double click still reaches the element when the palette opens over it.
    const open = !!show || menuOpen;
    if (!open && easelBox.contains(document.activeElement)) document.activeElement.blur();
    easelBox.hidden = !open; easel.setAttribute('aria-expanded', open); easelBox.classList.toggle('full', menuOpen);
    $('menu').hidden = !menuOpen; $('menu-btn').setAttribute('aria-expanded', menuOpen); $('png-sel').disabled = !A.sel.size;
    if (was && open) { easelBox.classList.add('fresh'); setTimeout(() => easelBox.classList.remove('fresh'), 380); }
  }

  // ---------- actions for the selection ----------
  function actions(els) {
    const out = [];
    if (A.readonly) return out;
    const all = (...t) => els.length > 0 && els.every(e => t.includes(e.type));
    const multi = words(A.multi ? 'Gata' : 'Alege mai multe', A.multi ? 'Termină alegerea mai multor elemente' : 'Alege mai multe elemente, prin atingere sau clic', A.cmd.multi, !!A.multi);
    if (!els.length) { if (A.multi) out.push(multi); }
    else if (els.every(e => e.lock)) { if (!A.guest) out.push(button('unlock', 'Deblochează', A.cmd.lock)); }
    else {
      // Grouping comes first whenever several elements are selected, whatever they are.
      if (els.length > 1) {
        const f = els.filter(e => !e.lock), whole = f.length > 0 && f[0].gid && f.every(e => e.gid === f[0].gid);
        if (!whole && f.length > 1) out.push(words('Grupează', 'Grupează elementele, ca să se miște împreună (⌘/Ctrl G)', A.cmd.group));
        out.push(words('Zonă cu nume', 'Pune elementele într-o zonă cu nume și culoare', A.cmd.zone));
        if (f.some(e => e.gid)) out.push(words('Separă', 'Separă elementele grupului (⇧ ⌘/Ctrl G)', A.cmd.ungroup));
      }
      out.push(multi);
      if (all('arrow') && els.length === 1) out.push(words('Etichetă', 'Scrie pe săgeată', A.cmd.edit));
      if (all('zone')) out.push(words('Redenumește', 'Schimbă numele zonei', A.cmd.edit), words('Selectează conținutul', 'Selectează elementele din zonă', A.cmd.inside));
      if (els.some(e => e.word || e.type === 'sym')) out.push(button('tl', 'Rotește spre stânga cu 15° (,)', () => A.cmd.turn(-Math.PI / 12)), button('tr', 'Rotește spre dreapta cu 15° (.)', () => A.cmd.turn(Math.PI / 12)));
      if (els.some(e => e.word && e.pid)) out.push(words('Tot versetul', 'Selectează toate cuvintele versetului', A.cmd.verse));
      if (all('block')) out.push(button('words', 'Desparte în cuvinte care se mută separat', A.cmd.explode), button('out', 'Mai la stânga (⇧ Tab)', () => A.cmd.indent(-1)), button('in', 'Mai la dreapta (Tab)', () => A.cmd.indent(1)));
      if (all('node') && els.length === 1) out.push(words('+ Ramură', 'Adaugă ramură (Tab)', A.cmd.addChild));
      if (all('node')) out.push(button('branch', 'Selectează toată ramura (⇧ B)', A.cmd.branch));
      if (els.length === 1 && !all('arrow', 'pen', 'sym', 'zone')) out.push(button('comment', 'Adaugă comentariu (⇧ C)', A.cmd.comment));
      out.push(...(A.guest ? [] : [button('lock', 'Blochează', A.cmd.lock)]), button('copy', 'Dublează (⌘/Ctrl D)', A.cmd.duplicate), button('trash', 'Șterge (Delete)', A.cmd.remove));
    }
    return out;
  }
  // The bar of a phone for what is selected or being written. Its buttons do what the keys do elsewhere.
  function quickBar(els) {
    if (!A.phone) return [];
    const n = A.editing && A.board.get(A.editing), done = words('Gata', 'Termină de scris', () => A.closeEditor()); done.classList.add('done');
    if (n) return [...(n.type === 'node' ? [words('+ Ramură', 'Adaugă ramură', A.cmd.addChild), ...(n.parent ? [words('+ Alături', 'Adaugă o ramură alături', A.cmd.addSibling)] : [])] : n.type === 'note' ? [words('+ Card', 'Adaugă un card alături', A.cmd.noteBeside)] : []), done];
    const e = A.one(), out = actions(els), type = styled(els);
    if (e && !e.lock && ['note', 'text', 'shape', 'block', 'node'].includes(e.type)) out.unshift(words('Scrie', 'Scrie în element', A.cmd.edit));
    if (type && (els.length || type !== 'zone')) out.unshift(button('style', 'Stil: ' + (els.length > 1 ? 'elementele alese' : NAMES[type].toLowerCase()), () => showStyle(true)));
    // Deleting is common, so it does not wait at the far end of the row.
    const bin = out.findIndex(b => b.getAttribute('aria-label').startsWith('Șterge')); if (bin > 0) out.splice(Math.min(2, bin), 0, ...out.splice(bin, 1));
    return out;
  }
  function panel() {
    const els = A.chosen(); quick.replaceChildren(...quickBar(els)); quick.dataset.for === els.map(e => e.id).join() || (quick.scrollLeft = 0); quick.dataset.for = els.map(e => e.id).join();
    stylePanel(els); hideTip(); placeTools();
    $('undo').disabled = A.readonly || !A.board.undoStack.length; $('redo').disabled = A.readonly || !A.board.redoStack.length;
    const n = A.editing && A.board.get(A.editing), lone = !n && A.one(), hint = lone && lone.type === 'zone' && !A.phone && !A.multi ? 'Trage de numele zonei ca să o muți cu tot ce e în ea. Dublu clic pe nume îl schimbă.' : A.multi ? 'Atinge elementele pe care le vrei sau trage un chenar peste ele, apoi apasă Grupează.' : lone && lone.type === 'node' && !A.phone ? 'Tab: ramură nouă. Enter: alături. Săgeți: mergi la altă ramură. Spațiu: scrie. ⇧ C: comentariu.' : n ? { node: 'Tab: ramură nouă. Enter: ramură alături. Esc: gata.', block: '⌘/Ctrl Enter împarte blocul la cursor. Tab îl mută spre dreapta.', note: 'Tab: card nou alături. Esc: gata.' }[n.type] : HINTS[A.tool];
    // A phone has no keys to speak of, so sentences about them are left out.
    const said = A.readonly ? '' : !A.phone ? hint : !lone && !n && hint ? (hint.match(/[^.]+\./g) || []).filter(t => !/⇧|Tab|Spațiu|rotița/.test(t)).join('').trim() : '';
    $('hint').hidden = !said; $('hint').textContent = said || '';
  }
  // The button for the names is there only when the board has some.
  function whoButton() {
    const b = $('who-btn'), some = [...A.board.els.values()].some(e => e.who);
    if (!some && A.showWho) A.showWho = false;
    b.setAttribute('aria-pressed', A.showWho); if (b.hidden === some) { b.hidden = !some; placeTools(); }
  }
  $('who-btn').onclick = () => { A.showWho = !A.showWho; whoButton(); A.redraw(); };
  A.onchange = () => { panel(); whoButton(); };
  let lastTool = null;
  A.ontool = t => {
    // Another tool folds the menu, so its styles are in sight at once.
    if (t !== lastTool) { lastTool = t; menuOpen = false; }
    markTools();
    for (const b of palette.querySelectorAll('[data-sym]')) b.setAttribute('aria-pressed', t === 'sym' ? b.dataset.sym === A.options.sym : t === 'word' && b.dataset.sym === 'word');
  };
  A.onzoom = z => { $('zoom-value').textContent = Math.round(z * 100) + '%'; };
  A.ontitle = t => { $('title').value = t; document.title = t + ' · Aletheia Canvas'; };
  A.onstatus = s => {
    // The easel carries the warning, because the menu with the status is usually closed.
    if (s === 'failed' && !easel.classList.contains('bad')) toast('Nu s-a salvat pe acest dispozitiv. Salvează tabla ca fișier.');
    easel.classList.toggle('bad', s === 'failed');
    $('status').textContent = { saving: 'Se salvează…', saved: 'Salvat pe acest dispozitiv', temp: 'Nu se păstrează pe acest dispozitiv', failed: 'Nu s-a salvat. Salvează ca fișier.' }[s]; $('status').className = s === 'failed' ? 'bad' : ''; };
  let toastTimer;
  const toast = (t, ok) => { $('toast').textContent = t; $('toast').className = ok ? 'ok' : ''; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, ok ? 3500 : 7000); };
  A.onerror = toast;

  // ---------- the menu of the easel ----------
  $('undo').onclick = A.cmd.undo; $('redo').onclick = A.cmd.redo;
  $('zoom-in').onclick = () => A.cmd.zoom(1.25); $('zoom-out').onclick = () => A.cmd.zoom(0.8); $('zoom-value').onclick = A.cmd.zoom100; $('zoom-fit').onclick = A.cmd.fitAll; $('zoom-map').onclick = () => showMap(mapBox.hidden);
  try { if (localStorage.getItem('minimap') === '1') showMap(true); } catch {}
  $('title').addEventListener('change', () => A.ontitle(A.rename($('title').value)));
  $('title').addEventListener('keydown', e => { if (e.key === 'Enter') $('title').blur(); });
  $('title').addEventListener('focus', () => A.closeEditor());
  function menu(open) { if (menuOpen !== open) { menuOpen = open; panel(); } }
  for (const [t, fn, wide] of [
    ...(AC.RELAY ? [['Sesiune live', () => A.onlive()]] : []), ['Tablele mele', () => $('boards-btn').click()], ['Deschide fișier', () => $('file-input').click()], ['Descarcă tabla (PNG)', () => exportPng()],
    ['Descarcă selecția (PNG)', () => exportPng(true), true], ['Ajutor și taste', () => A.onhelp()],
  ]) { const b = el('button', { type: 'button', textContent: t, onclick: () => { menu(false); fn(); } }); b.setAttribute('role', 'menuitem'); if (wide) b.id = 'png-sel'; $('menu').append(b); }
  const places = el('div', { className: 'places wide-only' }, el('span', { textContent: 'Unelte' }));
  for (const [edge, [icon, name]] of Object.entries(EDGES)) { const b = button(icon, 'Uneltele: ' + name.toLowerCase(), () => { setDock({ edge, at: edge === 'left' || edge === 'right' ? 0 : 0.5, open: true }); menu(false); }); b.setAttribute('role', 'menuitem'); places.append(b); }
  $('menu').append(places);
  $('menu-btn').onclick = e => { menu(!menuOpen); if (menuOpen) { $('easel-scroll').scrollTop = 0; if (!e.detail) $('menu').firstChild.focus(); } };
  A.onpress = () => menu(false);
  $('menu').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { menu(false); (easelBox.hidden ? easel : $('menu-btn')).focus(); } const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const l = [...$('menu').querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent); l[(l.indexOf(document.activeElement) + d + l.length) % l.length].focus(); } });

  // ---------- files ----------
  // Safari on iPad asks to "download on github.io", which reads as if the file went there. The system sheet
  // offers "Save to Files" instead. Everywhere else, and when the sheet refuses, it is a plain download.
  async function download(blob, name) {
    if (navigator.maxTouchPoints > 1 && /Mac|iPad|iPhone/.test(navigator.platform)) {
      try { const file = new File([blob], name, { type: blob.type }); if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
    }
    plainDownload(blob, name);
  }
  function plainDownload(blob, name) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
  const fileName = t => (t.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Tablă').slice(0, 80);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const TEMP = 'Conducătorul a ales ca din această sesiune să nu rămână copii.';
  async function saveFile(boards, name) {
    if (boards.some(b => b.temp)) return toast(TEMP);
    A.closeEditor();
    try { download(new Blob([await S.toFile(boards)], { type: 'application/json' }), `${fileName(name)} ${today()}.aletheia.json`); } catch { toast('Fișierul nu a putut fi creat. Reîncarcă pagina și încearcă din nou.'); }
  }
  async function exportPng(only) {
    if (A.meta.temp) return toast(TEMP);
    A.closeEditor();
    await A.imagesReady(A.board.els.values());
    const c = R.toCanvas(A.board, { ids: only ? A.withZones(A.sel) : null, image: A.image });
    if (!c) return toast('Tabla este goală.');
    c.toBlob(b => (b ? download(b, `${fileName(A.meta.title)} ${today()}.png`) : toast('Imaginea nu a putut fi creată. Încearcă doar cu o selecție.')), 'image/png');
  }
  function ask(title, text, options) {
    return new Promise(done => {
      const d = $('ask-dlg'); $('ask-h').textContent = title; $('ask-text').textContent = text;
      let answer = null;
      $('ask-buttons').replaceChildren(...options.map(([label, value, main]) => el('button', { type: 'button', textContent: label, className: main ? 'primary' : '', onclick: () => { answer = value; d.close(); } })));
      d.onclose = () => done(answer); d.showModal();
    });
  }
  async function openFile(file) {
    let data;
    try { data = S.fromFile(await file.text()); } catch (e) { return toast(e.message); }
    if (A.onleave && !await A.onleave()) return;
    try {
      A.closeEditor(); await A.flush();
      const have = new Map((await S.boards()).map(b => [b.id, b])), clash = data.boards.filter(b => have.has(b.id));
      let mode = 'copy';
      if (clash.length) {
        const newer = clash.filter(b => have.get(b.id).updated > b.updated).length;
        const what = clash.length === 1 ? `„${clash[0].title}” există deja pe acest dispozitiv.` : `${clash.length} table există deja pe acest dispozitiv.`;
        mode = await ask('Ce facem cu tabla existentă?', `${what} ${newer ? 'Atenție: varianta de aici este mai nouă decât cea din fișier.' : 'Varianta din fișier este la fel de nouă sau mai nouă.'}`, [['Renunță', null], ['Păstrează amândouă', 'copy', newer > 0], ['Înlocuiește cu fișierul', 'replace', !newer]]);
        if (!mode) return;
      }
      // Pictures get new names, so a file can never overwrite a picture that is already here.
      const names = new Map();
      for (const [k, src] of Object.entries(data.images)) { const id = AC.uid(); names.set(k, id); await S.saveImage(id, src); }
      let first = null;
      for (const b of data.boards) {
        for (const e of b.els) if (e.type === 'image') e.img = names.get(e.img) || e.img;
        if (have.has(b.id) && mode === 'copy') { b.id = AC.uid(); b.title = (b.title + ' (din fișier)').slice(0, 200); }
        await S.saveBoard(b);
        if (have.has(b.id)) { if (b.id === A.meta.id) A.forget(); A.announce({ board: b.id, replaced: true }); }
        first = first || b.id;
      }
      await A.openBoard(first); A.cmd.fitAll(); $('boards-dlg').close();
      toast(data.boards.length === 1 ? 'Tabla a fost deschisă.' : `Au fost adăugate ${data.boards.length} table.`, true);
    } catch { toast('Tabla nu a putut fi salvată pe acest dispozitiv. Verifică spațiul liber.'); }
  }
  $('file-input').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openFile(f); };
  $('open-file').onclick = () => $('file-input').click();
  $('save').onclick = A.onsave = () => saveFile([A.record()], A.meta.title);
  A.onopen = () => $('file-input').click(); A.onfile = openFile;
  $('save-all').onclick = async () => { A.closeEditor(); await A.flush(); const b = await S.boards(); b.length ? saveFile(b, 'Toate tablele') : toast('Nu există încă table.'); };
  const pickImage = () => { A.setTool('select'); $('image-input').click(); };
  $('image-input').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; for (const x of f) await A.addImage(x); };

  // ---------- boards ----------
  const ICON = { blank: 'blank', brainstorm: 'note', passage: 'passage', mind: 'node', concept: 'arrow' };
  for (const t of AC.templates) {
    const b = el('button', { type: 'button', className: 'card' }); b.innerHTML = svg(ICON[t.id]); b.append(el('strong', { textContent: t.name }), el('small', { textContent: t.about }));
    b.onclick = async () => { if (!await A.newBoard(t, t.id === 'blank' ? 'Tablă nouă' : t.name)) return; $('boards-dlg').close(); if (t.then === 'passage') passageDialog(); };
    $('templates').append(b);
  }
  const when = t => new Date(t).toLocaleString('ro-RO', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  async function listBoards() {
    const list = (await S.boards()).sort((a, b) => b.updated - a.updated);
    $('boards').replaceChildren(...list.map(rec => {
      const b = new AC.Board(rec.els), open = el('button', { type: 'button', className: 'card' }), c = document.createElement('canvas');
      A.imagesReady(rec.els).then(() => { const t = R.toCanvas(b, { scale: 1, maxSide: 520, image: A.image, flat: true }); if (t) { c.width = t.width; c.height = t.height; c.getContext('2d').drawImage(t, 0, 0); } });
      open.append(c, el('div', {}, el('strong', { textContent: rec.title }), el('small', { textContent: when(rec.updated) })));
      open.onclick = async () => { if (rec.id !== A.meta.id && !await A.openBoard(rec.id)) return; $('boards-dlg').close(); };
      const file = el('button', { type: 'button', textContent: 'Salvează fișier', onclick: () => saveFile([rec], rec.title) });
      const del = el('button', { type: 'button', textContent: 'Șterge', onclick: () => deleteBoard(rec) });
      return el('div', { className: 'tile' + (rec.id === A.meta.id ? ' now' : '') }, open, el('div', { className: 'row' }, file, del));
    }));
    if (!list.length) $('boards').append(el('p', { className: 'note', textContent: 'Încă nu ai nicio tablă.' }));
  }
  async function deleteBoard(rec) {
    if (!await ask('Ștergi tabla?', `„${rec.title}” se șterge de pe acest dispozitiv și nu mai poate fi recuperată decât dintr-un fișier salvat.`, [['Renunță', false], ['Șterge tabla', true, true]])) return;
    if (rec.id === A.meta.id) { if (A.onleave && !await A.onleave()) return; A.forget(); }
    await S.deleteBoard(rec.id); A.announce({ board: rec.id, gone: true });
    if (rec.id === A.meta.id) await openLatest();
    listBoards();
  }
  async function openLatest() { const l = (await S.boards()).sort((a, b) => b.updated - a.updated); if (l.length) await A.openBoard(l[0].id); else await A.newBoard(AC.templates[0], 'Prima tablă'); }
  A.ongone = async () => { await openLatest(); toast('Tabla a fost ștearsă în altă filă.'); };
  $('boards-btn').onclick = async () => { A.closeEditor(); await A.flush(); await listBoards(); $('boards-dlg').showModal(); };

  // ---------- passage, help ----------
  const mode = () => document.querySelector('[name=split]:checked').value;
  function count() { const parts = $('passage-text').value.trim() ? AC.passage.split($('passage-text').value, mode()) : [], w = mode() === 'words', n = w ? parts.reduce((s, p) => s + p.text.split(/\s+/).length, 0) : parts.length; $('passage-count').textContent = n ? (n === 1 ? (w ? 'Va fi un singur cuvânt.' : 'Va fi un singur bloc.') : `Vor fi ${n}${n % 100 > 19 || n % 100 === 0 ? ' de' : ''} ${w ? 'cuvinte care se mută separat' : 'blocuri'}.`) : ''; $('passage-add').disabled = !n; }
  function passageDialog() { A.setTool('select'); $('passage-text').value = ''; $('passage-ref').value = ''; count(); $('passage-dlg').showModal(); }
  $('passage-text').addEventListener('input', count); document.querySelectorAll('[name=split]').forEach(r => r.addEventListener('change', count));
  $('passage-dlg').querySelector('form').addEventListener('submit', () => { const parts = AC.passage.split($('passage-text').value, mode()); if (!parts.length) return; if (mode() === 'words') { showPalette(true); A.addWords($('passage-ref').value.trim(), parts); } else A.addPassage($('passage-ref').value.trim(), parts); });

  const TOPICS = AC.help.topics(TOOLS, !!AC.RELAY); let topic = 'start';
  const entry = ([t, d, k]) => el('div', { className: 'help-item' }, el('dt', {}, t, ...(k ? [el('kbd', { textContent: k })] : [])), el('dd', { textContent: d }));
  function showHelp() {
    const q = $('help-search').value.trim(), found = AC.help.search(TOPICS, q);
    for (const b of $('help-topics').children) b.setAttribute('aria-current', !q && b.dataset.topic === topic);
    $('help').replaceChildren(...(q ? found : TOPICS.filter(t => t.id === topic)).flatMap(t => [el('h3', { textContent: t.name }), el('dl', {}, ...t.items.map(entry))]));
    if (q && !found.length) $('help').append(el('p', { className: 'note', textContent: 'Nu am găsit nimic. Încearcă un singur cuvânt, de exemplu „săgeată” sau „salvează”.' }));
    $('help').scrollTop = 0;
  }
  for (const t of TOPICS) { const b = el('button', { type: 'button', textContent: t.name, onclick: () => { topic = t.id; $('help-search').value = ''; showHelp(); } }); b.dataset.topic = t.id; $('help-topics').append(b); }
  $('help-search').addEventListener('input', showHelp);
  A.onhelp = () => { A.closeEditor(); $('help-search').value = ''; showHelp(); $('help-dlg').showModal(); $('help-topics').querySelector('[aria-current=true]').focus(); };
  $('help-btn').onclick = () => A.onhelp();

  AC.ui = { $, P, svg, el, button, words, toast, ask, openLatest, placeTools };

  // ---------- start ----------
  (async () => {
    // Text is measured for layout, so the font must be there before the first board opens.
    try { await Promise.all(['400 16px Inter', '700 16px Inter', '400 16px Literata', 'italic 400 16px Literata', '400 16px "Playwrite RO"'].map(f => document.fonts.load(f, 'aăâîșț'))); } catch {}
    R.clearCache(); placeTools();
    try {
      let id = null;
      try { id = sessionStorage.getItem('last') || localStorage.getItem('last'); } catch {}
      if (!(id && await A.openBoard(id))) await openLatest();
      navigator.storage?.persist?.().catch(() => {});
    } catch {
      await A.newBoard(AC.templates[0], 'Tablă nouă'); A.onstatus('failed');
      toast('Browserul nu permite salvarea aici (poate e o fereastră privată). Salvează tabla ca fișier înainte să închizi.');
    }
    document.body.dataset.ready = '1'; A.onready && A.onready();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  })();
})(globalThis.AC = globalThis.AC || {});
