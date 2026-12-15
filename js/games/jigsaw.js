/* Jigsaw — pictures painted on the device; drag pieces to their place, they click in when close */
Game.start = function (ui) {
  const { shuffle, el, msg: T, lab } = SEL;
  ui.rules('');
  ui.option('lv', 'Pieces', [['easy', '9 (Easy)'], ['medium', '16 (Medium)'], ['hard', '36 (Hard)']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.option('pic', 'Picture', [['rand', 'Surprise me'], ['0', 'Mountain lake'], ['1', 'Sunset sea'], ['2', 'Flower garden'], ['3', 'Night village'], ['4', 'Hot-air balloons'], ['5', 'Autumn forest']], 'rand');
  ui.css(`.jg{position:relative;margin:0 auto;overflow:hidden;user-select:none;-webkit-user-select:none}
  .jg-board{position:absolute;left:0;top:0;border-radius:6px;background:#00000024;box-shadow:inset 0 0 0 2px #ffffff30}
  .jg-ghost{position:absolute;left:0;top:0;opacity:.13;border-radius:6px;pointer-events:none}
  .jg canvas.pc{position:absolute;left:0;top:0;cursor:grab;filter:drop-shadow(0 2px 3px #0007);touch-action:none}
  .jg canvas.pc.done{filter:none;cursor:default}
  .jg canvas.pc.drag{filter:drop-shadow(0 8px 10px #0009);cursor:grabbing}
  .jg-bar{display:flex;gap:8px;justify-content:center;margin:8px 0;flex-wrap:wrap}`);
  const N = () => ({ easy: 3, medium: 4, hard: 6 }[ui.opt('lv')] || 4);
  const wrap = el('div', { class: 'jg' }), bar = el('div', { class: 'jg-bar' });
  const ghostBtn = el('button', { class: 'btn', text: T('Show picture') }), edgeBtn = el('button', { class: 'btn', text: T('Edge pieces first') });
  bar.append(ghostBtn, edgeBtn); ui.root.append(bar, wrap);
  let pieces = [], S = 300, cell = 100, n = 4, placed = 0, picIdx = 0, top = 10, ghost = null, painted = null, my = 0;

  // ---- pictures ----
  function scene(i, c, W) {
    const x = c, g = (y0, y1, stops) => { const gr = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, col]) => gr.addColorStop(o, col)); return gr; };
    const circle = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx * W, cy * W, r * W, 0, 7); x.fill(); };
    const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], k) => k ? x.lineTo(a * W, b * W) : x.moveTo(a * W, b * W)); x.closePath(); x.fill(); };
    let seed = 7 + i * 101; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    if (i === 0) { // mountain lake
      x.fillStyle = g(0, W * .55, [[0, '#4a90d9'], [1, '#bfe3ff']]); x.fillRect(0, 0, W, W);
      circle(.8, .16, .07, '#fff6c8');
      poly([[0, .55], [.18, .22], [.33, .4], [.5, .14], [.7, .42], [.84, .27], [1, .5], [1, .56], [0, .56]], '#5b6b8a');
      poly([[.43, .23], [.5, .14], [.57, .23], [.53, .25], [.5, .22], [.46, .25]], '#fff'); poly([[.13, .29], [.18, .22], [.23, .29], [.18, .31]], '#fff');
      poly([[0, .56], [1, .52], [1, .62], [0, .64]], '#3f7d3a');
      x.fillStyle = g(W * .6, W, [[0, '#3c78b5'], [1, '#1e4a78']]); x.fillRect(0, W * .62, W, W * .38);
      for (let k = 0; k < 14; k++) { const tx = rnd(), ty = .5 + rnd() * .08; poly([[tx - .03, ty + .07], [tx, ty - .06], [tx + .03, ty + .07]], '#1f5130'); }
      x.globalAlpha = .35; for (let k = 0; k < 30; k++) { x.fillStyle = '#fff'; x.fillRect(rnd() * W, (.66 + rnd() * .33) * W, W * (.04 + rnd() * .08), 2); } x.globalAlpha = 1;
      poly([[.18, .82], [.34, .82], [.31, .86], [.21, .86]], '#8b4a2b'); poly([[.26, .69], [.26, .81], [.34, .81]], '#f4f1e8');
    } else if (i === 1) { // sunset sea
      x.fillStyle = g(0, W * .6, [[0, '#2d1b69'], [.5, '#e0567a'], [1, '#ffb347']]); x.fillRect(0, 0, W, W);
      circle(.5, .58, .16, '#ffd36e'); x.fillStyle = g(W * .6, W, [[0, '#ff8c5a'], [1, '#2a2f6b']]); x.fillRect(0, W * .6, W, W * .4);
      x.globalAlpha = .5; for (let k = 0; k < 40; k++) { x.fillStyle = k % 2 ? '#ffd36e' : '#fff'; const y = .62 + rnd() * .36, w = .05 + rnd() * .2 * (1 - (y - .6)); x.fillRect((.5 - w / 2 + (rnd() - .5) * .2) * W, y * W, w * W, 2); } x.globalAlpha = 1;
      poly([[0, .6], [.22, .5], [.3, .6]], '#1d1440'); poly([[.7, .6], [.85, .47], [1, .55], [1, .6]], '#1d1440');
      for (let k = 0; k < 5; k++) { const bx = .15 + k * .17, by = .14 + rnd() * .12; x.strokeStyle = '#1d1440'; x.lineWidth = W * .006; x.beginPath(); x.moveTo((bx - .03) * W, by * W); x.quadraticCurveTo(bx * W, (by - .02) * W, bx * W, (by + .005) * W); x.quadraticCurveTo(bx * W, (by - .02) * W, (bx + .03) * W, by * W); x.stroke(); }
      poly([[.38, .8], [.62, .8], [.58, .85], [.42, .85]], '#1d1440'); poly([[.5, .64], [.5, .79], [.6, .79]], '#1d1440'); poly([[.49, .67], [.49, .79], [.42, .79]], '#1d1440');
    } else if (i === 2) { // flower garden
      x.fillStyle = g(0, W * .45, [[0, '#7cc6f2'], [1, '#d8f1ff']]); x.fillRect(0, 0, W, W);
      x.fillStyle = g(W * .4, W, [[0, '#7bc96f'], [1, '#2f7a32']]); x.fillRect(0, W * .4, W, W * .6);
      circle(.15, .14, .08, '#fff59d');
      [[.25, .12], [.6, .2], [.85, .1]].forEach(([a, b]) => { circle(a, b, .05, '#fff'); circle(a + .05, b + .01, .04, '#fff'); circle(a - .05, b + .01, .035, '#fff'); });
      const cols = ['#e53965', '#ffb300', '#8e44ad', '#ff7043', '#f06292', '#fff'];
      for (let k = 0; k < 46; k++) { const fx = rnd(), fy = .45 + rnd() * .52, r = .018 + fy * .03, col = cols[k % cols.length];
        x.strokeStyle = '#2e6b2a'; x.lineWidth = Math.max(1, W * .004); x.beginPath(); x.moveTo(fx * W, fy * W); x.lineTo(fx * W, (fy + .06) * W); x.stroke();
        for (let p = 0; p < 5; p++) { const a = p * 1.2566; circle(fx + Math.cos(a) * r, fy + Math.sin(a) * r, r * .75, col); } circle(fx, fy, r * .6, '#ffe082'); }
      poly([[.62, .5], [.9, .5], [.9, .7], [.62, .7]], '#b5651d'); poly([[.6, .5], [.76, .38], [.92, .5]], '#8d3b1f'); poly([[.72, .58], [.8, .58], [.8, .7], [.72, .7]], '#5d3317');
    } else if (i === 3) { // night village
      x.fillStyle = g(0, W, [[0, '#0b1340'], [.7, '#2b3a7a'], [1, '#3b4b8a']]); x.fillRect(0, 0, W, W);
      for (let k = 0; k < 70; k++) circle(rnd(), rnd() * .55, .002 + rnd() * .004, '#fff');
      circle(.78, .18, .08, '#fdf3c0'); circle(.81, .16, .075, '#0e1748');
      poly([[0, .62], [.3, .5], [.6, .6], [1, .48], [1, 1], [0, 1]], '#1a2350');
      for (let k = 0; k < 9; k++) { const hx = .04 + k * .11, hy = .62 + (k % 3) * .1, w = .08, h = .08, col = ['#7a4b8c', '#a0522d', '#4b6584', '#8c7a4b'][k % 4];
        poly([[hx, hy], [hx + w, hy], [hx + w, hy + h], [hx, hy + h]], col); poly([[hx - .01, hy], [hx + w / 2, hy - .05], [hx + w + .01, hy]], '#2c1e3b');
        poly([[hx + .02, hy + .02], [hx + .035, hy + .02], [hx + .035, hy + .04], [hx + .02, hy + .04]], '#ffd54f'); poly([[hx + .05, hy + .02], [hx + .065, hy + .02], [hx + .065, hy + .04], [hx + .05, hy + .04]], '#ffd54f'); }
    } else if (i === 4) { // balloons
      x.fillStyle = g(0, W, [[0, '#5fb3f0'], [1, '#e8f6ff']]); x.fillRect(0, 0, W, W);
      poly([[0, .78], [.25, .68], [.5, .76], [.75, .66], [1, .74], [1, 1], [0, 1]], '#8fc46a'); poly([[0, .88], [.4, .8], [1, .9], [1, 1], [0, 1]], '#5e9e48');
      const B = [[.25, .3, .11, ['#e53935', '#ffeb3b']], [.62, .2, .08, ['#1e88e5', '#fff']], [.8, .45, .1, ['#8e24aa', '#ff9800']], [.45, .55, .06, ['#43a047', '#ffeb3b']], [.12, .62, .05, ['#ff7043', '#fff']]];
      B.forEach(([bx, by, r, cs]) => { for (let s = 0; s < 6; s++) { x.fillStyle = cs[s % 2]; x.beginPath(); x.moveTo(bx * W, (by + r * 1.3) * W); x.ellipse(bx * W, by * W, r * W * (1 - s / 6), r * W * 1.15, 0, 0, 7); x.fill(); }
        x.strokeStyle = '#5d4037'; x.lineWidth = 1; x.beginPath(); x.moveTo((bx - r * .5) * W, (by + r) * W); x.lineTo((bx - r * .2) * W, (by + r * 1.7) * W); x.moveTo((bx + r * .5) * W, (by + r) * W); x.lineTo((bx + r * .2) * W, (by + r * 1.7) * W); x.stroke();
        poly([[bx - r * .25, by + r * 1.7], [bx + r * .25, by + r * 1.7], [bx + r * .2, by + r * 2.1], [bx - r * .2, by + r * 2.1]], '#8d6e63'); });
    } else { // autumn forest
      x.fillStyle = g(0, W * .6, [[0, '#f6c177'], [1, '#fbe3b4']]); x.fillRect(0, 0, W, W);
      x.fillStyle = g(W * .55, W, [[0, '#a0522d'], [1, '#5d2e14']]); x.fillRect(0, W * .58, W, W * .42);
      poly([[.42, 1], [.48, .58], [.52, .58], [.58, 1]], '#d9b38c');
      const cols = ['#d84315', '#f9a825', '#ef6c00', '#c62828', '#8d6e63'];
      for (let k = 0; k < 16; k++) { const tx = k < 8 ? .03 + k * .052 : .6 + (k - 8) * .053, ty = .3 + rnd() * .2, r = .07 + rnd() * .05;
        poly([[tx - .012, .75], [tx - .008, ty], [tx + .008, ty], [tx + .012, .75]], '#4e342e');
        for (let l = 0; l < 5; l++) circle(tx + (rnd() - .5) * r, ty + (rnd() - .5) * r, r * .55, cols[(k + l) % cols.length]); }
      for (let k = 0; k < 60; k++) circle(rnd(), .6 + rnd() * .4, .006, cols[k % 4]);
    }
  }
  // ---- piece outline with tabs ----
  function edgePath(ctx, x0, y0, x1, y1, t, c) { // t: 0 flat, ±1 tab out/in (relative to the left of travel)
    if (!t) { ctx.lineTo(x1, y1); return; }
    const dx = x1 - x0, dy = y1 - y0, nx = -dy * t, ny = dx * t, P = (a, b) => [x0 + dx * a + nx * b, y0 + dy * a + ny * b];
    const pts = [[.35, 0], [.37, .05, .32, .22, .5, .24], [.68, .22, .63, .05, .65, 0]];
    let p = P(.35, 0); ctx.lineTo(...p);
    p = [P(.38, .08), P(.3, .25), P(.5, .25)]; ctx.bezierCurveTo(...p[0], ...p[1], ...p[2]);
    p = [P(.7, .25), P(.62, .08), P(.65, 0)]; ctx.bezierCurveTo(...p[0], ...p[1], ...p[2]);
    ctx.lineTo(x1, y1); void pts; void c;
  }
  function build() {
    my++; n = N(); placed = 0; wrap.innerHTML = '';
    const avail = Math.min(ui.root.clientWidth || 360, 560); S = Math.floor(Math.min(avail - 8, 520)); cell = S / n;
    const sizeT = cell * 1.56 * TS, tcols = Math.max(1, Math.floor((avail + 4) / (sizeT + 4))), trayH = Math.ceil(n * n / tcols) * (sizeT + 4) + 8;
    const H = S + 14 + trayH; trayInfo = { top: S + 14, cols: tcols, step: sizeT + 4, avail };
    wrap.style.width = avail + 'px'; wrap.style.height = H + 'px';
    const ox = Math.floor((avail - S) / 2);
    const board = el('div', { class: 'jg-board', style: `left:${ox}px;width:${S}px;height:${S}px` }); wrap.append(board);
    picIdx = ui.opt('pic') === 'rand' ? SEL.rand(6) : +ui.opt('pic');
    painted = document.createElement('canvas'); painted.width = painted.height = Math.round(S * 2); scene(picIdx, painted.getContext('2d'), painted.width);
    ghost = document.createElement('canvas'); ghost.className = 'jg-ghost'; ghost.width = ghost.height = S; ghost.style.left = ox + 'px'; ghost.style.width = ghost.style.height = S + 'px'; ghost.getContext('2d').drawImage(painted, 0, 0, S, S); ghost.style.display = 'none'; wrap.append(ghost);
    // edges: h[r][c] = tab on the bottom edge of (r,c); v[r][c] = tab on the right edge
    const h = [], v = []; for (let r = 0; r < n; r++) { h.push([]); v.push([]); for (let c = 0; c < n; c++) { h[r].push(r < n - 1 ? (Math.random() < .5 ? 1 : -1) : 0); v[r].push(c < n - 1 ? (Math.random() < .5 ? 1 : -1) : 0); } }
    const pad = cell * .28, size = cell + pad * 2, dpr = 2;
    pieces = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const cv = document.createElement('canvas'); cv.className = 'pc'; cv.style.transformOrigin = '0 0'; cv.width = cv.height = Math.ceil(size * dpr); cv.style.width = cv.style.height = size + 'px';
      const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
      const a = pad, b = pad, e = pad + cell, f = pad + cell;
      const top = r ? -h[r - 1][c] : 0, right = v[r][c], bottom = h[r][c], left = c ? -v[r][c - 1] : 0;
      ctx.beginPath(); ctx.moveTo(a, b);
      edgePath(ctx, a, b, e, b, -top); edgePath(ctx, e, b, e, f, -right); edgePath(ctx, e, f, a, f, -bottom); edgePath(ctx, a, f, a, b, -left); ctx.closePath();
      ctx.save(); ctx.clip(); const k = painted.width / S; ctx.drawImage(painted, (c * cell - pad) * k, (r * cell - pad) * k, size * k, size * k, 0, 0, size, size); ctx.restore();
      ctx.lineWidth = 1; ctx.strokeStyle = '#ffffff70'; ctx.stroke();
      const p = { r, c, el: cv, x: 0, y: 0, s: 1, tx: ox + c * cell - pad, ty: r * cell - pad, done: false, edge: r === 0 || c === 0 || r === n - 1 || c === n - 1 };
      pieces.push(p); wrap.append(cv); drag(p);
    }
    layoutTray(shuffle(pieces.slice()));
    top = 10 + pieces.length; status();
  }
  const TS = .55; let trayInfo = null;
  const pos = p => { p.el.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.s})`; };
  function layoutTray(list) { // loose pieces, small, in a tidy grid under the board
    const T0 = trayInfo, loose = list.filter(p => !p.done), pad = (T0.avail - T0.cols * T0.step + 4) / 2;
    loose.forEach((p, i) => { p.s = TS; p.x = pad + (i % T0.cols) * T0.step; p.y = T0.top + Math.floor(i / T0.cols) * T0.step; pos(p); p.el.style.zIndex = 5 + i; });
  }
  function status() { ui.status(`Pieces placed: ${placed} / ${pieces.length}`); ui.showScore([['Placed', placed + '/' + pieces.length]]); }
  function lock(p) {
    p.x = p.tx; p.y = p.ty; p.s = 1; p.done = true; pos(p); p.el.classList.add('done'); p.el.style.zIndex = 2; placed++; status(); ui.markLive(); if (!ui.live) ui.startClock && ui.startClock();
    if (placed === pieces.length) { const t = ui.elapsed ? ui.elapsed() : 0; ui.stopClock && ui.stopClock(); ghost.style.display = 'none'; ui.record(true, { metric: t, label: 'Best time', lower: true, fmt: 'time' }); ui.win('Puzzle complete! 🧩', `<p>${lab('Time')}: <b>${SEL.fmtTime(t)}</b></p>`); }
  }
  function drag(p) {
    let sx, sy, px, py, id = null;
    p.el.addEventListener('pointerdown', e => {
      if (p.done) return; e.preventDefault(); id = e.pointerId; p.el.setPointerCapture(id); if (p.s !== 1) { const r = p.el.getBoundingClientRect(), u = (e.clientX - r.left) / p.s, v = (e.clientY - r.top) / p.s; p.x += u * p.s - u; p.y += v * p.s - v; p.s = 1; pos(p); } sx = e.clientX; sy = e.clientY; px = p.x; py = p.y; p.el.style.zIndex = ++top; p.el.classList.add('drag'); if (!ui.live) { ui.markLive(); ui.startClock && ui.startClock(); }
    });
    p.el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; p.x = px + e.clientX - sx; p.y = py + e.clientY - sy; pos(p); });
    const up = e => { if (e.pointerId !== id) return; id = null; p.el.classList.remove('drag'); if (Math.hypot(p.x - p.tx, p.y - p.ty) < cell * .3) lock(p); else { const W = parseFloat(wrap.style.width), H = parseFloat(wrap.style.height), sz = parseFloat(p.el.style.width); p.x = Math.max(-sz * .3, Math.min(W - sz * .7, p.x)); p.y = Math.max(-sz * .3, Math.min(H - sz * .7, p.y)); if (p.y + sz / 2 > trayInfo.top) { p.x += sz * (1 - TS) / 2; p.y += sz * (1 - TS) / 2; p.s = TS; } pos(p); } };
    p.el.addEventListener('pointerup', up); p.el.addEventListener('pointercancel', up);
  }
  ghostBtn.onclick = () => { if (!ghost) return; const on = ghost.style.display === 'none'; ghost.style.display = on ? '' : 'none'; ghostBtn.classList.toggle('primary', on); };
  edgeBtn.onclick = () => { // tidy the tray with the straight-edged pieces first
    const loose = pieces.filter(p => !p.done); layoutTray(loose.filter(p => p.edge).concat(loose.filter(p => !p.edge))); ui.toast(T('Edge pieces are on top'), 1200);
  };
  function newGame() { ui.resetClock && ui.resetClock(); ui.live = false; build(); ui.status(T('Drag each piece to its place on the board.')); }
  let lastW = 0; new ResizeObserver(() => { const w = ui.root.clientWidth; if (Math.abs(w - lastW) > 40 && placed === 0) { lastW = w; build(); } else lastW = lastW || w; }).observe(ui.root);
  window.__jg = { get pieces() { return pieces; }, get placed() { return placed; }, lock: i => lock(pieces[i]), solve: () => pieces.filter(p => !p.done).forEach(lock), get cell() { return cell; } };
  ui.onNew(newGame); newGame();
};
