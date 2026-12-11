/* TriPeaks Solitaire — clear three peaks; play a card one higher or lower than the one on the waste */
Game.start = function (ui) {
  const { shuffle } = SEL;
  ui.rules('');
  const t = new Cards.Table(ui.root, { cols: 10, gap: 3, onResize: () => render() });
  const POS = []; [[1.5, 4.5, 7.5], [1, 2, 4, 5, 7, 8], [.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]].forEach((row, r) => row.forEach(x => POS.push({ r, x })));
  let S, hist = [], streak = 0;
  const covers = i => POS.map((p, j) => ({ p, j })).filter(o => o.p.r === POS[i].r + 1 && Math.abs(o.p.x - POS[i].x) === .5).map(o => o.j);
  const isFree = i => S.pk[i] && covers(i).every(j => !S.pk[j]);
  const adj = (a, b) => { const d = Math.abs(a - b); return d === 1 || d === 12; };
  function newGame() {
    const deck = shuffle(Cards.makeDeck()).map(c => ({ id: c.id, r: c.r, s: c.s })); S = { pk: POS.map(() => deck.pop()), stock: [], waste: [], moves: 0 }; S.waste.push(deck.pop()); S.stock = deck;
    hist = []; streak = 0; ui.live = false; ui.setUndo(undo); t.clear(); render(); ui.status('Tap a card one higher or lower than the open card.');
  }
  const snap = () => hist.push(JSON.stringify(S)); function undo() { if (!hist.length) return; S = JSON.parse(hist.pop()); render(); }
  const top = () => S.waste[S.waste.length - 1];
  const moves = () => POS.map((_, i) => i).filter(i => isFree(i) && adj(S.pk[i].r, top().r));
  function tap(id) { const i = S.pk.findIndex(c => c && c.id === id); if (i < 0 || !isFree(i) || !adj(S.pk[i].r, top().r)) return; ui.markLive(); snap(); S.waste.push(S.pk[i]); S.pk[i] = null; S.moves++; streak++; after(); }
  function draw() { if (!S.stock.length) return; ui.markLive(); snap(); S.waste.push(S.stock.pop()); S.moves++; streak = 0; after(); }
  function after() {
    render(); if (S.pk.every(c => !c)) { ui.record(true, { metric: S.stock.length, label: 'Most cards left in stock' }); ui.confetti(); ui.win('All peaks cleared! 🎉', `<p>${S.stock.length} cards left in the stock.</p>`); return; }
    if (!S.stock.length && !moves().length) { ui.record(false); ui.lose('No more moves', `<p>${S.pk.filter(Boolean).length} cards left on the peaks.</p>`); }
  }
  function render() {
    if (!S) return; const cw = t.cw, ch = t.ch, ov = Math.round(ch * 0.5), topY = 6, unit = cw + t.gap, base = t.colX(0), items = [], slots = [];
    POS.forEach((p, i) => { const c = S.pk[i]; if (!c) return; items.push({ c, x: Math.round(base + p.x * unit), y: topY + p.r * ov, z: p.r + 1, up: isFree(i), dim: false, hl: false }); });
    const y2 = topY + 3 * ov + ch + 16;
    S.stock.forEach((c, i) => items.push({ c, x: t.colX(3), y: y2, z: i + 1, up: false })); slots.push({ id: 'stock', x: t.colX(3), y: y2, w: cw, h: ch, label: '↻', drop: false });
    S.waste.forEach((c, i) => items.push({ c, x: t.colX(5), y: y2, z: i + 1, up: true })); slots.push({ id: 'waste', x: t.colX(5), y: y2, w: cw, h: ch, drop: false, outline: false });
    t.setSlots(slots); t.setHeight(y2 + ch + 10); t.sync(items);
    ui.showScore([['Moves', S.moves], ['Stock', S.stock.length], ['Streak', streak]]); ui.undoEnabled(hist.length > 0);
  }
  t.enable({ getGroup: () => null, onTap: tap, onSlotTap: id => { if (id === 'stock') draw(); }, render });
  window.__tp = { get S() { return S; }, POS, isFree, moves, tap, draw, adj };
  ui.onNew(newGame); newGame();
};
