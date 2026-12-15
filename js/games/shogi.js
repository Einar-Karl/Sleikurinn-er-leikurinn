/* Shogi (Japanese chess) — full rules: drops, promotion zone, forced promotion, two-pawn and pawn-drop-mate rules */
Game.start = function (ui) {
  const { el, msg, lab, sleep, modal } = SEL; ui.rules('');
  ui.css(`.sg-b.flip{transform:rotate(180deg)}
  .sg{display:flex;flex-direction:column;align-items:center;gap:8px;user-select:none;-webkit-user-select:none}
  .sg-b{display:grid;grid-template-columns:repeat(9,var(--c));grid-template-rows:repeat(9,var(--c));--c:min(10.2vw,52px);background:#e8c37a;border:3px solid #5d4037;border-radius:6px;box-shadow:var(--shadow)}
  .sg-b button{border:0;border-right:1px solid #8d6e63;border-bottom:1px solid #8d6e63;background:transparent;padding:0;position:relative;cursor:pointer;display:grid;place-items:center;min-width:0;min-height:0}
  .sg-b button:nth-child(9n){border-right:0}.sg-b button:nth-child(n+73){border-bottom:0}
  .sg-p{width:84%;height:90%;display:grid;place-items:center;background:#fbe9c4;clip-path:polygon(50% 0,88% 18%,100% 100%,0 100%,12% 18%);font:700 calc(var(--c)*.5)/1 'Noto Serif JP','Hiragino Mincho ProN',serif;color:#1a1a1a;padding-top:12%}
  .sg-p.w{transform:rotate(180deg)}
  .sg-p.pr{color:#c62828}
  .sg-b button.sel{background:rgba(46,125,50,.45)}
  .sg-b button.tg::after{content:'';position:absolute;width:28%;height:28%;border-radius:50%;background:rgba(46,125,50,.75)}
  .sg-b button.last{background:rgba(255,193,7,.35)}
  .sg-b button.chk{background:rgba(213,0,0,.35)}
  .sg-hand{display:flex;gap:6px;min-height:46px;flex-wrap:wrap;justify-content:center;align-items:center}
  .sg-hand button{display:flex;align-items:center;gap:2px;border:1px solid var(--line);border-radius:8px;background:var(--bg2);padding:4px 8px;font:700 1.25rem 'Noto Serif JP',serif;color:var(--ink);min-height:44px}
  .sg-hand button.sel{outline:3px solid #2e7d32}
  .sg-hand small{font:600 .85rem system-ui}
  .sg-lbl{font-size:.9rem;opacity:.75}`);
  const lvSel = ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard'], ['online', SEL.tr('online')]], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const isOn = () => ui.opt('lv') === 'online';
  const OL = SEL.online(ui, 'shogi', { optKey: 'lv', sel: lvSel, onStart: () => newGame(true), onNew: () => newGame(true),
    onMsg: d => { if (!d || over || !OL.active || turnS === me) return;
      if (d.k === 'move') { const m = legal(S, turnS).find(x => (d.d ? x.d === d.d : x.f === d.f && !!x.p === !!d.p) && x.t === d.t); if (m) applyMove(m); }
      else if (d.k === 'resign') { over = true; ui.record(true); ui.status('Your opponent resigned — you win!'); ui.win('You win! 🎉', '<p>' + msg('Your opponent resigned.') + '</p>'); } },
    onGone: () => { busy = true; ui.status(SEL.tr('opponentLeft')); } });
  let me = 'b', turnS = 'b';
  // pieces: 'bP' (you, moving up), 'w+R' (computer, promoted rook)…
  const KANJI = { K: '玉', R: '飛', B: '角', G: '金', S: '銀', N: '桂', L: '香', P: '歩', '+R': '龍', '+B': '馬', '+S': '全', '+N': '圭', '+L': '杏', '+P': 'と' };
  const VAL = { K: 0, R: 1000, B: 850, G: 560, S: 500, N: 350, L: 320, P: 100, '+R': 1250, '+B': 1080, '+S': 560, '+N': 560, '+L': 560, '+P': 580 };
  const HAND = ['R', 'B', 'G', 'S', 'N', 'L', 'P'];
  const side = p => p[0], kind = p => p.slice(1), base = k => k.replace('+', '');
  const GOLD = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0]], SILVER = [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 1]], KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]], DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  function start() {
    const b = Array(81).fill(null), back = ['L', 'N', 'S', 'G', 'K', 'G', 'S', 'N', 'L'];
    back.forEach((k, c) => { b[c] = 'w' + k; b[72 + c] = 'b' + k; });
    b[1 * 9 + 1] = 'wR'; b[1 * 9 + 7] = 'wB'; b[7 * 9 + 7] = 'bR'; b[7 * 9 + 1] = 'bB';
    for (let c = 0; c < 9; c++) { b[2 * 9 + c] = 'wP'; b[6 * 9 + c] = 'bP'; }
    return { b, h: { b: { R: 0, B: 0, G: 0, S: 0, N: 0, L: 0, P: 0 }, w: { R: 0, B: 0, G: 0, S: 0, N: 0, L: 0, P: 0 } } };
  }
  const clone = s => ({ b: s.b.slice(), h: { b: { ...s.h.b }, w: { ...s.h.w } } });
  // squares a piece on f attacks / can move to (ignoring own-piece blocking at the end)
  function targets(b, f) {
    const p = b[f], sd = side(p), k = kind(p), fw = sd === 'b' ? -1 : 1, r = Math.floor(f / 9), c = f % 9, out = [];
    const step = (dr, dc) => { const nr = r + dr, nc = c + dc; if (nr >= 0 && nr < 9 && nc >= 0 && nc < 9) out.push(nr * 9 + nc); };
    const relSteps = list => list.forEach(([dr, dc]) => step(fw === -1 ? dr : -dr, dc));
    const slide = (dr, dc) => { let nr = r + dr, nc = c + dc; while (nr >= 0 && nr < 9 && nc >= 0 && nc < 9) { out.push(nr * 9 + nc); if (b[nr * 9 + nc]) break; nr += dr; nc += dc; } };
    switch (k) {
      case 'K': relSteps(KING); break;
      case 'G': case '+S': case '+N': case '+L': case '+P': relSteps(GOLD); break;
      case 'S': relSteps(SILVER); break;
      case 'N': step(2 * fw, -1); step(2 * fw, 1); break;
      case 'L': slide(fw, 0); break;
      case 'P': step(fw, 0); break;
      case 'R': ORTHO.forEach(([a, d]) => slide(a, d)); break;
      case 'B': DIAG.forEach(([a, d]) => slide(a, d)); break;
      case '+R': ORTHO.forEach(([a, d]) => slide(a, d)); DIAG.forEach(([a, d]) => step(a, d)); break;
      case '+B': DIAG.forEach(([a, d]) => slide(a, d)); ORTHO.forEach(([a, d]) => step(a, d)); break;
    }
    return out;
  }
  const attacked = (b, sq, by) => { for (let i = 0; i < 81; i++) { const p = b[i]; if (p && side(p) === by && targets(b, i).includes(sq)) return true; } return false; };
  const other = s => s === 'b' ? 'w' : 'b';
  const inCheck = (s, sd) => { const k = s.b.indexOf(sd + 'K'); return k >= 0 && attacked(s.b, k, other(sd)); };
  const zone = (sd, r) => sd === 'b' ? r <= 2 : r >= 6;
  const mustPromote = (sd, k, r) => (k === 'P' || k === 'L') ? (sd === 'b' ? r === 0 : r === 8) : k === 'N' ? (sd === 'b' ? r <= 1 : r >= 7) : false;
  function apply(s, m, sd) {
    const n = clone(s);
    if (m.d) { n.b[m.t] = sd + m.d; n.h[sd][m.d]--; return n; }
    const p = n.b[m.f], cap = n.b[m.t]; if (cap) { n.h[sd][base(kind(cap))]++; }
    n.b[m.t] = m.p ? sd + '+' + kind(p) : p; n.b[m.f] = null; return n;
  }
  function pseudo(s, sd) {
    const out = [], b = s.b;
    for (let f = 0; f < 81; f++) {
      const p = b[f]; if (!p || side(p) !== sd) continue; const k = kind(p), fr = Math.floor(f / 9);
      for (const t of targets(b, f)) {
        const q = b[t]; if (q && side(q) === sd) continue; const tr = Math.floor(t / 9);
        const canP = ['R', 'B', 'S', 'N', 'L', 'P'].includes(k) && (zone(sd, fr) || zone(sd, tr));
        if (!mustPromote(sd, k, tr)) out.push({ f, t, p: false });
        if (canP) out.push({ f, t, p: true });
      }
    }
    for (const k of HAND) {
      if (!s.h[sd][k]) continue;
      for (let t = 0; t < 81; t++) {
        if (b[t]) continue; const r = Math.floor(t / 9);
        if (mustPromote(sd, k, r)) continue;
        if (k === 'P') { const c = t % 9; let two = false; for (let rr = 0; rr < 9; rr++) if (b[rr * 9 + c] === sd + 'P') { two = true; break; } if (two) continue; }
        out.push({ d: k, t });
      }
    }
    return out;
  }
  function legal(s, sd, noDropMateCheck) {
    const res = [];
    for (const m of pseudo(s, sd)) {
      const n = apply(s, m, sd); if (inCheck(n, sd)) continue;
      // a pawn drop may not give checkmate (uchifuzume)
      if (!noDropMateCheck && m.d === 'P') { const ok = n.b.indexOf(other(sd) + 'K'); const front = m.t + (sd === 'b' ? -9 : 9); if (front === ok && inCheck(n, other(sd)) && !legal(n, other(sd), true).length) continue; }
      res.push(m);
    }
    return res;
  }
  // evaluation from your (b) side
  function evalS(s) {
    let v = 0;
    for (let i = 0; i < 81; i++) { const p = s.b[i]; if (!p) continue; const sg = side(p) === 'b' ? 1 : -1, k = kind(p); let x = VAL[k]; const r = Math.floor(i / 9), adv = side(p) === 'b' ? 8 - r : r; if (k === 'P' || k === 'S' || k === 'N') x += adv * 6; v += sg * x; }
    for (const k of HAND) v += (s.h.b[k] - s.h.w[k]) * VAL[k] * 1.1;
    const kb = s.b.indexOf('bK'), kw = s.b.indexOf('wK');
    const guard = (k, sd) => { if (k < 0) return 0; let g = 0; const r = Math.floor(k / 9), c = k % 9; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const nr = r + dr, nc = c + dc; if (nr < 0 || nr > 8 || nc < 0 || nc > 8) continue; const q = s.b[nr * 9 + nc]; if (q && side(q) === sd && ['G', 'S'].includes(kind(q))) g++; } return g * 35; };
    return v + guard(kb, 'b') - guard(kw, 'w');
  }
  const order = (s, ms) => ms.sort((x, y) => (s.b[y.t] ? VAL[kind(s.b[y.t])] : 0) + (y.p ? 200 : 0) - (s.b[x.t] ? VAL[kind(s.b[x.t])] : 0) - (x.p ? 200 : 0));
  let nodes = 0;
  function search(s, sd, depth, alpha, beta, ply) {
    if (depth <= 0) return evalS(s);
    if (++nodes > 60000) return evalS(s);
    let ms = legal(s, sd, true); if (!ms.length) return sd === 'b' ? -100000 + ply : 100000 - ply;
    // keep searches quick: few drops below the top level
    if (ply > 1) ms = ms.filter(m => !m.d || m.d === 'P' || Math.random() < .08);
    order(s, ms);
    if (sd === 'b') { let best = -1e9; for (const m of ms) { best = Math.max(best, search(apply(s, m, sd), 'w', depth - 1, alpha, beta, ply + 1)); alpha = Math.max(alpha, best); if (alpha >= beta) break; } return best; }
    let best = 1e9; for (const m of ms) { best = Math.min(best, search(apply(s, m, sd), 'b', depth - 1, alpha, beta, ply + 1)); beta = Math.min(beta, best); if (alpha >= beta) break; } return best;
  }
  function aiMove(s, lv) {
    const ms = order(s, legal(s, 'w')); if (!ms.length) return null; nodes = 0;
    const depth = { easy: 1, medium: 2, hard: 3 }[lv] || 2; let best = [], bv = 1e9;
    for (const m of ms) { const v = search(apply(s, m, 'w'), 'b', depth - 1, -1e9, 1e9, 1) + (lv === 'easy' ? Math.random() * 250 : Math.random() * 8); if (v < bv - 1e-9) { bv = v; best = [m]; } else if (Math.abs(v - bv) < 1e-9) best.push(m); }
    return best[Math.floor(Math.random() * best.length)];
  }

  const top = el('div', { class: 'sg-hand', 'aria-label': 'Computer hand' }), board = el('div', { class: 'sg-b', dir: 'ltr', 'data-nopop': '' }), mine = el('div', { class: 'sg-hand', 'aria-label': 'Your hand' });
  ui.root.append(el('div', { class: 'sg' }, top, board, mine));
  let S, sel, selDrop, over, busy, hist, last, ply, gen = 0;
  function draw() {
    board.innerHTML = '';
    const ms = !over && !busy && turnS === me ? legal(S, me) : [], tg = new Set(ms.filter(m => sel != null ? m.f === sel : selDrop ? m.d === selDrop : false).map(m => m.t));
    const chk = inCheck(S, 'b') ? S.b.indexOf('bK') : inCheck(S, 'w') ? S.b.indexOf('wK') : -1;
    for (let i = 0; i < 81; i++) {
      const p = S.b[i], cls = [sel === i ? 'sel' : '', tg.has(i) ? 'tg' : '', last && last.includes(i) ? 'last' : '', i === chk ? 'chk' : ''].filter(Boolean).join(' ');
      const btn = el('button', { class: cls, 'aria-label': p ? (side(p) === me ? 'your ' : 'computer ') + kind(p) : 'empty' });
      if (p) { const k = kind(p); btn.append(el('span', { class: 'sg-p' + (side(p) === 'w' ? ' w' : '') + (k[0] === '+' ? ' pr' : ''), text: k === 'K' && side(p) === 'w' ? '王' : KANJI[k] })); }
      btn.onclick = () => tap(i); board.append(btn);
    }
    const hand = (sd, elx) => { elx.innerHTML = ''; elx.append(el('span', { class: 'sg-lbl', text: lab(sd === me ? 'You' : isOn() ? 'Opponent' : 'Computer') + ':' })); HAND.forEach(k => { const n = S.h[sd][k]; if (!n) return; const b = el('button', { class: selDrop === k && sd === me ? 'sel' : '', 'aria-label': k + ' ×' + n }, KANJI[k], el('small', { text: n > 1 ? '×' + n : '' })); if (sd === me) b.onclick = () => tapHand(k); else b.disabled = true; elx.append(b); }); };
    hand(other(me), top); hand(me, mine);
    ui.showScore([['Moves', Math.floor(ply / 2)]]);
  }
  function newGame(fromNet) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    gen++; S = start(); sel = null; selDrop = null; over = false; busy = false; hist = []; last = null; ply = 0; ui.live = false; turnS = 'b';
    me = isOn() && OL.active && OL.role === 2 ? 'w' : 'b'; board.classList.toggle('flip', me === 'w'); ui.setUndo(isOn() ? null : undo); ui.undoEnabled(false); draw();
    if (isOn()) { busy = !OL.active; ui.status(!OL.active ? '' : me === 'b' ? 'You move first (pieces pointing up). Tap a piece, then a green dot.' : SEL.tr('oppTurn')); return; }
    ui.status('You move first (pieces pointing up). Tap a piece, then a green dot.');
  }
  function applyMove(m) {
    ui.markLive(); S = apply(S, m, turnS); last = m.d ? [m.t] : [m.f, m.t]; sel = null; selDrop = null; ply++; turnS = other(turnS); draw();
    if (end(turnS)) return; ui.status(turnS === me ? (inCheck(S, me) ? 'Check! Protect your king.' : 'Your move.') : SEL.tr('oppTurn')); if (turnS === me) OL.myTurn();
  }
  function tapHand(k) { if (over || busy || turnS !== me) return; selDrop = selDrop === k ? null : k; sel = null; draw(); if (selDrop) ui.status('Tap an empty square to drop the piece.'); }
  function tap(i) {
    if (over || busy || turnS !== me) return; const ms = legal(S, me);
    if (selDrop) { const m = ms.find(x => x.d === selDrop && x.t === i); if (m) return play(m); selDrop = null; }
    if (sel != null) {
      const opts = ms.filter(x => x.f === sel && x.t === i);
      if (opts.length === 1) return play(opts[0]);
      if (opts.length === 2) { const f = sel; return modal({ title: msg('Promote this piece?'), html: '<p style="font-size:2rem;text-align:center">' + KANJI[kind(S.b[f])] + ' → <span style="color:#c62828">' + KANJI['+' + kind(S.b[f])] + '</span></p>', buttons: [{ text: msg('Do not promote'), onClick: () => play(opts.find(x => !x.p)) }, { text: msg('Promote'), primary: true, onClick: () => play(opts.find(x => x.p)) }] }); }
    }
    sel = S.b[i] && side(S.b[i]) === me && ms.some(m => m.f === i) ? i : null; draw();
  }
  async function play(m) {
    if (isOn()) { if (!OL.active || !m) return; OL.send({ k: 'move', f: m.f, t: m.t, p: m.p ? 1 : 0, d: m.d || null }); applyMove(m); return; }
    hist.push({ S: clone(S), last, ply }); ui.undoEnabled(true); ui.markLive();
    S = apply(S, m, 'b'); last = m.d ? [m.t] : [m.f, m.t]; sel = null; selDrop = null; ply++; draw();
    if (end('w')) return;
    const g = gen; busy = true; draw(); ui.status('The computer is thinking…'); await sleep(window.__fast ? 0 : 250); if (g !== gen) return;
    const r = aiMove(S, ui.opt('lv') || 'medium'); if (g !== gen) return;
    S = apply(S, r, 'w'); last = r.d ? [r.t] : [r.f, r.t]; ply++; busy = false; draw();
    if (end('b')) return;
    ui.status(inCheck(S, 'b') ? 'Check! Protect your king.' : 'Your move.');
  }
  function end(sd) {
    if (!legal(S, sd).length) { over = true; busy = false; draw(); const won = sd !== me; ui.record(won); if (won) { ui.status('Checkmate — you win!'); ui.win('Checkmate — you win!', ''); } else if (isOn()) { ui.status('Checkmate — your opponent wins.'); ui.lose('Checkmate', '<p>' + msg('Your opponent wins this one.') + '</p>'); } else { ui.status('Checkmate — the computer wins'); ui.lose('Checkmate', '<p>' + msg('The computer wins') + '</p>'); } return true; }
    if (ply >= 400) { over = true; busy = false; draw(); ui.record(false); ui.status('A draw'); ui.lose('A draw', ''); return true; }
    return false;
  }
  function undo() { if (busy || !hist.length) return; const h = hist.pop(); S = h.S; last = h.last; ply = h.ply; over = false; sel = null; selDrop = null; ui.undoEnabled(hist.length > 0); draw(); ui.status('Your move.'); }
  window.__sg = { get me() { return me; }, get turn() { return turnS; }, get S() { return S; }, set S(v) { S = v; draw(); }, start, legal, apply, inCheck, aiMove, tap, tapHand, end, get over() { return over; }, get busy() { return busy; } };
  ui.onNew(newGame); newGame();
};
