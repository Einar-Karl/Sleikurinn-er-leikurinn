/* Klondike Solitaire */
Game.start = function (ui) {
  const { shuffle, sleep } = SEL;
  const isRed = Cards.isRed;
  ui.rules(`<p><b>Goal:</b> move all 52 cards to the four foundations, built up by suit from Ace to King.</p>
  <ul><li>Build the tableau <b>down</b> in <b>alternating colours</b> (red 6 on black 7).</li>
  <li>Only a <b>King</b> (or a stack starting with a King) can go on an empty column.</li>
  <li>Click the stock to turn over cards. When it's empty, click it again to recycle the waste.</li>
  <li><b>Tap</b> a card to send it to its best spot automatically, or <b>drag</b> it yourself.</li>
  <li>Scoring: +10 to foundation, +5 waste → tableau, +5 per card turned up, −15 foundation → tableau.</li></ul>`);
  ui.option('draw', 'Draw', [['1', '1 card'], ['3', '3 cards']], '1');

  let S, hist = [], busy = false, gen = 0, started = false;
  const t = new Cards.Table(ui.root, { cols: 7, gap: 8, onResize: () => render() });
  const draw = () => +ui.opt('draw') || 1;

  function newGame() {
    gen++; busy = false; started = false; hist = [];
    const deck = shuffle(Cards.makeDeck()).map(c => ({ id: c.id, r: c.r, s: c.s, up: false }));
    S = { stock: [], waste: [], fnd: [[], [], [], []], tab: [[], [], [], [], [], [], []], score: 0, moves: 0 };
    for (let i = 0; i < 7; i++) for (let j = 0; j <= i; j++) { const c = deck.pop(); c.up = j === i; S.tab[i].push(c); }
    S.stock = deck;
    ui.resetClock(); ui.live = false;
    ui.status('Tap the stock to draw. Tap or drag cards to move them.');
    t.clear();
    // deal animation: start everything on the stock pile
    const items = [];
    S.tab.forEach(col => col.forEach(c => items.push({ c, x: t.colX(0), y: 6, z: 1, up: false })));
    S.stock.forEach(c => items.push({ c, x: t.colX(0), y: 6, z: 1, up: false }));
    t.sync(items);
    setTimeout(render, 40);
  }

  function snapshot() { hist.push(JSON.stringify(S)); if (hist.length > 400) hist.shift(); }
  function undo() {
    if (busy || !hist.length) return;
    S = JSON.parse(hist.pop()); render();
  }
  ui.setUndo(undo);

  function find(id) {
    if (S.stock.some(c => c.id === id)) return { pile: 'stock' };
    let k = S.waste.findIndex(c => c.id === id); if (k >= 0) return { pile: 'waste', k };
    for (let i = 0; i < 4; i++) { k = S.fnd[i].findIndex(c => c.id === id); if (k >= 0) return { pile: 'f', i, k }; }
    for (let i = 0; i < 7; i++) { k = S.tab[i].findIndex(c => c.id === id); if (k >= 0) return { pile: 't', i, k }; }
    return null;
  }
  const top = p => p[p.length - 1];
  function canFound(f, c) { const p = S.fnd[f]; if (!p.length) return c.r === 1; const tp = top(p); return tp.s === c.s && c.r === tp.r + 1; }
  function canTab(col, c) { const p = S.tab[col]; if (!p.length) return c.r === 13; const tp = top(p); return tp.up && isRed(tp.s) !== isRed(c.s) && tp.r === c.r + 1; }
  function cardsOf(src) {
    if (src.pile === 'waste') return [top(S.waste)];
    if (src.pile === 'f') return [top(S.fnd[src.i])];
    return S.tab[src.i].slice(src.k);
  }
  function groupFor(src) {
    if (src.pile === 'stock') return null;
    if (src.pile === 'waste') return src.k === S.waste.length - 1 ? [top(S.waste)] : null;
    if (src.pile === 'f') return src.k === S.fnd[src.i].length - 1 ? [top(S.fnd[src.i])] : null;
    const c = S.tab[src.i][src.k]; return c.up ? S.tab[src.i].slice(src.k) : null;
  }

  function begin() { if (!started) { started = true; ui.markLive(); ui.startClock(); } }
  function move(src, dst, noSnap) {
    begin();
    if (!noSnap) snapshot();
    let cards;
    if (src.pile === 'waste') cards = [S.waste.pop()];
    else if (src.pile === 'f') cards = [S.fnd[src.i].pop()];
    else cards = S.tab[src.i].splice(src.k);
    if (dst.pile === 'f') S.fnd[dst.i].push(...cards); else S.tab[dst.i].push(...cards);
    let d = 0;
    if (dst.pile === 'f') d += 10; else if (src.pile === 'waste') d += 5; else if (src.pile === 'f') d -= 15;
    if (src.pile === 't') { const tp = top(S.tab[src.i]); if (tp && !tp.up) { tp.up = true; d += 5; } }
    S.score = Math.max(0, S.score + d); S.moves++;
  }

  function drawStock() {
    if (busy) return;
    if (S.stock.length) {
      begin(); snapshot();
      const n = Math.min(draw(), S.stock.length);
      for (let i = 0; i < n; i++) { const c = S.stock.pop(); c.up = true; S.waste.push(c); }
      S.moves++;
    } else if (S.waste.length) {
      begin(); snapshot();
      while (S.waste.length) { const c = S.waste.pop(); c.up = false; S.stock.push(c); }
      if (draw() === 1) S.score = Math.max(0, S.score - 100);
      S.moves++;
    } else return;
    render(); check();
  }

  function smartMove(src) {
    const grp = groupFor(src);
    if (!grp) return false;
    const c = grp[0];
    if (grp.length === 1 && src.pile !== 'f') {
      for (let f = 0; f < 4; f++) if (canFound(f, c)) { move(src, { pile: 'f', i: f }); return true; }
    }
    let empty = -1;
    for (let col = 0; col < 7; col++) {
      if (src.pile === 't' && col === src.i) continue;
      if (!canTab(col, c)) continue;
      if (!S.tab[col].length) { if (empty < 0 && !(src.pile === 't' && src.k === 0)) empty = col; continue; }
      move(src, { pile: 't', i: col }); return true;
    }
    if (empty >= 0) { move(src, { pile: 't', i: empty }); return true; }
    return false;
  }

  function onTap(id) {
    if (busy) return;
    const src = find(id); if (!src) return;
    if (src.pile === 'stock') return drawStock();
    if (smartMove(src)) { render(); check(); }
  }
  function onDrop(ids, slotId) {
    if (busy || !slotId) return;
    const src = find(ids[0]); if (!src) return;
    const grp = groupFor(src); if (!grp) return;
    const kind = slotId[0], i = +slotId.slice(1);
    if (kind === 'f') { if (grp.length === 1 && canFound(i, grp[0]) && !(src.pile === 'f' && src.i === i)) move(src, { pile: 'f', i }); }
    else if (kind === 't') { if (!(src.pile === 't' && src.i === i) && canTab(i, grp[0])) move(src, { pile: 't', i }); }
    check();
  }
  t.enable({
    getGroup: id => { if (busy) return null; const s = find(id); const g = s && groupFor(s); return g ? g.map(c => c.id) : null; },
    onDrop, onTap, onSlotTap: id => { if (id === 'stock') drawStock(); }, render: () => render(),
  });

  function render() {
    if (!S) return;
    const cw = t.cw, ch = t.ch, topY = 6;
    const tabY = topY + ch + Math.round(ch * 0.2);
    const dn = Math.round(ch * (t.small ? 0.13 : 0.15)), upo = Math.round(ch * (t.small ? 0.27 : 0.3));
    const items = [], slots = [];
    S.stock.forEach((c, i) => items.push({ c, x: t.colX(0), y: topY, z: i + 1, up: false }));
    slots.push({ id: 'stock', x: t.colX(0), y: topY, w: cw, h: ch, label: '↻', drop: false });
    const wn = S.waste.length, fan = draw() === 3 ? Math.round(cw * 0.24) : 0;
    S.waste.forEach((c, i) => { const rank = wn - 1 - i; items.push({ c, x: t.colX(1) + (fan && rank < 3 ? fan * (Math.min(3, wn) - 1 - rank) : 0), y: topY, z: i + 1, up: true }); });
    slots.push({ id: 'waste', x: t.colX(1), y: topY, w: cw, h: ch, drop: false, outline: false });
    for (let f = 0; f < 4; f++) {
      S.fnd[f].forEach((c, i) => items.push({ c, x: t.colX(3 + f), y: topY, z: i + 1, up: true }));
      slots.push({ id: 'f' + f, x: t.colX(3 + f), y: topY, w: cw, h: ch, label: 'A' });
    }
    let maxB = tabY + ch;
    for (let col = 0; col < 7; col++) {
      let y = tabY;
      S.tab[col].forEach((c, i) => { items.push({ c, x: t.colX(col), y, z: i + 1, up: c.up }); y += c.up ? upo : dn; });
      const bottom = S.tab[col].length ? y - (S.tab[col].at(-1).up ? upo : dn) + ch : tabY + ch;
      maxB = Math.max(maxB, bottom);
      slots.push({ id: 't' + col, x: t.colX(col), y: tabY, w: cw, h: Math.max(ch, bottom - tabY), label: 'K' });
    }
    t.setSlots(slots);
    t.sync(items);
    t.setHeight(Math.max(maxB + 30, tabY + ch * 3));
    ui.showScore([['Score', S.score], ['Moves', S.moves]]);
    ui.undoEnabled(hist.length > 0 && !busy);
  }

  function check() {
    if (S.fnd.every(f => f.length === 13)) {
      ui.stopClock();
      const s = ui.record(true, { metric: S.score, label: 'Best score' });
      setTimeout(() => ui.win('You won! 🎉', `<p>Score <b>${S.score}</b> in <b>${S.moves}</b> moves, ${SEL.fmtTime(ui.elapsed())}.</p>`), 450);
      return;
    }
    if (!S.stock.length && !S.waste.length && S.tab.every(col => col.every(c => c.up))) autoFinish();
  }
  async function autoFinish() {
    if (busy) return; busy = true; const g = gen;
    ui.status('Auto-completing…');
    for (;;) {
      await sleep(110); if (g !== gen) return;
      let moved = false;
      for (let col = 0; col < 7 && !moved; col++) {
        const c = top(S.tab[col]); if (!c) continue;
        for (let f = 0; f < 4; f++) if (canFound(f, c)) { move({ pile: 't', i: col, k: S.tab[col].length - 1 }, { pile: 'f', i: f }, true); moved = true; break; }
      }
      if (!moved) break;
      render();
      if (S.fnd.every(f => f.length === 13)) break;
    }
    busy = false; render(); if (S.fnd.every(f => f.length === 13)) check();
  }

  window.__T = { get S() { return S; }, set S(v) { S = v; }, render, check, find };
  ui.onNew(newGame);
  newGame();
};
