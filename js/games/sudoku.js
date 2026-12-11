/* Sudoku */
Game.start = function (ui) {
  const { el, store, shuffle, fmtTime } = SEL;
  ui.rules(`<p><b>Goal:</b> fill the 9×9 grid so every <b>row</b>, <b>column</b> and 3×3 <b>box</b> contains the digits 1–9 exactly once.</p>
  <ul><li>Select a cell, then tap a number (or press 1–9). Press <b>Erase</b>/Backspace to clear.</li>
  <li><b>Notes</b> mode lets you pencil small candidate numbers.</li>
  <li>Conflicting numbers are shown in red. <b>Hint</b> fills the selected cell with the right digit.</li>
  <li>Every puzzle has exactly one solution.</li></ul>`);
  ui.css(`.sd{display:grid;grid-template-columns:repeat(9,1fr);width:min(100%,468px);aspect-ratio:1;margin:0 auto;border:3px solid var(--ink);border-radius:6px;overflow:hidden;background:var(--bg2);user-select:none;-webkit-user-select:none}
  .sd button{position:relative;border:0;border-right:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--bg2);color:var(--ink);font:600 clamp(1rem,5.5vw,1.7rem) system-ui,sans-serif;padding:0;cursor:pointer;display:grid;place-items:center}
  .sd button:nth-child(3n){border-right:2px solid var(--ink)}.sd button:nth-child(9n){border-right:0}
  .sd button:nth-child(n+19):nth-child(-n+27),.sd button:nth-child(n+46):nth-child(-n+54){border-bottom:2px solid var(--ink)}
  .sd button.g{font-weight:800}.sd button.u{color:#3f51b5}.sd button.pr{background:color-mix(in srgb,var(--accent2) 10%,var(--bg2))}
  .sd button.sm{background:color-mix(in srgb,var(--accent2) 28%,var(--bg2))}.sd button.sel{background:color-mix(in srgb,var(--accent) 35%,var(--bg2))}
  .sd button.bad{color:#e53935!important;background:color-mix(in srgb,#e53935 14%,var(--bg2))}
  .sd .nt{position:absolute;inset:2px;display:grid;grid-template-columns:repeat(3,1fr);font-size:clamp(.45rem,2.2vw,.72rem);font-weight:600;color:var(--muted);line-height:1}
  .sd .nt i{font-style:normal;display:grid;place-items:center}
  .sd-pad{display:grid;grid-template-columns:repeat(9,1fr);gap:5px;width:min(100%,468px);margin:10px auto 0}
  .sd-pad button{border:1px solid var(--line);background:var(--bg2);color:var(--ink);border-radius:8px;padding:8px 0;font:700 1.2rem system-ui;cursor:pointer;position:relative}
  .sd-pad button[disabled]{opacity:.3}.sd-pad small{display:block;font-size:.6rem;color:var(--muted);font-weight:500}
  .sd-tools{display:flex;gap:6px;justify-content:center;margin-top:8px;flex-wrap:wrap}`);
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'easy', { ladder: ['easy', 'medium', 'hard'] });
  const CLUES = { easy: 40, medium: 32, hard: 26 };

  // ---- generator ----
  const PEERS = Array.from({ length: 81 }, (_, i) => { const r = (i / 9) | 0, c = i % 9, s = new Set(); for (let k = 0; k < 9; k++) { s.add(r * 9 + k); s.add(k * 9 + c); } const br = r - r % 3, bc = c - c % 3; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s.add((br + a) * 9 + bc + b); s.delete(i); return [...s]; });
  function solve(grid, limit, randomize) {
    let count = 0, sol = null;
    const g = grid.slice();
    function cands(i) { let m = 0x3fe; for (const p of PEERS[i]) if (g[p]) m &= ~(1 << g[p]); return m; }
    function rec() {
      let best = -1, bm = 0, bc = 10;
      for (let i = 0; i < 81; i++) if (!g[i]) { const m = cands(i); let c = 0; for (let x = m; x; x &= x - 1) c++; if (c < bc) { bc = c; best = i; bm = m; if (c <= 1) break; } }
      if (best < 0) { count++; if (!sol) sol = g.slice(); return count >= limit; }
      if (bc === 0) return false;
      let ds = []; for (let d = 1; d <= 9; d++) if (bm & (1 << d)) ds.push(d);
      if (randomize) shuffle(ds);
      for (const d of ds) { g[best] = d; if (rec()) { g[best] = 0; return true; } g[best] = 0; }
      return false;
    }
    rec(); return { count, sol };
  }
  function generate(clues) {
    const full = solve(Array(81).fill(0), 1, true).sol; const puz = full.slice();
    const order = shuffle([...Array(81).keys()]); let left = 81;
    for (const i of order) { if (left <= clues) break; const keep = puz[i]; puz[i] = 0; if (solve(puz, 2, false).count !== 1) puz[i] = keep; else left--; }
    return { puz, full };
  }

  const bd = el('div', { class: 'sd' }); const cellsEl = [];
  for (let i = 0; i < 81; i++) { const b = el('button', { 'data-i': i, 'aria-label': 'Cell ' + (((i / 9) | 0) + 1) + ',' + (i % 9 + 1) }); bd.append(b); cellsEl.push(b); }
  const pad = el('div', { class: 'sd-pad' }); const padBtns = [];
  for (let d = 1; d <= 9; d++) { const b = el('button', { text: d, onclick: () => input(d) }); pad.append(b); padBtns.push(b); }
  const tools = el('div', { class: 'sd-tools' });
  const notesBtn = el('button', { class: 'btn', text: '✏️ Notes: off', onclick: () => { notes = !notes; notesBtn.textContent = '✏️ Notes: ' + (notes ? 'on' : 'off'); notesBtn.classList.toggle('primary', notes); } });
  tools.append(notesBtn, el('button', { class: 'btn', text: '⌫ Erase', onclick: () => input(0) }), el('button', { class: 'btn', text: '💡 Hint', onclick: hint }));
  ui.root.append(bd, pad, tools);

  let puz, sol, val, nt, given, sel = -1, notes = false, hist, hints, done;
  function newGame() {
    ui.status('Generating puzzle…');
    setTimeout(() => {
      const r = generate(CLUES[ui.opt('lv')] || 40); puz = r.puz; sol = r.full; val = puz.slice(); nt = Array(81).fill(0); given = puz.map(v => !!v); hist = []; hints = 0; done = false; sel = -1;
      ui.resetClock(); ui.live = false; ui.startClock(); ui.setUndo(undo); ui.status('Select a cell and enter a number.'); render();
    }, 20);
  }
  function conflicts(i) { const v = val[i]; if (!v) return false; return PEERS[i].some(p => val[p] === v); }
  function render() {
    const sv = sel >= 0 ? val[sel] : 0;
    cellsEl.forEach((b, i) => {
      const v = val[i]; b.className = (given[i] ? 'g' : v ? 'u' : '') + (i === sel ? ' sel' : sel >= 0 && PEERS[sel].includes(i) ? ' pr' : '') + (sv && v === sv && i !== sel ? ' sm' : '') + (!given[i] && conflicts(i) ? ' bad' : '');
      if (v) b.textContent = v; else if (nt[i]) { b.innerHTML = '<span class="nt">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => '<i>' + (nt[i] & (1 << d) ? d : '') + '</i>').join('') + '</span>'; } else b.textContent = '';
    });
    const cnt = Array(10).fill(0); val.forEach(v => { cnt[v]++; }); padBtns.forEach((b, k) => { b.disabled = cnt[k + 1] >= 9; });
    ui.showScore([['Hints', hints]]); ui.undoEnabled(hist.length > 0);
  }
  function input(d) {
    if (done || sel < 0 || given[sel]) return; ui.markLive();
    hist.push({ i: sel, v: val[sel], n: nt[sel], peers: null });
    if (d === 0) { val[sel] = 0; nt[sel] = 0; }
    else if (notes) { if (val[sel]) { hist.pop(); return; } nt[sel] ^= (1 << d); }
    else { val[sel] = d; nt[sel] = 0; const saved = []; PEERS[sel].forEach(p => { if (nt[p] & (1 << d)) { saved.push([p, nt[p]]); nt[p] &= ~(1 << d); } }); hist.at(-1).peers = saved; }
    render(); check();
  }
  function undo() { const h = hist.pop(); if (!h) return; val[h.i] = h.v; nt[h.i] = h.n; if (h.peers) h.peers.forEach(([p, n]) => { nt[p] = n; }); sel = h.i; render(); }
  function hint() { if (done || sel < 0 || given[sel] || val[sel] === sol[sel]) return ui.toast('Select an empty or wrong cell first'); hist.push({ i: sel, v: val[sel], n: nt[sel] }); val[sel] = sol[sel]; nt[sel] = 0; hints++; render(); check(); }
  function check() {
    if (val.every((v, i) => v === sol[i])) {
      done = true; ui.stopClock(); const t = Math.round(ui.elapsed()); const lv = ui.opt('lv');
      const key = 'sd.best.' + lv; const b = store.get(key, null); const nb = hints === 0 && (b == null || t < b); if (nb) store.set(key, t);
      ui.record(true); ui.win('Solved! 🎉', `<p>${lv[0].toUpperCase() + lv.slice(1)} puzzle solved in <b>${fmtTime(t)}</b> with ${hints} hint${hints === 1 ? '' : 's'}.${nb ? ' <b>New best time!</b>' : (b != null ? ' Best: ' + fmtTime(b) : '')}</p>`);
    }
  }
  bd.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sel = +b.dataset.i; render(); } });
  document.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('select,input')) return; if (document.querySelector('.modal-back')) return;
    if (/^[1-9]$/.test(e.key)) input(+e.key); else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') input(0);
    else if (e.key === 'n' || e.key === 'N') notesBtn.click();
    else if (e.key.startsWith('Arrow')) { e.preventDefault(); if (sel < 0) sel = 40; else { const r = (sel / 9) | 0, c = sel % 9; const nr = Math.max(0, Math.min(8, r + (e.key === 'ArrowDown') - (e.key === 'ArrowUp'))), nc = Math.max(0, Math.min(8, c + (e.key === 'ArrowRight') - (e.key === 'ArrowLeft'))); sel = nr * 9 + nc; } render(); }
  });
  window.__sudoku = { solve, generate };
  ui.onNew(newGame); newGame();
};
