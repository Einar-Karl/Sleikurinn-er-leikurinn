/* Pyramid Solitaire — remove pairs that add up to 13 (a King alone) */
Game.start = function (ui) {
  const { shuffle } = SEL;
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.rules('');
  const t = new Cards.Table(ui.root, { cols: 7, gap: 6, onResize: () => render() });
  let S, sel = null, hist = [];
  const val = c => c.r;
  // pyramid card (row r, index i) is covered by (r+1,i) and (r+1,i+1)
  const key = (r, i) => r * 10 + i;
  const covered = (r, i) => r < 6 && (S.pyr[key(r + 1, i)] || S.pyr[key(r + 1, i + 1)]);
  function newGame() {
    const deck = shuffle(Cards.makeDeck()).map(c => ({ id: c.id, r: c.r, s: c.s })); S = { pyr: {}, stock: [], waste: [], recycles: { easy: 3, medium: 2, hard: 1 }[ui.opt('lv')] || 2, moves: 0 };
    for (let r = 0; r < 7; r++) for (let i = 0; i <= r; i++) S.pyr[key(r, i)] = deck.pop(); S.stock = deck; sel = null; hist = []; ui.live = false; ui.setUndo(undo); t.clear(); render();
    ui.status('Remove pairs that add up to 13. Kings go on their own.');
  }
  const free = () => { const out = []; for (let r = 0; r < 7; r++) for (let i = 0; i <= r; i++) { const c = S.pyr[key(r, i)]; if (c && !covered(r, i)) out.push(c); } if (S.waste.length) out.push(S.waste[S.waste.length - 1]); return out; };
  const snap = () => hist.push(JSON.stringify(S));
  function undo() { if (!hist.length) return; S = JSON.parse(hist.pop()); sel = null; render(); }
  function remove(c) { for (const k of Object.keys(S.pyr)) if (S.pyr[k] && S.pyr[k].id === c.id) delete S.pyr[k]; S.waste = S.waste.filter(x => x.id !== c.id); }
  function pick(id) {
    const c = free().find(x => x.id === id); if (!c) return; ui.markLive();
    if (sel && sel.id === c.id) { sel = null; render(); return; }
    if (val(c) === 13) { snap(); remove(c); S.moves++; sel = null; return after(); }
    if (sel && val(sel) + val(c) === 13) { snap(); remove(sel); remove(c); S.moves++; sel = null; return after(); }
    sel = c; render();
  }
  function draw() {
    if (S.stock.length) { snap(); S.waste.push(S.stock.pop()); sel = null; S.moves++; } else if (S.recycles > 0 && S.waste.length) { snap(); S.stock = S.waste.reverse(); S.waste = []; S.recycles--; sel = null; ui.toast('Stock turned over — ' + S.recycles + ' left'); } else return;
    after();
  }
  function stuck() { if (S.stock.length || (S.recycles > 0 && S.waste.length)) return false; const f = free(); if (f.some(c => val(c) === 13)) return false; for (let a = 0; a < f.length; a++) for (let b = a + 1; b < f.length; b++) if (val(f[a]) + val(f[b]) === 13) return false; return true; }
  function after() {
    render();
    if (!Object.values(S.pyr).some(Boolean)) { ui.record(true, { metric: S.moves, label: 'Fewest moves', lower: true }); ui.confetti(); ui.win('Pyramid cleared! 🎉', '<p>You removed every card.</p>'); return; }
    if (stuck()) { const left = Object.values(S.pyr).filter(Boolean).length; ui.record(false); ui.lose('No more moves', `<p>${left} cards left in the pyramid.</p>`); }
  }
  function render() {
    if (!S) return; const cw = t.cw, ch = t.ch, ov = Math.round(ch * 0.46), topY = 6, step = (cw + t.gap) / 2, base = t.colX(0);
    const items = [], slots = [];
    for (let r = 0; r < 7; r++) for (let i = 0; i <= r; i++) { const c = S.pyr[key(r, i)]; if (!c) continue; const x = Math.round(base + (6 - r) * step + i * (cw + t.gap)); const free_ = !covered(r, i); items.push({ c, x, y: topY + r * ov, z: r + 1, up: true, sel: sel && sel.id === c.id, dim: !free_ }); }
    const y2 = topY + 6 * ov + ch + 14;
    S.stock.forEach((c, i) => items.push({ c, x: t.colX(2), y: y2, z: i + 1, up: false })); slots.push({ id: 'stock', x: t.colX(2), y: y2, w: cw, h: ch, label: '↻', drop: false });
    S.waste.forEach((c, i) => items.push({ c, x: t.colX(4), y: y2, z: i + 1, up: true, sel: sel && sel.id === c.id })); slots.push({ id: 'waste', x: t.colX(4), y: y2, w: cw, h: ch, drop: false, outline: false });
    t.setSlots(slots); t.setHeight(y2 + ch + 10); t.sync(items);
    ui.showScore([['Moves', S.moves], ['Stock', S.stock.length], ['Turn-overs', S.recycles]]); ui.undoEnabled(hist.length > 0);
  }
  t.enable({ getGroup: () => null, onTap: pick, onSlotTap: id => { if (id === 'stock') draw(); }, render });
  window.__py = { get S() { return S; }, free, pick, draw, stuck, after };
  ui.onNew(newGame); newGame();
};
