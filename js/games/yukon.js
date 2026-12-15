/* Yukon Solitaire — like Klondike without a stock: any face-up card can move, together with everything on top of it */
Game.start = function (ui) {
  const { shuffle, sleep } = SEL;
  const isRed = Cards.isRed;
  ui.rules('');
  ui.option('var', 'Rules', [['yukon', 'Yukon (alternating colours)'], ['russian', 'Russian (same suit, harder)']], 'yukon');
  let S, hist = [], busy = false, gen = 0, started = false;
  const t = new Cards.Table(ui.root, { cols: 7, gap: 6, onResize: () => render() });
  const russian = () => ui.opt('var') === 'russian';
  function newGame() {
    gen++; busy = false; started = false; hist = [];
    const deck = shuffle(Cards.makeDeck()).map(c => ({ id: c.id, r: c.r, s: c.s, up: false }));
    S = { fnd: [[], [], [], []], tab: [[], [], [], [], [], [], []], moves: 0 };
    // column 1: one card; columns 2–7: i face-down cards with five face-up cards on top
    S.tab[0].push(Object.assign(deck.pop(), { up: true }));
    for (let i = 1; i < 7; i++) { for (let j = 0; j < i; j++) S.tab[i].push(deck.pop()); for (let j = 0; j < 5; j++) S.tab[i].push(Object.assign(deck.pop(), { up: true })); }
    ui.resetClock(); ui.live = false; t.clear(); render();
    ui.status('Move any face-up card, with all the cards on top of it. Build down in alternating colours.');
    if (russian()) ui.status('Russian rules: build down in the same suit.');
  }
  function snapshot() { hist.push(JSON.stringify(S)); if (hist.length > 400) hist.shift(); }
  function undo() { if (busy || !hist.length) return; S = JSON.parse(hist.pop()); render(); }
  ui.setUndo(undo);
  const top = p => p[p.length - 1];
  function find(id) {
    for (let i = 0; i < 4; i++) { const k = S.fnd[i].findIndex(c => c.id === id); if (k >= 0) return { pile: 'f', i, k }; }
    for (let i = 0; i < 7; i++) { const k = S.tab[i].findIndex(c => c.id === id); if (k >= 0) return { pile: 't', i, k }; }
    return null;
  }
  const canFound = (f, c) => { const p = S.fnd[f]; if (!p.length) return c.r === 1; const tp = top(p); return tp.s === c.s && c.r === tp.r + 1; };
  const fits = (tp, c) => tp.r === c.r + 1 && (russian() ? tp.s === c.s : isRed(tp.s) !== isRed(c.s));
  const canTab = (col, c) => { const p = S.tab[col]; if (!p.length) return c.r === 13; const tp = top(p); return tp.up && fits(tp, c); };
  function groupFor(src) {
    if (src.pile === 'f') return src.k === S.fnd[src.i].length - 1 ? [top(S.fnd[src.i])] : null;
    const c = S.tab[src.i][src.k]; return c.up ? S.tab[src.i].slice(src.k) : null; // in Yukon the cards above need not be in sequence
  }
  function begin() { if (!started) { started = true; ui.markLive(); ui.startClock(); } }
  function move(src, dst, noSnap) {
    begin(); if (!noSnap) snapshot();
    const cards = src.pile === 'f' ? [S.fnd[src.i].pop()] : S.tab[src.i].splice(src.k);
    if (dst.pile === 'f') S.fnd[dst.i].push(...cards); else S.tab[dst.i].push(...cards);
    if (src.pile === 't') { const tp = top(S.tab[src.i]); if (tp && !tp.up) tp.up = true; }
    S.moves++;
  }
  function smartMove(src) {
    const grp = groupFor(src); if (!grp) return false; const c = grp[0];
    if (grp.length === 1 && src.pile !== 'f') for (let f = 0; f < 4; f++) if (canFound(f, c)) { move(src, { pile: 'f', i: f }); return true; }
    let empty = -1;
    for (let col = 0; col < 7; col++) {
      if (src.pile === 't' && col === src.i) continue; if (!canTab(col, c)) continue;
      if (!S.tab[col].length) { if (empty < 0 && !(src.pile === 't' && src.k === 0)) empty = col; continue; }
      move(src, { pile: 't', i: col }); return true;
    }
    if (empty >= 0) { move(src, { pile: 't', i: empty }); return true; }
    return false;
  }
  function onTap(id) { if (busy) return; const src = find(id); if (src && smartMove(src)) { render(); check(); } }
  function onDrop(ids, slotId) {
    if (busy || !slotId) return; const src = find(ids[0]); if (!src) return; const grp = groupFor(src); if (!grp) return;
    const kind = slotId[0], i = +slotId.slice(1);
    if (kind === 'f') { if (grp.length === 1 && canFound(i, grp[0]) && !(src.pile === 'f' && src.i === i)) move(src, { pile: 'f', i }); }
    else if (kind === 't') { if (!(src.pile === 't' && src.i === i) && canTab(i, grp[0])) move(src, { pile: 't', i }); }
    check();
  }
  t.enable({ getGroup: id => { if (busy) return null; const s = find(id); const g = s && groupFor(s); return g ? g.map(c => c.id) : null; }, onDrop, onTap, render: () => render() });
  function render() {
    if (!S) return;
    const cw = t.cw, ch = t.ch, topY = 6, tabY = topY + ch + Math.round(ch * 0.2);
    const n = Math.max(...S.tab.map(c => c.length)), squeeze = n > 14 ? 14 / n : 1;
    const dn = Math.round(ch * 0.12), upo = Math.round(ch * (t.small ? 0.25 : 0.28) * squeeze);
    const items = [], slots = [];
    for (let f = 0; f < 4; f++) { S.fnd[f].forEach((c, i) => items.push({ c, x: t.colX(3 + f), y: topY, z: i + 1, up: true })); slots.push({ id: 'f' + f, x: t.colX(3 + f), y: topY, w: cw, h: ch, label: 'A' }); }
    let maxB = tabY + ch;
    for (let col = 0; col < 7; col++) {
      let y = tabY; S.tab[col].forEach((c, i) => { items.push({ c, x: t.colX(col), y, z: i + 1, up: c.up }); y += c.up ? upo : dn; });
      const bottom = S.tab[col].length ? y - (top(S.tab[col]).up ? upo : dn) + ch : tabY + ch; maxB = Math.max(maxB, bottom);
      slots.push({ id: 't' + col, x: t.colX(col), y: tabY, w: cw, h: Math.max(ch, bottom - tabY), label: 'K' });
    }
    t.setSlots(slots); t.sync(items); t.setHeight(Math.max(maxB + 30, tabY + ch * 3));
    ui.showScore([['Moves', S.moves], ['Foundation', S.fnd.reduce((a, f) => a + f.length, 0) + '/52']]); ui.undoEnabled(hist.length > 0 && !busy);
  }
  // is any useful move left? (foundation move, or a move onto another column that turns a card or empties a column)
  function anyMove() {
    for (let col = 0; col < 7; col++) {
      const p = S.tab[col]; if (!p.length) continue; if ([0, 1, 2, 3].some(f => canFound(f, top(p)))) return true;
      for (let k = 0; k < p.length; k++) { if (!p[k].up) continue; for (let d = 0; d < 7; d++) if (d !== col && canTab(d, p[k]) && !(k === 0 && !S.tab[d].length)) return true; }
    }
    return false;
  }
  function check() {
    render();
    if (S.fnd.every(f => f.length === 13)) {
      ui.stopClock(); ui.record(true, { metric: Math.round(ui.elapsed()), label: 'Best time', lower: true, fmt: 'time' });
      setTimeout(() => ui.win('You won! 🎉', `<p>${SEL.msg(`Solved in ${S.moves} moves, ${SEL.fmtTime(ui.elapsed())}.`)}</p>`), 450); return;
    }
    if (S.tab.every(col => col.every(c => c.up))) return autoFinish();
    if (!anyMove()) { ui.status('No more moves — undo or start a new game.'); }
  }
  async function autoFinish() {
    if (busy) return; busy = true; const g = gen; ui.status('Auto-completing…');
    for (;;) {
      await sleep(window.__fast ? 0 : 110); if (g !== gen) return; let moved = false;
      for (let col = 0; col < 7 && !moved; col++) { const c = top(S.tab[col]); if (!c) continue; for (let f = 0; f < 4; f++) if (canFound(f, c)) { move({ pile: 't', i: col, k: S.tab[col].length - 1 }, { pile: 'f', i: f }, true); moved = true; break; } }
      if (!moved) break; render();
    }
    busy = false; render(); if (S.fnd.every(f => f.length === 13)) check(); else ui.status('Move any face-up card, with all the cards on top of it. Build down in alternating colours.');
  }
  window.__yk = { get S() { return S; }, set S(v) { S = v; render(); }, find, groupFor, canTab, canFound, onTap, onDrop, check, anyMove };
  ui.onNew(newGame); newGame();
};
