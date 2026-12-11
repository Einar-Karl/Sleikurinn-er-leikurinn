/* Checkers / Draughts (8×8, forced captures, flying-free kings) — vs computer, two players, or online */
Game.start = function (ui) {
  const { el, sleep, store } = SEL;
  ui.rules('');
  ui.css(`.ck{display:grid;grid-template-columns:repeat(8,1fr);width:min(100%,520px);aspect-ratio:1;margin:0 auto;border:4px solid #3b2410;box-shadow:var(--shadow)}
  .ck button{border:0;padding:0;position:relative;background:#f0d9b5;cursor:default}.ck button.dk{background:#a9714b;cursor:pointer}
  .ck button.sel{box-shadow:inset 0 0 0 4px #ffd54a}.ck button.dest::after{content:"";position:absolute;inset:36%;border-radius:50%;background:rgba(255,213,74,.9)}
  .ck button.last{box-shadow:inset 0 0 0 3px rgba(255,255,255,.55)}.ck button.must .pc{animation:ckm .8s infinite alternate}@keyframes ckm{to{transform:scale(1.08)}}
  .pc{position:absolute;inset:9%;border-radius:50%;box-shadow:0 3px 4px rgba(0,0,0,.55);display:grid;place-items:center;font-size:clamp(14px,4.4vw,26px);line-height:1;color:#ffd54a}
  .pc.r{background:radial-gradient(circle at 35% 30%,#ff6a5c,#b3190b);border:3px solid #7d0f05}.pc.w{background:radial-gradient(circle at 35% 30%,#fff,#cfc7b6);border:3px solid #8c8470;color:#7a5b00}`);
  const modeSel = ui.option('mode', 'Opponent', [['2', 'Computer — easy'], ['4', 'Computer — medium'], ['6', 'Computer — hard'], ['2p', 'Two players'], ['online', SEL.tr('online')]], '4', { ladder: ['2', '4', '6'] });
  const bd = el('div', { class: 'ck' }); const bt = [];
  for (let i = 0; i < 64; i++) { const b = el('button', { 'aria-label': 'Square ' + (i + 1), onclick: () => tap(i) }); bd.append(b); bt.push(b); } ui.root.append(bd);
  const own = v => (v ? ((v - 1) % 2) + 1 : 0), isK = v => v > 2;
  let b, turn, over, busy, my = 0, sel = null, last = [], quiet = 0, flip = false;
  const isOn = () => ui.opt('mode') === 'online';
  const ai = () => !['2p', 'online'].includes(ui.opt('mode'));
  const OL = SEL.online(ui, 'checkers', { optKey: 'mode', sel: modeSel, onStart: () => newGame(true), onNew: () => newGame(true),
    onMsg: d => { if (d && d.k === 'move') remote(d.from, d.to); }, onGone: () => { busy = true; ui.status(SEL.tr('opponentLeft')); } });
  const remote = (f, t) => { if (over || !OL.active) return; if (busy) { setTimeout(() => remote(f, t), 60); return; } if (turn === OL.role) return; const m = movesFor(b, turn).find(x => x.path[0][0] === f[0] && x.path[0][1] === f[1] && x.end[0] === t[0] && x.end[1] === t[1]); if (m) play(m); };
  function jumpsFrom(bb, r, c, v, caps, path, out) {
    const p = own(v); let any = false; const dirs = isK(v) ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : (p === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
    for (const [dr, dc] of dirs) {
      const mr = r + dr, mc = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
      if (lr < 0 || lr > 7 || lc < 0 || lc > 7) continue; const mv = bb[mr][mc];
      if (mv && own(mv) !== p && !caps.some(x => x[0] === mr && x[1] === mc) && !bb[lr][lc]) {
        any = true; const nc = caps.concat([[mr, mc]]), np = path.concat([[lr, lc]]);
        const becomesKing = !isK(v) && ((p === 1 && lr === 0) || (p === 2 && lr === 7));
        if (becomesKing) out.push({ path: np, caps: nc, end: [lr, lc] }); else { const before = out.length; jumpsFrom(bb, lr, lc, v, nc, np, out); if (out.length === before) out.push({ path: np, caps: nc, end: [lr, lc] }); }
      }
    }
    return any;
  }
  function movesFor(bb, p) {
    const jumps = [], steps = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const v = bb[r][c]; if (!v || own(v) !== p) continue;
      // a jump search must leave the starting square empty so a king can pass back over it
      const saved = bb[r][c]; bb[r][c] = 0; const tmp = []; jumpsFrom(bb, r, c, v, [], [[r, c]], tmp); bb[r][c] = saved; jumps.push(...tmp);
      const dirs = isK(v) ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : (p === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
      for (const [dr, dc] of dirs) { const nr = r + dr, nc = c + dc; if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !bb[nr][nc]) steps.push({ path: [[r, c], [nr, nc]], caps: [], end: [nr, nc] }); }
    }
    return jumps.length ? jumps : steps;
  }
  function applyM(bb, m) {
    const nb = bb.map(r => r.slice()); const [r0, c0] = m.path[0]; let v = nb[r0][c0]; nb[r0][c0] = 0; m.caps.forEach(([r, c]) => { nb[r][c] = 0; });
    const [r1, c1] = m.end; if (!isK(v) && ((own(v) === 1 && r1 === 0) || (own(v) === 2 && r1 === 7))) v += 2; nb[r1][c1] = v; return nb;
  }
  function evalB(bb, me) {
    let s = 0; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const v = bb[r][c]; if (!v) continue; const p = own(v); let x = isK(v) ? 170 : 100; if (!isK(v)) x += p === 1 ? (7 - r) * 4 : r * 4; if (c > 1 && c < 6 && r > 1 && r < 6) x += 4; s += p === me ? x : -x; }
    return s;
  }
  function search(bb, p, me, d, a, bt2) {
    const ms = movesFor(bb, p); if (!ms.length) return p === me ? -100000 - d : 100000 + d; if (d === 0) return evalB(bb, me);
    if (p === me) { let v = -Infinity; for (const m of ms) { v = Math.max(v, search(applyM(bb, m), 3 - p, me, d - 1, a, bt2)); a = Math.max(a, v); if (a >= bt2) break; } return v; }
    let v = Infinity; for (const m of ms) { v = Math.min(v, search(applyM(bb, m), 3 - p, me, d - 1, a, bt2)); bt2 = Math.min(bt2, v); if (a >= bt2) break; } return v;
  }
  function aiPick() {
    const ms = movesFor(b, 2), depth = +ui.opt('mode') || 4; let best = -Infinity, pick = [];
    for (const m of ms) { const v = search(applyM(b, m), 1, 2, depth - 1, -Infinity, Infinity) + (depth <= 2 ? Math.random() * 60 : 0); if (v > best + .001) { best = v; pick = [m]; } else if (Math.abs(v - best) <= .001) pick.push(m); }
    return pick[Math.floor(Math.random() * pick.length)];
  }
  const cell = (r, c) => flip ? (7 - r) * 8 + (7 - c) : r * 8 + c;
  function newGame(fromNet) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    my++; b = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => ((r + c) % 2 === 1 ? (r < 3 ? 2 : r > 4 ? 1 : 0) : 0)));
    turn = 1; over = false; busy = false; sel = null; last = []; quiet = 0; ui.live = false; flip = isOn() && OL.role === 2;
    if (isOn() && !OL.active) busy = true; render(); status();
  }
  function mine() { return isOn() ? (OL.active ? turn === OL.role : false) : (!ai() || turn === 1); }
  function render() {
    const ms = !over && mine() ? movesFor(b, turn) : []; const mustJump = ms.length && ms[0].caps.length > 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const i = cell(r, c), btn = bt[i], v = b[r][c]; btn.className = (r + c) % 2 === 1 ? 'dk' : ''; btn.innerHTML = '';
      if (v) btn.append(el('div', { class: 'pc ' + (own(v) === 1 ? 'r' : 'w'), text: isK(v) ? '♛' : '' }));
      if (sel && sel[0] === r && sel[1] === c) btn.classList.add('sel');
      if (sel && ms.some(m => m.path[0][0] === sel[0] && m.path[0][1] === sel[1] && m.end[0] === r && m.end[1] === c)) btn.classList.add('dest');
      if (last.some(x => x[0] === r && x[1] === c)) btn.classList.add('last');
      if (mustJump && ms.some(m => m.path[0][0] === r && m.path[0][1] === c)) btn.classList.add('must');
    }
    let rn = 0, wn = 0; b.forEach(row => row.forEach(v => { if (v) { if (own(v) === 1) rn++; else wn++; } }));
    ui.showScore([['🔴 Red', rn], ['⚪ White', wn]]);
  }
  function status() {
    if (over) return; const ms = movesFor(b, turn); const j = ms.length && ms[0].caps.length ? ' — you must capture' : '';
    ui.status(isOn() ? (OL.active ? (turn === OL.role ? 'Your turn (' + (OL.role === 1 ? 'red' : 'white') + ')' + j : SEL.tr('oppTurn')) : '') : ai() ? (turn === 1 ? 'Your turn (red)' + j : 'Computer is thinking…') : (turn === 1 ? 'Red to move' : 'White to move') + j);
  }
  async function play(m, remoteMove) {
    const mine_ = my; ui.markLive(); busy = true; const cap = m.caps.length > 0; const [r0, c0] = m.path[0];
    if (!cap && !isK(b[r0][c0])) quiet = 0; else if (!cap) quiet++; else quiet = 0;
    last = [m.path[0], m.end]; sel = null; b = applyM(b, m); turn = 3 - turn; render(); await sleep(260); if (mine_ !== my) return; busy = false; after();
  }
  function after() {
    const ms = movesFor(b, turn); if (!ms.length) return end(3 - turn); if (quiet >= 80) return end(0);
    render(); status();
    if (ai() && turn === 2) { busy = true; const m_ = my; sleep(380).then(() => { if (m_ !== my) return; const m = aiPick(); busy = false; play(m); }); }
  }
  function end(winner) {
    over = true; busy = false; render();
    const meWon = isOn() ? winner === OL.role : winner === 1; const t = !winner ? 'A draw — no progress for 40 moves.' : isOn() ? (meWon ? 'You win! 🎉' : 'Your opponent wins') : ai() ? (meWon ? 'You win! 🎉' : 'The computer wins') : (winner === 1 ? 'Red wins!' : 'White wins!');
    ui.status(t); if (ai() || isOn()) ui.record(meWon, {}); else ui.live = false;
    setTimeout(() => { if (winner && (meWon || !ai() && !isOn())) ui.win(t); else ui.lose(winner ? 'Game over' : 'A draw', '<p>' + t + '</p>'); }, 400);
  }
  function tap(i) {
    if (over || busy || !mine()) return; const r = (flip ? 7 - ((i / 8) | 0) : (i / 8) | 0), c = flip ? 7 - (i % 8) : i % 8; const ms = movesFor(b, turn);
    const m = sel && ms.find(x => x.path[0][0] === sel[0] && x.path[0][1] === sel[1] && x.end[0] === r && x.end[1] === c);
    if (m) { if (isOn()) OL.send({ k: 'move', from: m.path[0], to: m.end }); play(m); return; }
    if (b[r][c] && own(b[r][c]) === turn && ms.some(x => x.path[0][0] === r && x.path[0][1] === c)) { sel = [r, c]; render(); } else if (sel) { sel = null; render(); ui.toast(ms[0] && ms[0].caps.length ? 'A capture is available — you must take it' : 'Pick a highlighted square'); }
  }
  window.__ck = { movesFor: (bb, p) => movesFor(bb, p), get b() { return b; }, set b(v) { b = v; }, applyM, setTurn: t => { turn = t; }, rerender: () => { render(); status(); }, after, get turn() { return turn; } };
  ui.onNew(newGame); newGame();
};
