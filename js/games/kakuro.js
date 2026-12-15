/* Kakuro — cross sums: fill each run with different digits 1–9 that add up to its clue */
Game.start = function (ui) {
  const { el, msg, lab, shuffle, fmtTime } = SEL; ui.rules('');
  ui.css(`.kr{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .kr-g{display:grid;width:min(96vw,480px);aspect-ratio:1;border:3px solid var(--ink);border-radius:6px;overflow:hidden;background:#37474f;gap:1px}
  .kr-g>div{position:relative;display:grid;place-items:center;font:700 clamp(.9rem,5vw,1.6rem) system-ui;background:var(--bg2);color:#3f51b5;cursor:pointer}
  .kr-g>div.blk{background:#455a64;cursor:default;color:#fff}
  .kr-g>div.clue{background:linear-gradient(to top right,#455a64 calc(50% - .6px),#90a4ae 50%,#455a64 calc(50% + .6px))}
  .kr-g>div.clue b{position:absolute;font:700 clamp(.5rem,2.4vw,.8rem)/1 system-ui;color:#fff}
  .kr-g>div.clue b.d{left:12%;bottom:10%}.kr-g>div.clue b.a{right:10%;top:10%}
  .kr-g>div.run{background:color-mix(in srgb,var(--accent2) 16%,var(--bg2))}
  .kr-g>div.sel{background:color-mix(in srgb,var(--accent) 40%,var(--bg2))}
  .kr-g>div.bad{color:#e53935;background:color-mix(in srgb,#e53935 14%,var(--bg2))}
  .kr-g>div.ok{color:#2e7d32}.kr-g>div.gv{color:var(--ink);font-weight:900}
  .kr-g>div.clue b.done{color:#a5d6a7}
  .kr-pad{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;width:min(96vw,420px)}
  .kr-pad button{border:1px solid var(--line);background:var(--bg2);color:var(--ink);border-radius:8px;padding:9px 0;font:700 1.25rem system-ui;cursor:pointer}
  .kr-help{font-size:.92rem;color:var(--muted);min-height:1.3em;text-align:center}`);
  ui.option('lv', 'Size', [['easy', 'Small (5×5)'], ['medium', 'Medium (7×7)'], ['hard', 'Large (9×9)']], 'easy', { ladder: ['easy', 'medium', 'hard'] });
  const SIZE = { easy: 5, medium: 7, hard: 9 };
  const gridEl = el('div', { class: 'kr-g', dir: 'ltr' }), help = el('div', { class: 'kr-help' }), pad = el('div', { class: 'kr-pad' });
  for (let d = 1; d <= 9; d++) pad.append(el('button', { text: String(d), onclick: () => input(d) }));
  pad.append(el('button', { text: '⌫', 'aria-label': 'Erase', onclick: () => input(0) }));
  const tools = el('div', { class: 'ck-tools', style: 'display:flex;gap:8px' }, el('button', { class: 'btn', text: '💡 ' + lab('Hint'), onclick: () => hint() }));
  ui.root.append(el('div', { class: 'kr' }, gridEl, help, pad, tools));
  let N, W, white, sol, val, runs, runOf, sel, done, hints, given = {};
  // ---- generator ----
  function makeMask(n) {
    // n×n playing area inside a frame (row 0 / col 0 hold only clues); 180° symmetric; every run 2–9 long
    for (let tries = 0; tries < 400; tries++) {
      const m = Array.from({ length: n }, () => Array(n).fill(true));
      const k = Math.round(n * n * (n <= 5 ? .18 : .26)), maxRun = n <= 5 ? 9 : 5;
      for (let t = 0; t < k; t++) { const r = Math.floor(Math.random() * n), c = Math.floor(Math.random() * n); m[r][c] = false; m[n - 1 - r][n - 1 - c] = false; }
      // remove runs of length 1 (and runs longer than 9) until stable
      for (let it = 0; it < 30; it++) {
        let ch = false;
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) {
          const h = (c > 0 && m[r][c - 1]) || (c < n - 1 && m[r][c + 1]), v = (r > 0 && m[r - 1][c]) || (r < n - 1 && m[r + 1][c]);
          if (!h || !v) { m[r][c] = false; m[n - 1 - r][n - 1 - c] = false; ch = true; }
        }
        // break runs that are too long (long runs make puzzles with many solutions)
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) {
          let a = 0; while (c + a < n && m[r][c + a]) a++; let d = 0; while (r + d < n && m[r + d][c]) d++;
          if (a > maxRun && (c === 0 || !m[r][c - 1])) { const cc = c + 2 + Math.floor(Math.random() * (a - 4)); m[r][cc] = false; m[n - 1 - r][n - 1 - cc] = false; ch = true; }
          if (d > maxRun && (r === 0 || !m[r - 1][c])) { const rr = r + 2 + Math.floor(Math.random() * (d - 4)); m[rr][c] = false; m[n - 1 - rr][n - 1 - c] = false; ch = true; }
        }
        if (!ch) break;
      }
      // connected and big enough
      const cells = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) cells.push([r, c]);
      if (cells.length < n * n * .55) continue;
      const seen = new Set([cells[0].join()]), q = [cells[0]];
      while (q.length) { const [r, c] = q.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const rr = r + a, cc = c + b; if (rr >= 0 && rr < n && cc >= 0 && cc < n && m[rr][cc] && !seen.has(rr + ',' + cc)) { seen.add(rr + ',' + cc); q.push([rr, cc]); } }); }
      if (seen.size === cells.length) return m;
    }
    return null;
  }
  function buildRuns(m, n) {
    // cells indexed in the (n+1)×(n+1) grid; runs: {cells, clueAt, dir, sum}
    const W = n + 1, rs = [], ro = {};
    const isW = (r, c) => r >= 1 && c >= 1 && r <= n && c <= n && m[r - 1][c - 1];
    for (let r = 1; r <= n; r++) for (let c = 1; c <= n; c++) if (isW(r, c)) {
      if (!isW(r, c - 1)) { const cs = []; for (let cc = c; isW(r, cc); cc++) cs.push(r * W + cc); rs.push({ cells: cs, clue: r * W + c - 1, dir: 'a' }); }
      if (!isW(r - 1, c)) { const cs = []; for (let rr = r; isW(rr, c); rr++) cs.push(rr * W + c); rs.push({ cells: cs, clue: (r - 1) * W + c, dir: 'd' }); }
    }
    rs.forEach((run, k) => run.cells.forEach(i => { (ro[i] || (ro[i] = [])).push(k); }));
    return { rs, ro };
  }
  // digit sets as bitmasks (bit d = digit d); COMBOS[len][sum] = every set of len different digits adding up to sum
  const BITS = m => { let c = 0; for (let x = m; x; x &= x - 1) c++; return c; };
  const COMBOS = Array.from({ length: 10 }, () => Array.from({ length: 46 }, () => []));
  for (let m = 2; m < 1024; m += 2) { let s = 0; for (let d = 1; d <= 9; d++) if (m & (1 << d)) s += d; COMBOS[BITS(m)][s].push(m); }
  function fill(cells, ro, rs) {
    // random digits, no repeats in a run; prefer low and high digits so the sums have few combinations (more unique puzzles)
    const v = {}, order = cells.slice();
    const pref = () => { const a = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]); return a.sort((x, y) => (Math.abs(y - 5) + Math.random() * 3) - (Math.abs(x - 5) + Math.random() * 3)); };
    let steps = 0;
    const rec = j => {
      if (j === order.length) return true; if (++steps > 20000) return false;
      const i = order[j], used = new Set(); ro[i].forEach(k => rs[k].cells.forEach(x => { if (v[x]) used.add(v[x]); }));
      for (const d of pref()) if (!used.has(d)) { v[i] = d; if (rec(j + 1)) return true; delete v[i]; }
      return false;
    };
    return rec(0) ? v : null;
  }
  // count solutions (stop at limit, keep the first two); fixed = digits given in advance; each cell may only take digits that fit some combination of both its runs
  function countSol(cells, ro, rs, limit, budget, fixed) {
    const v = {}, used = rs.map(() => 0), sols = []; let count = 0, steps = 0;
    Object.keys(fixed || {}).forEach(i => { v[i] = fixed[i]; ro[i].forEach(k => { used[k] |= 1 << fixed[i]; }); });
    const allowed = k => { const r = rs[k], u = used[k]; let m = 0; for (const c of COMBOS[r.cells.length][r.sum] || []) if ((c & u) === u) m |= c; return m & ~u; };
    const rec = () => {
      if (++steps > budget) return true;
      let best = -1, bm = 0, bc = 99;
      for (const i of cells) if (!v[i]) { let m = 1022; for (const k of ro[i]) m &= allowed(k); const c = BITS(m); if (c < bc) { bc = c; best = i; bm = m; if (c <= 1) break; } }
      if (best < 0) { if (rs.every(r => r.cells.every(x => v[x]) && r.cells.reduce((a, x) => a + v[x], 0) === r.sum)) { count++; if (sols.length < 2) sols.push(Object.assign({}, v)); } return count >= limit; }
      if (!bc) return false;
      for (let d = 1; d <= 9; d++) if (bm & (1 << d)) {
        v[best] = d; ro[best].forEach(k => { used[k] |= 1 << d; });
        const stop = rec();
        ro[best].forEach(k => { used[k] &= ~(1 << d); }); delete v[best];
        if (stop) return true;
      }
      return false;
    };
    rec(); return { count: steps > budget ? -1 : count, sols };
  }
  function generate(n) {
    const t0 = performance.now(); let fallback = null, best = null;
    // try layouts for a short while and keep the one that needs the fewest digits given away
    while (performance.now() - t0 < (best ? 250 : 1500)) {
      const m = makeMask(n); if (!m) continue;
      const { rs, ro } = buildRuns(m, n), cells = Object.keys(ro).map(Number);
      const v = fill(cells, ro, rs); if (!v) continue;
      rs.forEach(r => { r.sum = r.cells.reduce((a, x) => a + v[x], 0); });
      // give away digits where two solutions differ until only one solution is left
      const given = {};
      for (let t = 0; t < 25; t++) {
        const res = countSol(cells, ro, rs, 2, 30000, given);
        if (res.count === 1) { const n0 = Object.keys(given).length; if (!best || n0 < best.n0) best = { m, rs, ro, cells, v, given, unique: true, n0 }; break; }
        if (res.count < 0 || res.sols.length < 2) break;
        const diff = cells.filter(i => res.sols[0][i] !== res.sols[1][i] && !given[i]); if (!diff.length) break;
        const i = diff[Math.floor(Math.random() * diff.length)]; given[i] = v[i];
      }
      if (!fallback) fallback = { m, rs, ro, cells, v, given: {} };
      if (best && best.n0 === 0) break;
    }
    return best || fallback;
  }
  function newGame() {
    N = SIZE[ui.opt('lv')] || 5; W = N + 1;
    const p = generate(N); runs = p.rs; runOf = p.ro; white = new Set(p.cells); sol = p.v; given = p.given || {}; val = Object.assign({}, given); sel = null; done = false; hints = 0;
    gridEl.style.gridTemplateColumns = `repeat(${W},1fr)`; ui.live = false; ui.resetClock();
    draw(); ui.status('Tap a white square, then a number. Each run adds up to its clue.');
  }
  function bad(i) {
    if (!val[i]) return false;
    return runOf[i].some(k => { const r = runs[k]; if (r.cells.some(x => x !== i && val[x] === val[i])) return true; const full = r.cells.every(x => val[x]); const s = r.cells.reduce((a, x) => a + (val[x] || 0), 0); return full ? s !== r.sum : s >= r.sum; });
  }
  const runOk = r => r.cells.every(x => val[x]) && r.cells.reduce((a, x) => a + val[x], 0) === r.sum && new Set(r.cells.map(x => val[x])).size === r.cells.length;
  function draw() {
    gridEl.innerHTML = ''; const clues = {}; runs.forEach(r => { (clues[r.clue] || (clues[r.clue] = {}))[r.dir] = r; });
    const inSel = new Set(sel == null ? [] : runOf[sel].flatMap(k => runs[k].cells));
    for (let i = 0; i < W * W; i++) {
      if (white.has(i)) { const d = el('div', { class: (sel === i ? 'sel' : inSel.has(i) ? 'run' : '') + (given[i] ? ' gv' : '') + (bad(i) ? ' bad' : ''), text: val[i] ? String(val[i]) : '' }); d.onclick = () => { sel = i; draw(); }; gridEl.append(d); continue; }
      const c = clues[i]; const d = el('div', { class: 'blk' + (c ? ' clue' : '') });
      if (c) { if (c.d) d.append(el('b', { class: 'd' + (runOk(c.d) ? ' done' : ''), text: String(c.d.sum) })); if (c.a) d.append(el('b', { class: 'a' + (runOk(c.a) ? ' done' : ''), text: String(c.a.sum) })); }
      gridEl.append(d);
    }
    if (sel != null) {
      const parts = runOf[sel].map(k => { const r = runs[k]; return msg(`${r.dir === 'a' ? '→' : '↓'} ${r.sum} in ${r.cells.length}`); });
      help.textContent = parts.join('   ·   ');
    } else help.textContent = '';
    ui.showScore([['Filled', Object.keys(val).filter(k => val[k]).length + '/' + white.size], ['Hints', hints]]);
  }
  function input(d) {
    if (done || sel == null || given[sel]) return; if (!ui.live) { ui.markLive(); ui.startClock(); }
    if (d) val[sel] = d; else delete val[sel];
    draw(); check();
  }
  function hint() {
    if (done) return; if (!ui.live) { ui.markLive(); ui.startClock(); }
    let i = sel != null && val[sel] !== sol[sel] ? sel : [...white].find(x => val[x] !== sol[x]); if (i == null) return;
    val[i] = sol[i]; sel = i; hints++; draw(); check();
  }
  function check() {
    if (![...white].every(i => val[i]) || !runs.every(runOk)) return;
    done = true; ui.stopClock(); sel = null; draw();
    ui.record(true, { metric: Math.round(ui.elapsed()), label: 'Best time', lower: true, fmt: 'time' });
    ui.win('Solved! 🎉', `<p>${msg(`Time ${fmtTime(ui.elapsed())}, hints ${hints}.`)}</p>`);
  }
  window.addEventListener('keydown', e => { if (!document.contains(gridEl) || sel == null) return; const d = +e.key; if (d >= 1 && d <= 9) input(d); else if (e.key === 'Backspace' || e.key === '0') input(0);
    else { const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -W, ArrowDown: W }[e.key]; if (mv) { let j = sel + mv; while (j >= 0 && j < W * W && !white.has(j)) j += mv; if (white.has(j)) { sel = j; draw(); e.preventDefault(); } } } });
  window.__kr = { get sol() { return sol; }, get val() { return val; }, get runs() { return runs; }, get white() { return white; }, get done() { return done; }, select: i => { sel = i; draw(); }, input, hint, countSol: () => countSol([...white], runOf, runs, 3, 1e6, given).count, get given() { return given; }, generate };
  ui.onNew(newGame); newGame();
};
