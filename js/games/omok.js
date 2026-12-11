/* Gomoku / Omok */
Game.start = function (ui) {
  const { el, rand, sleep } = SEL;
  ui.rules(`<p><b>Goal:</b> be the first to line up <b>five or more</b> stones in a row — across, down or diagonally.</p>
  <ul><li>Black plays first. Tap an intersection to place a stone.</li>
  <li>Watch the computer: it blocks open threes and fours, so create two threats at once ("double three" or "four-three") to win.</li>
  <li>Undo takes back your last move and the computer's reply.</li></ul>`);
  ui.option('size', 'Board', [['15', '15 × 15'], ['19', '19 × 19']], '15');
  ui.option('side', 'You play', [['1', 'Black (first)'], ['2', 'White (second)']], '1');
  const lvlSel = ui.option('lvl', 'Computer', [['1', 'Easy'], ['2', 'Normal'], ['3', 'Strong'], ['2p', 'Two players'], ['online', SEL.tr('online')]], '2', { ladder: ['1', '2', '3'] });
  ui.css(`.go-wrap{margin:8px auto;width:min(100%,640px)}
  .go-wrap svg{width:100%;height:auto;display:block;border-radius:10px;box-shadow:var(--shadow);touch-action:manipulation}`);
  const NS = 'http://www.w3.org/2000/svg';
  const wrap = el('div', { class: 'go-wrap' }); ui.root.append(wrap);
  let n, b, turn, over, last, hist, me, vs, g = 0, svg, stones, hover, busy = false;
  const OL = SEL.online(ui, 'omok', { optKey: 'lvl', sel: lvlSel, onStart: () => newGame(true), onNew: () => newGame(true),
    onMsg: d => { if (d && d.k === 'move' && !over && OL.active && turn !== OL.role && Number.isInteger(d.r) && Number.isInteger(d.c) && inb(d.r, d.c) && !b[d.r][d.c]) place(d.r, d.c, turn); }, onGone: () => { busy = true; ui.status(SEL.tr('opponentLeft')); } });
  const mk = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const inb = (r, c) => r >= 0 && c >= 0 && r < n && c < n;
  function winLine(bb, r, c) { const p = bb[r][c]; if (!p) return null; for (const [dr, dc] of DIRS) { const cells = [[r, c]]; for (const s of [1, -1]) { let k = 1; while (inb(r + dr * s * k, c + dc * s * k) && bb[r + dr * s * k][c + dc * s * k] === p) { cells.push([r + dr * s * k, c + dc * s * k]); k++; } } if (cells.length >= 5) return cells; } return null; }
  // pattern score for player p putting a stone at (r,c)
  function lineScore(bb, r, c, p) {
    let total = 0, fours = 0, threes = 0;
    for (const [dr, dc] of DIRS) {
      const cell = k => { const rr = r + dr * k, cc = c + dc * k; return inb(rr, cc) ? (k === 0 ? p : bb[rr][cc]) : -1; };
      let best = 0, f = 0, t = 0;
      for (let st = -4; st <= 0; st++) { // windows of 5
        let x = 0, o = 0, e = 0; for (let k = st; k < st + 5; k++) { const v = cell(k); if (v === p) x++; else if (v === 0) e++; else o++; }
        if (o) continue;
        if (x === 5) best = Math.max(best, 100000);
        else if (x === 4) { f = 1; best = Math.max(best, 1200); }
        else if (x === 3) { best = Math.max(best, 90); }
        else if (x === 2) best = Math.max(best, 12);
      }
      // open four / open three detection with 6-windows
      for (let st = -5; st <= 0; st++) { let s = ''; for (let k = st; k < st + 6; k++) { const v = cell(k); s += v === p ? 'X' : v === 0 ? '.' : 'O'; } if (s === '.XXXX.') { best = Math.max(best, 20000); f = 2; } else if (s === '.XXX..' || s === '..XXX.' || s === '.XX.X.' || s === '.X.XX.') { best = Math.max(best, 700); t = 1; } }
      total += best; fours += f ? 1 : 0; threes += t;
    }
    if (fours >= 2) total += 6000; else if (fours >= 1 && threes >= 1) total += 5000; else if (threes >= 2) total += 3000;
    return total;
  }
  function aiPick(bb, p, level) {
    const q = 3 - p; let cands = [], any = false;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (bb[r][c]) any = true;
    if (!any) return [(n / 2) | 0, (n / 2) | 0];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (bb[r][c]) continue; let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++) for (let dc = -2; dc <= 2; dc++) if (inb(r + dr, c + dc) && bb[r + dr][c + dc]) { near = true; break; }
      if (!near) continue;
      const atk = lineScore(bb, r, c, p), def = lineScore(bb, r, c, q);
      const dw = level === 1 ? 0.55 : level === 2 ? 0.95 : 1.1;
      let sc = atk * (level === 3 ? 1.05 : 1) + def * dw + (7 - Math.max(Math.abs(r - n / 2 + .5), Math.abs(c - n / 2 + .5)) * 0.2);
      if (level === 1) sc *= 0.7 + Math.random() * 0.6; else if (level === 2) sc *= 0.92 + Math.random() * 0.16; else sc *= 0.98 + Math.random() * 0.04;
      cands.push([sc, r, c]);
    }
    cands.sort((a, c) => c[0] - a[0]); const top = cands[0]; return [top[1], top[2]];
  }
  function draw() {
    wrap.innerHTML = ''; const pad = 20, cell = 30; const W = pad * 2 + cell * (n - 1);
    svg = mk('svg', { viewBox: `0 0 ${W} ${W}`, role: 'img', 'aria-label': 'Gomoku board' });
    svg.append(mk('rect', { x: 0, y: 0, width: W, height: W, fill: '#e2b25c' }));
    for (let i = 0; i < n; i++) { const p = pad + i * cell; svg.append(mk('line', { x1: pad, y1: p, x2: W - pad, y2: p, stroke: '#5a4318', 'stroke-width': 1 }), mk('line', { x1: p, y1: pad, x2: p, y2: W - pad, stroke: '#5a4318', 'stroke-width': 1 })); }
    const hs = n === 15 ? [3, 7, 11] : [3, 9, 15]; hs.forEach(a => hs.forEach(c => svg.append(mk('circle', { cx: pad + a * cell, cy: pad + c * cell, r: 3.5, fill: '#5a4318' }))));
    stones = mk('g', {}); svg.append(stones); hover = mk('circle', { r: 12, fill: 'rgba(0,0,0,.25)', display: 'none' }); svg.append(hover);
    const at = ev => { const rc = svg.getBoundingClientRect(); const x = (ev.clientX - rc.left) / rc.width * W, y = (ev.clientY - rc.top) / rc.height * W; const c = Math.round((x - pad) / cell), r = Math.round((y - pad) / cell); return inb(r, c) ? [r, c] : null; };
    svg.addEventListener('pointermove', ev => { const p = at(ev); if (p && !b[p[0]][p[1]] && !over && ev.pointerType === 'mouse') { hover.setAttribute('cx', pad + p[1] * cell); hover.setAttribute('cy', pad + p[0] * cell); hover.setAttribute('display', ''); } else hover.setAttribute('display', 'none'); });
    svg.addEventListener('pointerleave', () => hover.setAttribute('display', 'none'));
    svg.addEventListener('click', ev => { const p = at(ev); if (p) human(p[0], p[1]); });
    wrap.append(svg); wrap._g = { pad, cell };
  }
  function render(win) {
    const { pad, cell } = wrap._g; stones.innerHTML = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (b[r][c]) {
      const x = pad + c * cell, y = pad + r * cell, black = b[r][c] === 1;
      stones.append(mk('circle', { cx: x, cy: y, r: 13.2, fill: black ? '#151515' : '#f7f7f2', stroke: black ? '#000' : '#8a8a80', 'stroke-width': 1, 'data-s': r + ',' + c }));
      if (last && last[0] === r && last[1] === c) stones.append(mk('circle', { cx: x, cy: y, r: 4, fill: black ? '#fff' : '#d32f2f' }));
    }
    if (win) win.forEach(([r, c]) => stones.append(mk('circle', { cx: pad + c * cell, cy: pad + r * cell, r: 16, fill: 'none', stroke: '#e53935', 'stroke-width': 3 })));
    ui.undoEnabled(hist.length > 0 && !busy);
  }
  function newGame(fromNet) {
    vs = ui.opt('lvl') || '2'; if (vs === 'online') { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    g++; n = +ui.opt('size') || 15; me = vs === 'online' ? (OL.active ? OL.role : 1) : (+ui.opt('side') || 1); b = Array.from({ length: n }, () => Array(n).fill(0)); turn = 1; over = false; last = null; hist = []; busy = false; ui.live = false;
    draw(); render(); ui.resetClock();
    if (vs === 'online') { busy = !OL.active; ui.status(OL.active ? (me === 1 ? 'Your move — you are Black.' : SEL.tr('oppTurn')) : ''); ui.showScore([['Moves', 0]]); return; }
    ui.status(vs === '2p' ? 'Black to move.' : me === 1 ? 'Your move — you are Black.' : 'You are White — the computer starts.'); ui.showScore([['Moves', 0]]);
    if (vs !== '2p' && me === 2) aiTurn();
  }
  function place(r, c, p) { b[r][c] = p; last = [r, c]; hist.push([r, c, p]); ui.showScore([['Moves', hist.length]]); const w = winLine(b, r, c); if (w) return end(p, w); if (hist.length === n * n) return end(0, null); turn = 3 - p; render(); if (vs === 'online' && p !== me) ui.status('Your move.'); return false; }
  function end(p, w) {
    over = true; render(w);
    if (!p) { ui.record(false); ui.status('A draw — the board is full.'); ui.lose('Draw', '<p>The board is full.</p>'); return true; }
    if (vs === '2p') { ui.record(true); ui.status((p === 1 ? 'Black' : 'White') + ' wins!'); ui.win((p === 1 ? 'Black' : 'White') + ' wins! ⚪', '<p>Five in a row.</p>'); return true; }
    if (vs === 'online') { if (p === me) { ui.record(true, { metric: hist.length, lower: true, label: 'Fewest moves to win' }); ui.status('You win! 🎉'); ui.win('Five in a row! 🎉', '<p>You beat your friend.</p>'); } else { ui.record(false); ui.status('Your opponent wins.'); ui.lose('Your opponent wins', '<p>Rematch?</p>'); } return true; }
    if (p === me) { ui.record(true, { metric: hist.length, lower: true, label: 'Fewest moves to win' }); ui.status('You win! 🎉'); ui.win('Five in a row! 🎉', `<p>You won in <b>${Math.ceil(hist.length / 2)}</b> of your moves.</p>`); }
    else { ui.record(false); ui.status('The computer wins.'); ui.lose('The computer wins', '<p>It lined up five. Try blocking open threes earlier!</p>'); }
    return true;
  }
  function human(r, c) {
    if (over || busy || b[r][c]) return;
    if (vs === 'online' && !OL.active) return;
    if (vs !== '2p' && turn !== me) return;
    ui.markLive(); ui.startClock(); const mover = turn; if (vs === 'online') OL.send({ k: 'move', r, c }); if (place(r, c, turn)) return;
    if (vs === 'online') ui.status(SEL.tr('oppTurn')); else if (vs === '2p') ui.status((turn === 1 ? 'Black' : 'White') + ' to move.'); else aiTurn();
  }
  async function aiTurn() {
    const my = g; busy = true; ui.status('Computer is thinking…'); ui.undoEnabled(false); await sleep(380); if (my !== g) return;
    const lvl = +vs; const p = 3 - me; const [r, c] = aiPick(b, p, lvl); busy = false; if (place(r, c, p)) return; ui.status('Your move.');
  }
  function undo() {
    if (vs === 'online' || busy || over || !hist.length) return; const k = vs === '2p' ? 1 : 2; for (let i = 0; i < k && hist.length; i++) { const [r, c] = hist.pop(); b[r][c] = 0; }
    if (vs !== '2p' && me === 2 && !hist.length) { aiTurn(); return; }
    turn = hist.length ? 3 - hist.at(-1)[2] : 1; last = hist.length ? [hist.at(-1)[0], hist.at(-1)[1]] : null; render(); ui.showScore([['Moves', hist.length]]); ui.status('Move undone.');
  }
  ui.setUndo(undo); ui.onNew(newGame);
  window.__T = { get b() { return b; }, get n() { return n; }, aiPick, winLine, lineScore, set(rows) { n = rows.length; b = rows.map(r => [...r].map(ch => (ch === 'X' ? 1 : ch === 'O' ? 2 : 0))); }, get over() { return over; }, human, get turn() { return turn; }, get busy() { return busy; } };
  newGame();
};
