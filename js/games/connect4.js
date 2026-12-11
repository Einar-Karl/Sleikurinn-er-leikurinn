/* Connect Four */
Game.start = function (ui) {
  const { el, sleep, store } = SEL;
  ui.rules(`<p><b>Goal:</b> be the first to line up <b>four</b> of your discs in a row — horizontally, vertically or diagonally.</p>
  <ul><li>Click (or tap) a column to drop your disc. It falls to the lowest free spot. Keys 1–7 also work.</li>
  <li>Play the computer at three levels, or switch to two players on one device.</li></ul>`);
  ui.css(`.c4{display:grid;grid-template-columns:repeat(7,1fr);gap:calc(var(--cs)*.1);padding:calc(var(--cs)*.12);background:#1e56c8;border-radius:16px;width:min(100%,520px);margin:0 auto;box-shadow:0 8px 22px rgba(0,0,0,.28);--cs:min(12.5vw,64px);touch-action:manipulation}
  .c4 .col{display:grid;grid-template-rows:repeat(6,1fr);gap:calc(var(--cs)*.1);cursor:pointer;border-radius:10px}
  .c4 .col:hover{background:rgba(255,255,255,.12)}.c4 .col.dis{cursor:default}
  .c4 .cell{aspect-ratio:1;border-radius:50%;background:var(--bg);box-shadow:inset 0 3px 6px rgba(0,0,0,.4);position:relative;overflow:hidden}
  .c4 .disc{position:absolute;inset:6%;border-radius:50%;animation:c4d .32s cubic-bezier(.4,.1,.6,1)}
  .c4 .disc.r{background:radial-gradient(circle at 35% 30%,#ff7b7b,#e22 60%,#b00)}.c4 .disc.y{background:radial-gradient(circle at 35% 30%,#fff3a0,#fc2 60%,#c90)}
  .c4 .disc.w{box-shadow:0 0 0 4px #fff,0 0 14px 4px rgba(255,255,255,.8)}
  @keyframes c4d{from{transform:translateY(calc(var(--drop)*-100%))}to{transform:none}}`);
  const modeSel = ui.option('mode', 'Opponent', [['1', 'Computer — easy'], ['3', 'Computer — medium'], ['5', 'Computer — hard'], ['2p', 'Two players'], ['online', SEL.tr('online')]], '3', { ladder: ['1', '3', '5'] });
  const bd = el('div', { class: 'c4' }); ui.root.append(bd);
  const R = 6, C = 7; let b, turn, over, busy, my, stats = store.get('c4.sess', { w: 0, l: 0, d: 0 });
  const cols = []; for (let c = 0; c < C; c++) { const col = el('div', { class: 'col', 'data-c': c, role: 'button', 'aria-label': 'Column ' + (c + 1) }); const cells = []; for (let r = 0; r < R; r++) { const ce = el('div', { class: 'cell' }); col.append(ce); cells.push(ce); } bd.append(col); cols.push({ col, cells }); }
  const isOn = () => ui.opt('mode') === 'online';
  const ai = () => !['2p', 'online'].includes(ui.opt('mode'));
  const OL = SEL.online(ui, 'connect4', { optKey: 'mode', sel: modeSel,
    onStart: () => newGame(true), onNew: () => newGame(true),
    onMsg: d => { if (d && d.k === 'move') remoteMove(d.c); }, onGone: () => { busy = true; ui.status(SEL.tr('opponentLeft')); } });
  const remoteMove = c => { if (over || !OL.active) return; if (busy) { setTimeout(() => remoteMove(c), 60); return; } if (turn !== OL.role) drop(c, true); };
  const canMove = () => !over && !busy && (isOn() ? OL.active && turn === OL.role : !(ai() && turn === 2));
  function newGame(fromNet) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    my++; b = Array.from({ length: R }, () => Array(C).fill(0)); turn = 1; over = false; busy = false; ui.live = false;
    cols.forEach(c => c.cells.forEach(ce => { ce.innerHTML = ''; })); if (isOn() && !OL.active) busy = true; status(); score(); ui.setUndo(null);
  }
  function score() { ui.showScore(ai() ? [['Wins', stats.w], ['Losses', stats.l], ['Draws', stats.d]] : []); }
  function status() { ui.status(over ? ui._end : isOn() ? (OL.active ? (turn === OL.role ? 'Your turn — you are ' + (OL.role === 1 ? '<b style="color:#e22">red</b>' : '<b style="color:#c90">yellow</b>') + '.' : SEL.tr('oppTurn')) : '') : ai() ? (turn === 1 ? 'Your turn — you are <b style="color:#e22">red</b>.' : 'Computer is thinking…') : (turn === 1 ? '<b style="color:#e22">Red</b>’s turn' : '<b style="color:#c90">Yellow</b>’s turn')); }
  const free = (bb, c) => { for (let r = R - 1; r >= 0; r--) if (!bb[r][c]) return r; return -1; };
  function winLine(bb, p) {
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const cells = []; for (let k = 0; k < 4; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr >= R || cc < 0 || cc >= C || bb[rr][cc] !== p) break; cells.push([rr, cc]); }
      if (cells.length === 4) return cells;
    }
    return null;
  }
  function evalBoard(bb, p) {
    let s = 0; const o = 3 - p;
    for (let r = 0; r < R; r++) if (bb[r][3] === p) s += 3; else if (bb[r][3] === o) s -= 3;
    const win = (cells) => { const cp = cells.filter(x => x === p).length, co = cells.filter(x => x === o).length, ce = 4 - cp - co; if (co === 0) { if (cp === 3 && ce === 1) s += 5; else if (cp === 2 && ce === 2) s += 2; } if (cp === 0) { if (co === 3 && ce === 1) s -= 6; else if (co === 2 && ce === 2) s -= 2; } };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const rr = r + dr * 3, cc = c + dc * 3; if (rr < 0 || rr >= R || cc < 0 || cc >= C) continue; win([0, 1, 2, 3].map(k => bb[r + dr * k][c + dc * k])); }
    return s;
  }
  const ORDER = [3, 2, 4, 1, 5, 0, 6];
  function negamax(bb, p, depth, alpha, beta) {
    if (winLine(bb, 3 - p)) return -100000 - depth;
    if (depth === 0) return evalBoard(bb, p);
    let any = false, best = -Infinity;
    for (const c of ORDER) {
      const r = free(bb, c); if (r < 0) continue; any = true;
      bb[r][c] = p; const v = -negamax(bb, 3 - p, depth - 1, -beta, -alpha); bb[r][c] = 0;
      if (v > best) best = v; if (best > alpha) alpha = best; if (alpha >= beta) break;
    }
    return any ? best : 0;
  }
  function aiMove() {
    const depth = +ui.opt('mode') || 3; let best = -Infinity, mv = [];
    for (const c of ORDER) {
      const r = free(b, c); if (r < 0) continue; b[r][c] = 2;
      let v = winLine(b, 2) ? 1e6 : -negamax(b, 1, depth - 1, -Infinity, Infinity); b[r][c] = 0;
      if (depth <= 2) v += Math.random() * 6;
      if (v > best + 0.001) { best = v; mv = [c]; } else if (Math.abs(v - best) <= 0.001) mv.push(c);
    }
    return mv[Math.floor(Math.random() * mv.length)];
  }
  async function drop(c, remote) {
    if (over || busy) return; const r = free(b, c); if (r < 0) return;
    busy = true; const p = turn; ui.markLive(); const mine = my;
    b[r][c] = p; if (isOn() && !remote) OL.send({ k: 'move', c }); const d = el('div', { class: 'disc ' + (p === 1 ? 'r' : 'y') }); d.style.setProperty('--drop', r + 1.2); cols[c].cells[r].append(d);
    await sleep(340); if (mine !== my) return;
    const w = winLine(b, p);
    if (w) { w.forEach(([rr, cc]) => cols[cc].cells[rr].firstChild.classList.add('w')); end(p); return; }
    if (b[0].every(x => x)) { end(0); return; }
    turn = 3 - p; status(); busy = false;
    if (ai() && turn === 2) { busy = true; await sleep(250); if (mine !== my) return; const m = aiMove(); busy = false; drop(m); }
  }
  function end(p) {
    over = true; busy = false;
    if (isOn()) { const won = p === OL.role; ui.record(won); ui._end = p === 0 ? 'It’s a draw!' : won ? 'You win! 🎉' : 'Your opponent wins.'; status(); setTimeout(() => { if (won) ui.win(ui._end); else ui.lose(p === 0 ? 'Draw' : 'You lose', '<p>' + ui._end + '</p>'); }, 600); return; }
    if (ai()) { if (p === 1) { stats.w++; } else if (p === 2) stats.l++; else stats.d++; store.set('c4.sess', stats); ui.record(p === 1); }
    else ui.live = false;
    ui._end = p === 0 ? 'It’s a draw!' : ai() ? (p === 1 ? 'You win! 🎉' : 'The computer wins.') : (p === 1 ? 'Red wins! 🎉' : 'Yellow wins! 🎉');
    status(); score();
    setTimeout(() => { if (p === 1 || (!ai() && p)) ui.win(ui._end); else ui.lose(p === 0 ? 'Draw' : 'You lose', '<p>' + ui._end + '</p>'); }, 600);
  }
  bd.addEventListener('click', e => { const col = e.target.closest('.col'); if (col && canMove()) drop(+col.dataset.c); });
  document.addEventListener('keydown', e => { if (/^[1-7]$/.test(e.key) && !(e.target.closest && e.target.closest('select')) && !document.querySelector('.modal-back') && canMove()) drop(+e.key - 1); });
  my = 0; window.__c4 = { negamax, winLine };
  ui.onNew(newGame); newGame();
};
