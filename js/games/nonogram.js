/* Nonogram / Picross */
Game.start = function (ui) {
  const { el, rand, fmtTime } = SEL;
  ui.rules(`<p><b>Goal:</b> colour in the squares so every row and column matches its number clues.</p>
  <ul><li>A clue like <b>3 1</b> means: a run of 3 filled squares, then at least one gap, then a run of 1 — in that order.</li>
  <li>Tap or drag to fill squares. Switch to <b>✕ Mark</b> mode to note squares you know are empty. On a computer, right-click also marks.</li>
  <li>Clues turn grey when their line is complete. Every puzzle can be solved by logic alone — no guessing.</li>
  <li><b>Hint</b> fills one correct square for you.</li></ul>`);
  ui.option('size', 'Size', [['5', '5 × 5 (easy)'], ['10', '10 × 10 (medium)'], ['15', '15 × 15 (hard)']], '5', { ladder: ['5', '10', '15'] });
  ui.css(`.ng{display:grid;margin:8px auto;gap:0;width:max-content;max-width:100%;user-select:none;-webkit-user-select:none;touch-action:none}
  .ng .cl{display:flex;font-weight:700;color:var(--ink);font-size:var(--cf);background:var(--bg2);line-height:1.05}
  .ng .rc{justify-content:flex-end;align-items:center;gap:.35em;padding:0 8px 0 4px;border-bottom:1px solid var(--line)}
  .ng .cc{flex-direction:column;justify-content:flex-end;align-items:center;gap:.15em;padding:4px 0;border-right:1px solid var(--line)}
  .ng .cl.done{color:var(--muted);opacity:.55}
  .ng .c{width:var(--cs);height:var(--cs);border:1px solid #b9b4cc;background:var(--bg2);position:relative;padding:0;cursor:pointer}
  .ng .c.f{background:#2b2a45}
  :root[data-theme=dark] .ng .c.f{background:#d8d4f5}
  .ng .c.x::after{content:'✕';position:absolute;inset:0;display:grid;place-items:center;color:#9a95b8;font-size:calc(var(--cs)*.6)}
  .ng .c.m5{border-right:2px solid #6b6880}.ng .c.b5{border-bottom:2px solid #6b6880}
  .ng .c.hintc{box-shadow:inset 0 0 0 3px #00c853}
  .ngbar{display:flex;gap:10px;justify-content:center;margin:12px 0;flex-wrap:wrap}
  .ngbar .btn.on{background:var(--accent2);color:#fff;border-color:var(--accent2)}`);
  const wrap = el('div', { class: 'ng' }); ui.root.append(wrap);
  const bar = el('div', { class: 'ngbar' }); ui.root.append(bar);
  const fillBtn = el('button', { class: 'btn on', text: '■ Fill', onclick: () => setMode('fill') });
  const markBtn = el('button', { class: 'btn', text: '✕ Mark', onclick: () => setMode('mark') });
  bar.append(fillBtn, markBtn, el('button', { class: 'btn', text: '💡 Hint', onclick: () => hint() }), el('button', { class: 'btn', text: 'Clear', onclick: () => clearAll() }));
  let N, sol, st, rows, cols, cells, mode = 'fill', hist, hints, solved, rowEls, colEls;
  const runs = line => { const r = []; let k = 0; for (const v of line) { if (v) k++; else if (k) { r.push(k); k = 0; } } if (k) r.push(k); return r.length ? r : [0]; };
  // line solver: returns solved grid or null
  function solveLine(clue, line) { // line: array of -1 unknown, 0 empty, 1 filled; returns new line or null if contradiction
    const n = line.length, res = new Array(n).fill(null); let any = false;
    const place = (ci, pos, cur) => {
      if (ci === clue.length) { for (let i = pos; i < n; i++) if (line[i] === 1) return; for (let i = 0; i < n; i++) { const v = i < cur.length ? cur[i] : 0; res[i] = res[i] === null ? v : (res[i] === v ? v : -1); } any = true; return; }
      const k = clue[ci]; const rest = clue.slice(ci + 1).reduce((a, x) => a + x + 1, 0);
      for (let s = pos; s + k + rest <= n; s++) {
        let okp = true; for (let i = pos; i < s; i++) if (line[i] === 1) { okp = false; break; } if (!okp) break;
        for (let i = s; i < s + k; i++) if (line[i] === 0) { okp = false; break; } if (!okp) continue;
        if (s + k < n && line[s + k] === 1) continue;
        const next = cur.slice(); while (next.length < s) next.push(0); for (let i = 0; i < k; i++) next.push(1); if (s + k < n) next.push(0);
        place(ci + 1, s + k + 1, next);
      }
    };
    const c = clue.length === 1 && clue[0] === 0 ? [] : clue; clue = c;
    place(0, 0, []); if (!any) return null; return res.map((v, i) => (v === -1 ? line[i] : v));
  }
  function solvable(rc, cc, n) {
    const g = Array.from({ length: n }, () => new Array(n).fill(-1)); let ch = true, guard = 0;
    while (ch && guard++ < 100) { ch = false;
      for (let r = 0; r < n; r++) { const out = solveLine(rc[r], g[r]); if (!out) return false; out.forEach((v, c) => { if (g[r][c] !== v) { g[r][c] = v; ch = true; } }); }
      for (let c = 0; c < n; c++) { const col = g.map(row => row[c]); const out = solveLine(cc[c], col); if (!out) return false; out.forEach((v, r) => { if (g[r][c] !== v) { g[r][c] = v; ch = true; } }); } }
    return g.every(r => r.every(v => v !== -1));
  }
  function generate(n) {
    let best = null;
    for (let t = 0; t < 400; t++) {
      let g = Array.from({ length: n }, () => Array.from({ length: n }, () => (Math.random() < 0.55 ? 1 : 0)));
      if (n > 5) { const sm = g.map(r => r.slice()); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { let s = 0, k = 0; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && rr < n && cc < n) { s += g[rr][cc]; k++; } } sm[r][c] = s / k > 0.5 ? 1 : (s / k < 0.4 ? 0 : g[r][c]); } g = sm; }
      const rc = g.map(runs), cc = Array.from({ length: n }, (_, c) => runs(g.map(row => row[c])));
      if (g.flat().filter(Boolean).length < n * n * 0.3) continue;
      best = { g, rc, cc }; if (solvable(rc, cc, n)) return best;
    }
    return best;
  }
  const lineOK = (clue, line) => JSON.stringify(runs(line.map(v => (v === 1 ? 1 : 0)))) === JSON.stringify(clue);
  function layout() {
    const W = Math.min(ui.root.clientWidth || 600, 760); const maxClueCols = Math.max(...rows.map(r => r.length)), maxClueRows = Math.max(...cols.map(c => c.length));
    let cs = Math.floor((W - 8 - maxClueCols * (N > 10 ? 15 : 22) - 12) / N); cs = Math.max(18, Math.min(cs, N === 5 ? 64 : 40));
    const cf = Math.max(11, Math.round(cs * 0.5)); wrap.style.setProperty('--cs', cs + 'px'); wrap.style.setProperty('--cf', cf + 'px');
    wrap.style.gridTemplateColumns = `auto repeat(${N}, ${cs}px)`;
  }
  function build() {
    wrap.innerHTML = ''; wrap.append(el('div')); colEls = []; rowEls = []; cells = [];
    for (let c = 0; c < N; c++) { const e = el('div', { class: 'cl cc', html: cols[c].map(x => '<span>' + x + '</span>').join('') }); colEls.push(e); wrap.append(e); }
    for (let r = 0; r < N; r++) {
      const re = el('div', { class: 'cl rc', html: rows[r].map(x => '<span>' + x + '</span>').join('') }); rowEls.push(re); wrap.append(re);
      for (let c = 0; c < N; c++) { const e = el('button', { class: 'c' + (N > 5 && c % 5 === 4 && c < N - 1 ? ' m5' : '') + (N > 5 && r % 5 === 4 && r < N - 1 ? ' b5' : ''), 'aria-label': 'r' + (r + 1) + 'c' + (c + 1) }); e.dataset.r = r; e.dataset.c = c; cells.push(e); wrap.append(e); }
    }
    layout();
  }
  function paint() {
    cells.forEach((e, i) => { const v = st[(i / N) | 0][i % N]; e.classList.toggle('f', v === 1); e.classList.toggle('x', v === 2); });
    for (let r = 0; r < N; r++) rowEls[r].classList.toggle('done', lineOK(rows[r], st[r]));
    for (let c = 0; c < N; c++) colEls[c].classList.toggle('done', lineOK(cols[c], st.map(row => row[c])));
    const filled = st.flat().filter(v => v === 1).length; ui.showScore([['Filled', filled + '/' + sol.flat().filter(Boolean).length], ['Hints', hints]]); ui.undoEnabled(hist.length > 0);
  }
  const complete = () => rows.every((cl, r) => lineOK(cl, st[r])) && cols.every((cl, c) => lineOK(cl, st.map(row => row[c])));
  function newGame() {
    ui.live = false; ui.resetClock(); N = +ui.opt('size') || 5; const p = generate(N); sol = p.g; rows = p.rc; cols = p.cc; st = Array.from({ length: N }, () => new Array(N).fill(0)); hist = []; hints = 0; solved = false;
    build(); paint(); ui.status('Use the clues to find the picture.');
  }
  function setMode(m) { mode = m; fillBtn.classList.toggle('on', m === 'fill'); markBtn.classList.toggle('on', m === 'mark'); }
  function apply(r, c, v) { if (st[r][c] === v) return false; st[r][c] = v; return true; }
  let paintVal = null, stroke = false, snap = null;
  wrap.addEventListener('pointerdown', ev => {
    const t = ev.target.closest('.c'); if (!t || solved) return; ev.preventDefault(); ui.markLive(); ui.startClock();
    const r = +t.dataset.r, c = +t.dataset.c; const want = (ev.button === 2 || mode === 'mark') ? 2 : 1; const cur = st[r][c];
    paintVal = cur === want ? 0 : want; snap = st.map(x => x.slice()); stroke = true; if (apply(r, c, paintVal)) paint();
    try { wrap.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
  });
  wrap.addEventListener('pointermove', ev => {
    if (!stroke) return; const t = document.elementFromPoint(ev.clientX, ev.clientY); const b = t && t.closest && t.closest('.c'); if (!b) return;
    const r = +b.dataset.r, c = +b.dataset.c; if (st[r][c] !== 0 && paintVal !== 0 && st[r][c] !== paintVal && false) return; if (apply(r, c, paintVal)) paint();
  });
  const endStroke = () => { if (!stroke) return; stroke = false; if (JSON.stringify(snap) !== JSON.stringify(st)) { hist.push(snap); } paint(); check(); };
  wrap.addEventListener('pointerup', endStroke); wrap.addEventListener('pointercancel', endStroke); wrap.addEventListener('contextmenu', e => e.preventDefault());
  function check() { if (!solved && complete()) { solved = true; ui.stopClock(); const t = Math.round(ui.elapsed()); ui.record(true, { metric: t, lower: true, label: 'Best time', fmt: 'time' }); cells.forEach(e => e.classList.remove('x')); ui.status('Solved! 🖼️'); ui.win('Picture complete! 🖼️', `<p>${N} × ${N} solved in <b>${fmtTime(t)}</b>${hints ? ' with ' + hints + ' hint' + (hints > 1 ? 's' : '') : ''}.</p>`); } }
  function undo() { const s = hist.pop(); if (!s) return; st = s; paint(); }
  function hint() { if (solved) return; const wrong = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if ((st[r][c] === 1) !== (sol[r][c] === 1) || (sol[r][c] === 0 && st[r][c] === 0 && false)) wrong.push([r, c]); const miss = wrong.filter(([r, c]) => sol[r][c] === 1); const pick = miss.length ? miss[rand(miss.length)] : wrong[rand(wrong.length)]; if (!pick) { ui.toast('Everything filled is correct', 1500); return; } ui.markLive(); hist.push(st.map(x => x.slice())); hints++; st[pick[0]][pick[1]] = sol[pick[0]][pick[1]] ? 1 : 0; paint(); const e = cells[pick[0] * N + pick[1]]; e.classList.add('hintc'); setTimeout(() => e.classList.remove('hintc'), 1200); check(); }
  function clearAll() { if (solved) return; hist.push(st.map(x => x.slice())); st = Array.from({ length: N }, () => new Array(N).fill(0)); paint(); }
  new ResizeObserver(() => { if (rows) layout(); }).observe(ui.root);
  ui.setUndo(undo); ui.onNew(newGame);
  window.__T = { get sol() { return sol; }, get rows() { return rows; }, get cols() { return cols; }, get N() { return N; }, get st() { return st; }, solvable, solveLine, runs, fill(r, c, v) { st[r][c] = v; paint(); check(); }, get solved() { return solved; } };
  newGame();
};
