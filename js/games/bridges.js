/* Bridges (Hashiwokakero) — join the islands with straight bridges so each has as many bridges as its number */
Game.start = function (ui) {
  const { el, msg, lab, fmtTime } = SEL; ui.rules('');
  ui.css(`.br{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .br svg{width:min(96vw,500px);height:auto;background:#e3f2fd;border-radius:12px;box-shadow:var(--shadow);touch-action:manipulation}
  .br .grid{stroke:#bbdefb;stroke-width:.02}
  .br .isl circle{fill:#fff;stroke:#1565c0;stroke-width:.06;cursor:pointer}
  .br .isl text{font:700 .48px system-ui;text-anchor:middle;dominant-baseline:central;fill:#0d47a1;pointer-events:none}
  .br .isl.ok circle{fill:#c8e6c9;stroke:#2e7d32}.br .isl.ok text{fill:#1b5e20}
  .br .isl.over circle{fill:#ffcdd2;stroke:#c62828}
  .br .isl.sel circle{stroke:#ff6f00;stroke-width:.12;fill:#fff3e0}
  .br .isl.nb circle{stroke:#ff6f00;stroke-dasharray:.12 .08}
  .br .bl{stroke:#37474f;stroke-width:.07;stroke-linecap:round}
  .br .hit{stroke:transparent;stroke-width:.5;cursor:pointer}
  .br-tools{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}`);
  ui.option('lv', 'Size', [['easy', 'Small (7×7)'], ['medium', 'Medium (9×9)'], ['hard', 'Large (11×11)']], 'easy', { ladder: ['easy', 'medium', 'hard'] });
  const CONF = { easy: [7, 9], medium: [9, 15], hard: [11, 23] };
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  const mk = (tag, at, parent) => { const e = document.createElementNS(NS, tag); Object.keys(at).forEach(k => e.setAttribute(k, at[k])); (parent || svg).append(e); return e; };
  const undoBtn = el('button', { class: 'btn', onclick: () => undo() }), clearBtn = el('button', { class: 'btn', onclick: () => { if (done) return; hist.push(JSON.stringify(B)); B = {}; sel = null; draw(); } });
  ui.root.append(el('div', { class: 'br' }, svg, el('div', { class: 'br-tools' }, undoBtn, clearBtn)));
  let N, isl, sol, B, sel, done, hist;
  const bkey = (a, b) => Math.min(a, b) + '-' + Math.max(a, b);
  // ---- generator: grow a connected network of islands from one seed ----
  function generate(n, want) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const grid = Array.from({ length: n }, () => Array(n).fill(0)); // 0 empty, 'I' island, 'h'/'v' bridge
      const is = [], br = {};
      const add = (r, c) => { grid[r][c] = 'I'; is.push([r, c]); return is.length - 1; };
      add(Math.floor(Math.random() * n), Math.floor(Math.random() * n));
      const near = (r, c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => grid[r + a] && grid[r + a][c + b] === 'I');
      for (let t = 0; t < 4000 && is.length < want; t++) {
        const k = Math.floor(Math.random() * is.length), [r0, c0] = is[k], [dr, dc] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
        const L = 2 + Math.floor(Math.random() * Math.max(1, n / 2 - 1)), r1 = r0 + dr * L, c1 = c0 + dc * L;
        if (r1 < 0 || r1 >= n || c1 < 0 || c1 >= n || grid[r1][c1] !== 0 || near(r1, c1)) continue;
        let clear = true; for (let s = 1; s < L; s++) if (grid[r0 + dr * s][c0 + dc * s] !== 0) { clear = false; break; } if (!clear) continue;
        for (let s = 1; s < L; s++) grid[r0 + dr * s][c0 + dc * s] = dr ? 'v' : 'h';
        const j = add(r1, c1); br[bkey(k, j)] = Math.random() < .4 ? 2 : 1;
      }
      if (is.length < want * .8 && attempt < 50) continue;
      // also join some islands that already see each other, for loops
      const see = (a, dr, dc) => { let [r, c] = is[a]; for (;;) { r += dr; c += dc; if (r < 0 || r >= n || c < 0 || c >= n) return -1; const g = grid[r][c]; if (g === 'I') return is.findIndex(p => p[0] === r && p[1] === c); if (g !== 0) return -1; } };
      is.forEach((_, a) => [[0, 1], [1, 0]].forEach(([dr, dc]) => { const b = see(a, dr, dc); if (b >= 0 && !br[bkey(a, b)] && Math.random() < .35) { let [r, c] = is[a]; for (;;) { r += dr; c += dc; if (grid[r][c] === 'I') break; grid[r][c] = dr ? 'v' : 'h'; } br[bkey(a, b)] = Math.random() < .3 ? 2 : 1; } }));
      const num = is.map(() => 0); Object.keys(br).forEach(k => { const [a, b] = k.split('-').map(Number); num[a] += br[k]; num[b] += br[k]; });
      return { is: is.map(([r, c], i) => ({ r, c, n: num[i] })), br };
    }
  }
  // first island seen from a in each direction (bridges are allowed through empty water only)
  function neighbours(a) {
    const out = []; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
      let r = isl[a].r, c = isl[a].c; for (;;) { r += dr; c += dc; if (r < 0 || r >= N || c < 0 || c >= N) break; const j = isl.findIndex(p => p.r === r && p.c === c); if (j >= 0) { out.push(j); break; } }
    }); return out;
  }
  function crosses(a, b) {
    const A = isl[a], Bb = isl[b];
    return Object.keys(B).some(k => { if (!B[k]) return false; const [x, y] = k.split('-').map(Number); if (x === a || x === b || y === a || y === b) return false; const P = isl[x], Q = isl[y];
      if (A.r === Bb.r && P.c === Q.c) return P.c > Math.min(A.c, Bb.c) && P.c < Math.max(A.c, Bb.c) && A.r > Math.min(P.r, Q.r) && A.r < Math.max(P.r, Q.r);
      if (A.c === Bb.c && P.r === Q.r) return P.r > Math.min(A.r, Bb.r) && P.r < Math.max(A.r, Bb.r) && A.c > Math.min(P.c, Q.c) && A.c < Math.max(P.c, Q.c);
      return false; });
  }
  const count = a => Object.keys(B).reduce((s, k) => { const [x, y] = k.split('-').map(Number); return s + (x === a || y === a ? B[k] : 0); }, 0);
  function newGame() {
    const [n, want] = CONF[ui.opt('lv')] || CONF.easy; N = n; const p = generate(n, want); isl = p.is; sol = p.br; B = {}; sel = null; done = false; hist = []; ui.live = false; ui.resetClock();
    svg.setAttribute('viewBox', `-0.1 -0.1 ${n + .2} ${n + .2}`); draw(); ui.status('Tap an island, then a neighbour, to build a bridge. Tap again for a double bridge.');
  }
  function toggle(a, b) {
    if (done) return false; const k = bkey(a, b), cur = B[k] || 0, nx = (cur + 1) % 3;
    if (!neighbours(a).includes(b)) return false;
    if (nx > 0 && cur === 0 && crosses(a, b)) { ui.toast(msg('Bridges cannot cross.'), 1200); return false; }
    if (!ui.live) { ui.markLive(); ui.startClock(); }
    hist.push(JSON.stringify(B)); if (nx) B[k] = nx; else delete B[k]; draw(); check(); return true;
  }
  function tapIsland(i) {
    if (done) return;
    if (sel == null) { sel = i; return draw(); }
    if (sel === i) { sel = null; return draw(); }
    if (neighbours(sel).includes(i)) { toggle(sel, i); return; }
    sel = i; draw();
  }
  function undo() { if (!hist.length || done) return; B = JSON.parse(hist.pop()); draw(); }
  function draw() {
    svg.innerHTML = '';
    for (let i = 0; i <= N; i++) { mk('line', { x1: 0, y1: i, x2: N, y2: i, class: 'grid' }); mk('line', { x1: i, y1: 0, x2: i, y2: N, class: 'grid' }); }
    Object.keys(B).forEach(k => {
      const [a, b] = k.split('-').map(Number), P = isl[a], Q = isl[b], x1 = P.c + .5, y1 = P.r + .5, x2 = Q.c + .5, y2 = Q.r + .5, hz = P.r === Q.r;
      const offs = B[k] === 2 ? [-.1, .1] : [0];
      offs.forEach(o => mk('line', { x1: x1 + (hz ? 0 : o), y1: y1 + (hz ? o : 0), x2: x2 + (hz ? 0 : o), y2: y2 + (hz ? o : 0), class: 'bl' }));
      const h = mk('line', { x1, y1, x2, y2, class: 'hit' }); h.addEventListener('click', () => toggle(a, b));
    });
    const nb = sel == null ? [] : neighbours(sel);
    isl.forEach((p, i) => {
      const c = count(i), g = mk('g', { class: 'isl' + (c === p.n ? ' ok' : c > p.n ? ' over' : '') + (sel === i ? ' sel' : nb.includes(i) ? ' nb' : '') });
      mk('circle', { cx: p.c + .5, cy: p.r + .5, r: .38 }, g); const t = mk('text', { x: p.c + .5, y: p.r + .52 }, g); t.textContent = p.n;
      g.addEventListener('click', () => tapIsland(i));
    });
    undoBtn.textContent = '↶ ' + lab('Undo'); undoBtn.disabled = !hist.length || done; clearBtn.textContent = '🗑 ' + lab('Clear');
    ui.showScore([['Islands', isl.filter((p, i) => count(i) === p.n).length + '/' + isl.length]]);
  }
  function connected() {
    const seen = new Set([0]), q = [0];
    while (q.length) { const a = q.pop(); Object.keys(B).forEach(k => { const [x, y] = k.split('-').map(Number); const o = x === a ? y : y === a ? x : -1; if (o >= 0 && !seen.has(o)) { seen.add(o); q.push(o); } }); }
    return seen.size === isl.length;
  }
  function check() {
    if (!isl.every((p, i) => count(i) === p.n)) return;
    if (!connected()) { ui.status('Every number is right, but all islands must be joined into one group.'); return; }
    done = true; sel = null; ui.stopClock(); draw(); const t = Math.round(ui.elapsed());
    ui.record(true, { metric: t, label: 'Best time', lower: true, fmt: 'time' }); ui.status('Solved!');
    ui.win('Solved! 🎉', `<p>${msg(`All islands joined in ${fmtTime(t)}.`)}</p>`);
  }
  window.__br = { get isl() { return isl; }, get sol() { return sol; }, get B() { return B; }, get done() { return done; }, toggle, neighbours, crosses, tapIsland, solve: () => { B = {}; Object.keys(sol).forEach(k => { const [a, b] = k.split('-').map(Number); for (let i = 0; i < sol[k]; i++) toggle(a, b); }); } };
  ui.onNew(newGame); newGame();
};
