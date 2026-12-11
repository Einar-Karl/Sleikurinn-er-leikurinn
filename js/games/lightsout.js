/* Lights Out */
Game.start = function (ui) {
  const { el } = SEL; ui.rules('');
  ui.css(`.lo{display:grid;gap:6px;width:min(100%,400px);aspect-ratio:1;margin:8px auto;padding:10px;background:#1f2540;border-radius:14px;box-shadow:var(--shadow)}
  .lo button{border:0;border-radius:10px;background:#38406a;padding:0;cursor:pointer;transition:background .15s}.lo button.on{background:radial-gradient(circle at 35% 30%,#fff7b0,#ffc107);box-shadow:0 0 14px #ffc107}`);
  ui.option('lv', 'Difficulty', [['3', 'Easy'], ['6', 'Medium'], ['10', 'Hard']], '6', { ladder: ['3', '6', '10'] });
  const N = 5, wrap = el('div', { class: 'lo' }); ui.root.append(wrap); let g, moves, hist;
  const press = (a, i) => { const r = (i / N) | 0, c = i % N; [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N) a[rr * N + cc] ^= 1; }); };
  function newGame() {
    g = Array(N * N).fill(0); const k = +ui.opt('lv') || 6, used = new Set(); while (used.size < k) used.add(Math.floor(Math.random() * N * N)); used.forEach(i => press(g, i));
    moves = 0; hist = []; ui.live = false; ui.setUndo(undo); render(); ui.status('Turn all the lights off. Tapping a light also flips its neighbours.');
  }
  function render() { wrap.style.gridTemplateColumns = `repeat(${N},1fr)`; wrap.innerHTML = ''; g.forEach((v, i) => wrap.append(el('button', { class: v ? 'on' : '', 'aria-label': v ? 'Light on' : 'Light off', onclick: () => tap(i) }))); ui.showScore([['Moves', moves], ['Lights on', g.filter(Boolean).length]]); ui.undoEnabled(hist.length > 0); }
  function tap(i) { ui.markLive(); hist.push(g.slice()); press(g, i); moves++; render(); if (!g.some(Boolean)) { ui.record(true, { metric: moves, label: 'Fewest moves', lower: true }); ui.confetti(); ui.win('Lights out! 🎉', `<p>${moves} moves.</p>`); } }
  function undo() { if (!hist.length) return; g = hist.pop(); moves = Math.max(0, moves - 1); render(); }
  window.__lo = { get g() { return g; }, set g(v) { g = v; }, tap, press };
  ui.onNew(newGame); newGame();
};
