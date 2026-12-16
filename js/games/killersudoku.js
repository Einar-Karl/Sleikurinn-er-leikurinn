/* Killer Sudoku — sudoku where dotted cages show the sum of their digits; digits never repeat in a cage */
Game.start = function (ui) {
  const { el, msg, lab, shuffle, fmtTime } = SEL; ui.rules('');
  ui.css(`.ks{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .ks-g{display:grid;grid-template-columns:repeat(9,1fr);width:min(96vw,480px);aspect-ratio:1;border:3px solid var(--ink);border-radius:6px;overflow:hidden;background:var(--bg2)}
  .ks-g>div{position:relative;display:grid;place-items:center;font:700 clamp(1rem,5.4vw,1.7rem) system-ui;color:#3f51b5;cursor:pointer;border-right:1px solid var(--line);border-bottom:1px solid var(--line)}
  .ks-g>div.br{border-right:2px solid var(--ink)}.ks-g>div.bb{border-bottom:2px solid var(--ink)}
  .ks-g>div i{position:absolute;inset:3px;border:0 dashed color-mix(in srgb,var(--ink) 55%,transparent);pointer-events:none}
  .ks-g>div b{position:absolute;left:3px;top:1px;font:800 clamp(.48rem,2.2vw,.72rem)/1 system-ui;color:var(--ink);background:var(--bg2);padding:0 1px}
  .ks-g>div.cage{background:color-mix(in srgb,var(--accent2) 14%,var(--bg2))}
  .ks-g>div.same{background:color-mix(in srgb,var(--accent2) 30%,var(--bg2))}
  .ks-g>div.sel{background:color-mix(in srgb,var(--accent) 42%,var(--bg2))}
  .ks-g>div.gv{color:var(--ink);font-weight:900}
  .ks-g>div.bad{color:#e53935;background:color-mix(in srgb,#e53935 14%,var(--bg2))}
  .ks-pad{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;width:min(96vw,420px)}
  .ks-pad button{border:1px solid var(--line);background:var(--bg2);color:var(--ink);border-radius:8px;padding:9px 0;font:700 1.25rem system-ui;cursor:pointer}
  .ks-help{font-size:.92rem;color:var(--muted);min-height:1.3em;text-align:center}`);
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'easy', { ladder: ['easy', 'medium', 'hard'] });
  const gridEl = el('div', { class: 'ks-g', dir: 'ltr' }), help = el('div', { class: 'ks-help' }), pad = el('div', { class: 'ks-pad' });
  for (let d = 1; d <= 9; d++) pad.append(el('button', { text: String(d), onclick: () => input(d) }));
  pad.append(el('button', { text: '⌫', 'aria-label': 'Erase', onclick: () => input(0) }));
  const tools = el('div', { style: 'display:flex;gap:8px' }, el('button', { class: 'btn', text: '💡 ' + lab('Hint'), onclick: () => hint() }));
  ui.root.append(el('div', { class: 'ks' }, gridEl, help, pad, tools));
  let sol, cages, cageOf, val, given, sel, done, hints;
  const R = i => Math.floor(i / 9), C = i => i % 9, B = i => Math.floor(R(i) / 3) * 3 + Math.floor(C(i) / 3);
  const PEERS = Array.from({ length: 81 }, (_, i) => { const s = new Set(); for (let j = 0; j < 81; j++) if (j !== i && (R(j) === R(i) || C(j) === C(i) || B(j) === B(i))) s.add(j); return [...s]; });
  const NB = i => [i % 9 ? i - 1 : -1, i % 9 < 8 ? i + 1 : -1, i >= 9 ? i - 9 : -1, i < 72 ? i + 9 : -1].filter(x => x >= 0);
  function fullGrid() {
    const g = Array(81).fill(0);
    const fill = k => { if (k === 81) return true; for (const d of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) { if (PEERS[k].some(j => g[j] === d)) continue; g[k] = d; if (fill(k + 1)) return true; } g[k] = 0; return false; };
    fill(0); return g;
  }
  // grow cages of random size; digits inside a cage are all different by construction (we check against sol)
  function makeCages(g, lo, hi) {
    const owner = Array(81).fill(-1), list = [];
    for (const start of shuffle([...Array(81).keys()])) {
      if (owner[start] >= 0) continue; const want = lo + Math.floor(Math.random() * (hi - lo + 1)), cells = [start], ds = new Set([g[start]]); owner[start] = list.length;
      while (cells.length < want) {
        const opts = cells.flatMap(NB).filter(j => owner[j] < 0 && !ds.has(g[j])); if (!opts.length) break;
        const j = opts[Math.floor(Math.random() * opts.length)]; owner[j] = list.length; cells.push(j); ds.add(g[j]);
      }
      list.push({ cells, sum: cells.reduce((a, j) => a + g[j], 0) });
    }
    // merge lonely single cells into a neighbour cage where possible (fewer giveaways)
    list.forEach((cg, k) => { if (cg.cells.length !== 1 || lo < 2) return; const i = cg.cells[0]; const n = NB(i).map(j => owner[j]).find(o => o !== k && list[o].cells.length < hi + 1 && !list[o].cells.some(j => g[j] === g[i])); if (n == null) return; list[n].cells.push(i); list[n].sum += g[i]; owner[i] = n; cg.cells = []; });
    const out = list.filter(c => c.cells.length); const own = Array(81); out.forEach((c, k) => c.cells.forEach(i => { own[i] = k; })); return { cages: out, own };
  }
  // count solutions with bitmasks (stops at 2; budget → n = -1); diff = a cell where two solutions differ
  const POP = Array.from({ length: 1024 }, (_, m) => { let c = 0; for (let x = m; x; x &= x - 1) c++; return c; });
  function count(cg, own, gv, budget) {
    budget = budget || 100000; const g = Array(81).fill(0), rm = Array(9).fill(0), cm = Array(9).fill(0), bm = Array(9).fill(0), km = cg.map(() => 0), ks = cg.map(() => 0), ke = cg.map(c => c.cells.length);
    const put = (i, d, on) => { const b = 1 << d, k = own[i]; if (on) { g[i] = d; rm[R(i)] |= b; cm[C(i)] |= b; bm[B(i)] |= b; km[k] |= b; ks[k] += d; ke[k]--; } else { g[i] = 0; rm[R(i)] &= ~b; cm[C(i)] &= ~b; bm[B(i)] &= ~b; km[k] &= ~b; ks[k] -= d; ke[k]++; } };
    for (const i in gv) put(+i, gv[i], true);
    const cand = i => { const k = own[i]; let m = ~(rm[R(i)] | cm[C(i)] | bm[B(i)] | km[k]) & 0x3fe, out = 0; const left = cg[k].sum - ks[k], e = ke[k] - 1;
      for (let d = 1; d <= 9; d++) { if (!(m & (1 << d))) continue; const r = left - d; if (r < 0) break; if (!e) { if (!r) out |= 1 << d; continue; } const used = km[k] | (1 << d); let lo = 0, hi = 0, n = 0; for (let x = 1; x <= 9 && n < e; x++) if (!(used & (1 << x))) { lo += x; n++; } n = 0; for (let x = 9; x >= 1 && n < e; x--) if (!(used & (1 << x))) { hi += x; n++; } if (r >= lo && r <= hi) out |= 1 << d; }
      return out; };
    let n = 0, work = 0, first = null, diff = -1;
    const rec = () => {
      if (++work > budget) return true; let best = -1, bm2 = 0, bc = 99;
      for (let i = 0; i < 81; i++) if (!g[i]) { const m = cand(i), c = POP[m]; if (!c) return false; if (c < bc) { best = i; bm2 = m; bc = c; if (c === 1) break; } }
      if (best < 0) { n++; if (!first) first = g.slice(); else diff = g.findIndex((v, i) => v !== first[i]); return n >= 2; }
      for (let d = 1; d <= 9; d++) if (bm2 & (1 << d)) { put(best, d, true); const stop = rec(); put(best, d, false); if (stop) return true; }
      return false;
    };
    rec(); return { n: work > budget ? -1 : n, diff };
  }
  function newGame() {
    const lv = ui.opt('lv'); const [lo, hi, extra] = lv === 'easy' ? [1, 3, 14] : lv === 'medium' ? [2, 4, 4] : [2, 5, 0];
    for (let tries = 0; ; tries++) {
      sol = fullGrid(); const m = makeCages(sol, lo, hi); cages = m.cages; cageOf = m.own; given = {};
      for (const i of shuffle([...Array(81).keys()]).slice(0, extra)) given[i] = sol[i];
      let r = count(cages, cageOf, given), guard = 0;
      while (r.n !== 1 && guard++ < 30) { const free = [...Array(81).keys()].filter(i => !given[i]); const i = r.n === 2 && r.diff >= 0 ? r.diff : free[Math.floor(Math.random() * free.length)]; given[i] = sol[i]; r = count(cages, cageOf, given); }
      const n = r.n;
      if (n === 1 || tries > 6) break;
    }
    val = Object.assign({}, given); sel = null; done = false; hints = 0; ui.live = false; draw();
    ui.status('Tap a square, then a digit. Each dotted cage adds up to its small number.');
  }
  const bad = i => { const d = val[i]; if (!d) return false; if (PEERS[i].some(j => val[j] === d)) return true; const c = cages[cageOf[i]]; if (c.cells.some(j => j !== i && val[j] === d)) return true; const full = c.cells.every(j => val[j]); const s = c.cells.reduce((a, j) => a + (val[j] || 0), 0); return full ? s !== c.sum : s > c.sum; };
  function draw() {
    gridEl.innerHTML = ''; const sc = sel == null ? -1 : cageOf[sel], sd = sel == null ? 0 : val[sel];
    for (let i = 0; i < 81; i++) {
      const k = cageOf[i], c = cages[k];
      const d = el('div', { class: [C(i) % 3 === 2 && C(i) < 8 ? 'br' : '', R(i) % 3 === 2 && R(i) < 8 ? 'bb' : '', sel === i ? 'sel' : sd && val[i] === sd ? 'same' : k === sc ? 'cage' : '', given[i] ? 'gv' : '', bad(i) ? 'bad' : ''].join(' '), text: val[i] ? String(val[i]) : '' });
      const ln = el('i'); const st = ln.style; const w = '1.5px';
      if (!(C(i) > 0 && cageOf[i - 1] === k)) st.borderLeftWidth = w; if (!(C(i) < 8 && cageOf[i + 1] === k)) st.borderRightWidth = w;
      if (!(R(i) > 0 && cageOf[i - 9] === k)) st.borderTopWidth = w; if (!(R(i) < 8 && cageOf[i + 9] === k)) st.borderBottomWidth = w;
      d.append(ln); if (Math.min(...c.cells) === i) d.append(el('b', { text: String(c.sum) }));
      d.onclick = () => { sel = i; draw(); }; gridEl.append(d);
    }
    if (sel != null) { const c = cages[cageOf[sel]]; help.textContent = msg(`Cage: ${c.sum} in ${c.cells.length}`); } else help.textContent = '';
    ui.showScore([['Filled', Object.keys(val).filter(k => val[k]).length + '/81'], ['Hints', hints]]);
  }
  function input(d) {
    if (done || sel == null || given[sel]) return; if (!ui.live) { ui.markLive(); ui.startClock(); }
    if (d) val[sel] = d; else delete val[sel]; draw(); check();
  }
  function hint() {
    if (done) return; if (!ui.live) { ui.markLive(); ui.startClock(); }
    const i = sel != null && val[sel] !== sol[sel] ? sel : [...Array(81).keys()].find(x => val[x] !== sol[x]); if (i == null) return;
    val[i] = sol[i]; sel = i; hints++; draw(); check();
  }
  function check() {
    for (let i = 0; i < 81; i++) if (!val[i] || bad(i)) return;
    done = true; ui.stopClock(); sel = null; draw();
    ui.record(true, { metric: Math.round(ui.elapsed()), label: 'Best time', lower: true, fmt: 'time' });
    ui.win('Solved! 🎉', `<p>${msg(`Time ${fmtTime(ui.elapsed())}, hints ${hints}.`)}</p>`);
  }
  window.addEventListener('keydown', e => { if (!document.contains(gridEl) || sel == null) return; const d = +e.key; if (d >= 1 && d <= 9) input(d); else if (e.key === 'Backspace' || e.key === '0') input(0);
    else { const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key]; if (mv && sel + mv >= 0 && sel + mv < 81) { sel += mv; draw(); e.preventDefault(); } } });
  window.__ks = { get sol() { return sol; }, get val() { return val; }, get cages() { return cages; }, get given() { return given; }, get done() { return done; }, select: i => { sel = i; draw(); }, input, hint, count: () => count(cages, cageOf, given).n };
  ui.onNew(newGame); newGame();
};
