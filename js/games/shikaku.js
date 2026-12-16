/* Shikaku — divide the grid into rectangles; each holds exactly one number, equal to its area */
Game.start = function (ui) {
  const { el, msg, lab, shuffle, fmtTime } = SEL; ui.rules('');
  ui.css(`.sk{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .sk-g{position:relative;display:grid;width:min(96vw,480px);aspect-ratio:1;border:3px solid var(--ink);border-radius:6px;background:var(--bg2);touch-action:none}
  .sk-g>.c{display:grid;place-items:center;border-right:1px dotted var(--line);border-bottom:1px dotted var(--line);font:800 clamp(.9rem,5vw,1.55rem) system-ui;color:var(--ink);position:relative;z-index:2;pointer-events:none}
  .sk-r{position:absolute;border-radius:6px;border:3px solid;z-index:1;pointer-events:none;box-sizing:border-box}
  .sk-r.bad{border-style:dashed}
  .sk-r.drag{background:color-mix(in srgb,var(--accent) 35%,transparent);border-color:var(--accent)}
  .sk-help{font-size:.95rem;color:var(--muted);min-height:1.3em;text-align:center}`);
  ui.option('lv', 'Size', [['easy', 'Small (5×5)'], ['medium', 'Medium (7×7)'], ['hard', 'Large (9×9)']], 'easy', { ladder: ['easy', 'medium', 'hard'] });
  const SIZE = { easy: 5, medium: 7, hard: 9 }, HUE = [4, 36, 60, 120, 170, 200, 230, 270, 300, 330];
  const gridEl = el('div', { class: 'sk-g', dir: 'ltr' }), help = el('div', { class: 'sk-help' });
  const tools = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center' },
    el('button', { class: 'btn', text: '↺ ' + lab('Clear'), onclick: () => { if (done) return; rects = []; draw(); } }),
    el('button', { class: 'btn', text: '💡 ' + lab('Hint'), onclick: () => hint() }));
  ui.root.append(el('div', { class: 'sk' }, gridEl, help, tools));
  let N, clues, sol, rects, done, hints, drag = null;
  // random split of the grid into rectangles (areas 2..maxA, a few 1s allowed on small grids)
  function split() {
    const own = Array(N * N).fill(-1), out = []; const maxA = N <= 5 ? 6 : N <= 7 ? 9 : 12;
    for (let i = 0; i < N * N; i++) {
      if (own[i] >= 0) continue; const r0 = Math.floor(i / N), c0 = i % N; const opts = [];
      for (let h = 1; r0 + h <= N; h++) for (let w = 1; c0 + w <= N; w++) {
        if (w * h > maxA) break; let ok = true; for (let r = r0; r < r0 + h && ok; r++) for (let c = c0; c < c0 + w; c++) if (own[r * N + c] >= 0) { ok = false; break; } if (!ok) break;
        if (w * h >= 2 || Math.random() < .05) opts.push([w, h]);
      }
      const [w, h] = opts.length ? opts[Math.floor(Math.random() * opts.length)] : [1, 1];
      for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) own[r * N + c] = out.length;
      out.push({ r: r0, c: c0, w, h });
    }
    return out;
  }
  // every rectangle of the right area that holds this clue and no other
  function options(cl) {
    const out = [], a = cl.v;
    for (let w = 1; w <= a; w++) { if (a % w) continue; const h = a / w; if (w > N || h > N) continue;
      for (let r = cl.r - h + 1; r <= cl.r; r++) for (let c = cl.c - w + 1; c <= cl.c; c++) {
        if (r < 0 || c < 0 || r + h > N || c + w > N) continue;
        if (clues.some(o => o !== cl && o.r >= r && o.r < r + h && o.c >= c && o.c < c + w)) continue; out.push({ r, c, w, h }); } }
    return out;
  }
  function count() {
    const used = new Uint8Array(N * N), opts = clues.map(options); let n = 0, work = 0; const order = clues.map((_, k) => k).sort((a, b) => opts[a].length - opts[b].length);
    const free = q => { for (let r = q.r; r < q.r + q.h; r++) for (let c = q.c; c < q.c + q.w; c++) if (used[r * N + c]) return false; return true; };
    const mark = (q, v) => { for (let r = q.r; r < q.r + q.h; r++) for (let c = q.c; c < q.c + q.w; c++) used[r * N + c] = v; };
    const rec = k => { if (++work > 200000) return true; if (k === order.length) { n++; return n >= 2; } for (const q of opts[order[k]]) if (free(q)) { mark(q, 1); const s = rec(k + 1); mark(q, 0); if (s) return true; } return false; };
    rec(0); return work > 200000 ? -1 : n;
  }
  function newGame() {
    N = SIZE[ui.opt('lv')] || 5; gridEl.style.gridTemplateColumns = `repeat(${N},1fr)`;
    for (let t = 0; t < 300; t++) {
      sol = split(); clues = sol.map(q => { const r = q.r + Math.floor(Math.random() * q.h), c = q.c + Math.floor(Math.random() * q.w); return { r, c, v: q.w * q.h }; });
      if (count() === 1) break;
    }
    rects = []; done = false; hints = 0; ui.live = false; draw();
    ui.status('Drag across the squares to draw a rectangle. Tap a rectangle to remove it.');
  }
  const inside = (q, r, c) => r >= q.r && r < q.r + q.h && c >= q.c && c < q.c + q.w;
  const good = q => { const cs = clues.filter(cl => inside(q, cl.r, cl.c)); return cs.length === 1 && cs[0].v === q.w * q.h; };
  function draw() {
    gridEl.innerHTML = ''; const cell = 100 / N;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const cl = clues.find(o => o.r === r && o.c === c); gridEl.append(el('div', { class: 'c', text: cl ? String(cl.v) : '' })); }
    const box = (q, cls, hue) => { const d = el('div', { class: 'sk-r ' + cls }); Object.assign(d.style, { left: q.c * cell + '%', top: q.r * cell + '%', width: q.w * cell + '%', height: q.h * cell + '%' }); if (hue != null) { d.style.background = `hsla(${hue},70%,60%,.35)`; d.style.borderColor = `hsl(${hue},60%,40%)`; } gridEl.append(d); };
    rects.forEach((q, k) => box(q, good(q) ? '' : 'bad', HUE[k % HUE.length]));
    if (drag) box(drag.q, 'drag');
    const covered = rects.reduce((a, q) => a + q.w * q.h, 0);
    help.textContent = drag ? `${drag.q.w} × ${drag.q.h} = ${drag.q.w * drag.q.h}` : '';
    ui.showScore([['Filled', covered + '/' + N * N], ['Hints', hints]]);
  }
  const cellAt = e => { const b = gridEl.getBoundingClientRect(); const c = Math.min(N - 1, Math.max(0, Math.floor((e.clientX - b.left) / b.width * N))), r = Math.min(N - 1, Math.max(0, Math.floor((e.clientY - b.top) / b.height * N))); return [r, c]; };
  const span = (a, b) => ({ r: Math.min(a[0], b[0]), c: Math.min(a[1], b[1]), w: Math.abs(a[1] - b[1]) + 1, h: Math.abs(a[0] - b[0]) + 1 });
  gridEl.addEventListener('pointerdown', e => { if (done) return; e.preventDefault(); const a = cellAt(e); drag = { a, b: a, q: span(a, a) }; gridEl.setPointerCapture && gridEl.setPointerCapture(e.pointerId); draw(); });
  gridEl.addEventListener('pointermove', e => { if (!drag) return; const b = cellAt(e); if (b[0] === drag.b[0] && b[1] === drag.b[1]) return; drag.b = b; drag.q = span(drag.a, b); draw(); });
  const up = () => { if (!drag) return; const d = drag; drag = null; place(d.q); };
  gridEl.addEventListener('pointerup', up); gridEl.addEventListener('pointercancel', () => { drag = null; draw(); });
  // a single tap on a rectangle removes it; any other drag draws a new one (replacing overlaps)
  function place(q) {
    if (done) return; if (!ui.live) { ui.markLive(); ui.startClock(); }
    if (q.w === 1 && q.h === 1) { const k = rects.findIndex(o => inside(o, q.r, q.c)); if (k >= 0) { rects.splice(k, 1); return draw(); } }
    rects = rects.filter(o => o.r >= q.r + q.h || q.r >= o.r + o.h || o.c >= q.c + q.w || q.c >= o.c + o.w); rects.push(q); draw(); check();
  }
  function hint() {
    if (done) return; if (!ui.live) { ui.markLive(); ui.startClock(); }
    rects = rects.filter(o => sol.some(s => s.r === o.r && s.c === o.c && s.w === o.w && s.h === o.h));
    const m = sol.find(s => !rects.some(o => o.r === s.r && o.c === s.c && o.w === s.w && o.h === s.h)); if (!m) return;
    hints++; place(Object.assign({}, m));
  }
  function check() {
    if (rects.reduce((a, q) => a + q.w * q.h, 0) !== N * N || !rects.every(good)) return;
    done = true; ui.stopClock(); draw();
    ui.record(true, { metric: Math.round(ui.elapsed()), label: 'Best time', lower: true, fmt: 'time' });
    ui.win('Solved! 🎉', `<p>${msg(`Time ${fmtTime(ui.elapsed())}, hints ${hints}.`)}</p>`);
  }
  window.__sk = { get sol() { return sol; }, get clues() { return clues; }, get rects() { return rects; }, get done() { return done; }, get N() { return N; }, place, hint, count };
  ui.onNew(newGame); newGame();
};
