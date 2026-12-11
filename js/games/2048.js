/* 2048 */
Game.start = function (ui) {
  const { el, store, rand, sleep } = SEL;
  ui.rules(`<p><b>Goal:</b> slide the tiles and merge equal numbers to create the <b>2048</b> tile.</p>
  <ul><li>Use the <b>arrow keys</b> / <b>WASD</b>, or <b>swipe</b> on the board.</li>
  <li>All tiles slide as far as they can. Two equal tiles that collide merge into one with their sum.</li>
  <li>After each move a new 2 (or sometimes 4) appears. The game ends when no move is possible.</li>
  <li>After reaching 2048 you may keep going for a higher score.</li></ul>`);
  ui.css(`.g48{--gap:10px;position:relative;width:min(100%,460px);aspect-ratio:1;margin:0 auto;background:#bbada0;border-radius:12px;padding:var(--gap);touch-action:none;user-select:none;-webkit-user-select:none}
  .g48 .cells{position:absolute;inset:var(--gap);display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr);gap:var(--gap)}
  .g48 .cells i{background:rgba(238,228,218,.35);border-radius:8px}
  .g48 .tiles{position:absolute;inset:var(--gap)}
  .t48{position:absolute;width:calc((100% - 3*var(--gap))/4);height:calc((100% - 3*var(--gap))/4);border-radius:8px;display:grid;place-items:center;font-weight:800;font-size:clamp(1.3rem,7.5vw,2.6rem);color:#776e65;transition:left .11s ease-in-out,top .11s ease-in-out;font-family:system-ui,sans-serif}
  .t48.new{animation:t48n .18s ease-out}.t48.pop{animation:t48p .18s ease-out}
  @keyframes t48n{from{transform:scale(0)}to{transform:scale(1)}}@keyframes t48p{50%{transform:scale(1.18)}}
  .t48.big3{font-size:clamp(1.1rem,6vw,2.1rem)}.t48.big4{font-size:clamp(.9rem,5vw,1.7rem)}
  .g48over{position:absolute;inset:0;background:rgba(238,228,218,.75);border-radius:12px;display:none;place-items:center;font-size:2rem;font-weight:800;color:#776e65;z-index:5;text-align:center}`);
  const COL = { 2: ['#eee4da', '#776e65'], 4: ['#ede0c8', '#776e65'], 8: ['#f2b179', '#fff'], 16: ['#f59563', '#fff'], 32: ['#f67c5f', '#fff'], 64: ['#f65e3b', '#fff'], 128: ['#edcf72', '#fff'], 256: ['#edcc61', '#fff'], 512: ['#edc850', '#fff'], 1024: ['#edc53f', '#fff'], 2048: ['#edc22e', '#fff'] };
  const wrap = el('div', { class: 'board-wrap' });
  const board = el('div', { class: 'g48' }); const cells = el('div', { class: 'cells' }); for (let i = 0; i < 16; i++) cells.append(el('i'));
  const tilesEl = el('div', { class: 'tiles' }); const over = el('div', { class: 'g48over' });
  board.append(cells, tilesEl, over); wrap.append(board); ui.root.append(wrap);
  let grid, score, best = store.get('2048.best', 0), tiles, nextId, hist, won, keepGoing, locked;
  const pos = (r, c) => ({ left: `calc(${c} * ((100% - 3*var(--gap))/4 + var(--gap)))`, top: `calc(${r} * ((100% - 3*var(--gap))/4 + var(--gap)))` });

  function mk(v, r, c, cls) {
    const t = { id: nextId++, v, r, c, el: el('div', { class: 't48' + (cls ? ' ' + cls : '') }) };
    paint(t); tilesEl.append(t.el); return t;
  }
  function paint(t) {
    const [bg, fg] = COL[t.v] || ['#3c3a32', '#fff'];
    t.el.textContent = t.v; t.el.style.background = bg; t.el.style.color = fg;
    t.el.classList.toggle('big3', t.v >= 128 && t.v < 1024); t.el.classList.toggle('big4', t.v >= 1024);
    const p = pos(t.r, t.c); t.el.style.left = p.left; t.el.style.top = p.top;
  }
  function spawn() {
    const free = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!grid[r][c]) free.push([r, c]);
    if (!free.length) return; const [r, c] = free[rand(free.length)];
    const t = mk(Math.random() < .9 ? 2 : 4, r, c, 'new'); grid[r][c] = t;
  }
  function newGame() {
    tilesEl.innerHTML = ''; grid = Array.from({ length: 4 }, () => Array(4).fill(null)); score = 0; nextId = 1; hist = []; won = false; keepGoing = false; locked = false;
    over.style.display = 'none'; ui.live = false; spawn(); spawn(); update();
    ui.status('Swipe or use the arrow keys to merge tiles.'); ui.setUndo(undo);
  }
  function update() { ui.showScore([['Score', score], ['Best', best]]); ui.undoEnabled(hist.length > 0); }
  function snapshot() { return { score, cells: grid.map(row => row.map(t => (t ? t.v : 0))) }; }
  function restore(s) {
    tilesEl.innerHTML = ''; score = s.score; grid = Array.from({ length: 4 }, () => Array(4).fill(null));
    s.cells.forEach((row, r) => row.forEach((v, c) => { if (v) grid[r][c] = mk(v, r, c); }));
    over.style.display = 'none'; update();
  }
  function undo() { if (!hist.length || locked) return; restore(hist.pop()); }

  async function move(dir) { // 0 left,1 up,2 right,3 down
    if (locked) return;
    const snap = snapshot(); let moved = false; const merges = []; const dying = [];
    const get = (i, j) => { // line i, index j along movement direction
      switch (dir) { case 0: return [i, j]; case 2: return [i, 3 - j]; case 1: return [j, i]; default: return [3 - j, i]; }
    };
    for (let i = 0; i < 4; i++) {
      const line = []; for (let j = 0; j < 4; j++) { const [r, c] = get(i, j); if (grid[r][c]) line.push(grid[r][c]); }
      let out = [], k = 0;
      while (k < line.length) {
        if (k + 1 < line.length && line[k].v === line[k + 1].v) { out.push({ a: line[k], b: line[k + 1] }); k += 2; } else { out.push({ a: line[k] }); k++; }
      }
      for (let j = 0; j < 4; j++) { const [r, c] = get(i, j); grid[r][c] = null; }
      out.forEach((o, j) => {
        const [r, c] = get(i, j);
        for (const t of [o.a, o.b]) if (t && (t.r !== r || t.c !== c)) { moved = true; t.r = r; t.c = c; paint(t); }
        if (o.b) { merges.push({ r, c, v: o.a.v * 2, a: o.a, b: o.b }); moved = true; } else grid[r][c] = o.a;
      });
    }
    if (!moved) return;
    hist.push(snap); if (hist.length > 30) hist.shift(); ui.markLive(); locked = true;
    await sleep(115);
    merges.forEach(m => { m.a.el.remove(); m.b.el.remove(); const t = mk(m.v, m.r, m.c, 'pop'); grid[m.r][m.c] = t; score += m.v; });
    spawn(); locked = false;
    if (score > best) { best = score; store.set('2048.best', best); }
    update();
    if (!won && !keepGoing && grid.flat().some(t => t && t.v >= 2048)) {
      won = true; ui.record(true, { metric: score, label: 'Best score' }); ui.confetti();
      ui.modal({ title: 'You made 2048! 🎉', html: '<p>Fantastic! Keep going for a higher score, or start over.</p>', buttons: [{ text: 'Keep going', onClick: () => { keepGoing = true; } }, { text: 'New game', primary: true, onClick: newGame }] });
      return;
    }
    if (!canMove()) {
      over.style.display = 'grid'; over.innerHTML = 'Game over<br><small style="font-size:1rem">Score ' + score + '</small>';
      if (!won) ui.record(false, { metric: score, label: 'Best score' }); else ui.live = false;
    }
  }
  function canMove() {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const t = grid[r][c]; if (!t) return true; if (c < 3 && grid[r][c + 1] && grid[r][c + 1].v === t.v) return true; if (r < 3 && grid[r + 1][c] && grid[r + 1][c].v === t.v) return true; if (c < 3 && !grid[r][c + 1]) return true; if (r < 3 && !grid[r + 1][c]) return true; }
    return false;
  }
  const KEY = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3, a: 0, w: 1, d: 2, s: 3, A: 0, W: 1, D: 2, S: 3 };
  document.addEventListener('keydown', e => { if (e.target.closest && e.target.closest('select,input,textarea')) return; if (e.key in KEY && !e.ctrlKey && !e.metaKey && !document.querySelector('.modal-back')) { e.preventDefault(); move(KEY[e.key]); } else if ((e.key === 'z' || e.key === 'Z') && !e.ctrlKey) undo(); });
  let sx, sy;
  board.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  board.addEventListener('pointerup', e => {
    if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 0) : (dy > 0 ? 3 : 1));
  });
  ui.onNew(newGame); newGame();
};
