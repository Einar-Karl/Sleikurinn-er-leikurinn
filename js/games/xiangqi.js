/* Xiangqi (Chinese chess) — full movement rules incl. palace, river, blocked horse/elephant, cannon screens and facing generals */
Game.start = function (ui) {
  const { el, msg, lab, sleep } = SEL; ui.rules('');
  ui.css(`.xq{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .xq svg{width:min(100%,520px);height:auto;touch-action:manipulation;border-radius:10px;box-shadow:var(--shadow)}.xq svg.flip{transform:rotate(180deg)}`);
  const lvSel = ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard'], ['online', SEL.tr('online')]], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const isOn = () => ui.opt('lv') === 'online';
  const OL = SEL.online(ui, 'xiangqi', { optKey: 'lv', sel: lvSel, onStart: () => newGame(true), onNew: () => newGame(true),
    onMsg: d => { if (!d || over || !OL.active || turnS === me) return; if (d.k === 'move' && legal(B, turnS).some(m => m[0] === d.f && m[1] === d.t)) applyMove([d.f, d.t]); else if (d.k === 'resign') { over = true; ui.record(true); ui.status('Your opponent resigned — you win!'); ui.win('You win! 🎉', '<p>' + msg('Your opponent resigned.') + '</p>'); } },
    onGone: () => { busy = true; ui.status(SEL.tr('opponentLeft')); } });
  let me = 'r', turnS = 'r';
  // board: 10 rows × 9 cols, index r*9+c; row 0 = top (black), row 9 = bottom (red = you). Pieces: 'rK' etc.
  const GLYPH = { rK: '帥', rA: '仕', rE: '相', rH: '傌', rR: '俥', rC: '炮', rP: '兵', bK: '將', bA: '士', bE: '象', bH: '馬', bR: '車', bC: '砲', bP: '卒' };
  const VAL = { K: 10000, R: 900, C: 450, H: 400, E: 200, A: 200, P: 100 };
  function start() {
    const b = Array(90).fill(null), back = ['R', 'H', 'E', 'A', 'K', 'A', 'E', 'H', 'R'];
    back.forEach((p, c) => { b[c] = 'b' + p; b[81 + c] = 'r' + p; });
    b[2 * 9 + 1] = b[2 * 9 + 7] = 'bC'; b[7 * 9 + 1] = b[7 * 9 + 7] = 'rC';
    for (let c = 0; c <= 8; c += 2) { b[3 * 9 + c] = 'bP'; b[6 * 9 + c] = 'rP'; }
    return b;
  }
  const inPalace = (side, r, c) => c >= 3 && c <= 5 && (side === 'r' ? r >= 7 : r <= 2);
  const ownSide = (side, r) => side === 'r' ? r >= 5 : r <= 4;
  // pseudo-legal moves (ignores leaving your own general in check)
  function pseudo(b, side) {
    const out = [], opp = side === 'r' ? 'b' : 'r';
    const add = (f, r, c) => { if (r < 0 || r > 9 || c < 0 || c > 8) return; const t = r * 9 + c, q = b[t]; if (q && q[0] === side) return; out.push([f, t]); };
    for (let f = 0; f < 90; f++) {
      const p = b[f]; if (!p || p[0] !== side) continue; const r = Math.floor(f / 9), c = f % 9, k = p[1];
      if (k === 'K') { for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inPalace(side, r + dr, c + dc)) add(f, r + dr, c + dc); }
      else if (k === 'A') { for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (inPalace(side, r + dr, c + dc)) add(f, r + dr, c + dc); }
      else if (k === 'E') { for (const [dr, dc] of [[2, 2], [2, -2], [-2, 2], [-2, -2]]) { const nr = r + dr, nc = c + dc; if (nr < 0 || nr > 9 || nc < 0 || nc > 8 || !ownSide(side, nr)) continue; if (b[(r + dr / 2) * 9 + c + dc / 2]) continue; add(f, nr, nc); } }
      else if (k === 'H') { for (const [dr, dc, lr, lc] of [[2, 1, 1, 0], [2, -1, 1, 0], [-2, 1, -1, 0], [-2, -1, -1, 0], [1, 2, 0, 1], [-1, 2, 0, 1], [1, -2, 0, -1], [-1, -2, 0, -1]]) { const nr = r + dr, nc = c + dc; if (nr < 0 || nr > 9 || nc < 0 || nc > 8) continue; if (b[(r + lr) * 9 + c + lc]) continue; add(f, nr, nc); } }
      else if (k === 'R' || k === 'C') {
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          let nr = r + dr, nc = c + dc, jumped = false;
          while (nr >= 0 && nr <= 9 && nc >= 0 && nc <= 8) {
            const q = b[nr * 9 + nc];
            if (k === 'R') { if (!q) out.push([f, nr * 9 + nc]); else { if (q[0] === opp) out.push([f, nr * 9 + nc]); break; } }
            else { if (!jumped) { if (!q) out.push([f, nr * 9 + nc]); else jumped = true; } else if (q) { if (q[0] === opp) out.push([f, nr * 9 + nc]); break; } }
            nr += dr; nc += dc;
          }
        }
      } else if (k === 'P') {
        const fw = side === 'r' ? -1 : 1; add(f, r + fw, c);
        if (!ownSide(side, r)) { add(f, r, c - 1); add(f, r, c + 1); }
      }
    }
    return out;
  }
  const findK = (b, side) => b.indexOf(side + 'K');
  function attacked(b, sq, by) { return pseudo(b, by).some(m => m[1] === sq); }
  function generalsFace(b) { const rk = findK(b, 'r'), bk = findK(b, 'b'); if (rk % 9 !== bk % 9) return false; for (let s = bk + 9; s < rk; s += 9) if (b[s]) return false; return true; }
  const inCheck = (b, side) => attacked(b, findK(b, side), side === 'r' ? 'b' : 'r') || generalsFace(b);
  const doMove = (b, [f, t]) => { const n = b.slice(); n[t] = n[f]; n[f] = null; return n; };
  const legal = (b, side) => pseudo(b, side).filter(m => { const n = doMove(b, m); return !inCheck(n, side); });
  // evaluation: material + advanced soldiers + mobility-ish bonuses, from red's view
  function evalB(b) {
    let v = 0;
    for (let i = 0; i < 90; i++) { const p = b[i]; if (!p) continue; const r = Math.floor(i / 9), c = i % 9, s = p[0] === 'r' ? 1 : -1, k = p[1];
      let x = VAL[k]; if (k === 'P') { const adv = p[0] === 'r' ? 9 - r : r; x += adv >= 5 ? 60 + (4 - Math.abs(c - 4)) * 8 : adv * 4; }
      if (k === 'H' || k === 'C') { const adv = p[0] === 'r' ? 9 - r : r; x += Math.min(adv, 6) * 4 - Math.abs(c - 4) * 3; }
      if (k === 'R') x += (p[0] === 'r' ? 9 - r : r) * 3;
      v += s * x; }
    return v;
  }
  function search(b, side, depth, alpha, beta, ply) {
    if (depth <= 0) return evalB(b);
    const moves = legal(b, side);
    if (!moves.length) return side === 'r' ? -100000 + ply : 100000 - ply; // no move = loss in xiangqi
    moves.sort((x, y) => (b[y[1]] ? VAL[b[y[1]][1]] : 0) - (b[x[1]] ? VAL[b[x[1]][1]] : 0));
    const opp = side === 'r' ? 'b' : 'r';
    if (side === 'r') { let best = -1e9; for (const m of moves) { best = Math.max(best, search(doMove(b, m), opp, depth - 1, alpha, beta, ply + 1)); alpha = Math.max(alpha, best); if (alpha >= beta) break; } return best; }
    let best = 1e9; for (const m of moves) { best = Math.min(best, search(doMove(b, m), opp, depth - 1, alpha, beta, ply + 1)); beta = Math.min(beta, best); if (alpha >= beta) break; } return best;
  }
  function aiMove(b, lv) {
    const moves = legal(b, 'b'); if (!moves.length) return null;
    const depth = { easy: 1, medium: 2, hard: 3 }[lv] || 2; let best = [], bv = 1e9;
    moves.sort((x, y) => (b[y[1]] ? VAL[b[y[1]][1]] : 0) - (b[x[1]] ? VAL[b[x[1]][1]] : 0));
    for (const m of moves) { const v = search(doMove(b, m), 'r', depth - 1, -1e9, 1e9, 1) + (lv === 'easy' ? Math.random() * 160 : Math.random() * 6); if (v < bv - 1e-9) { bv = v; best = [m]; } else if (Math.abs(v - bv) < 1e-9) best.push(m); }
    return best[Math.floor(Math.random() * best.length)];
  }

  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 111'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Xiangqi board');
  ui.root.append(el('div', { class: 'xq', 'data-nopop': '' }, svg));
  const X = c => 10 + c * 10, Y = r => 10 + r * 10;
  const s_ = (tag, at, txt) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; return e; };
  let B, sel, over, busy, hist, last, quiet, gen = 0;
  const flipT = (cx, cy) => (me === 'b' ? { transform: `rotate(180 ${cx} ${cy})` } : {});
  function draw() {
    svg.innerHTML = ''; svg.append(s_('rect', { x: 0, y: 0, width: 100, height: 111, rx: 3, fill: '#f0d9a7' }));
    const L = (x1, y1, x2, y2) => svg.append(s_('line', { x1, y1, x2, y2, stroke: '#5d4037', 'stroke-width': .35 }));
    for (let r = 0; r <= 9; r++) L(X(0), Y(r), X(8), Y(r));
    for (let c = 0; c <= 8; c++) { if (c === 0 || c === 8) L(X(c), Y(0), X(c), Y(9)); else { L(X(c), Y(0), X(c), Y(4)); L(X(c), Y(5), X(c), Y(9)); } }
    L(X(3), Y(0), X(5), Y(2)); L(X(5), Y(0), X(3), Y(2)); L(X(3), Y(7), X(5), Y(9)); L(X(5), Y(7), X(3), Y(9));
    svg.append(s_('text', Object.assign({ x: 28, y: 56.6, 'font-size': 5, fill: '#5d4037', 'text-anchor': 'middle' }, flipT(28, 55)), '楚 河'), s_('text', Object.assign({ x: 72, y: 56.6, 'font-size': 5, fill: '#5d4037', 'text-anchor': 'middle' }, flipT(72, 55)), '漢 界'));
    const targets = sel != null ? legal(B, me).filter(m => m[0] === sel).map(m => m[1]) : [];
    if (last) last.forEach(i => svg.append(s_('rect', { x: X(i % 9) - 4.6, y: Y(Math.floor(i / 9)) - 4.6, width: 9.2, height: 9.2, fill: 'rgba(255,193,7,.35)', rx: 1.5 })));
    const kr = inCheck(B, me) ? findK(B, me) : -1;
    for (let i = 0; i < 90; i++) {
      const p = B[i], cx = X(i % 9), cy = Y(Math.floor(i / 9));
      if (p) {
        const g = s_('g', { class: 'pc' });
        g.append(s_('circle', { cx, cy, r: 4.4, fill: '#fdf3dc', stroke: i === kr ? '#d50000' : sel === i ? '#2e7d32' : p[0] === 'r' ? '#c62828' : '#212121', 'stroke-width': sel === i || i === kr ? 1 : .5 }));
        g.append(s_('circle', { cx, cy, r: 3.6, fill: 'none', stroke: p[0] === 'r' ? '#c62828' : '#212121', 'stroke-width': .25 }));
        g.append(s_('text', Object.assign({ x: cx, y: cy + 1.8, 'font-size': 5, 'font-weight': 700, 'text-anchor': 'middle', fill: p[0] === 'r' ? '#c62828' : '#212121', 'font-family': 'serif' }, flipT(cx, cy)), GLYPH[p]));
        svg.append(g);
      }
      if (targets.includes(i)) svg.append(s_('circle', { cx, cy, r: p ? 4.8 : 1.6, fill: p ? 'none' : '#2e7d32', stroke: p ? '#2e7d32' : 'none', 'stroke-width': .9, opacity: .9 }));
      const hit = s_('rect', { x: cx - 5, y: cy - 5, width: 10, height: 10, fill: 'transparent' }); hit.style.cursor = 'pointer'; hit.addEventListener('click', () => tap(i)); svg.append(hit);
    }
    const cap = s => 16 - B.filter(p => p && p[0] === s).length, opp = me === 'r' ? 'b' : 'r';
    ui.showScore([['Captured', cap(opp)], ['Lost', cap(me)]]);
  }
  function newGame(fromNet) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    gen++; B = start(); sel = null; over = false; busy = false; hist = []; last = null; quiet = 0; ui.live = false; turnS = 'r';
    me = isOn() && OL.active && OL.role === 2 ? 'b' : 'r'; svg.classList.toggle('flip', me === 'b');
    ui.setUndo(isOn() ? null : undo); ui.undoEnabled(false); draw();
    if (isOn()) { busy = !OL.active; ui.status(!OL.active ? '' : me === 'r' ? 'You play red and move first. Tap a piece, then a green dot.' : SEL.tr('oppTurn')); return; }
    ui.status('You play red and move first. Tap a piece, then a green dot.');
  }
  function tap(i) {
    if (over || busy || turnS !== me) return;
    if (sel != null && legal(B, me).some(m => m[0] === sel && m[1] === i)) return play([sel, i]);
    sel = B[i] && B[i][0] === me && legal(B, me).some(m => m[0] === i) ? i : null; draw();
  }
  // online: a move from either screen
  function applyMove(m) {
    ui.markLive(); quiet = B[m[1]] ? 0 : quiet + 1; B = doMove(B, m); last = m; sel = null; turnS = turnS === 'r' ? 'b' : 'r'; draw();
    if (end(turnS)) return; ui.status(turnS === me ? (inCheck(B, me) ? 'Check! Protect your general.' : 'Your move.') : SEL.tr('oppTurn')); if (turnS === me) OL.myTurn();
  }
  async function play(m) {
    if (isOn()) { if (!OL.active) return; OL.send({ k: 'move', f: m[0], t: m[1] }); applyMove(m); return; }
    hist.push({ B: B.slice(), last, quiet }); ui.undoEnabled(true); ui.markLive();
    quiet = B[m[1]] ? 0 : quiet + 1; B = doMove(B, m); last = m; sel = null; draw();
    if (end('b')) return;
    const g = gen; busy = true; ui.status('The computer is thinking…'); await sleep(window.__fast ? 0 : 250); if (g !== gen) return;
    const r = aiMove(B, ui.opt('lv') || 'medium'); if (g !== gen) return;
    quiet = B[r[1]] ? 0 : quiet + 1; B = doMove(B, r); last = r; busy = false; draw();
    if (end('r')) return;
    ui.status(inCheck(B, 'r') ? 'Check! Protect your general.' : 'Your move.');
  }
  // side = who is to move now
  function end(side) {
    if (!legal(B, side).length) {
      over = true; busy = false; draw(); const won = side !== me;
      ui.record(won); if (won) { ui.status('Checkmate — you win!'); ui.win('Checkmate — you win!', ''); } else if (isOn()) { ui.status('Checkmate — your opponent wins.'); ui.lose('Checkmate', '<p>' + msg('Your opponent wins this one.') + '</p>'); } else { ui.status('Checkmate — the computer wins'); ui.lose('Checkmate', '<p>' + msg('The computer wins') + '</p>'); }
      return true;
    }
    if (quiet >= 120) { over = true; busy = false; draw(); ui.record(false); ui.status('A draw'); ui.lose('A draw', '<p>' + msg('60 moves without a capture.') + '</p>'); return true; }
    return false;
  }
  function undo() { if (busy || !hist.length) return; const h = hist.pop(); B = h.B; last = h.last; quiet = h.quiet; over = false; sel = null; ui.undoEnabled(hist.length > 0); draw(); ui.status('Your move.'); }
  window.__xq = { get me() { return me; }, get turn() { return turnS; }, get B() { return B; }, set B(v) { B = v; draw(); }, start, legal, pseudo, inCheck, aiMove, tap, doMove, end, get over() { return over; }, get busy() { return busy; } };
  ui.onNew(newGame); newGame();
};
