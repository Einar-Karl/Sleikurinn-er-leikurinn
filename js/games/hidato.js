/* Hidato — number path: fill the grid so that 1, 2, 3 … each touch the next one (also diagonally) */
Game.start = function (ui) {
  const { el, msg, lab, shuffle, fmtTime } = SEL; ui.rules('');
  ui.css(`.hd{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .hd-g{display:grid;width:min(96vw,480px);aspect-ratio:1;gap:4px}
  .hd-g>div{display:grid;place-items:center;border-radius:10px;background:var(--bg2);border:2px solid var(--line);font:800 clamp(.9rem,5.2vw,1.6rem) system-ui;color:#3f51b5;cursor:pointer}
  .hd-g>div.gv{color:var(--ink);background:color-mix(in srgb,var(--ink) 8%,var(--bg2))}
  .hd-g>div.cur{outline:4px solid var(--accent);outline-offset:-2px}
  .hd-g>div.nx{background:color-mix(in srgb,#43a047 22%,var(--bg2));border-color:#43a047}
  .hd-g>div.bad{color:#e53935}
  .hd-g>div.done{background:color-mix(in srgb,#43a047 18%,var(--bg2))}
  .hd-help{font-size:1rem;color:var(--muted);min-height:1.3em;text-align:center}
  .hd-help b{color:var(--ink);font-size:1.15rem}`);
  ui.option('lv', 'Size', [['easy', 'Small (5×5)'], ['medium', 'Medium (6×6)'], ['hard', 'Large (7×7)']], 'easy', { ladder: ['easy', 'medium', 'hard'] });
  const SIZE = { easy: 5, medium: 6, hard: 7 };
  const gridEl = el('div', { class: 'hd-g', dir: 'ltr' }), help = el('div', { class: 'hd-help' });
  const tools = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center' },
    el('button', { class: 'btn', text: '⌫ ' + lab('Erase'), onclick: () => erase() }),
    el('button', { class: 'btn', text: '💡 ' + lab('Hint'), onclick: () => hint() }));
  ui.root.append(el('div', { class: 'hd' }, gridEl, help, tools));
  let N, M, sol, given, val, cur, done, hints;
  const adj = (a, b) => a !== b && Math.abs(a % N - b % N) <= 1 && Math.abs(Math.floor(a / N) - Math.floor(b / N)) <= 1;
  const nbrs = i => { const out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const r = Math.floor(i / N) + dr, c = i % N + dc; if (r >= 0 && r < N && c >= 0 && c < N) out.push(r * N + c); } return out; };
  // a random path through every cell (Warnsdorff: go to the neighbour with the fewest free neighbours)
  function makePath() {
    for (;;) {
      const seen = new Set(), path = [Math.floor(Math.random() * M)]; seen.add(path[0]);
      while (path.length < M) {
        const opts = nbrs(path[path.length - 1]).filter(j => !seen.has(j)); if (!opts.length) break;
        const deg = j => nbrs(j).filter(x => !seen.has(x)).length; const best = Math.min(...opts.map(deg));
        const pick = shuffle(opts.filter(j => deg(j) === best))[0]; path.push(pick); seen.add(pick);
      }
      if (path.length === M) { const s = Array(M); path.forEach((c, k) => { s[c] = k + 1; }); return s; }
    }
  }
  // count solutions given the fixed numbers (stops at 2)
  function count(gv) {
    const pos = Array(M + 2).fill(-1), used = new Uint8Array(M); for (const i in gv) { pos[gv[i]] = +i; used[i] = 1; }
    const nextGiven = Array(M + 2).fill(0); let ng = 0; for (let k = M; k >= 1; k--) { nextGiven[k] = ng; if (pos[k] >= 0) ng = k; }
    const dist = (a, b) => Math.max(Math.abs(a % N - b % N), Math.abs(Math.floor(a / N) - Math.floor(b / N)));
    let n = 0, work = 0;
    const rec = (k, at) => { // number k sits at cell `at`; place k+1
      if (++work > 300000) return true; if (k === M) { n++; return n >= 2; }
      const ng2 = nextGiven[k];
      if (pos[k + 1] >= 0 && gv[pos[k + 1]] === k + 1) return adj(at, pos[k + 1]) ? rec(k + 1, pos[k + 1]) : false;
      for (const j of nbrs(at)) { if (used[j]) continue; if (ng2 && dist(j, pos[ng2]) > ng2 - k - 1) continue; used[j] = 1; pos[k + 1] = j; const stop = rec(k + 1, j); used[j] = 0; pos[k + 1] = -1; if (stop) return true; }
      return false;
    };
    rec(1, pos[1]); return work > 300000 ? -1 : n;
  }
  function newGame() {
    N = SIZE[ui.opt('lv')] || 5; M = N * N; gridEl.style.gridTemplateColumns = `repeat(${N},1fr)`;
    sol = makePath(); given = {}; sol.forEach((v, i) => { given[i] = v; });
    const keep = new Set([sol.indexOf(1), sol.indexOf(M)]);
    for (const i of shuffle([...Array(M).keys()])) { if (keep.has(i)) continue; const v = given[i]; delete given[i]; if (count(given) !== 1) given[i] = v; }
    val = Object.assign({}, given); cur = sol.indexOf(1); done = false; hints = 0; ui.live = false; follow(); draw();
    ui.status('Tap a number, then a square next to it for the next number.');
  }
  const posOf = v => { for (const i in val) if (val[i] === v) return +i; return -1; };
  // move the cursor along numbers that are already in place
  function follow() { let v = val[cur]; while (v < M && posOf(v + 1) >= 0 && adj(cur, posOf(v + 1))) { cur = posOf(v + 1); v++; } }
  const isBad = i => { const v = val[i]; if (!v) return false; const a = posOf(v - 1), b = posOf(v + 1); return (a >= 0 && !adj(a, i)) || (b >= 0 && !adj(b, i)); };
  function draw() {
    gridEl.innerHTML = ''; const nv = val[cur] + 1, nxt = nv <= M && posOf(nv) < 0;
    for (let i = 0; i < M; i++) {
      const d = el('div', { class: [given[i] ? 'gv' : '', i === cur ? 'cur' : '', nxt && !val[i] && adj(i, cur) ? 'nx' : '', isBad(i) ? 'bad' : '', done ? 'done' : ''].join(' '), text: val[i] ? String(val[i]) : '' });
      d.onclick = () => tap(i); gridEl.append(d);
    }
    const filled = Object.keys(val).length;
    help.innerHTML = done ? '' : nxt ? msg('Next number: {}').replace('{}', `<b>${nv}</b>`) : msg('Tap a number to continue from it.');
    ui.showScore([['Filled', filled + '/' + M], ['Hints', hints]]);
  }
  function tap(i) {
    if (done) return;
    if (val[i]) { cur = i; follow(); return draw(); }
    const nv = val[cur] + 1; if (nv > M || posOf(nv) >= 0 || !adj(i, cur)) { ui.toast('Pick a square that touches the highlighted number.'); return; }
    if (!ui.live) { ui.markLive(); ui.startClock(); }
    val[i] = nv; cur = i; follow(); draw(); check();
  }
  function erase() { if (done || given[cur]) return; const v = val[cur]; delete val[cur]; const p = posOf(v - 1); cur = p >= 0 ? p : posOf(1); draw(); }
  function hint() {
    if (done) return; if (!ui.live) { ui.markLive(); ui.startClock(); }
    for (const i in val) if (!given[i] && val[i] !== sol[i]) delete val[i]; // take back wrong numbers
    const miss = [...Array(M).keys()].filter(i => !val[i]).sort((a, b) => sol[a] - sol[b])[0]; if (miss == null) return;
    val[miss] = sol[miss]; hints++; cur = miss; follow(); draw(); check();
  }
  function check() {
    if (Object.keys(val).length < M) return; for (let i = 0; i < M; i++) if (isBad(i)) return;
    done = true; ui.stopClock(); draw();
    ui.record(true, { metric: Math.round(ui.elapsed()), label: 'Best time', lower: true, fmt: 'time' });
    ui.win('Solved! 🎉', `<p>${msg(`Time ${fmtTime(ui.elapsed())}, hints ${hints}.`)}</p>`);
  }
  window.__hd = { get sol() { return sol; }, get val() { return val; }, get given() { return given; }, get cur() { return cur; }, get done() { return done; }, get N() { return N; }, tap, hint, erase, count: () => count(given) };
  ui.onNew(newGame); newGame();
};
