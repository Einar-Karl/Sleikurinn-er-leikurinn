/* Spider Solitaire */
Game.start = function (ui) {
  const { shuffle, sleep } = SEL;
  ui.rules(`<p><b>Goal:</b> build eight complete runs from King down to Ace in the same suit. Each finished run is removed from the table.</p>
  <ul><li>Move a card (or a run of the <b>same suit</b>, descending) onto a card one rank higher — any suit.</li>
  <li>Any card or run can move to an empty column.</li>
  <li>Click the stock to deal one new card onto every column. You can't deal while a column is empty.</li>
  <li>Choose 1, 2 or 4 suits: fewer suits is much easier.</li>
  <li>Score starts at 500, −1 per move, +100 per finished run.</li></ul>`);
  ui.option('suits', 'Suits', [['1', '1 suit (easy)'], ['2', '2 suits (medium)'], ['4', '4 suits (hard)']], '1', { ladder: ['1', '2', '4'] });

  let S, hist = [], busy = false, started = false;
  const t = new Cards.Table(ui.root, { cols: 10, gap: 4, onResize: () => render() });
  const top = p => p[p.length - 1];

  function newGame() {
    busy = false; started = false; hist = [];
    const ns = +ui.opt('suits') || 1;
    const deck = shuffle(Cards.makeDeck(8 / ns, [0, 1, 2, 3].slice(0, ns))).map(c => ({ id: c.id, r: c.r, s: c.s, up: false }));
    S = { tab: Array.from({ length: 10 }, () => []), stock: [], done: [], score: 500, moves: 0 };
    for (let i = 0; i < 54; i++) S.tab[i % 10].push(deck.pop());
    S.tab.forEach(col => { top(col).up = true; });
    S.stock = deck;
    ui.resetClock(); ui.live = false;
    ui.status('Build King → Ace runs in one suit. Click the stock to deal.');
    t.clear();
    const items = [];
    S.tab.forEach(col => col.forEach(c => items.push({ c, x: t.colX(9), y: 6, z: 1, up: false })));
    S.stock.forEach(c => items.push({ c, x: t.colX(9), y: 6, z: 1, up: false }));
    t.sync(items); setTimeout(render, 40);
  }
  function snapshot() { hist.push(JSON.stringify(S)); if (hist.length > 300) hist.shift(); }
  ui.setUndo(() => { if (busy || !hist.length) return; S = JSON.parse(hist.pop()); render(); });

  function find(id) {
    if (S.stock.some(c => c.id === id)) return { pile: 'stock' };
    for (let i = 0; i < 10; i++) { const k = S.tab[i].findIndex(c => c.id === id); if (k >= 0) return { pile: 't', i, k }; }
    return null;
  }
  function group(src) {
    if (src.pile !== 't') return null;
    const col = S.tab[src.i], c = col[src.k];
    if (!c.up) return null;
    for (let j = src.k + 1; j < col.length; j++) if (col[j].s !== col[j - 1].s || col[j].r !== col[j - 1].r - 1) return null;
    return col.slice(src.k);
  }
  const canDrop = (i, c) => { const p = S.tab[i]; return !p.length || (top(p).r === c.r + 1); };
  function begin() { if (!started) { started = true; ui.markLive(); ui.startClock(); } }

  function move(src, i) {
    begin(); snapshot();
    const cards = S.tab[src.i].splice(src.k);
    S.tab[i].push(...cards);
    const tp = top(S.tab[src.i]); if (tp && !tp.up) tp.up = true;
    S.moves++; S.score = Math.max(0, S.score - 1);
    removeRuns();
  }
  function removeRuns() {
    for (let i = 0; i < 10; i++) {
      const col = S.tab[i];
      if (col.length < 13) continue;
      const run = col.slice(-13);
      if (run.every((c, j) => c.up && c.s === run[0].s && c.r === 13 - j)) {
        col.splice(-13); S.done.push(run[0]); S.score += 100;
        const tp = top(col); if (tp && !tp.up) tp.up = true;
      }
    }
  }
  function deal() {
    if (busy) return;
    if (!S.stock.length) return ui.toast('No more cards in the stock');
    if (S.tab.some(c => !c.length)) return ui.toast('Fill every empty column before dealing');
    begin(); snapshot();
    for (let i = 0; i < 10; i++) { const c = S.stock.pop(); c.up = true; S.tab[i].push(c); }
    S.moves++; removeRuns(); render(); check();
  }
  function smart(src) {
    const g = group(src); if (!g) return false;
    const c = g[0]; let best = -1, bestScore = -1, empty = -1;
    for (let i = 0; i < 10; i++) {
      if (i === src.i || !canDrop(i, c)) continue;
      const p = S.tab[i];
      if (!p.length) { if (empty < 0 && src.k > 0) empty = i; continue; }
      const sc = top(p).s === c.s ? 2 : 1;
      if (sc > bestScore) { best = i; bestScore = sc; }
    }
    if (best < 0) best = empty;
    if (best < 0) return false;
    move(src, best); return true;
  }
  t.enable({
    getGroup: id => { if (busy) return null; const s = find(id); const g = s && group(s); return g ? g.map(c => c.id) : null; },
    onTap: id => { if (busy) return; const s = find(id); if (!s) return; if (s.pile === 'stock') return deal(); if (smart(s)) { render(); check(); } },
    onSlotTap: id => { if (id === 'stock') deal(); },
    onDrop: (ids, slot) => {
      if (busy || !slot || slot[0] !== 't') return;
      const s = find(ids[0]); const i = +slot.slice(1);
      if (s && s.pile === 't' && s.i !== i && canDrop(i, S.tab[s.i][s.k])) { move(s, i); check(); }
    },
    render: () => render(),
  });

  function render() {
    if (!S) return;
    const cw = t.cw, ch = t.ch, topY = 6, tabY = topY + ch + 14;
    const dn = Math.round(ch * 0.1), upo = Math.round(ch * (t.small ? 0.23 : 0.27));
    const items = [], slots = [];
    for (let k = 0; k < 8; k++) slots.push({ id: 'd' + k, x: t.colX(k), y: topY, w: cw, h: ch, drop: false, label: k < S.done.length ? '' : '♠', cls: 'sm' });
    S.done.forEach((c, k) => items.push({ c, x: t.colX(k), y: topY, z: 1, up: true }));
    const step = Math.round(cw * 0.16);
    S.stock.forEach((c, i) => items.push({ c, x: t.colX(9) - Math.floor((S.stock.length - 1 - i) / 10) * step, y: topY, z: i + 1, up: false }));
    slots.push({ id: 'stock', x: t.colX(9) - 4 * step, y: topY, w: cw + 4 * step, h: ch, outline: false, drop: false });
    let maxB = tabY + ch;
    for (let col = 0; col < 10; col++) {
      let y = tabY;
      S.tab[col].forEach((c, i) => { items.push({ c, x: t.colX(col), y, z: i + 1, up: c.up }); y += c.up ? upo : dn; });
      const last = S.tab[col].length ? S.tab[col].at(-1) : null;
      const bottom = last ? y - (last.up ? upo : dn) + ch : tabY + ch;
      maxB = Math.max(maxB, bottom);
      slots.push({ id: 't' + col, x: t.colX(col), y: tabY, w: cw, h: Math.max(ch, bottom - tabY) });
    }
    t.setSlots(slots); t.sync(items);
    t.setHeight(Math.max(maxB + 30, tabY + ch * 3));
    ui.showScore([['Score', S.score], ['Runs', S.done.length + '/8'], ['Deals left', S.stock.length / 10]]);
    ui.undoEnabled(hist.length > 0 && !busy);
  }
  function check() {
    if (S.done.length === 8) {
      ui.stopClock(); ui.record(true, { metric: S.score, label: 'Best score' });
      setTimeout(() => ui.win('You won! 🕷️', `<p>Score <b>${S.score}</b> in <b>${S.moves}</b> moves, ${SEL.fmtTime(ui.elapsed())}.</p>`), 450);
    }
  }
  window.__T = { get S() { return S; }, set S(v) { S = v; }, render, check, find };
  ui.onNew(newGame); newGame();
};
