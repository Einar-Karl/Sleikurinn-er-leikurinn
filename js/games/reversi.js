/* Reversi / Othello */
Game.start = function (ui) {
  const { el, sleep, store } = SEL;
  ui.rules(`<p><b>Goal:</b> finish with more discs of your colour than your opponent.</p>
  <ul><li>You play <b>black</b> and move first. Place a disc so that it <b>flanks</b> one or more of the opponent's discs in a straight line (any direction) with another of your own discs; the flanked discs flip to your colour.</li>
  <li>Dots show your legal moves. If you have no legal move your turn is skipped.</li>
  <li>The game ends when neither player can move. Corners are very strong!</li></ul>`);
  ui.css(`.rv{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;background:#0b4d2b;padding:6px;border-radius:12px;width:min(100%,480px);aspect-ratio:1;margin:0 auto;box-shadow:var(--shadow)}
  .rv button{border:0;background:#13803f;padding:0;position:relative;cursor:pointer;border-radius:3px}
  .rv button .d{position:absolute;inset:9%;border-radius:50%;transition:transform .35s,background .2s;box-shadow:0 2px 4px rgba(0,0,0,.5)}
  .rv button .d.b{background:radial-gradient(circle at 35% 30%,#555,#111)}.rv button .d.w{background:radial-gradient(circle at 35% 30%,#fff,#ccc)}
  .rv button .d.flip{animation:rvf .4s}@keyframes rvf{50%{transform:scaleX(.05)}}
  .rv button .h{position:absolute;inset:38%;border-radius:50%;background:rgba(255,255,255,.4)}.rv button.last .d{box-shadow:0 0 0 3px #ffd54a,0 2px 4px rgba(0,0,0,.5)}`);
  const modeSel = ui.option('mode', 'Opponent', [['1', 'Computer — easy'], ['3', 'Computer — medium'], ['5', 'Computer — hard'], ['2p', 'Two players'], ['online', SEL.tr('online')]], '3', { ladder: ['1', '3', '5'] });
  const bd = el('div', { class: 'rv' }); const bt = []; for (let i = 0; i < 64; i++) { const b = el('button', { 'aria-label': 'Square ' + (i + 1), onclick: () => human(i) }); bd.append(b); bt.push(b); } ui.root.append(bd);
  const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const WT = [[100, -20, 10, 5, 5, 10, -20, 100], [-20, -50, -2, -2, -2, -2, -50, -20], [10, -2, 1, 1, 1, 1, -2, 10], [5, -2, 1, 0, 0, 1, -2, 5], [5, -2, 1, 0, 0, 1, -2, 5], [10, -2, 1, 1, 1, 1, -2, 10], [-20, -50, -2, -2, -2, -2, -50, -20], [100, -20, 10, 5, 5, 10, -20, 100]];
  let b, turn, over, busy, my = 0, lastMove = -1, sess = store.get('rv.sess', { w: 0, l: 0, d: 0 });
  const isOn = () => ui.opt('mode') === 'online';
  const ai = () => !['2p', 'online'].includes(ui.opt('mode'));
  const OL = SEL.online(ui, 'reversi', { optKey: 'mode', sel: modeSel, onStart: () => newGame(true), onNew: () => newGame(true),
    onMsg: d => { if (d && d.k === 'move') remoteMove(d.r, d.c); }, onGone: () => { busy = true; ui.status(SEL.tr('opponentLeft')); } });
  const remoteMove = (r, c) => { if (over || !OL.active) return; if (busy) { setTimeout(() => remoteMove(r, c), 60); return; } if (turn === OL.role) return; const f = flips(b, turn, r, c); if (f.length) place({ r, c, f }); };
  function flips(bb, p, r, c) {
    if (bb[r][c]) return []; const out = [];
    for (const [dr, dc] of DIRS) { const line = []; let rr = r + dr, cc = c + dc; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && bb[rr][cc] === 3 - p) { line.push([rr, cc]); rr += dr; cc += dc; } if (line.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && bb[rr][cc] === p) out.push(...line); }
    return out;
  }
  function moves(bb, p) { const m = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const f = flips(bb, p, r, c); if (f.length) m.push({ r, c, f }); } return m; }
  const count = (bb, p) => bb.reduce((s, row) => s + row.filter(x => x === p).length, 0);
  function evalB(bb, p) {
    let s = 0; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { if (bb[r][c] === p) s += WT[r][c]; else if (bb[r][c]) s -= WT[r][c]; }
    s += (moves(bb, p).length - moves(bb, 3 - p).length) * 6; return s;
  }
  function apply(bb, p, m) { const nb = bb.map(r => r.slice()); nb[m.r][m.c] = p; m.f.forEach(([r, c]) => { nb[r][c] = p; }); return nb; }
  function search(bb, p, me, depth, alpha, beta) {
    const ms = moves(bb, p);
    if (!ms.length) { const om = moves(bb, 3 - p); if (!om.length) { const d = count(bb, me) - count(bb, 3 - me); return d * 1000; } return search(bb, 3 - p, me, depth - 1 < 0 ? 0 : depth, alpha, beta); }
    if (depth === 0) return evalB(bb, me);
    if (p === me) { let v = -Infinity; for (const m of ms) { v = Math.max(v, search(apply(bb, p, m), 3 - p, me, depth - 1, alpha, beta)); alpha = Math.max(alpha, v); if (alpha >= beta) break; } return v; }
    let v = Infinity; for (const m of ms) { v = Math.min(v, search(apply(bb, p, m), 3 - p, me, depth - 1, alpha, beta)); beta = Math.min(beta, v); if (alpha >= beta) break; } return v;
  }
  function aiPick() {
    const ms = moves(b, 2), depth = +ui.opt('mode') || 3; let best = -Infinity, pick = [];
    for (const m of ms) { const v = search(apply(b, 2, m), 1, 2, depth - 1, -Infinity, Infinity) + (depth === 1 ? Math.random() * 40 : 0); if (v > best + .001) { best = v; pick = [m]; } else if (Math.abs(v - best) <= .001) pick.push(m); }
    return pick[Math.floor(Math.random() * pick.length)];
  }
  function newGame(fromNet) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    my++; b = Array.from({ length: 8 }, () => Array(8).fill(0)); b[3][3] = 2; b[3][4] = 1; b[4][3] = 1; b[4][4] = 2; turn = 1; over = false; busy = false; lastMove = -1; ui.live = false;
    bt.forEach(x => { x.innerHTML = ''; x.className = ''; }); if (isOn() && !OL.active) busy = true; render(); status();
  }
  function render(flipped) {
    const ms = !over && (isOn() ? OL.active && turn === OL.role : (!ai() || turn === 1)) ? moves(b, turn) : [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const i = r * 8 + c, v = b[r][c], btn = bt[i]; let d = btn.querySelector('.d');
      if (v) { if (!d) { d = el('div', { class: 'd' }); btn.append(d); } const cls = 'd ' + (v === 1 ? 'b' : 'w'); const was = d.className.replace(' flip', ''); d.className = cls + (flipped && flipped.has(i) ? ' flip' : ''); if (was !== cls && flipped && flipped.has(i)) { d.className = cls + ' flip'; } }
      else if (d) d.remove();
      const hint = ms.some(m => m.r === r && m.c === c); let h = btn.querySelector('.h'); if (hint && !h) btn.append(el('div', { class: 'h' })); else if (!hint && h) h.remove();
      btn.classList.toggle('last', i === lastMove);
    }
    ui.showScore([['⚫ Black', count(b, 1)], ['⚪ White', count(b, 2)]]);
  }
  function status() { if (over) return; ui.status(isOn() ? (OL.active ? (turn === OL.role ? 'Your turn (' + (OL.role === 1 ? 'black' : 'white') + ')' : SEL.tr('oppTurn')) : '') : ai() ? (turn === 1 ? 'Your turn (black)' : 'Computer is thinking…') : (turn === 1 ? 'Black to move' : 'White to move')); }
  async function place(m) {
    const p = turn, mine = my; ui.markLive(); busy = true; lastMove = m.r * 8 + m.c;
    const fl = new Set(m.f.map(([r, c]) => r * 8 + c)); b = apply(b, p, m); render(fl); await sleep(420); if (mine !== my) return;
    busy = false; next();
  }
  function next() {
    let p = 3 - turn;
    if (moves(b, p).length) { turn = p; } else if (moves(b, turn).length) { ui.toast((p === 1 ? (ai() ? 'You have' : 'Black has') : (ai() ? 'The computer has' : 'White has')) + ' no legal move — turn skipped'); }
    else return end();
    render(); status();
    if (ai() && turn === 2) { busy = true; const mine = my; setTimeout(() => { if (mine !== my) return; const m = aiPick(); busy = false; place(m); }, 450); }
  }
  function end() {
    over = true; busy = false; render(); const a = count(b, 1), w = count(b, 2);
    const mineN = isOn() ? (OL.role === 1 ? a : w) : a, theirN = isOn() ? (OL.role === 1 ? w : a) : w;
    const t = isOn() ? (a === w ? `It’s a tie, ${a}–${w}` : mineN > theirN ? `You win ${mineN}–${theirN}! 🎉` : `Your opponent wins ${theirN}–${mineN}`) : a === w ? `It’s a tie, ${a}–${w}` : a > w ? (ai() ? `You win ${a}–${w}! 🎉` : `Black wins ${a}–${w}`) : (ai() ? `The computer wins ${w}–${a}` : `White wins ${w}–${a}`);
    ui.status(t);
    if (ai()) { if (a > w) sess.w++; else if (a < w) sess.l++; else sess.d++; store.set('rv.sess', sess); ui.record(a > w, { metric: a, label: 'Most discs' }); } else if (isOn()) ui.record(mineN > theirN, { metric: mineN, label: 'Most discs' }); else ui.live = false;
    setTimeout(() => { if (isOn() ? mineN > theirN : a > w) ui.win(t); else ui.lose(a === w ? 'A tie' : 'Game over', '<p>' + t + '</p>'); }, 500);
  }
  function human(i) {
    if (over || busy || (ai() && turn === 2)) return; if (isOn() && (!OL.active || turn !== OL.role)) return; const r = (i / 8) | 0, c = i % 8, f = flips(b, turn, r, c);
    if (!f.length) return; if (isOn()) OL.send({ k: 'move', r, c }); place({ r, c, f });
  }
  window.__rv = { moves, flips };
  ui.onNew(newGame); newGame();
};
