/* Tigers & Goats (Bagh-Chal) — 4 tigers hunt 20 goats on a 5×5 board; goats win by trapping every tiger */
Game.start = function (ui) {
  const { el, msg, lab, sleep } = SEL; ui.rules('');
  ui.css(`.bc{display:flex;flex-direction:column;align-items:center;gap:8px;user-select:none;-webkit-user-select:none}
  .bc svg{width:min(94vw,460px);height:auto;background:#d7b98a;border-radius:14px;box-shadow:0 3px 10px rgba(0,0,0,.25);touch-action:manipulation}
  .bc .pt{cursor:pointer}
  .bc-info{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;font-weight:700}
  .bc-info span{background:var(--bg2);border:1px solid var(--line);border-radius:999px;padding:3px 12px}`);
  ui.option('side', 'You play', [['goats', '🐐 Goats'], ['tigers', '🐯 Tigers']], 'goats');
  ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 500 500');
  const info = el('div', { class: 'bc-info' }); ui.root.append(el('div', { class: 'bc' }, info, svg));
  // board: 25 points; lines along rows/columns, diagonals through points where r+c is even
  const P = i => [50 + (i % 5) * 100, 50 + Math.floor(i / 5) * 100];
  const ADJ = [], JUMP = [];
  for (let i = 0; i < 25; i++) {
    const r = Math.floor(i / 5), c = i % 5, a = [], j = [];
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]].concat((r + c) % 2 === 0 ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : []);
    for (const [dr, dc] of dirs) { const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc; if (r1 < 0 || r1 > 4 || c1 < 0 || c1 > 4) continue; a.push(r1 * 5 + c1); if (r2 >= 0 && r2 <= 4 && c2 >= 0 && c2 <= 4) j.push([r1 * 5 + c1, r2 * 5 + c2]); }
    ADJ.push(a); JUMP.push(j);
  }
  const T = 1, G = 2;
  let gen = 0, b, toPlace, caught, turn, me, sel, busy, over, plies, last, seen;
  // moves for the side to move: goats place while any are left, then slide; tigers slide or jump
  function moves(s) {
    const out = [];
    if (s.turn === G) {
      if (s.left > 0) { for (let i = 0; i < 25; i++) if (!s.b[i]) out.push({ t: i }); return out; }
      for (let i = 0; i < 25; i++) if (s.b[i] === G) for (const j of ADJ[i]) if (!s.b[j]) out.push({ f: i, t: j });
      return out;
    }
    for (let i = 0; i < 25; i++) if (s.b[i] === T) { for (const j of ADJ[i]) if (!s.b[j]) out.push({ f: i, t: j }); for (const [m, j] of JUMP[i]) if (s.b[m] === G && !s.b[j]) out.push({ f: i, t: j, x: m }); }
    return out;
  }
  function play(s, m) { const n = { b: s.b.slice(), left: s.left, caught: s.caught, turn: s.turn === G ? T : G }; if (m.f == null) { n.b[m.t] = G; n.left--; } else { n.b[m.t] = n.b[m.f]; n.b[m.f] = 0; if (m.x != null) { n.b[m.x] = 0; n.caught++; } } return n; }
  const winner = s => s.caught >= 5 ? T : !moves(s).length ? (s.turn === T ? G : T) : 0;
  // score from the tigers' side
  function evalS(s) {
    const w = winner(s); if (w === T) return 10000; if (w === G) return -10000;
    let mob = 0, caps = 0, trapped = 0;
    for (let i = 0; i < 25; i++) if (s.b[i] === T) { let m = 0; for (const j of ADJ[i]) if (!s.b[j]) m++; for (const [x, j] of JUMP[i]) if (s.b[x] === G && !s.b[j]) { caps++; m++; } mob += m; if (!m) trapped++; }
    let edge = 0; for (let i = 0; i < 25; i++) if (s.b[i] === G) { const r = Math.floor(i / 5), c = i % 5; if (r === 0 || r === 4 || c === 0 || c === 4) edge++; }
    return s.caught * 400 + caps * 90 + mob * 6 - trapped * 60 - edge * 4;
  }
  function search(s, d, a, bb) {
    const w = winner(s); if (w || !d) return evalS(s) + (w ? (w === T ? d : -d) : 0);
    const ms = moves(s); if (s.turn === T) { let v = -1e9; for (const m of ms) { v = Math.max(v, search(play(s, m), d - 1, a, bb)); a = Math.max(a, v); if (a >= bb) break; } return v; }
    let v = 1e9; for (const m of ms) { v = Math.min(v, search(play(s, m), d - 1, a, bb)); bb = Math.min(bb, v); if (a >= bb) break; } return v;
  }
  function aiMove(s) {
    const lv = ui.opt('lv'), depth = lv === 'easy' ? 1 : lv === 'medium' ? 2 : 4, ms = moves(s);
    if (lv === 'easy' && Math.random() < .35) return ms[Math.floor(Math.random() * ms.length)];
    let best = [], bv = s.turn === T ? -1e9 : 1e9;
    for (const m of ms) {
      const n = play(s, m); let v = search(n, depth - 1, -1e9, 1e9);
      if (s.turn === T && seen[key(n)]) v -= 50; if (s.turn === G && seen[key(n)]) v += 50; // avoid going round in circles
      if ((s.turn === T && v > bv) || (s.turn === G && v < bv)) { bv = v; best = [m]; } else if (v === bv) best.push(m);
    }
    return best[Math.floor(Math.random() * best.length)];
  }
  const key = s => s.b.join('') + s.turn;
  const state = () => ({ b, left: toPlace, caught, turn });
  function newGame() {
    gen++; b = Array(25).fill(0); [0, 4, 20, 24].forEach(i => { b[i] = T; }); toPlace = 20; caught = 0; turn = G; plies = 0; last = null; seen = {};
    me = ui.opt('side') === 'tigers' ? T : G; sel = null; busy = false; over = false; ui.live = false; draw();
    if (me === G) ui.status('Tap an empty point to place a goat. Block every tiger to win.'); else { ui.status('The goats move first.'); cpu(); }
  }
  function draw() {
    svg.innerHTML = '';
    const line = (a, c) => { const [x1, y1] = P(a), [x2, y2] = P(c); const l = document.createElementNS(NS, 'line'); Object.entries({ x1, y1, x2, y2, stroke: '#5d4037', 'stroke-width': 4, 'stroke-linecap': 'round' }).forEach(([k, v]) => l.setAttribute(k, v)); svg.append(l); };
    for (let i = 0; i < 25; i++) for (const j of ADJ[i]) if (j > i) line(i, j);
    const ms = !over && !busy && turn === me ? moves(state()) : [];
    const targets = new Set(ms.filter(m => (m.f == null && turn === G) || m.f === sel).map(m => m.t));
    for (let i = 0; i < 25; i++) {
      const [x, y] = P(i), g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'pt');
      const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y);
      const lastHit = last && (last.t === i || last.f === i);
      if (b[i]) { c.setAttribute('r', 38); c.setAttribute('fill', b[i] === T ? '#ffb74d' : '#f5f5f5'); c.setAttribute('stroke', i === sel ? '#1565c0' : lastHit ? '#e53935' : '#4e342e'); c.setAttribute('stroke-width', i === sel ? 7 : lastHit ? 5 : 3); }
      else { c.setAttribute('r', targets.has(i) ? 22 : 12); c.setAttribute('fill', targets.has(i) ? '#66bb6a' : lastHit ? '#ef9a9a' : '#6d4c41'); if (targets.has(i)) c.setAttribute('opacity', .85); }
      g.append(c);
      if (b[i]) { const t = document.createElementNS(NS, 'text'); t.setAttribute('x', x); t.setAttribute('y', y + 16); t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', 44); t.textContent = b[i] === T ? '🐯' : '🐐'; g.append(t); }
      const hit = document.createElementNS(NS, 'circle'); hit.setAttribute('cx', x); hit.setAttribute('cy', y); hit.setAttribute('r', 48); hit.setAttribute('fill', 'transparent'); g.append(hit);
      g.addEventListener('click', () => tap(i)); svg.append(g);
    }
    info.innerHTML = ''; info.append(el('span', { text: '🐐 ' + msg('Goats to place: {}').replace('{}', toPlace) }), el('span', { text: '🐯 ' + msg('Goats caught: {} of 5').replace('{}', caught) }));
  }
  function tap(i) {
    if (over || busy || turn !== me) return; const ms = moves(state());
    if (me === G && toPlace > 0) { const m = ms.find(x => x.t === i); if (m) return doMove(m); return; }
    if (b[i] === me) { sel = ms.some(m => m.f === i) ? i : null; if (sel == null) ui.toast('That piece cannot move.'); return draw(); }
    if (sel != null) { const m = ms.find(x => x.f === sel && x.t === i); if (m) return doMove(m); }
  }
  async function doMove(m) {
    if (!ui.live) ui.markLive(); const s = play(state(), m); b = s.b; toPlace = s.left; caught = s.caught; turn = s.turn; sel = null; last = m; plies++; seen[key(s)] = (seen[key(s)] || 0) + 1; draw();
    if (m.x != null) ui.toast(turn === G ? 'A tiger caught a goat!' : 'You caught a goat!');
    if (end()) return;
    if (turn !== me) cpu(); else ui.status(me === G ? (toPlace > 0 ? 'Your turn — place a goat.' : 'Your turn — move a goat along a line.') : 'Your turn — move a tiger, or jump over a goat to catch it.');
  }
  async function cpu() {
    const g = gen; busy = true; draw(); ui.status(me === G ? 'The tigers are thinking…' : 'The goats are thinking…');
    await sleep(window.__fast ? 0 : 500); if (g !== gen) return;
    const m = aiMove(state()); busy = false; if (m) doMove(m);
  }
  function end() {
    const w = winner(state()); const draw3 = !w && (plies >= 300 || Object.values(seen).some(v => v >= 4));
    if (!w && !draw3) return false; over = true; busy = false; draw();
    if (draw3) { ui.record(false); ui.status('A draw'); ui.lose('A draw', `<p>${msg('The same position keeps coming back.')}</p>`); return true; }
    const won = w === me; ui.record(won, { metric: plies, label: 'Fewest moves', lower: true, onlyWin: true });
    const why = w === G ? msg('Every tiger is trapped.') : msg('The tigers caught 5 goats.');
    if (won) { ui.confetti && ui.confetti(); ui.status('You win!'); ui.win('You win! 🎉', `<p>${why}</p>`); } else { ui.status('The computer wins'); ui.lose('The computer wins', `<p>${why}</p>`); }
    return true;
  }
  window.__bc = { get b() { return b; }, get turn() { return turn; }, get me() { return me; }, get over() { return over; }, get busy() { return busy; }, get caught() { return caught; }, get left() { return toPlace; }, moves: () => moves(state()), tap, aiMove: () => aiMove(state()), doMove };
  ui.onNew(newGame); newGame();
};
