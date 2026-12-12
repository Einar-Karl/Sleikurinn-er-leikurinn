/* Match-3 (Gem Swap) */
Game.start = function (ui) {
  const { el, sleep, store, rand } = SEL; ui.rules('');
  ui.css(`.m3{display:grid;grid-template-columns:repeat(8,1fr);gap:3px;width:min(100%,440px);aspect-ratio:1;margin:8px auto;padding:8px;background:#1b1f45;border-radius:14px;box-shadow:var(--shadow)}
  .m3 button{border:0;border-radius:10px;padding:0;font-size:clamp(18px,6vw,30px);line-height:1;cursor:pointer;background:#2a2f63;transition:transform .15s,opacity .2s}
  .m3 button.sel{outline:3px solid #fff;transform:scale(1.08)}.m3 button.pop{opacity:0;transform:scale(.3)}.m3 button.hint{animation:m3h 1s infinite}@keyframes m3h{50%{transform:scale(1.12)}}`);
  ui.option('lv', 'Difficulty', [['2000', 'Easy'], ['3500', 'Medium'], ['5500', 'Hard']], '3500', { ladder: ['2000', '3500', '5500'] });
  const N = 8, G = ['🍒', '🍋', '🍏', '🫐', '🍇', '🍊'], MOVES = 25;
  const wrap = el('div', { class: 'm3' }); ui.root.append(wrap); const bt = []; for (let i = 0; i < N * N; i++) { const b = el('button', { 'aria-label': 'Gem', onclick: () => tap(i) }); wrap.append(b); bt.push(b); }
  let g, score, moves, sel, busy, my = 0, best = store.get('match3.best', 0), target;
  const at = (r, c) => (r >= 0 && c >= 0 && r < N && c < N ? g[r * N + c] : -1);
  function matches(arr) { const m = new Set(); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const v = arr[r * N + c]; if (v < 0) continue; if (c < N - 2 && arr[r * N + c + 1] === v && arr[r * N + c + 2] === v) [0, 1, 2].forEach(k => m.add(r * N + c + k)); if (r < N - 2 && arr[(r + 1) * N + c] === v && arr[(r + 2) * N + c] === v) [0, 1, 2].forEach(k => m.add((r + k) * N + c)); } return m; }
  function fresh() { do { g = Array.from({ length: N * N }, () => rand(G.length)); } while (matches(g).size || !hasMove()); }
  function swapped(a, b) { const t = g.slice(); [t[a], t[b]] = [t[b], t[a]]; return t; }
  const adj = (a, b) => Math.abs(a - b) === N || (Math.abs(a - b) === 1 && ((a / N) | 0) === ((b / N) | 0));
  function findMove() { for (let i = 0; i < N * N; i++) for (const j of [i + 1, i + N]) { if (j < N * N && adj(i, j) && matches(swapped(i, j)).size) return [i, j]; } return null; }
  const hasMove = () => !!findMove();
  function render() { bt.forEach((b, i) => { b.textContent = g[i] >= 0 ? G[g[i]] : ''; b.className = i === sel ? 'sel' : ''; }); ui.showScore([['Score', score], ['Moves', moves], ['Goal', target], ['Best', best]]); }
  function newGame() { my++; target = +ui.opt('lv') || 3500; fresh(); score = 0; moves = MOVES; sel = -1; busy = false; ui.live = false; render(); ui.status(`Swap two neighbouring gems to make a line of 3 or more. Reach ${target} points in ${MOVES} moves.`); }
  async function resolve(mine) {
    let chain = 0, m;
    while ((m = matches(g)).size) {
      chain++; score += m.size * 10 * chain; m.forEach(i => bt[i].classList.add('pop')); await sleep(230); if (mine !== my) return; m.forEach(i => { g[i] = -1; });
      for (let c = 0; c < N; c++) { let w = N - 1; for (let r = N - 1; r >= 0; r--) if (g[r * N + c] >= 0) { g[w * N + c] = g[r * N + c]; if (w !== r) g[r * N + c] = -1; w--; } for (let r = w; r >= 0; r--) g[r * N + c] = rand(G.length); }
      render(); await sleep(160); if (mine !== my) return;
    }
    if (chain > 1) ui.toast('Combo ×' + chain + '!');
  }
  async function tap(i) {
    if (busy || moves <= 0) return; if (sel < 0) { sel = i; render(); return; }
    if (sel === i) { sel = -1; render(); return; } if (!adj(sel, i)) { sel = i; render(); return; }
    const a = sel, mine = my; sel = -1; ui.markLive(); busy = true; const t = swapped(a, i);
    if (!matches(t).size) { g = t; render(); await sleep(180); if (mine !== my) return; g = swapped(a, i); render(); busy = false; ui.status('No match — try another swap.'); return; }
    g = t; moves--; render(); await sleep(120); await resolve(mine); if (mine !== my) return;
    if (!hasMove()) { fresh(); ui.toast('No moves left — board reshuffled'); }
    if (score > best) { best = score; store.set('match3.best', best); }
    render(); busy = false;
    if (score >= target) { ui.record(true, { metric: score, label: 'Best score' }); ui.confetti(); ui.win('Goal reached! 🎉', `<p>${score} points with ${moves} moves to spare.</p>`); }
    else if (moves <= 0) { ui.record(false, { metric: score, label: 'Best score' }); ui.lose('Out of moves', `<p>${score} of ${target} points.</p>`); }
  }
  window.__m3 = { get g() { return g; }, set g(v) { g = v; }, tap, matches, findMove, get score() { return score; }, get moves() { return moves; } };
  ui.onNew(newGame); newGame();
};
