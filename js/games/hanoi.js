/* Tower of Hanoi */
Game.start = function (ui) {
  const { el } = SEL; ui.rules('');
  ui.css(`.hn{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:min(100%,560px);margin:8px auto}
  .hn .peg{position:relative;height:260px;background:var(--bg2);border:3px solid var(--line);border-radius:10px;display:flex;flex-direction:column-reverse;align-items:center;padding-bottom:6px;gap:3px;cursor:pointer;overflow:hidden}
  .hn .peg::before{content:"";position:absolute;bottom:0;top:18px;left:50%;width:10px;margin-left:-5px;background:#8a5a14;border-radius:5px;z-index:0}
  .hn .peg.sel{box-shadow:0 0 0 4px #ffd54a}.hn .peg .d{position:relative;z-index:1;height:24px;border-radius:12px;box-shadow:0 2px 0 rgba(0,0,0,.35);display:grid;place-items:center;font-weight:800;color:#fff;font-size:.8rem}`);
  ui.option('n', 'Discs', [['3', '3 discs (easy)'], ['4', '4 discs'], ['5', '5 discs (medium)'], ['6', '6 discs'], ['7', '7 discs (hard)']], '4', { ladder: ['3', '4', '5', '6', '7'] });
  const wrap = el('div', { class: 'hn' }); ui.root.append(wrap); let n, pegs, sel, moves, hist;
  function newGame() { n = +ui.opt('n') || 4; pegs = [Array.from({ length: n }, (_, i) => n - i), [], []]; sel = null; moves = 0; hist = []; ui.live = false; ui.setUndo(undo); render(); ui.status('Move the whole tower to the right-hand peg. A disc may only sit on a bigger one.'); }
  function render() {
    wrap.dataset.nopop = '1'; SEL.flipRender(wrap, () => { wrap.innerHTML = ''; pegs.forEach((p, i) => { const pe = el('button', { class: 'peg' + (sel === i ? ' sel' : ''), 'aria-label': 'Peg ' + (i + 1), onclick: () => tap(i), style: 'border:3px solid var(--line)' });
      p.forEach(d => pe.append(el('div', { class: 'd', 'data-k': String(d), style: `width:${28 + d * (62 / n)}%;background:hsl(${d * 360 / (n + 1)} 70% 45%)`, text: String(d) }))); wrap.append(pe); }); });
    ui.showScore([['Moves', moves], ['Best possible', (1 << n) - 1]]); ui.undoEnabled(hist.length > 0);
  }
  function tap(i) {
    if (sel === null) { if (!pegs[i].length) return; sel = i; render(); return; } if (sel === i) { sel = null; render(); return; }
    const d = pegs[sel][pegs[sel].length - 1], tp = pegs[i][pegs[i].length - 1]; if (tp && tp < d) { ui.toast('A disc cannot go on a smaller one'); sel = null; render(); return; }
    ui.markLive(); hist.push(JSON.stringify(pegs)); pegs[sel].pop(); pegs[i].push(d); sel = null; moves++; render();
    if (pegs[2].length === n) { const best = (1 << n) - 1; ui.record(true, { metric: moves, label: 'Fewest moves', lower: true }); ui.confetti(); ui.win(moves === best ? 'Perfect! 🏆' : 'Solved! 🎉', `<p>${moves} moves (the minimum is ${best}).</p>`); }
  }
  function undo() { if (!hist.length) return; pegs = JSON.parse(hist.pop()); moves = Math.max(0, moves - 1); sel = null; render(); }
  window.__hn = { get pegs() { return pegs; }, tap, get n() { return n; } };
  ui.onNew(newGame); newGame();
};
