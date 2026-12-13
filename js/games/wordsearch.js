/* Word Search — themed word lists in every site language */
Game.start = function (ui) {
  const { el, shuffle, getLang, msg } = SEL; ui.rules('');
  ui.css(`.ws{display:flex;flex-wrap:wrap;gap:16px;justify-content:center;align-items:flex-start}
  .ws-grid{display:grid;gap:2px;width:min(100%,var(--gw));touch-action:none;user-select:none;-webkit-user-select:none;background:var(--line);padding:2px;border-radius:12px;box-shadow:var(--shadow)}
  .ws-grid button{aspect-ratio:1;border:0;padding:0;background:var(--bg2);color:var(--ink);font:700 clamp(.95rem,4.6vw,1.45rem)/1 system-ui,sans-serif;border-radius:6px;cursor:pointer;min-width:0}
  .ws-grid button.sel{background:var(--accent2);color:#fff}
  .ws-grid button.f{color:#fff}
  .ws-grid button.hint{outline:3px solid #f9a825;outline-offset:-3px}
  .ws-list{min-width:160px;max-width:340px;flex:1 1 200px}
  .ws-list h3{margin:.2em 0 .4em}
  .ws-list ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
  .ws-list li{padding:6px 10px;border-radius:999px;background:var(--bg2);border:1px solid var(--line);font-weight:600;font-size:1.05rem}
  .ws-list li.f{text-decoration:line-through;opacity:.55}`);
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'easy', { ladder: ['easy', 'medium', 'hard'] });
  const D = SEL_WORDS.get(getLang()), sp = SEL_WORDS.split;
  const COLS = ['#e53935', '#8e24aa', '#1e88e5', '#00897b', '#7cb342', '#f4511e', '#6d4c41', '#3949ab', '#d81b60', '#00acc1', '#c0ca33', '#5e35b1'];
  const wrap = el('div', { class: 'ws' }), gridEl = el('div', { class: 'ws-grid', dir: 'ltr', 'data-nopop': '' }), list = el('div', { class: 'ws-list' });
  const hintBtn = el('button', { class: 'btn', text: msg('💡 Hint') }); wrap.append(gridEl, list); ui.root.append(wrap, el('div', { class: 'board-wrap' }, hintBtn));
  let N, grid, cells, placed, found, theme, start, path, over, hints;
  const DIRS = { easy: [[0, 1], [1, 0]], medium: [[0, 1], [1, 0], [1, 1], [-1, 1]], hard: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] };
  function build(lv) {
    N = { easy: 8, medium: 10, hard: 12 }[lv]; const count = { easy: 6, medium: 8, hard: 10 }[lv];
    for (let tries = 0; tries < 40; tries++) {
      theme = D.themes[Math.floor(Math.random() * D.themes.length)];
      const words = shuffle(theme.words.filter(w => { const n = sp(w).length; return n >= 2 && n <= N; })).slice(0, count).sort((a, b) => sp(b).length - sp(a).length);
      grid = Array.from({ length: N }, () => Array(N).fill(null)); placed = [];
      let ok = true;
      for (const w of words) {
        let L = sp(w); if (D.rtl) L = L.slice().reverse(); // Arabic reads right to left
        let done = false;
        for (let k = 0; k < 300 && !done; k++) {
          const [dr, dc] = DIRS[lv][Math.floor(Math.random() * DIRS[lv].length)], r0 = Math.floor(Math.random() * N), c0 = Math.floor(Math.random() * N);
          const re = r0 + dr * (L.length - 1), ce = c0 + dc * (L.length - 1); if (re < 0 || re >= N || ce < 0 || ce >= N) continue;
          if (L.every((ch, i) => { const g = grid[r0 + dr * i][c0 + dc * i]; return g == null || g === ch; })) {
            const cs = L.map((ch, i) => { grid[r0 + dr * i][c0 + dc * i] = ch; return [r0 + dr * i, c0 + dc * i]; }); placed.push({ word: w, cells: cs }); done = true;
          }
        }
        if (!done) { ok = false; break; }
      }
      if (ok && placed.length >= Math.min(count, 4)) break;
    }
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (grid[r][c] == null) grid[r][c] = D.letters[Math.floor(Math.random() * D.letters.length)];
  }
  function newGame() {
    const lv = ui.opt('lv') || 'easy'; build(lv); found = new Set(); start = null; path = []; over = false; hints = 0; ui.live = false;
    gridEl.innerHTML = ''; gridEl.style.gridTemplateColumns = `repeat(${N},1fr)`; gridEl.style.setProperty('--gw', (N * 46) + 'px'); cells = [];
    for (let r = 0; r < N; r++) { cells.push([]); for (let c = 0; c < N; c++) { const b = el('button', { text: grid[r][c], 'aria-label': grid[r][c] }); b.dataset.r = r; b.dataset.c = c; gridEl.append(b); cells[r].push(b); } }
    drawList(); ui.resetClock(); show(); ui.status('Find the hidden words. Drag across a word, or tap its first and last letter.');
  }
  function drawList() {
    list.innerHTML = ''; list.append(el('h3', { text: '📚 ' + theme.name }), el('ul', null, ...placed.map(p => el('li', { class: found.has(p.word) ? 'f' : '', text: p.word }))));
  }
  const show = () => ui.showScore([['Words', found.size + '/' + placed.length], ['Hints', hints]]);
  function line(a, b) {
    const dr = Math.sign(b[0] - a[0]), dc = Math.sign(b[1] - a[1]), n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    if (!(a[0] === b[0] || a[1] === b[1] || Math.abs(b[0] - a[0]) === Math.abs(b[1] - a[1]))) return null;
    return Array.from({ length: n + 1 }, (_, i) => [a[0] + dr * i, a[1] + dc * i]);
  }
  function paint() { cells.flat().forEach(b => b.classList.remove('sel')); path.forEach(([r, c]) => cells[r][c].classList.add('sel')); }
  function check(p) {
    if (!p || p.length < 2) return false; const key = p.map(x => x.join(',')).join(';'), rev = p.slice().reverse().map(x => x.join(',')).join(';');
    const hit = placed.find(w => !found.has(w.word) && [key, rev].includes(w.cells.map(x => x.join(',')).join(';')));
    if (!hit) return false;
    found.add(hit.word); const col = COLS[placed.indexOf(hit) % COLS.length];
    hit.cells.forEach(([r, c]) => { const b = cells[r][c]; b.classList.add('f'); b.classList.remove('hint'); b.style.background = col; });
    ui.markLive(); ui.startClock(); drawList(); show(); ui.toast('✔ ' + hit.word, 1200);
    if (found.size === placed.length) finish();
    return true;
  }
  function finish() {
    over = true; ui.stopClock(); const t = Math.round(ui.elapsed());
    ui.record(true, { metric: t, lower: true, label: 'Best time', fmt: 'time' }); ui.status('All words found!');
    ui.win('All words found!', `<p>Time: <b>${SEL.fmtTime(t)}</b> · Hints: <b>${hints}</b></p>`);
  }
  const cellAt = (x, y) => { const b = document.elementFromPoint(x, y); return b && b.parentNode === gridEl ? [+b.dataset.r, +b.dataset.c] : null; };
  let dragging = false, moved = false;
  gridEl.addEventListener('pointerdown', e => {
    if (over) return; const c = cellAt(e.clientX, e.clientY); if (!c) return; e.preventDefault();
    if (start && !moved && (start[0] !== c[0] || start[1] !== c[1])) { const p = line(start, c); path = p || []; paint(); const ok = check(p); if (!ok && p) ui.toast('Not a word from the list', 1000); start = null; path = []; setTimeout(paint, ok ? 0 : 250); return; }
    start = c; path = [c]; dragging = true; moved = false; paint();
  });
  gridEl.addEventListener('pointermove', e => {
    if (!dragging) return; const c = cellAt(e.clientX, e.clientY); if (!c) return;
    if (c[0] !== start[0] || c[1] !== start[1]) moved = true; const p = line(start, c); if (p) { path = p; paint(); }
  });
  const up = () => {
    if (!dragging) return; dragging = false;
    if (moved) { check(path); start = null; path = []; moved = false; setTimeout(paint, 150); }
  };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  hintBtn.onclick = () => {
    if (over) return; const left = placed.filter(p => !found.has(p.word)); if (!left.length) return;
    const p = left[0], [r, c] = D.rtl ? p.cells[p.cells.length - 1] : p.cells[0]; cells[r][c].classList.add('hint'); hints++; show(); ui.markLive();
  };
  window.__ws = { get placed() { return placed; }, get grid() { return grid; }, get found() { return found; }, get N() { return N; }, get theme() { return theme; }, pick(a, b) { return check(line(a, b)); } };
  ui.onNew(newGame); newGame();
};
