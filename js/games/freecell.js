/* FreeCell */
Game.start = function (ui) {
  const { shuffle, sleep } = SEL;
  const isRed = Cards.isRed;
  ui.rules(`<p><b>Goal:</b> move all cards to the four foundations, building each suit up from Ace to King.</p>
  <ul><li>All cards are face up. Plan ahead — nearly every deal can be won.</li>
  <li>Build the tableau <b>down</b> in <b>alternating colours</b>.</li>
  <li>The four <b>free cells</b> each hold one card. Empty ones help you move several cards at once.</li>
  <li>You can move a sequence of up to (free cells + 1) × 2<sup>empty columns</sup> cards.</li>
  <li><b>Tap</b> a card to move it automatically, or drag. Safe cards go to the foundations by themselves.</li></ul>`);

  let S, hist = [], busy = false, gen = 0, started = false;
  const t = new Cards.Table(ui.root, { cols: 8, gap: 8, onResize: () => render() });
  const top = p => p[p.length - 1];

  function newGame() {
    gen++; busy = false; started = false; hist = [];
    const deck = shuffle(Cards.makeDeck()).map(c => ({ id: c.id, r: c.r, s: c.s }));
    S = { tab: Array.from({ length: 8 }, () => []), cells: [null, null, null, null], fnd: [[], [], [], []], moves: 0 };
    deck.forEach((c, i) => S.tab[i % 8].push(c));
    ui.resetClock(); ui.live = false;
    ui.status('Tap a card to move it, or drag it.');
    t.clear();
    const items = []; deck.forEach(c => items.push({ c, x: t.colX(3), y: 6, z: 1, up: true }));
    t.sync(items); setTimeout(render, 40);
  }
  function snapshot() { hist.push(JSON.stringify(S)); }
  ui.setUndo(() => { if (busy || !hist.length) return; S = JSON.parse(hist.pop()); render(); });

  function find(id) {
    for (let i = 0; i < 4; i++) if (S.cells[i] && S.cells[i].id === id) return { pile: 'c', i };
    for (let i = 0; i < 4; i++) { const k = S.fnd[i].findIndex(c => c.id === id); if (k >= 0) return { pile: 'f', i, k }; }
    for (let i = 0; i < 8; i++) { const k = S.tab[i].findIndex(c => c.id === id); if (k >= 0) return { pile: 't', i, k }; }
    return null;
  }
  function group(src) {
    if (src.pile === 'c') return [S.cells[src.i]];
    if (src.pile !== 't') return null;
    const col = S.tab[src.i];
    for (let j = src.k + 1; j < col.length; j++) if (isRed(col[j].s) === isRed(col[j - 1].s) || col[j].r !== col[j - 1].r - 1) return null;
    return col.slice(src.k);
  }
  const freeCells = () => S.cells.filter(c => !c).length;
  const emptyCols = () => S.tab.filter(c => !c.length).length;
  const maxMove = toEmpty => (freeCells() + 1) * Math.pow(2, emptyCols() - (toEmpty ? 1 : 0));
  function canFound(f, c) { const p = S.fnd[f]; if (!p.length) return c.r === 1; return top(p).s === c.s && c.r === top(p).r + 1; }
  function canTab(i, c, n, src) {
    const p = S.tab[i];
    if (src && src.pile === 't' && src.i === i) return false;
    if (!p.length) return n <= maxMove(true);
    return isRed(top(p).s) !== isRed(c.s) && top(p).r === c.r + 1 && n <= maxMove(false);
  }
  function remove(src) {
    if (src.pile === 'c') { const c = S.cells[src.i]; S.cells[src.i] = null; return [c]; }
    return S.tab[src.i].splice(src.k);
  }
  function begin() { if (!started) { started = true; ui.markLive(); ui.startClock(); } }
  function moveTo(src, dst) {
    begin(); snapshot();
    const cards = remove(src);
    if (dst.pile === 'f') S.fnd[dst.i].push(cards[0]);
    else if (dst.pile === 'c') S.cells[dst.i] = cards[0];
    else S.tab[dst.i].push(...cards);
    S.moves++;
  }
  function tryMove(src, dst) {
    const g = group(src); if (!g) return false;
    if (dst.pile === 'f') { if (g.length === 1 && src.pile !== 'f' && canFound(dst.i, g[0])) { moveTo(src, dst); return true; } return false; }
    if (dst.pile === 'c') { if (g.length === 1 && !S.cells[dst.i]) { moveTo(src, dst); return true; } return false; }
    if (canTab(dst.i, g[0], g.length, src)) { moveTo(src, dst); return true; }
    if (dst.pile === 't' && g.length > 1 && canTab(dst.i, g[0], 1, src)) ui.toast('Not enough free cells / columns to move that many cards');
    return false;
  }
  function smart(src) {
    const g = group(src); if (!g) return false;
    if (g.length === 1) for (let f = 0; f < 4; f++) if (tryMove(src, { pile: 'f', i: f })) return true;
    for (let i = 0; i < 8; i++) if (S.tab[i].length && canTab(i, g[0], g.length, src)) { moveTo(src, { pile: 't', i }); return true; }
    if (g.length === 1 && src.pile !== 'c') for (let i = 0; i < 4; i++) if (!S.cells[i]) { moveTo(src, { pile: 'c', i }); return true; }
    if (!(src.pile === 't' && src.k === 0)) for (let i = 0; i < 8; i++) if (!S.tab[i].length && canTab(i, g[0], g.length, src)) { moveTo(src, { pile: 't', i }); return true; }
    ui.toast('No move available for that card');
    return false;
  }
  t.enable({
    getGroup: id => { if (busy) return null; const s = find(id); if (!s || s.pile === 'f') return null; const g = group(s); return g ? g.map(c => c.id) : null; },
    onTap: id => { if (busy) return; const s = find(id); if (s && s.pile !== 'f' && smart(s)) { render(); afterMove(); } },
    onDrop: (ids, slot) => {
      if (busy || !slot) return;
      const s = find(ids[0]); if (!s) return;
      if (tryMove(s, { pile: slot[0], i: +slot.slice(1) })) afterMove();
    },
    render: () => render(),
  });

  const foundRank = suit => { const p = S.fnd.find(f => f.length && f[0].s === suit); return p ? p.length : 0; };
  function safe(c) {
    if (c.r <= 2) return true;
    const opp = isRed(c.s) ? [0, 3] : [1, 2];
    return opp.every(s => foundRank(s) >= c.r - 1);
  }
  async function afterMove() {
    busy = true; const g = gen;
    for (;;) {
      render();
      await sleep(130); if (g !== gen) return;
      let did = false;
      const cands = [];
      S.tab.forEach((col, i) => { if (col.length) cands.push({ c: top(col), src: { pile: 't', i, k: col.length - 1 } }); });
      S.cells.forEach((c, i) => { if (c) cands.push({ c, src: { pile: 'c', i } }); });
      for (const { c, src } of cands) {
        if (!safe(c)) continue;
        for (let f = 0; f < 4; f++) if (canFound(f, c)) { const cards = remove(src); S.fnd[f].push(cards[0]); did = true; break; }
        if (did) break;
      }
      if (!did) break;
    }
    busy = false; render(); check();
  }

  function render() {
    if (!S) return;
    const cw = t.cw, ch = t.ch, topY = 6, tabY = topY + ch + 18;
    const upo = Math.round(ch * (t.small ? 0.24 : 0.29));
    const items = [], slots = [];
    for (let i = 0; i < 4; i++) {
      slots.push({ id: 'c' + i, x: t.colX(i), y: topY, w: cw, h: ch });
      if (S.cells[i]) items.push({ c: S.cells[i], x: t.colX(i), y: topY, z: 1, up: true });
      slots.push({ id: 'f' + i, x: t.colX(4 + i), y: topY, w: cw, h: ch, label: 'A' });
      S.fnd[i].forEach((c, k) => items.push({ c, x: t.colX(4 + i), y: topY, z: k + 1, up: true }));
    }
    let maxB = tabY + ch;
    for (let col = 0; col < 8; col++) {
      S.tab[col].forEach((c, i) => items.push({ c, x: t.colX(col), y: tabY + i * upo, z: i + 1, up: true }));
      const bottom = tabY + Math.max(0, S.tab[col].length - 1) * upo + ch;
      maxB = Math.max(maxB, bottom);
      slots.push({ id: 't' + col, x: t.colX(col), y: tabY, w: cw, h: bottom - tabY });
    }
    t.setSlots(slots); t.sync(items);
    t.setHeight(Math.max(maxB + 30, tabY + ch * 3));
    ui.showScore([['Moves', S.moves], ['Free cells', freeCells()]]);
    ui.undoEnabled(hist.length > 0 && !busy);
  }
  function check() {
    if (S.fnd.every(f => f.length === 13)) {
      ui.stopClock(); ui.record(true, { metric: Math.round(ui.elapsed()), label: 'Best time', lower: true, fmt: 'time' });
      setTimeout(() => ui.win('You won! 🧊', `<p><b>${S.moves}</b> moves in ${SEL.fmtTime(ui.elapsed())}.</p>`), 450);
    }
  }
  window.__T = { get S() { return S; }, set S(v) { S = v; }, render, check, find, afterMove };
  ui.onNew(newGame); newGame();
};
