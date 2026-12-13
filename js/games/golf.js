/* Golf Solitaire — clear seven columns by playing cards one higher or lower than the open card */
Game.start = function (ui) {
  const { shuffle } = SEL;
  ui.rules('');
  ui.option('wrap', 'King and Ace', [['no', 'No wrap (classic)'], ['yes', 'Wrap K–A (easier)']], 'no');
  const t = new Cards.Table(ui.root, { cols: 7, gap: 4, onResize: () => render() });
  let S, hist = [];
  const adj = (a, b) => { const d = Math.abs(a - b); return d === 1 || (ui.opt('wrap') === 'yes' && d === 12); };
  function newGame() {
    const deck = shuffle(Cards.makeDeck()).map(c => ({ id: c.id, r: c.r, s: c.s }));
    S = { cols: Array.from({ length: 7 }, () => deck.splice(0, 5)), waste: [deck.pop()], stock: deck, moves: 0 };
    hist = []; ui.live = false; ui.setUndo(undo); t.clear(); render(); ui.status('Tap the bottom card of a column if it is one higher or lower than the open card.');
  }
  const snap = () => hist.push(JSON.stringify(S)); function undo() { if (!hist.length) return; S = JSON.parse(hist.pop()); render(); }
  const top = () => S.waste[S.waste.length - 1];
  const left = () => S.cols.reduce((a, c) => a + c.length, 0);
  const moves = () => S.cols.map((c, i) => i).filter(i => S.cols[i].length && adj(S.cols[i][S.cols[i].length - 1].r, top().r));
  function tap(id) {
    const i = S.cols.findIndex(c => c.length && c[c.length - 1].id === id); if (i < 0 || !adj(S.cols[i][S.cols[i].length - 1].r, top().r)) return;
    ui.markLive(); snap(); S.waste.push(S.cols[i].pop()); S.moves++; after();
  }
  function draw() { if (!S.stock.length) return; ui.markLive(); snap(); S.waste.push(S.stock.pop()); S.moves++; after(); }
  function after() {
    render(); const n = left();
    if (!n) { ui.record(true, { metric: S.stock.length, label: 'Most cards left in stock' }); ui.win('All columns cleared! 🎉', `<p>${S.stock.length} cards left in the stock.</p>`); return; }
    if (!S.stock.length && !moves().length) { ui.record(false, { metric: -n, label: 'Best score' }); ui.lose('No more moves', `<p>${n} cards left in the columns.</p>`); }
  }
  function render() {
    if (!S) return; const cw = t.cw, ch = t.ch, ov = Math.max(18, Math.round(ch * 0.3)), items = [], slots = [];
    S.cols.forEach((col, i) => col.forEach((c, k) => items.push({ c, x: t.colX(i), y: 6 + k * ov, z: k + 1, up: true, dim: k < col.length - 1 })));
    const y2 = 6 + 4 * ov + ch + 18;
    S.stock.forEach((c, i) => items.push({ c, x: t.colX(2), y: y2, z: i + 1, up: false })); slots.push({ id: 'stock', x: t.colX(2), y: y2, w: cw, h: ch, label: '↻', drop: false });
    S.waste.forEach((c, i) => items.push({ c, x: t.colX(4), y: y2, z: i + 1, up: true })); slots.push({ id: 'waste', x: t.colX(4), y: y2, w: cw, h: ch, drop: false, outline: false });
    t.setSlots(slots); t.setHeight(y2 + ch + 10); t.sync(items);
    ui.showScore([['Moves', S.moves], ['Stock', S.stock.length], ['Left', left()]]); ui.undoEnabled(hist.length > 0);
  }
  t.enable({ getGroup: () => null, onTap: tap, onSlotTap: id => { if (id === 'stock') draw(); }, render });
  window.__gf = { get S() { return S; }, moves, tap, draw, adj, left };
  ui.onNew(newGame); newGame();
};
