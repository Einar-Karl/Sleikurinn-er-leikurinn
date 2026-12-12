/* Hex */
Game.start = function (ui) {
  const { el, sleep, store } = SEL; ui.rules('');
  ui.option('size', 'Board size', [['7', '7 × 7'], ['9', '9 × 9'], ['11', '11 × 11']], '9');
  ui.option('lv', 'Difficulty', [['1', 'Easy'], ['2', 'Medium'], ['3', 'Hard']], '2', { ladder: ['1', '2', '3'] });
  const wrap = el('div', { class: 'board-wrap' }); const cv = el('canvas'); wrap.append(cv); ui.root.append(wrap); cv.style.cssText = 'width:min(100%,560px);touch-action:manipulation;border-radius:12px;box-shadow:var(--shadow);background:#f3ead2'; const ctx = cv.getContext('2d');
  let N, b, turn, over, busy, my = 0, S0 = 28, last = -1, win = null;
  const NB = (r, c) => [[r, c - 1], [r, c + 1], [r - 1, c], [r - 1, c + 1], [r + 1, c], [r + 1, c - 1]].filter(([a, d]) => a >= 0 && d >= 0 && a < N && d < N);
  const ctr = (r, c) => ({ x: S0 * 1.6 + S0 * Math.sqrt(3) * (c + r / 2), y: S0 * 1.6 + S0 * 1.5 * r });
  // shortest remaining stones needed for p (1: top-bottom, 2: left-right)
  function dist(bb, p) {
    const D = Array(N * N).fill(1e9), q = []; const cost = (i) => bb[i] === p ? 0 : bb[i] === 0 ? 1 : 1e9;
    for (let k = 0; k < N; k++) { const i = p === 1 ? k : k * N; const c = cost(i); if (c < 1e9) { D[i] = c; q.push(i); } }
    while (q.length) { q.sort((a, c) => D[c] - D[a]); const i = q.pop(), r = (i / N) | 0, c = i % N; for (const [a, d] of NB(r, c)) { const j = a * N + d, cc = cost(j); if (cc >= 1e9) continue; if (D[i] + cc < D[j]) { D[j] = D[i] + cc; q.push(j); } } }
    let m = 1e9; for (let k = 0; k < N; k++) m = Math.min(m, D[p === 1 ? (N - 1) * N + k : k * N + N - 1]); return m;
  }
  function winner(bb, p) { const seen = new Set(), q = []; for (let k = 0; k < N; k++) { const i = p === 1 ? k : k * N; if (bb[i] === p) { seen.add(i); q.push(i); } } const par = {}; while (q.length) { const i = q.pop(), r = (i / N) | 0, c = i % N; if (p === 1 ? r === N - 1 : c === N - 1) { const path = [i]; let x = i; while (par[x] != null) { x = par[x]; path.push(x); } return path; } for (const [a, d] of NB(r, c)) { const j = a * N + d; if (bb[j] === p && !seen.has(j)) { seen.add(j); par[j] = i; q.push(j); } } } return null; }
  function score(bb) { return dist(bb, 1) - dist(bb, 2); } // higher is better for AI (player 2)
  function aiPick() {
    const lv = +ui.opt('lv') || 2, empt = []; b.forEach((v, i) => { if (!v) empt.push(i); });
    const sc = empt.map(i => { b[i] = 2; const s = score(b) + Math.random() * (lv === 1 ? 2.5 : .3); b[i] = 0; return [s, i]; }).sort((x, y) => y[0] - x[0]);
    if (lv < 3) return sc[0][1];
    let best = -1e9, pick = sc[0][1]; for (const [, i] of sc.slice(0, 8)) { b[i] = 2; let worst = 1e9; const rep = []; b.forEach((v, j) => { if (!v) rep.push(j); }); const cand = rep.map(j => { b[j] = 1; const s = score(b); b[j] = 0; return [s, j]; }).sort((x, y) => x[0] - y[0]).slice(0, 5); for (const [, j] of cand) { b[j] = 1; worst = Math.min(worst, score(b)); b[j] = 0; } b[i] = 0; if (worst > best) { best = worst; pick = i; } } return pick;
  }
  function newGame() { my++; N = +ui.opt('size') || 9; S0 = N > 9 ? 22 : N > 7 ? 26 : 30; b = Array(N * N).fill(0); turn = 1; over = false; busy = false; last = -1; win = null; ui.live = false; cv.width = Math.ceil(S0 * Math.sqrt(3) * (N * 1.5) + S0 * 3.2); cv.height = Math.ceil(S0 * 1.5 * N + S0 * 2.6); draw(); show(); ui.status('You are red: connect the top edge to the bottom edge. Tap an empty cell.'); }
  const show = () => ui.showScore([['🔴 You', b.filter(v => v === 1).length], ['🔵 Computer', b.filter(v => v === 2).length], ['Gap', dist(b, 1)]]);
  function hexPath(x, y, s) { ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx[k ? 'lineTo' : 'moveTo'](x + s * Math.cos(a), y + s * Math.sin(a)); } ctx.closePath(); }
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#f3ead2'; ctx.fillRect(0, 0, cv.width, cv.height);
    const a = ctr(0, 0), z = ctr(N - 1, N - 1);
    ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(a.x - S0, a.y - S0 * .95); ctx.lineTo(ctr(0, N - 1).x + S0, a.y - S0 * .95); ctx.moveTo(ctr(N - 1, 0).x - S0, z.y + S0 * .95); ctx.lineTo(z.x + S0, z.y + S0 * .95); ctx.stroke();
    ctx.strokeStyle = '#1e66f5'; ctx.beginPath(); ctx.moveTo(a.x - S0 * .9, a.y - S0 * .5); ctx.lineTo(ctr(N - 1, 0).x - S0 * .9, ctr(N - 1, 0).y + S0 * .5); ctx.moveTo(ctr(0, N - 1).x + S0 * .9, a.y - S0 * .5); ctx.lineTo(z.x + S0 * .9, z.y + S0 * .5); ctx.stroke();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const p = ctr(r, c), v = b[r * N + c]; hexPath(p.x, p.y, S0 * .97); ctx.fillStyle = v === 1 ? '#e53935' : v === 2 ? '#1e66f5' : '#fff8e1'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#8d6e63'; ctx.stroke(); if (r * N + c === last) { ctx.beginPath(); ctx.arc(p.x, p.y, S0 * .2, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); } }
    if (win) { ctx.lineWidth = 5; ctx.strokeStyle = '#ffd54a'; ctx.beginPath(); win.forEach((i, k) => { const p = ctr((i / N) | 0, i % N); ctx[k ? 'lineTo' : 'moveTo'](p.x, p.y); }); ctx.stroke(); }
  }
  function cellAt(e) { const r0 = cv.getBoundingClientRect(), x = (e.clientX - r0.left) * (cv.width / r0.width), y = (e.clientY - r0.top) * (cv.height / r0.height); let bi = -1, bd = 1e9; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const p = ctr(r, c), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; bi = r * N + c; } } return bd < S0 ? bi : -1; }
  async function human(i) {
    if (over || busy || turn !== 1 || i < 0 || b[i]) return; const mine = my; ui.markLive(); b[i] = 1; last = i; draw(); show(); if (check(1)) return;
    busy = true; turn = 2; ui.status('Computer is thinking…'); await sleep(250); if (mine !== my) return; const j = aiPick(); b[j] = 2; last = j; busy = false; turn = 1; draw(); show(); if (check(2)) return; ui.status('Your move.');
  }
  function check(p) { const w = winner(b, p); if (!w) return false; over = true; win = w; draw(); ui.status(p === 1 ? 'You connected the edges — you win!' : 'The computer connected its edges.'); ui.record(p === 1, { metric: b.filter(v => v === 1).length, label: 'Fewest stones', lower: true }); setTimeout(() => { if (p === 1) { ui.confetti(); ui.win('You win! 🎉', '<p>Your chain joins top and bottom.</p>'); } else ui.lose('Game over', '<p>The computer joined left and right.</p>'); }, 600); return true; }
  cv.addEventListener('pointerdown', e => human(cellAt(e)));
  window.__hx = { get b() { return b; }, get N() { return N; }, play: (r, c) => human(r * N + c), dist, winner, get over() { return over; } };
  ui.onNew(newGame); newGame();
};
