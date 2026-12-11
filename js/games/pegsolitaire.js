/* Peg Solitaire — jump pegs over each other until one is left */
Game.start = function (ui) {
  const { el, store } = SEL;
  ui.rules('');
  ui.css(`.peg{display:grid;gap:3px;width:min(100%,460px);margin:8px auto;padding:10px;background:#7b4a22;border:4px solid #3b2410;border-radius:50%/50%;box-shadow:var(--shadow)}
  .peg button{aspect-ratio:1;border:0;padding:0;background:transparent;position:relative;cursor:pointer}
  .peg button.hole::before{content:"";position:absolute;inset:22%;border-radius:50%;background:#4a2a10;box-shadow:inset 0 3px 5px rgba(0,0,0,.6)}
  .peg button.pg::before{content:"";position:absolute;inset:10%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe08a,#c98a14);box-shadow:0 3px 4px rgba(0,0,0,.55)}
  .peg button.sel::before{background:radial-gradient(circle at 35% 30%,#ff9a8a,#c2261a);box-shadow:0 0 0 4px #fff,0 3px 4px rgba(0,0,0,.55)}
  .peg button.dest::after{content:"";position:absolute;inset:34%;border-radius:50%;background:#fff;opacity:.9}.peg button.off{visibility:hidden;pointer-events:none}`);
  ui.option('board', 'Board', [['33', 'English (33 holes)'], ['37', 'European (37 holes)']], '33');
  const wrap = el('div', { class: 'peg' }); ui.root.append(wrap);
  const N = 7; let g, sel = null, hist = [], moves = 0;
  const valid = (r, c, big) => { if (r < 0 || r > 6 || c < 0 || c > 6) return false; return big ? Math.abs(r - 3) + Math.abs(c - 3) <= 4 : (Math.abs(r - 3) <= 1 || Math.abs(c - 3) <= 1); };
  const is37 = () => ui.opt('board') === '37';
  const vv = (r, c) => valid(r, c, is37());
  function dests(r, c) { const out = []; [[-2, 0], [2, 0], [0, -2], [0, 2]].forEach(([dr, dc]) => { const tr_ = r + dr, tc = c + dc, mr = r + dr / 2, mc = c + dc / 2; if (vv(tr_, tc) && g[r][c] === 1 && g[mr][mc] === 1 && g[tr_][tc] === 0) out.push([tr_, tc]); }); return out; }
  const pegs = () => g.reduce((a, row) => a + row.filter(x => x === 1).length, 0);
  const anyMove = () => { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (vv(r, c) && g[r][c] === 1 && dests(r, c).length) return true; return false; };
  function newGame() {
    g = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => (vv(r, c) ? 1 : -1))); g[3][3] = 0; sel = null; hist = []; moves = 0; ui.live = false;
    wrap.style.gridTemplateColumns = 'repeat(7,1fr)'; ui.setUndo(undo); render(); ui.status('Tap a peg, then tap the empty hole to jump into.');
  }
  function render() {
    wrap.innerHTML = '';
    const d = sel ? dests(sel[0], sel[1]) : [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const v = g[r][c]; const b = el('button', { class: v === -1 ? 'off' : v === 1 ? 'pg' : 'hole', 'aria-label': v === 1 ? 'Peg' : 'Empty hole', onclick: () => tap(r, c) });
      if (sel && sel[0] === r && sel[1] === c) b.classList.add('sel'); if (d.some(x => x[0] === r && x[1] === c)) b.classList.add('dest'); wrap.append(b);
    }
    ui.showScore([['Pegs', pegs()], ['Moves', moves]]); ui.undoEnabled(hist.length > 0);
  }
  function tap(r, c) {
    if (g[r][c] === 1) { sel = sel && sel[0] === r && sel[1] === c ? null : [r, c]; if (sel && !dests(r, c).length) ui.toast('That peg has no jump available'); render(); return; }
    if (g[r][c] === 0 && sel) {
      const d = dests(sel[0], sel[1]).find(x => x[0] === r && x[1] === c); if (!d) return;
      ui.markLive(); hist.push(g.map(x => x.slice())); const mr = (sel[0] + r) / 2, mc = (sel[1] + c) / 2; g[sel[0]][sel[1]] = 0; g[mr][mc] = 0; g[r][c] = 1; sel = null; moves++; render(); check();
    }
  }
  function check() {
    const n = pegs(); if (n === 1) { const centre = g[3][3] === 1; ui.status(centre ? 'Perfect! One peg, in the centre.' : 'One peg left — excellent!'); ui.record(true, { metric: 1, label: 'Fewest pegs', lower: true }); ui.confetti(); ui.win(centre ? 'Perfect! 🏆' : 'Brilliant! 🎉', '<p>Only one peg left' + (centre ? ', right in the centre.' : '.') + '</p>'); return; }
    if (!anyMove()) { ui.status(n + ' pegs left — no more jumps.'); ui.record(false, { metric: n, label: 'Fewest pegs', lower: true }); ui.lose('No more moves', `<p>${n} pegs are left. Try again — aim for one!</p>`); }
    else ui.status(n + ' pegs left.');
  }
  function undo() { if (!hist.length) return; g = hist.pop(); moves = Math.max(0, moves - 1); sel = null; render(); ui.status(pegs() + ' pegs left.'); }
  window.__peg = { get g() { return g; }, set g(v) { g = v; }, dests, check, anyMove, tap, pegs };
  ui.onNew(newGame); newGame();
};
