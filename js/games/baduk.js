/* Go (Baduk / Igo) */
Game.start = function (ui) {
  const { el, rand, sleep, shuffle } = SEL;
  ui.rules(`<p><b>Goal:</b> surround more of the board than your opponent.</p>
  <ul><li>Black plays first; stones go on the intersections. A group with no empty neighbouring points (<b>liberties</b>) is captured.</li>
  <li>You may not play a move that leaves your own group without liberties (unless it captures), and you may not repeat an earlier board position (<b>ko</b>).</li>
  <li>Press <b>Pass</b> when you have nothing useful left. The game ends when both players pass. <b>Before passing, capture any dead stones</b> — the computer counts every stone left on the board.</li>
  <li>Scoring is <b>area scoring</b>: your stones plus the empty points only you surround. White gets <b>6.5 komi</b>.</li>
  <li>The computer is a beginner-level opponent — great for learning. It avoids filling its own eyes and passes when it sees no good move.</li></ul>`);
  ui.option('size', 'Board', [['9', '9 × 9'], ['13', '13 × 13']], '9');
  ui.option('side', 'You play', [['1', 'Black (first)'], ['2', 'White']], '1');
  const lvlSel = ui.option('lvl', 'Opponent', [['1', 'Computer — easy'], ['2', 'Computer — normal'], ['3', 'Computer — strong'], ['online', SEL.tr('online')]], '2', { ladder: ['1', '2', '3'] });
  ui.css(`.go-wrap{margin:8px auto;width:min(100%,620px)}
  .go-wrap svg{width:100%;height:auto;display:block;border-radius:10px;box-shadow:var(--shadow);touch-action:manipulation}
  .gobar{display:flex;gap:10px;justify-content:center;margin:12px 0;flex-wrap:wrap}`);
  const NS = 'http://www.w3.org/2000/svg', KOMI = 6.5;
  const wrap = el('div', { class: 'go-wrap' }); ui.root.append(wrap);
  const bar = el('div', { class: 'gobar' }); ui.root.append(bar);
  const passBtn = el('button', { class: 'btn', id: 'passBtn', text: 'Pass', onclick: () => humanPass() });
  const resBtn = el('button', { class: 'btn', text: 'Resign', onclick: () => resign() });
  bar.append(passBtn, resBtn);
  const mk = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  let n, b, turn, over, hist, seen, caps, me, passes, last, svg, stones, terr, g = 0, busy = false, moveNo = 0, terrMap = null;
  const isOn = () => ui.opt('lvl') === 'online';
  const OL = SEL.online(ui, 'baduk', { optKey: 'lvl', sel: lvlSel, onStart: () => newGame(true), onNew: () => newGame(true),
    onMsg: d => { if (!d || over || !OL.active || turn === me) return; if (d.k === 'move' && Number.isInteger(d.i) && d.i >= 0 && d.i < b.length) { if (commit(d.i, 3 - me)) { render(); ui.status('Your move.'); } } else if (d.k === 'pass') { snapshot(); passes++; moveNo++; last = null; turn = me; render(); if (passes >= 2) return finish(); ui.status('Your opponent passed. Your move — pass too if you are done.'); } else if (d.k === 'resign') { over = true; ui.stopClock(); ui.record(true); render(); ui.status('Your opponent resigned.'); ui.win('Your opponent resigned', '<p>Well played!</p>'); } },
    onGone: () => { busy = true; render(); ui.status(SEL.tr('opponentLeft')); } });
  const idx = (r, c) => r * n + c;
  const nbrs = i => { const r = (i / n) | 0, c = i % n, o = []; if (r > 0) o.push(i - n); if (r < n - 1) o.push(i + n); if (c > 0) o.push(i - 1); if (c < n - 1) o.push(i + 1); return o; };
  function group(bb, i) { const col = bb[i], seenG = new Set([i]), libs = new Set(), st = [i]; while (st.length) { const x = st.pop(); for (const y of nbrs(x)) { if (bb[y] === 0) libs.add(y); else if (bb[y] === col && !seenG.has(y)) { seenG.add(y); st.push(y); } } } return { stones: [...seenG], libs }; }
  const key = bb => bb.join('');
  // returns {board, captured} or null if illegal. history = set of earlier board keys (superko)
  function tryMove(bb, i, col, hs) {
    if (bb[i] !== 0) return null; const nb = bb.slice(); nb[i] = col; let captured = 0;
    for (const y of nbrs(i)) if (nb[y] === 3 - col) { const gr = group(nb, y); if (gr.libs.size === 0) { gr.stones.forEach(s => { nb[s] = 0; }); captured += gr.stones.length; } }
    if (group(nb, i).libs.size === 0) return null;
    if (hs && hs.has(key(nb))) return null;
    return { board: nb, captured };
  }
  function area(bb) {
    let bs = 0, ws = 0, bt = 0, wt = 0; const own = new Array(bb.length).fill(0); const vis = new Set();
    for (let i = 0; i < bb.length; i++) { if (bb[i] === 1) bs++; else if (bb[i] === 2) ws++; else if (!vis.has(i)) { const reg = [i], st = [i]; vis.add(i); let tb = false, tw = false; while (st.length) { const x = st.pop(); for (const y of nbrs(x)) { if (bb[y] === 1) tb = true; else if (bb[y] === 2) tw = true; else if (!vis.has(y)) { vis.add(y); st.push(y); reg.push(y); } } } if (tb && !tw) { bt += reg.length; reg.forEach(x => { own[x] = 1; }); } else if (tw && !tb) { wt += reg.length; reg.forEach(x => { own[x] = 2; }); } } }
    return { black: bs + bt, white: ws + wt + KOMI, bs, ws, bt, wt, own };
  }
  const isOwnEye = (bb, i, col) => nbrs(i).every(y => bb[y] === col) && (() => { // not a false eye: count enemy/off-board diagonals
    const r = (i / n) | 0, c = i % n; let bad = 0, tot = 0; for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const rr = r + dr, cc = c + dc; if (rr < 0 || cc < 0 || rr >= n || cc >= n) { bad += 0; continue; } tot++; if (bb[idx(rr, cc)] === 3 - col) bad++; }
    const edge = r === 0 || c === 0 || r === n - 1 || c === n - 1; return edge ? bad === 0 : bad <= 1; })();
  function aiMove(bb, col, hs) {
    const lv = ui.opt('lvl') || '2'; const noise = lv === '1' ? 45 : lv === '3' ? 2 : 7; const opp = 3 - col; let best = null, bestS = -1e9; const empties = []; for (let i = 0; i < bb.length; i++) if (!bb[i]) empties.push(i);
    for (const i of empties) {
      const mv = tryMove(bb, i, col, hs); if (!mv) continue;
      if (mv.captured === 0 && isOwnEye(bb, i, col)) continue;
      const r = (i / n) | 0, c = i % n; const edge = Math.min(r, c, n - 1 - r, n - 1 - c);
      let s = mv.captured * 40; const gi = group(mv.board, i);
      s += Math.min(gi.libs.size, 5) * 4; if (gi.libs.size === 1 && mv.captured === 0) s -= 70;
      // save own groups in atari / attack enemy groups
      const seenG = new Set();
      for (const y of nbrs(i)) { if (bb[y] && !seenG.has(y)) { const gy = group(bb, y); gy.stones.forEach(x => seenG.add(x));
        if (bb[y] === col && gy.libs.size === 1) s += Math.min(gi.libs.size, 4) >= 2 ? 45 : -10;
        if (bb[y] === opp) { const after = group(mv.board, y); if (mv.board[y] === opp) { if (after.libs.size === 1) s += 28; else if (after.libs.size === 2) s += 8; } } } }
      // shape / position
      const nearOwn = nbrs(i).filter(y => bb[y] === col).length, nearOpp = nbrs(i).filter(y => bb[y] === opp).length;
      s += (edge === 0 ? -14 : edge === 1 ? -2 : edge === 2 ? 6 : 4) + nearOpp * 3 + (nearOwn >= 3 ? -8 : 0);
      let adj = 0; for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && rr < n && cc < n && bb[idx(rr, cc)]) adj++; } s += adj * 1.5;
      // territory preference: reduce enemy area / extend own
      s += Math.random() * noise;
      if (s > bestS) { bestS = s; best = i; }
    }
    return best == null ? null : { i: best, score: bestS };
  }
  function draw() {
    wrap.innerHTML = ''; const pad = 22, cell = n === 9 ? 52 : 36; const W = pad * 2 + cell * (n - 1);
    svg = mk('svg', { viewBox: `0 0 ${W} ${W}`, role: 'img', 'aria-label': 'Go board' }); svg.append(mk('rect', { x: 0, y: 0, width: W, height: W, fill: '#e2b25c' }));
    for (let i = 0; i < n; i++) { const p = pad + i * cell; svg.append(mk('line', { x1: pad, y1: p, x2: W - pad, y2: p, stroke: '#5a4318', 'stroke-width': 1.2 }), mk('line', { x1: p, y1: pad, x2: p, y2: W - pad, stroke: '#5a4318', 'stroke-width': 1.2 })); }
    const hs = n === 9 ? [2, 4, 6] : [3, 6, 9]; hs.forEach(a => hs.forEach(c => svg.append(mk('circle', { cx: pad + a * cell, cy: pad + c * cell, r: 3.5, fill: '#5a4318' }))));
    terr = mk('g', {}); stones = mk('g', {}); svg.append(terr, stones);
    svg.addEventListener('click', ev => { const rc = svg.getBoundingClientRect(); const x = (ev.clientX - rc.left) / rc.width * W, y = (ev.clientY - rc.top) / rc.height * W; const c = Math.round((x - pad) / cell), r = Math.round((y - pad) / cell); if (r >= 0 && c >= 0 && r < n && c < n) human(idx(r, c)); });
    wrap.append(svg); wrap._g = { pad, cell };
  }
  function render() {
    const { pad, cell } = wrap._g; stones.innerHTML = ''; terr.innerHTML = '';
    for (let i = 0; i < b.length; i++) if (b[i]) { const r = (i / n) | 0, c = i % n, black = b[i] === 1; stones.append(mk('circle', { cx: pad + c * cell, cy: pad + r * cell, r: cell * .46, fill: black ? '#151515' : '#f7f7f2', stroke: black ? '#000' : '#8a8a80', 'stroke-width': 1 })); if (last === i) stones.append(mk('circle', { cx: pad + c * cell, cy: pad + r * cell, r: cell * .13, fill: black ? '#fff' : '#d32f2f' })); }
    if (terrMap) terrMap.forEach((o, i) => { if (o && !b[i]) { const r = (i / n) | 0, c = i % n; terr.append(mk('rect', { x: pad + c * cell - 6, y: pad + r * cell - 6, width: 12, height: 12, fill: o === 1 ? '#111' : '#fff', stroke: '#555', opacity: .85 })); } });
    const a = area(b); ui.showScore([['Captured B/W', caps[1] + '/' + caps[2]], ['Area B', a.bs + a.bt], ['W', (a.ws + a.wt) + '+6.5']]); ui.undoEnabled(hist.length > 0 && !busy && !over);
    passBtn.disabled = over || busy; resBtn.disabled = over;
  }
  function newGame(fromNet) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    g++; n = +ui.opt('size') || 9; me = isOn() ? (OL.active ? OL.role : 1) : (+ui.opt('side') || 1); b = new Array(n * n).fill(0); turn = 1; over = false; hist = []; seen = new Set([key(b)]); caps = { 1: 0, 2: 0 }; passes = 0; last = null; busy = false; terrMap = null; ui.live = false; moveNo = 0;
    if (isOn()) { busy = !OL.active; draw(); render(); ui.status(OL.active ? (me === 1 ? 'Your move — you are Black.' : SEL.tr('oppTurn')) : ''); passBtn.disabled = !OL.active; return; }
    draw(); render(); ui.status(me === 1 ? 'Your move — you are Black.' : 'You are White — the computer starts.'); if (me === 2) aiTurn();
  }
  function snapshot() { hist.push({ b: b.slice(), turn, caps: { ...caps }, seen: new Set(seen), last, passes, moveNo }); }
  function commit(i, col) { const mv = tryMove(b, i, col, seen); if (!mv) return false; snapshot(); b = mv.board; caps[col] += mv.captured; seen.add(key(b)); last = i; passes = 0; moveNo++; turn = 3 - col; return true; }
  function human(i) {
    if (over || busy || turn !== me) return; ui.markLive(); ui.startClock();
    if (b[i]) return; if (!commit(i, me)) { ui.toast(seen.has(key(tryMove(b, i, me) ? tryMove(b, i, me).board : b)) ? 'Ko — you can’t repeat a position' : 'Illegal move (no liberties)', 1400); return; }
    if (isOn()) { OL.send({ k: 'move', i }); render(); ui.status(SEL.tr('oppTurn')); return; }
    render(); aiTurn();
  }
  function humanPass() { if (over || busy || turn !== me) return; ui.markLive(); snapshot(); passes++; moveNo++; last = null; turn = 3 - me; if (isOn()) OL.send({ k: 'pass' }); if (passes >= 2) return finish(); ui.status('You passed.'); render(); if (isOn()) { ui.status(SEL.tr('oppTurn')); return; } aiTurn(); }
  async function aiTurn() {
    const my = g; busy = true; render(); ui.status('Computer is thinking…'); await sleep(450); if (my !== g) return;
    const col = 3 - me; const a = area(b); const aiAhead = (col === 1 ? a.black : a.white) > (col === 1 ? a.white : a.black);
    const mv = aiMove(b, col, seen);
    const wantPass = !mv || (passes >= 1 && aiAhead) || mv.score < (moveNo > n * n * 0.5 ? 12 : -5) || moveNo > n * n * 2.2;
    busy = false;
    if (wantPass) { snapshot(); passes++; moveNo++; last = null; turn = me; render(); if (passes >= 2) return finish(); ui.status('The computer passes. Your move — pass too if you are done.'); return; }
    commit(mv.i, col); render(); ui.status('Your move.');
  }
  function finish(resigned) {
    over = true; ui.stopClock(); const a = area(b); terrMap = a.own; render();
    const youB = me === 1; const mine = youB ? a.black : a.white, theirs = youB ? a.white : a.black; const diff = Math.abs(mine - theirs);
    const won = mine > theirs; ui.record(won, { metric: won ? Math.round(diff * 2) / 2 : null, label: 'Biggest win (pts)' });
    ui.status((won ? 'You win' : isOn() ? 'Your opponent wins' : 'The computer wins') + ' by ' + diff + '.');
    const html = `<p>Black: <b>${a.black}</b> (stones ${a.bs} + territory ${a.bt})<br>White: <b>${a.white}</b> (stones ${a.ws} + territory ${a.wt} + 6.5 komi)</p>`;
    if (won) ui.win('You win by ' + diff + ' ⚫', html); else ui.lose((isOn() ? 'Your opponent wins by ' : 'The computer wins by ') + diff, html);
  }
  function resign() { if (over) return; if (isOn() && OL.active) OL.send({ k: 'resign' }); over = true; ui.stopClock(); ui.record(false); ui.status('You resigned.'); render(); ui.lose('You resigned', '<p>Practice makes perfect — try a 9 × 9 game again.</p>'); }
  function undo() { if (isOn() || busy || over || !hist.length) return; let s; do { s = hist.pop(); } while (s && s.turn !== me && hist.length); if (!s) return; b = s.b; turn = s.turn; caps = s.caps; seen = s.seen; last = s.last; passes = s.passes; moveNo = s.moveNo; terrMap = null; render(); ui.status('Move undone.'); }
  ui.setUndo(undo); ui.onNew(newGame);
  window.__T = { tryMove, group, area, aiMove, get b() { return b; }, get n() { return n; }, setN(k) { n = k; }, set(rows) { n = rows.length; b = rows.flatMap(r => [...r].map(ch => (ch === 'X' ? 1 : ch === 'O' ? 2 : 0))); }, get over() { return over; }, key, human, humanPass, get turn() { return turn; }, get busy() { return busy; }, get caps() { return caps; } };
  newGame();
};
