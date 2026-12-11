/* Sliding puzzle (8 / 15 / 24) */
Game.start = function (ui) {
  const { el, store } = SEL; ui.rules('');
  ui.css(`.sl{display:grid;gap:5px;width:min(100%,420px);aspect-ratio:1;margin:8px auto;padding:8px;background:#3b2410;border-radius:12px;box-shadow:var(--shadow)}
  .sl button{border:0;border-radius:8px;font-weight:800;font-size:clamp(1.2rem,7vw,2.2rem);background:linear-gradient(160deg,#ffd98a,#e39b2d);color:#3b2410;box-shadow:0 3px 0 #8a5a14;cursor:pointer;padding:0}
  .sl button.ok{background:linear-gradient(160deg,#bfe9a0,#5fb84a);box-shadow:0 3px 0 #2f7a24}.sl button.e{visibility:hidden}`);
  ui.option('n', 'Size', [['3', '3 × 3 (easy)'], ['4', '4 × 4 (medium)'], ['5', '5 × 5 (hard)']], '4', { ladder: ['3', '4', '5'] });
  const wrap = el('div', { class: 'sl' }); ui.root.append(wrap); let n, b, moves, hist, started;
  const solved = () => b.every((v, i) => v === (i + 1) % (n * n));
  function newGame() {
    n = +ui.opt('n') || 4; b = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n)); moves = 0; hist = []; started = false; ui.live = false; ui.resetClock();
    let e = n * n - 1, prev = -1; for (let k = 0; k < n * n * 30; k++) { const nb = nbrs(e).filter(x => x !== prev); const m = nb[Math.floor(Math.random() * nb.length)]; [b[e], b[m]] = [b[m], b[e]]; prev = e; e = m; }
    if (solved()) { [b[n * n - 2], b[n * n - 3]] = [b[n * n - 3], b[n * n - 2]]; } ui.setUndo(undo); render(); ui.status('Tap a tile next to the gap to slide it.');
  }
  function nbrs(i) { const r = (i / n) | 0, c = i % n, o = []; if (r > 0) o.push(i - n); if (r < n - 1) o.push(i + n); if (c > 0) o.push(i - 1); if (c < n - 1) o.push(i + 1); return o; }
  function render() {
    wrap.style.gridTemplateColumns = `repeat(${n},1fr)`; wrap.dataset.nopop = '1';
    SEL.flipRender(wrap, () => { wrap.innerHTML = ''; b.forEach((v, i) => wrap.append(el('button', { class: v === 0 ? 'e' : v === (i + 1) % (n * n) ? 'ok' : '', text: v ? String(v) : '', 'data-k': v ? String(v) : '', 'aria-label': v ? 'Tile ' + v : 'Gap', onclick: () => tap(i) }))); });
    ui.showScore([['Moves', moves]]); ui.undoEnabled(hist.length > 0);
  }
  function tap(i) {
    const e = b.indexOf(0); const r = (i / n) | 0, c = i % n, er = (e / n) | 0, ec = e % n; if (b[i] === 0 || (r !== er && c !== ec)) return; ui.markLive(); ui.startClock();
    hist.push(b.slice()); const dr = Math.sign(er - r), dc = Math.sign(ec - c); let cur = e; while (cur !== i) { const prev = cur - (dr * n + dc); b[cur] = b[prev]; cur = prev; } b[i] = 0; moves++; render();
    if (solved()) { ui.stopClock(); ui.record(true, { metric: moves, label: 'Fewest moves', lower: true }); ui.confetti(); ui.win('Solved! 🎉', `<p>${moves} moves.</p>`); }
  }
  function undo() { if (!hist.length) return; b = hist.pop(); moves = Math.max(0, moves - 1); render(); }
  window.__sl = { get b() { return b; }, set b(v) { b = v; }, get n() { return n; }, tap, solved };
  ui.onNew(newGame); newGame();
};
