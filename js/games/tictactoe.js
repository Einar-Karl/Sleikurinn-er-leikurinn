/* Tic-Tac-Toe */
Game.start = function (ui) {
  const { el, sleep, store, rand } = SEL;
  ui.rules(`<p><b>Goal:</b> get three of your marks in a row — across, down or diagonally.</p>
  <ul><li>You are <b>X</b>. Choose the computer's skill, or play a friend in two-player mode.</li>
  <li><b>Hard</b> plays perfectly — the best you can do is a draw.</li>
  <li>The starting player alternates every game.</li></ul>`);
  ui.css(`.ttt{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:min(100%,380px);aspect-ratio:1;margin:0 auto}
  .ttt button{border:0;border-radius:16px;background:var(--bg2);box-shadow:var(--shadow);font:800 clamp(3rem,18vw,5.5rem) system-ui;line-height:1;cursor:pointer;display:grid;place-items:center;color:var(--accent2);transition:transform .1s}
  .ttt button:hover:not(:disabled){transform:scale(1.03)}.ttt button.o{color:var(--accent)}.ttt button.w{background:color-mix(in srgb,#ffd54a 55%,var(--bg2))}
  .ttt button:disabled{cursor:default}.ttt button span{animation:tp .16s ease-out}@keyframes tp{from{transform:scale(0)}to{transform:scale(1)}}`);
  const modeSel = ui.option('mode', 'Opponent', [['easy', 'Computer — easy'], ['hard', 'Computer — hard (unbeatable)'], ['2p', 'Two players'], ['online', SEL.tr('online')]], 'hard', { ladder: ['easy', 'hard'] });
  const bd = el('div', { class: 'ttt' }); const bt = []; for (let i = 0; i < 9; i++) { const b = el('button', { 'aria-label': 'Square ' + (i + 1), onclick: () => play(i) }); bd.append(b); bt.push(b); }
  ui.root.append(bd);
  const LN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  let b, turn, over, first = 1, sess = store.get('ttt.sess', { w: 0, l: 0, d: 0 }), my = 0, busy = false;
  const isOn = () => ui.opt('mode') === 'online';
  const ai = () => !['2p', 'online'].includes(ui.opt('mode'));
  const OL = SEL.online(ui, 'tictactoe', { optKey: 'mode', sel: modeSel, onStart: () => { first = 2; newGame(true); }, onNew: () => newGame(true),
    onMsg: d => { if (d && d.k === 'move' && !over && OL.active && turn !== OL.role) play(d.i, false, true); }, onGone: () => { busy = true; ui.status(SEL.tr('opponentLeft')); } });
  const winner = bb => { for (const l of LN) if (bb[l[0]] && bb[l[0]] === bb[l[1]] && bb[l[1]] === bb[l[2]]) return { p: bb[l[0]], l }; return null; };
  function mm(bb, p, depth) {
    const w = winner(bb); if (w) return w.p === 2 ? 10 - depth : depth - 10; if (bb.every(x => x)) return 0;
    let best = p === 2 ? -99 : 99;
    for (let i = 0; i < 9; i++) if (!bb[i]) { bb[i] = p; const v = mm(bb, 3 - p, depth + 1); bb[i] = 0; best = p === 2 ? Math.max(best, v) : Math.min(best, v); }
    return best;
  }
  function aiPick() {
    const empt = [...Array(9).keys()].filter(i => !b[i]);
    if (ui.opt('mode') === 'easy') {
      for (const p of [2, 1]) for (const i of empt) { b[i] = p; const w = winner(b); b[i] = 0; if (w && Math.random() < .7) return i; }
      return empt[rand(empt.length)];
    }
    let best = -99, mv = []; for (const i of empt) { b[i] = 2; const v = mm(b, 1, 1); b[i] = 0; if (v > best) { best = v; mv = [i]; } else if (v === best) mv.push(i); }
    return mv[rand(mv.length)];
  }
  function newGame(fromNet) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    my++; b = Array(9).fill(0); over = false; busy = false; ui.live = false; first = 3 - first; turn = isOn() ? 1 : first; // online: the room alternates who is X
    bt.forEach(x => { x.textContent = ''; x.disabled = false; x.className = ''; }); if (isOn() && !OL.active) busy = true; score(); say();
    if (ai() && turn === 2) { busy = true; const m = my; setTimeout(() => { if (m === my) { busy = false; play(aiPick(), true); } }, 450); }
  }
  const score = () => ui.showScore(ai() ? [['Wins', sess.w], ['Draws', sess.d], ['Losses', sess.l]] : []);
  function say(t) { ui.status(t || (over ? '' : isOn() ? (OL.active ? (turn === OL.role ? 'Your turn (' + (OL.role === 1 ? 'X' : 'O') + ')' : SEL.tr('oppTurn')) : '') : ai() ? (turn === 1 ? 'Your turn (X)' : 'Computer is thinking…') : (turn === 1 ? 'X to move' : 'O to move'))); }
  function play(i, isAi, remote) {
    if (over || b[i] || (busy && !remote) || (ai() && turn === 2 && !isAi)) return; if (isOn() && !remote && (!OL.active || turn !== OL.role)) return; ui.markLive(); if (isOn() && !remote) OL.send({ k: 'move', i });
    b[i] = turn; bt[i].innerHTML = '<span>' + (turn === 1 ? 'X' : 'O') + '</span>'; bt[i].classList.toggle('o', turn === 2); bt[i].disabled = true;
    const w = winner(b);
    if (w || b.every(x => x)) {
      over = true; bt.forEach(x => { x.disabled = true; });
      if (w) w.l.forEach(k => bt[k].classList.add('w'));
      const p = w ? w.p : 0;
      if (ai()) { if (p === 1) sess.w++; else if (p === 2) sess.l++; else sess.d++; store.set('ttt.sess', sess); ui.record(p === 1); } else if (isOn()) ui.record(p === OL.role); else ui.live = false;
      const t = p === 0 ? 'It’s a draw!' : isOn() ? (p === OL.role ? 'You win! 🎉' : 'Your opponent wins.') : ai() ? (p === 1 ? 'You win! 🎉' : 'The computer wins.') : (p === 1 ? 'X wins! 🎉' : 'O wins! 🎉');
      say(t); score(); setTimeout(() => { if (p === 0) ui.lose('Draw', '<p>Nobody wins this one.</p>'); else if (isOn() ? p === OL.role : (!ai() || p === 1)) ui.win(t); else if (isOn()) ui.lose('Your opponent wins', '<p>Rematch?</p>'); else ui.lose('The computer wins', '<p>Hard mode plays perfectly — try a draw!</p>'); }, 500);
      return;
    }
    turn = 3 - turn; say();
    if (ai() && turn === 2) { busy = true; const m = my; setTimeout(() => { if (m === my) { busy = false; play(aiPick(), true); } }, 450); }
  }
  window.__ttt = { winner };
  ui.onNew(newGame); first = 2; newGame();
};
