/* Dots and Boxes — vs computer or two players */
Game.start = function (ui) {
  const { el, sleep, store } = SEL; ui.rules('');
  ui.css(`.db{width:min(100%,460px);margin:8px auto;display:block;touch-action:manipulation}.db .ed{stroke:rgba(120,120,140,.35);stroke-width:8;stroke-linecap:round;cursor:pointer}.db .ed:hover{stroke:rgba(120,120,140,.7)}
  .db .ed.p1{stroke:#d73a49;cursor:default}.db .ed.p2{stroke:#2f6feb;cursor:default}.db .ed.last{stroke-width:11}.db .dot{fill:var(--ink)}.db .bx1{fill:rgba(215,58,73,.35)}.db .bx2{fill:rgba(47,111,235,.35)}.db text{font-weight:800;font-size:22px;text-anchor:middle;dominant-baseline:central;fill:var(--ink)}`);
  ui.option('n', 'Boxes', [['3', '3 × 3'], ['4', '4 × 4'], ['5', '5 × 5']], '4');
  ui.option('mode', 'Opponent', [['1', 'Computer — easy'], ['2', 'Computer — smart'], ['2p', 'Two players']], '2', { ladder: ['1', '2'] });
  const NS = 'http://www.w3.org/2000/svg'; const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'db'); ui.root.append(svg);
  let n, h, v, box, turn, scores, over, busy, my = 0, last = null; const ai = () => ui.opt('mode') !== '2p';
  const G = 80, P = 30; // grid gap and padding
  function newGame() { my++; n = +ui.opt('n') || 4; h = Array.from({ length: n + 1 }, () => Array(n).fill(0)); v = Array.from({ length: n }, () => Array(n + 1).fill(0)); box = Array.from({ length: n }, () => Array(n).fill(0)); turn = 1; scores = [0, 0, 0]; over = false; busy = false; last = null; ui.live = false; render(); status(); }
  const sides = (r, c) => (h[r][c] ? 1 : 0) + (h[r + 1][c] ? 1 : 0) + (v[r][c] ? 1 : 0) + (v[r][c + 1] ? 1 : 0);
  function allEdges() { const o = []; for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) if (!h[r][c]) o.push(['h', r, c]); for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) if (!v[r][c]) o.push(['v', r, c]); return o; }
  function boxesOf(t, r, c) { return t === 'h' ? [[r - 1, c], [r, c]] : [[r, c - 1], [r, c]]; }
  function draw(t, r, c, p) { (t === 'h' ? h : v)[r][c] = p; last = [t, r, c]; let got = 0; boxesOf(t, r, c).forEach(([br, bc]) => { if (br >= 0 && br < n && bc >= 0 && bc < n && !box[br][bc] && sides(br, bc) === 4) { box[br][bc] = p; scores[p]++; got++; } }); return got; }
  const giveaway = (t, r, c) => boxesOf(t, r, c).some(([br, bc]) => br >= 0 && br < n && bc >= 0 && bc < n && !box[br][bc] && sides(br, bc) === 2);
  const completes = (t, r, c) => boxesOf(t, r, c).some(([br, bc]) => br >= 0 && br < n && bc >= 0 && bc < n && !box[br][bc] && sides(br, bc) === 3);
  function aiPick() { const es = allEdges(); const take = es.filter(e => completes(...e)); const smart = ui.opt('mode') === '2'; if (take.length && (smart || Math.random() < .7)) return take[Math.floor(Math.random() * take.length)]; const safe = es.filter(e => !giveaway(...e)); if (smart && safe.length) return safe[Math.floor(Math.random() * safe.length)]; if (!smart && Math.random() < .6) return es[Math.floor(Math.random() * es.length)]; if (safe.length) return safe[Math.floor(Math.random() * safe.length)];
    // forced to give boxes: give the smallest gift (an edge that adds the fewest boxes to a chain) — approximated by the fewest 2-sided neighbours
    let best = null, bs = 99; for (const e of es) { const s = boxesOf(...e).filter(([br, bc]) => br >= 0 && br < n && bc >= 0 && bc < n && sides(br, bc) === 2).length; if (s < bs) { bs = s; best = e; } } return best; }
  function render() {
    const W = P * 2 + G * n; svg.setAttribute('viewBox', `0 0 ${W} ${W}`); svg.innerHTML = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (box[r][c]) { const rc = document.createElementNS(NS, 'rect'); rc.setAttribute('class', 'bx' + box[r][c]); rc.setAttribute('x', P + c * G + 4); rc.setAttribute('y', P + r * G + 4); rc.setAttribute('width', G - 8); rc.setAttribute('height', G - 8); svg.append(rc); const tx = document.createElementNS(NS, 'text'); tx.setAttribute('x', P + c * G + G / 2); tx.setAttribute('y', P + r * G + G / 2); tx.textContent = box[r][c] === 1 ? (ai() ? 'You' : 'R') : (ai() ? 'PC' : 'B'); svg.append(tx); }
    const edge = (t, r, c) => { const ln = document.createElementNS(NS, 'line'); const x1 = P + c * G, y1 = P + r * G, val = (t === 'h' ? h : v)[r][c]; ln.setAttribute('x1', x1); ln.setAttribute('y1', y1); ln.setAttribute('x2', x1 + (t === 'h' ? G : 0)); ln.setAttribute('y2', y1 + (t === 'v' ? G : 0)); ln.setAttribute('class', 'ed' + (val ? ' p' + val : '') + (last && last[0] === t && last[1] === r && last[2] === c ? ' last' : '')); ln.dataset.k = t + r + '-' + c; ln.addEventListener('click', () => tap(t, r, c)); svg.append(ln); };
    for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) edge('h', r, c); for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) edge('v', r, c);
    for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) { const d = document.createElementNS(NS, 'circle'); d.setAttribute('class', 'dot'); d.setAttribute('cx', P + c * G); d.setAttribute('cy', P + r * G); d.setAttribute('r', 7); svg.append(d); }
    ui.showScore([[ai() ? '🔴 You' : '🔴 Red', scores[1]], [ai() ? '🔵 Computer' : '🔵 Blue', scores[2]]]);
  }
  function status() { if (over) return; ui.status(ai() ? (turn === 1 ? 'Your turn — tap a line between two dots.' : 'Computer is thinking…') : (turn === 1 ? 'Red to move' : 'Blue to move')); }
  async function move(t, r, c) {
    const p = turn, m = my; ui.markLive(); const got = draw(t, r, c, p); render();
    if (scores[1] + scores[2] === n * n) return end();
    if (!got) turn = 3 - turn; else if (ai() && p === 1) ui.toast('Box! Go again'); status();
    if (ai() && turn === 2) { busy = true; await sleep(got && p === 2 ? 350 : 500); if (m !== my) return; busy = false; const e = aiPick(); move(...e); }
  }
  function tap(t, r, c) { if (over || busy || (t === 'h' ? h : v)[r][c] || (ai() && turn === 2)) return; move(t, r, c); }
  function end() {
    over = true; const a = scores[1], b = scores[2]; const t = a === b ? `A tie, ${a}–${b}` : ai() ? (a > b ? `You win ${a}–${b}! 🎉` : `The computer wins ${b}–${a}`) : (a > b ? `Red wins ${a}–${b}` : `Blue wins ${b}–${a}`); ui.status(t);
    if (ai()) ui.record(a > b, { metric: a, label: 'Most boxes' }); else ui.live = false; setTimeout(() => { if (a > b || (!ai() && a !== b)) ui.win(t); else ui.lose(a === b ? 'A tie' : 'Game over', '<p>' + t + '</p>'); }, 400);
  }
  window.__db = { get h() { return h; }, get v() { return v; }, get scores() { return scores; }, get turn() { return turn; }, allEdges, tap, aiPick, get n() { return n; } };
  ui.onNew(newGame); newGame();
};
