/* Shisen-Sho */
Game.start = function (ui) {
  const { el, shuffle, fmtTime, rand } = SEL;
  ui.rules(`<p><b>Goal:</b> remove every tile.</p>
  <ul><li>Tap two tiles with the <b>same face</b> that can be joined by a line with <b>at most two turns</b> (three straight segments). The line may run along the outside of the board but may not cross other tiles.</li>
  <li><b>Hint</b> shows a pair; <b>Shuffle</b> rearranges what is left (3 free shuffles are allowed).</li></ul>`);
  ui.option('size', 'Board', [['s', 'Small 10 × 6 (easy)'], ['m', 'Medium 12 × 7'], ['l', 'Large 14 × 8 (hard)']], 'm');
  ui.css(MJ.CSS + `.shb{position:relative;margin:8px auto;user-select:none;-webkit-user-select:none}
  .shb .mjt{box-shadow:1px 2px 0 #8d7a49,2px 3px 5px rgba(0,0,0,.3)}
  .shb svg{position:absolute;inset:0;pointer-events:none;z-index:1000;overflow:visible}
  .shbar{display:flex;gap:10px;justify-content:center;margin:12px 0;flex-wrap:wrap}`);
  const SZ = { s: [10, 6], m: [12, 7], l: [14, 8] };
  const bd = el('div', { class: 'shb' }); ui.root.append(bd);
  const bar = el('div', { class: 'shbar' }); ui.root.append(bar);
  bar.append(el('button', { class: 'btn', text: '💡 Hint', onclick: () => hint() }), el('button', { class: 'btn', id: 'shufBtn', text: '🔀 Shuffle', onclick: () => shuffleLeft(true) }));
  let C, R, grid, cells, sel, left, tw, th, shuffles, hintsUsed = 0, hist = [];
  const FACE_KEYS = MJ.FACES.map(f => f.k);
  const at = (c, r) => (c < 0 || r < 0 || c >= C || r >= R ? null : grid[r][c]);
  // empty test on padded grid (outside is empty)
  const empty = (c, r) => c < -1 || r < -1 || c > C || r > R ? false : (c < 0 || r < 0 || c >= C || r >= R ? true : !grid[r][c]);
  function pathBetween(a, b) {
    // BFS with turn count over padded grid; returns list of points or null
    const key = (c, r, d) => (c + 1) + ',' + (r + 1) + ',' + d; const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const best = new Map(); const q = [];
    for (let d = 0; d < 4; d++) { q.push({ c: a.c, r: a.r, d, t: 0, prev: null }); best.set(key(a.c, a.r, d), 0); }
    while (q.length) {
      const s = q.shift();
      for (let nd = 0; nd < 4; nd++) {
        const t = s.t + (nd === s.d ? 0 : 1); if (t > 2) continue;
        const nc = s.c + dirs[nd][0], nr = s.r + dirs[nd][1];
        if (nc === b.c && nr === b.r) { const pts = [[nc, nr]]; let x = s; while (x) { pts.unshift([x.c, x.r]); x = x.prev; } return pts; }
        if (!empty(nc, nr)) continue;
        const k = key(nc, nr, nd); if (best.has(k) && best.get(k) <= t) continue; best.set(k, t);
        q.push({ c: nc, r: nr, d: nd, t, prev: s });
      }
    }
    return null;
  }
  const connect = (a, b) => (a !== b && a.k === b.k ? pathBetween(a, b) : null);
  function allPairs(first) { const live = cells.filter(t => !t.gone), out = []; for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { const p = connect(live[i], live[j]); if (p) { out.push([live[i], live[j], p]); if (first) return out; } } return out; }
  function deal() {
    const total = C * R, types = total / 4; const keys = shuffle(FACE_KEYS.slice()).slice(0, Math.min(types, FACE_KEYS.length)); while (keys.length < types) keys.push(FACE_KEYS[rand(FACE_KEYS.length)]);
    return shuffle(keys.flatMap(k => [k, k, k, k]));
  }
  function build() {
    grid = Array.from({ length: R }, () => Array(C).fill(null)); cells = [];
    let tries = 0, faces;
    do { faces = deal(); let i = 0; cells = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const t = { c, r, k: faces[i++], gone: false }; grid[r][c] = t; cells.push(t); } tries++; } while (!allPairs(true).length && tries < 50);
  }
  function layout() {
    const W = Math.min(ui.root.clientWidth || 700, 1000); tw = Math.max(22, Math.min(Math.floor((W - 16) / (C + 0.3)), Math.floor((window.innerHeight - 270) / ((R + 0.3) * 1.3)), 74)); th = Math.round(tw * 1.3);
    bd.style.width = (C * tw + 8) + 'px'; bd.style.height = (R * th + 8) + 'px'; bd.style.setProperty('--tw', tw + 'px');
    cells.forEach(t => { t.el.style.width = tw - 3 + 'px'; t.el.style.height = th - 3 + 'px'; t.el.style.left = (t.c * tw + 4) + 'px'; t.el.style.top = (t.r * th + 4) + 'px'; });
  }
  function paint() { cells.forEach(t => { t.el.classList.toggle('gone', t.gone); t.el.classList.toggle('sel', t === sel); }); ui.showScore([['Tiles', left], ['Shuffles', shuffles]]); }
  function newGame() {
    ui.live = false; ui.resetClock(); [C, R] = SZ[ui.opt('size')] || SZ.m; build(); bd.innerHTML = ''; sel = null; left = C * R; shuffles = 3; hintsUsed = 0; hist = [];
    cells.forEach(t => { t.el = el('div', { class: 'mjt', role: 'button', html: MJ.tileHTML(t.k, 0), onclick: () => tap(t) }); t.el.dataset.k = t.k; bd.append(t.el); });
    layout(); paint(); ui.status('Join two equal tiles with a line of at most two turns.'); ui.undoEnabled(false);
  }
  function drawLine(p) {
    const old = bd.querySelector('svg'); if (old) old.remove();
    const ns = 'http://www.w3.org/2000/svg'; const svg = document.createElementNS(ns, 'svg'); const pl = document.createElementNS(ns, 'polyline');
    pl.setAttribute('points', p.map(([c, r]) => (c * tw + 4 + tw / 2) + ',' + (r * th + 4 + th / 2)).join(' ')); pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', '#ff6f00'); pl.setAttribute('stroke-width', '5'); pl.setAttribute('stroke-linecap', 'round'); pl.setAttribute('stroke-linejoin', 'round');
    svg.append(pl); bd.append(svg); setTimeout(() => svg.remove(), 450);
  }
  function tap(t) {
    if (t.gone || left === 0) return; ui.markLive(); ui.startClock(); bd.querySelectorAll('.hint').forEach(e => e.classList.remove('hint'));
    if (sel === t) { sel = null; paint(); return; }
    if (!sel) { sel = t; paint(); return; }
    const p = connect(sel, t);
    if (p) { drawLine(p); removePair(sel, t); } else { ui.toast(sel.k === t.k ? 'Those can’t be joined' : 'Different faces', 900); sel = t; paint(); }
  }
  function removePair(a, b) {
    a.gone = b.gone = true; grid[a.r][a.c] = null; grid[b.r][b.c] = null; left -= 2; sel = null; hist.push([a, b]); paint(); ui.undoEnabled(true);
    if (left === 0) return finish();
    if (!allPairs(true).length) { if (shuffles > 0) { ui.toast('No moves — shuffling', 1600); shuffleLeft(false); } else { ui.status('No moves left. Undo or start a new game.'); ui.toast('No more moves', 2000); } } else ui.status(left + ' tiles left.');
  }
  function undo() { const p = hist.pop(); if (!p) return; p.forEach(t => { t.gone = false; grid[t.r][t.c] = t; }); left += 2; sel = null; paint(); ui.undoEnabled(hist.length > 0); }
  function hint() { const p = allPairs(true); if (!p.length) { ui.toast('No pairs left', 1200); return; } hintsUsed++; p[0][0].el.classList.add('hint'); p[0][1].el.classList.add('hint'); }
  function shuffleLeft(manual) {
    if (manual && shuffles <= 0) { ui.toast('No shuffles left', 1200); return; } if (left <= 2) return;
    const live = cells.filter(t => !t.gone); const ks = live.map(t => t.k);
    for (let tries = 0; tries < 200; tries++) { shuffle(ks); live.forEach((t, i) => { t.k = ks[i]; }); if (allPairs(true).length) break; }
    live.forEach(t => { t.el.innerHTML = MJ.tileHTML(t.k, 0); t.el.dataset.k = t.k; }); shuffles--; hist = []; sel = null; paint(); ui.undoEnabled(false);
  }
  function finish() { ui.stopClock(); const t = Math.round(ui.elapsed()); ui.record(true, { metric: t, lower: true, label: 'Best time', fmt: 'time' }); ui.win('Board cleared! 🎴', `<p>Time <b>${fmtTime(t)}</b>${hintsUsed ? ' · hints: ' + hintsUsed : ''}.</p>`); }
  new ResizeObserver(() => { if (cells) layout(); }).observe(ui.root);
  ui.setUndo(undo); ui.onNew(newGame);
  window.__T = { get cells() { return cells; }, allPairs, connect, pathBetween, removePair, get left() { return left; }, setGrid(g2) { /* test helper */ } , tap,
    makeTest(rows, C2, R2) { C = C2; R = R2; grid = Array.from({ length: R }, () => Array(C).fill(null)); cells = []; rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') { const t = { c, r, k: ch, gone: false }; grid[r][c] = t; cells.push(t); } })); } };
  newGame();
};
