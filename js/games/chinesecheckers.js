/* Chinese Checkers (Sternhalma) — 121-hole star, you vs one or two computer players */
Game.start = function (ui) {
  const { el, msg, lab, sleep } = SEL; ui.rules('');
  ui.css(`.cc{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .cc svg{width:min(96vw,500px);height:auto;touch-action:manipulation}
  .cc .h{fill:#e8d9b5;stroke:#b39b6b;stroke-width:.6}
  .cc .m{stroke:rgba(0,0,0,.45);stroke-width:.8;cursor:default}
  .cc .m.me{cursor:pointer}.cc .m.sel{stroke:#000;stroke-width:2.2}
  .cc .t{fill:#4caf50;opacity:.55;cursor:pointer}.cc .t:hover{opacity:.85}
  .cc .last{fill:none;stroke:#ff9800;stroke-width:1.6;stroke-dasharray:2 1.5}
  .cc-info{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;font-size:.9rem}
  .cc-info span{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;background:var(--bg2);border:1px solid var(--line)}
  .cc-info span.on{outline:3px solid var(--accent)}.cc-info i{width:14px;height:14px;border-radius:50%}`);
  ui.option('n', 'Players', [['2', '2 players'], ['3', '3 players']], '2');
  ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  // cube coordinates (q, r, s=-q-r); the star = two overlapping big triangles
  const CELLS = [], IDX = new Map(), key = (q, r) => q + ',' + r;
  for (let q = -8; q <= 8; q++) for (let r = -8; r <= 8; r++) { const s = -q - r; if ((q <= 4 && r <= 4 && s <= 4) || (q >= -4 && r >= -4 && s >= -4)) { IDX.set(key(q, r), CELLS.length); CELLS.push([q, r, s]); } }
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  const NB = CELLS.map(([q, r]) => DIRS.map(([dq, dr]) => [IDX.get(key(q + dq, r + dr)), IDX.get(key(q + 2 * dq, r + 2 * dr))]));
  // a camp is the 10-hole point where coordinate ax is ≥ 5 (sign +1) or ≤ −5 (sign −1)
  const inCamp = (i, ax, sg) => CELLS[i][ax] * sg >= 5;
  const camp = (ax, sg) => CELLS.map((_, i) => i).filter(i => inCamp(i, ax, sg));
  // seats: you start at the bottom (r ≥ 5) and race to the top
  const SEATS = { 2: [[1, 1], [1, -1]], 3: [[1, 1], [0, 1], [2, 1]] };
  const COLS = ['#e53935', '#1e88e5', '#43a047'], NAMES = ['You', 'Blue', 'Green'];
  const D = 10, px = i => { const [q, r] = CELLS[i]; return [(q + r / 2) * D, r * D * 0.866]; };
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-88 -76 176 152');
  const mk = (tag, at, parent) => { const e = document.createElementNS(NS, tag); Object.keys(at).forEach(k => e.setAttribute(k, at[k])); (parent || svg).append(e); return e; };
  mk('polygon', { points: [[0, -8], [4, -4], [8, -4], [4, 0], [4, 4], [0, 4], [-4, 8], [-4, 4], [-8, 4], [-4, 0], [-4, -4], [0, -4]].map(([q, r]) => { const x = (q + r / 2) * D, y = r * D * .866; return (x * 1.07) + ',' + (y * 1.07); }).join(' '), fill: '#c8a96a', stroke: '#8d6e3f', 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
  const campLayer = mk('g', {});
  CELLS.forEach((_, i) => { const [x, y] = px(i); mk('circle', { cx: x, cy: y, r: 3.4, class: 'h' }); });
  const lastLayer = mk('g', {}), pieceLayer = mk('g', {}), tgtLayer = mk('g', {});
  const info = el('div', { class: 'cc-info' });
  ui.root.append(el('div', { class: 'cc' }, svg, info));
  let occ, seats, turn, over, busy, sel, gen = 0, last = null, moves;
  const progress = (i, p) => -CELLS[i][seats[p][0]] * seats[p][1]; // larger = closer to the target camp
  const target = p => camp(seats[p][0], -seats[p][1]);
  const home = p => camp(seats[p][0], seats[p][1]);
  const mine = p => occ.map((o, i) => o === p ? i : -1).filter(i => i >= 0);
  // every hole reachable from i: one step, or a chain of hops over any marble
  function reach(i) {
    const out = new Map(); NB[i].forEach(([a]) => { if (a != null && occ[a] < 0) out.set(a, [i, a]); });
    const seen = new Set([i]), q = [[i, [i]]];
    while (q.length) { const [c, path] = q.shift(); NB[c].forEach(([a, b]) => { if (a != null && b != null && occ[a] >= 0 && occ[b] < 0 && !seen.has(b) && b !== i) { seen.add(b); const pp = path.concat(b); if (!out.has(b)) out.set(b, pp); q.push([b, pp]); } }); }
    return out;
  }
  function draw() {
    pieceLayer.innerHTML = ''; tgtLayer.innerHTML = ''; lastLayer.innerHTML = '';
    if (last) { const pts = last.map(px).map(p => p.join(',')).join(' '); mk('polyline', { points: pts, class: 'last' }, lastLayer); }
    occ.forEach((p, i) => { if (p < 0) return; const [x, y] = px(i); const c = mk('circle', { cx: x, cy: y, r: 3.9, fill: COLS[p], class: 'm' + (p === 0 && turn === 0 && !over ? ' me' : '') + (sel === i ? ' sel' : ''), 'data-i': i }, pieceLayer); if (p === 0) c.addEventListener('click', () => pick(i)); });
    if (sel != null) reach(sel).forEach((path, t) => { const [x, y] = px(t); const c = mk('circle', { cx: x, cy: y, r: 3.4, class: 't', 'data-t': t }, tgtLayer); c.addEventListener('click', () => go(sel, t, path)); });
    info.innerHTML = ''; seats.forEach((_, p) => { const d = el('i'); d.style.background = COLS[p]; const done = target(p).filter(i => occ[i] === p).length; info.append(el('span', { class: p === turn && !over ? 'on' : '' }, d, lab(NAMES[p]) + ' · ' + done + '/10')); });
  }
  function paintCamps() {
    campLayer.innerHTML = '';
    seats.forEach((s, p) => { [home(p), target(p)].forEach((cs, k) => cs.forEach(i => { const [x, y] = px(i); mk('circle', { cx: x, cy: y, r: 4.7, fill: COLS[p], opacity: k ? .22 : .12 }, campLayer); })); });
  }
  function newGame() {
    gen++; const n = ui.opt('n') === '3' ? 3 : 2; seats = SEATS[n]; occ = CELLS.map(() => -1);
    seats.forEach((_, p) => home(p).forEach(i => { occ[i] = p; }));
    turn = 0; over = false; busy = false; sel = null; last = null; moves = 0; ui.live = false; paintCamps(); draw(); ui.status('Your turn — tap one of your red marbles.');
  }
  function pick(i) {
    if (turn !== 0 || over || busy || occ[i] !== 0) return;
    sel = sel === i ? null : i; draw();
    if (sel != null) ui.status(reach(i).size ? 'Tap a green hole to move there.' : 'That marble cannot move.');
  }
  async function go(from, to, path) {
    if (turn !== 0 || over || busy) return; ui.markLive(); sel = null; await apply(0, from, to, path);
  }
  async function apply(p, from, to, path) {
    const g = gen; busy = true;
    for (let k = 1; k < path.length; k++) { occ[path[k - 1]] = -1; occ[path[k]] = p; last = path.slice(0, k + 1); draw(); if (path.length > 2) { await sleep(window.__fast ? 0 : 220); if (g !== gen) return; } }
    last = path; moves++; busy = false; draw();
    if (won(p)) return finish(p);
    turn = (turn + 1) % seats.length; draw();
    if (turn === 0) { const any = mine(0).some(i => reach(i).size); if (!any) { ui.toast(msg('No move — turn passes'), 1200); turn = 1; return cpu(1); } ui.status('Your turn — tap one of your red marbles.'); }
    else cpu(turn);
  }
  // you win when the far point is full and holds at least one of your marbles (so a player cannot block you by staying at home)
  const won = p => { const t = target(p); return t.every(i => occ[i] >= 0) && t.some(i => occ[i] === p); };
  function cands(p) { const out = []; mine(p).forEach(i => reach(i).forEach((path, t) => out.push({ from: i, to: t, path }))); return out; }
  function evalPos(p) {
    // sum of progress plus a pull towards the centre line and a penalty for stragglers
    const ms = mine(p), ax = seats[p][0], other = [0, 1, 2].filter(a => a !== ax);
    let v = 0, minP = 99; ms.forEach(i => { const pr = progress(i, p); v += pr; minP = Math.min(minP, pr); const c = CELLS[i]; v -= Math.abs(c[other[0]] - c[other[1]]) * 0.08; });
    const t = target(p); v += t.filter(i => occ[i] === p).length * 0.3;
    return v + minP * 0.4;
  }
  function choose(p, lv) {
    const cs = cands(p); if (!cs.length) return null;
    let best = null, bv = -1e9;
    cs.forEach(m => {
      const before = progress(m.from, p), after = progress(m.to, p);
      occ[m.from] = -1; occ[m.to] = p; let v = evalPos(p);
      // don't drop out of the target camp once there
      if (inCamp(m.from, seats[p][0], -seats[p][1]) && !inCamp(m.to, seats[p][0], -seats[p][1])) v -= 3;
      if (lv === 'hard') { // look at our best follow-up hop
        let f = 0; mine(p).forEach(i => reach(i).forEach((_, t) => { f = Math.max(f, progress(t, p) - progress(i, p)); })); v += f * 0.35;
      }
      if (won(p)) v += 1000;
      occ[m.to] = -1; occ[m.from] = p;
      v += (lv === 'easy' ? Math.random() * 6 : lv === 'medium' ? Math.random() * 1.2 : Math.random() * .2) + (after - before) * 0.05;
      if (v > bv) { bv = v; best = m; }
    });
    return best;
  }
  async function cpu(p) {
    const g = gen; busy = true; draw(); ui.status(msg(`${lab(NAMES[p])} is thinking…`)); await sleep(window.__fast ? 0 : 450); if (g !== gen) return; busy = false;
    const m = choose(p, ui.opt('lv') || 'medium');
    if (!m) { turn = (turn + 1) % seats.length; draw(); if (turn === 0) ui.status('Your turn — tap one of your red marbles.'); else cpu(turn); return; }
    await apply(p, m.from, m.to, m.path);
  }
  function finish(p) {
    over = true; busy = false; draw(); ui.record(p === 0, { metric: moves, label: 'Fewest moves', lower: true, onlyWin: true });
    if (p === 0) { ui.status('You win!'); ui.win('You win! 🎉', `<p>${msg('All your marbles reached the far point of the star.')}</p>`); }
    else { const n = lab(NAMES[p]); ui.status(n + ' wins'); ui.lose(n + ' wins', ''); }
  }
  window.__cc = { CELLS, get occ() { return occ; }, set occ(v) { occ = v; draw(); }, get turn() { return turn; }, get over() { return over; }, get busy() { return busy; }, reach, target, home, choose, cands, won, pick, go: (f, t) => go(f, t, reach(f).get(t)), auto: () => { const m = choose(0, 'hard'); if (m) go(m.from, m.to, m.path); return !!m; } };
  ui.onNew(newGame); newGame();
};
