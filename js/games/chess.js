/* Chess — vs computer or online (a friend or quick match) */
Game.start = function (ui) {
  const { el, sleep, store } = SEL; ui.rules('');
  ui.css(`.ch{display:grid;grid-template-columns:repeat(8,1fr);width:min(100%,480px);aspect-ratio:1;margin:8px auto;border:3px solid #5d4037;border-radius:6px;box-shadow:var(--shadow);overflow:hidden}
  .ch button{border:0;padding:0;position:relative;font-size:clamp(24px,8.2vw,44px);line-height:1;cursor:pointer;color:#111}.ch .l{background:#f0d9b5}.ch .d{background:#b58863}
  .ch button.w{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 0 1px #000}.ch button.sel{box-shadow:inset 0 0 0 4px #ffd54a}.ch button.last{background-image:linear-gradient(rgba(255,213,74,.45),rgba(255,213,74,.45))}
  .ch button.chk{background-image:radial-gradient(circle,rgba(255,60,60,.8),transparent 75%)}.ch button.mv::after{content:"";position:absolute;inset:38%;border-radius:50%;background:rgba(20,120,40,.55)}.ch button.cap::after{content:"";position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(20,120,40,.6)}
  .ch.flip{transform:rotate(180deg)}.ch.flip button{transform:rotate(180deg)}`);
  const lvSel = ui.option('lv', 'Difficulty', [['1', 'Easy'], ['2', 'Medium'], ['3', 'Hard'], ['online', SEL.tr('online')]], '2', { ladder: ['1', '2', '3'] });
  const isOn = () => ui.opt('lv') === 'online';
  const OL = SEL.online(ui, 'chess', { optKey: 'lv', sel: lvSel, onStart: () => newGame(true), onNew: () => newGame(true),
    onMsg: d => { if (!d || over || !OL.active || S.turn === me) return; if (d.k === 'move') { const m = legal(S).find(x => x.f === d.f && x.t === d.t); if (m) apply(m); } else if (d.k === 'resign') { over = true; ui.record(true); ui.status('Your opponent resigned — you win!'); ui.confetti(); ui.win('You win! 🎉', '<p>Your opponent resigned.</p>'); } },
    onGone: () => { busy = true; ui.status(SEL.tr('opponentLeft')); } });
  const SY = { P: '♟\uFE0E', N: '♞\uFE0E', B: '♝\uFE0E', R: '♜\uFE0E', Q: '♛\uFE0E', K: '♚\uFE0E' }, VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };
  const bd = el('div', { class: 'ch' }); const bt = []; for (let i = 0; i < 64; i++) { const r = (i / 8) | 0, c = i % 8; const b = el('button', { class: (r + c) % 2 ? 'd' : 'l', 'aria-label': 'abcdefgh'[c] + (8 - r), onclick: () => click(i) }); bd.append(b); bt.push(b); } ui.root.append(bd);
  const resBtn = el('button', { class: 'btn', id: 'resignBtn', text: SEL.msg('Resign'), onclick: () => resign() }); ui.root.append(el('div', { class: 'actions', style: 'justify-content:center;display:flex' }, resBtn));
  function resign() { if (over || !hist) return; if (isOn()) { if (!OL.active) return; OL.send({ k: 'resign' }); } over = true; ui.record(false); ui.status('You resigned.'); render(); ui.lose('You resigned', '<p>' + (isOn() ? 'Your opponent wins this one.' : 'The computer wins this one.') + '</p>'); }
  // board: 64 array of null | {t:'P',w:true}; state: {b, turn:'w'|'b', cast:{wk,wq,bk,bq}, ep: idx|-1}
  const mk = () => { const b = Array(64).fill(null), back = 'RNBQKBNR'; for (let c = 0; c < 8; c++) { b[c] = { t: back[c], w: false }; b[8 + c] = { t: 'P', w: false }; b[48 + c] = { t: 'P', w: true }; b[56 + c] = { t: back[c], w: true }; } return { b, turn: 'w', cast: { wk: 1, wq: 1, bk: 1, bq: 1 }, ep: -1 }; };
  const clone = s => ({ b: s.b.slice(), turn: s.turn, cast: { ...s.cast }, ep: s.ep });
  const ND = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], KD = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  function attacked(b, sq, byWhite) {
    const r = (sq / 8) | 0, c = sq % 8, ok = (rr, cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8, at = (rr, cc) => b[rr * 8 + cc];
    const pr = r + (byWhite ? 1 : -1); for (const dc of [-1, 1]) if (ok(pr, c + dc)) { const p = at(pr, c + dc); if (p && p.w === byWhite && p.t === 'P') return true; }
    for (const [dr, dc] of ND) if (ok(r + dr, c + dc)) { const p = at(r + dr, c + dc); if (p && p.w === byWhite && p.t === 'N') return true; }
    for (const [dr, dc] of KD) if (ok(r + dr, c + dc)) { const p = at(r + dr, c + dc); if (p && p.w === byWhite && p.t === 'K') return true; }
    for (const [dr, dc] of KD) { let rr = r + dr, cc = c + dc; while (ok(rr, cc)) { const p = at(rr, cc); if (p) { if (p.w === byWhite && (p.t === 'Q' || (p.t === (dr && dc ? 'B' : 'R')))) return true; break; } rr += dr; cc += dc; } }
    return false;
  }
  const kingSq = (b, w) => b.findIndex(p => p && p.t === 'K' && p.w === w);
  const inCheck = (s, w) => attacked(s.b, kingSq(s.b, w), !w);
  function pseudo(s) {
    const w = s.turn === 'w', b = s.b, out = []; const add = (f, t, x) => out.push({ f, t, ...x });
    for (let f = 0; f < 64; f++) {
      const p = b[f]; if (!p || p.w !== w) continue; const r = (f / 8) | 0, c = f % 8;
      if (p.t === 'P') {
        const d = w ? -1 : 1, st = w ? 6 : 1, pr = w ? 0 : 7, r1 = r + d;
        if (r1 >= 0 && r1 < 8) {
          if (!b[r1 * 8 + c]) { add(f, r1 * 8 + c, r1 === pr ? { promo: 'Q' } : {}); if (r === st && !b[(r + 2 * d) * 8 + c]) add(f, (r + 2 * d) * 8 + c, { dbl: 1 }); }
          for (const dc of [-1, 1]) { const cc = c + dc; if (cc < 0 || cc > 7) continue; const t = r1 * 8 + cc, q = b[t]; if (q && q.w !== w) add(f, t, r1 === pr ? { promo: 'Q', cap: 1 } : { cap: 1 }); else if (t === s.ep) add(f, t, { ep: 1, cap: 1 }); }
        }
      } else if (p.t === 'N' || p.t === 'K') {
        for (const [dr, dc] of (p.t === 'N' ? ND : KD)) { const rr = r + dr, cc = c + dc; if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue; const q = b[rr * 8 + cc]; if (!q || q.w !== w) add(f, rr * 8 + cc, q ? { cap: 1 } : {}); }
        if (p.t === 'K') { const row = w ? 7 : 0; if (f === row * 8 + 4 && !attacked(b, f, !w)) {
          if (s.cast[(w ? 'w' : 'b') + 'k'] && !b[row * 8 + 5] && !b[row * 8 + 6] && b[row * 8 + 7] && b[row * 8 + 7].t === 'R' && !attacked(b, row * 8 + 5, !w) && !attacked(b, row * 8 + 6, !w)) add(f, row * 8 + 6, { castle: 'k' });
          if (s.cast[(w ? 'w' : 'b') + 'q'] && !b[row * 8 + 3] && !b[row * 8 + 2] && !b[row * 8 + 1] && b[row * 8] && b[row * 8].t === 'R' && !attacked(b, row * 8 + 3, !w) && !attacked(b, row * 8 + 2, !w)) add(f, row * 8 + 2, { castle: 'q' }); } }
      } else {
        const dirs = p.t === 'R' ? KD.filter(d => !d[0] || !d[1]) : p.t === 'B' ? KD.filter(d => d[0] && d[1]) : KD;
        for (const [dr, dc] of dirs) { let rr = r + dr, cc = c + dc; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const q = b[rr * 8 + cc]; if (!q) add(f, rr * 8 + cc, {}); else { if (q.w !== w) add(f, rr * 8 + cc, { cap: 1 }); break; } rr += dr; cc += dc; } }
      }
    }
    return out;
  }
  function make(s, m) {
    const n = clone(s), b = n.b, p = b[m.f], w = p.w; b[m.t] = m.promo ? { t: m.promo, w } : p; b[m.f] = null;
    if (m.ep) b[m.t + (w ? 8 : -8)] = null;
    if (m.castle) { const row = w ? 7 : 0; if (m.castle === 'k') { b[row * 8 + 5] = b[row * 8 + 7]; b[row * 8 + 7] = null; } else { b[row * 8 + 3] = b[row * 8]; b[row * 8] = null; } }
    n.ep = m.dbl ? (m.f + m.t) / 2 : -1;
    if (p.t === 'K') { n.cast[(w ? 'w' : 'b') + 'k'] = 0; n.cast[(w ? 'w' : 'b') + 'q'] = 0; }
    [[56, 'wq'], [63, 'wk'], [0, 'bq'], [7, 'bk']].forEach(([sq, k]) => { if (m.f === sq || m.t === sq) n.cast[k] = 0; });
    n.turn = w ? 'b' : 'w'; return n;
  }
  const legal = s => pseudo(s).filter(m => !inCheck(make(s, m), s.turn === 'w'));
  function perft(s, d) { if (!d) return 1; let n = 0; for (const m of legal(s)) n += perft(make(s, m), d - 1); return n; }
  // evaluation (material + simple centre/advance bonuses), from white's view
  function evalS(s) { let v = 0; for (let i = 0; i < 64; i++) { const p = s.b[i]; if (!p) continue; const r = (i / 8) | 0, c = i % 8, cen = 3.5 - Math.max(Math.abs(r - 3.5), Math.abs(c - 3.5)); let x = VAL[p.t]; if (p.t === 'P') x += (p.w ? 6 - r : r - 1) * 6; else if (p.t !== 'K' && p.t !== 'R') x += cen * 7; v += p.w ? x : -x; } return v; }
  function search(s, d, a, b2) {
    const ms = legal(s); if (!ms.length) return inCheck(s, s.turn === 'w') ? (s.turn === 'w' ? -99999 - d : 99999 + d) : 0; if (!d) return evalS(s);
    ms.sort((x, y) => (y.cap ? 10 : 0) - (x.cap ? 10 : 0));
    if (s.turn === 'w') { let v = -1e9; for (const m of ms) { v = Math.max(v, search(make(s, m), d - 1, a, b2)); a = Math.max(a, v); if (a >= b2) break; } return v; }
    let v = 1e9; for (const m of ms) { v = Math.min(v, search(make(s, m), d - 1, a, b2)); b2 = Math.min(b2, v); if (a >= b2) break; } return v;
  }
  function aiMove(s) {
    const d = +ui.opt('lv') || 2, ms = legal(s); let best = null, bv = 1e9, ties = [];
    for (const m of ms) { const v = search(make(s, m), d - 1, -1e9, 1e9) + (d === 1 ? Math.random() * 120 : Math.random() * 6); if (v < bv - .001) { bv = v; ties = [m]; } else if (Math.abs(v - bv) <= .001) ties.push(m); }
    return ties[Math.floor(Math.random() * ties.length)] || best;
  }
  let reps = {}, quiet = 0; const key = s => s.b.map(p => p ? (p.w ? p.t : p.t.toLowerCase()) : '.').join('') + s.turn + s.ep + Object.values(s.cast).join('');
  function material(s) { const ps = s.b.filter(p => p && p.t !== 'K'); if (!ps.length) return true; return ps.length === 1 && (ps[0].t === 'B' || ps[0].t === 'N'); }
  let S, sel, moves, last, over, busy, my = 0, sess = store.get('chess.sess', { w: 0, l: 0, d: 0 }), hist, me = 'w';
  const colourName = c => c === 'w' ? 'white' : 'black';
  function newGame(fromNet) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    my++; S = mk(); sel = -1; moves = []; last = null; over = false; busy = false; hist = []; reps = { [key(S)]: 1 }; quiet = 0; ui.live = false;
    me = isOn() && OL.active && OL.role === 2 ? 'b' : 'w'; bd.classList.toggle('flip', me === 'b'); ui.setUndo(isOn() ? null : undo); render();
    if (isOn()) { busy = !OL.active; ui.status(!OL.active ? '' : me === 'w' ? 'Your move (white). Tap a piece, then a highlighted square.' : SEL.tr('oppTurn')); return; }
    ui.status('Your move (white). Tap a piece, then a highlighted square.');
  }
  function render() {
    const lm = legal(S), ck = inCheck(S, S.turn === 'w') ? kingSq(S.b, S.turn === 'w') : -1;
    bt.forEach((x, i) => { const p = S.b[i]; x.textContent = p ? SY[p.t] : ''; let cl = ((((i / 8) | 0) + i % 8) % 2 ? 'd' : 'l') + (p && p.w ? ' w' : ''); if (i === sel) cl += ' sel'; if (last && (i === last.f || i === last.t)) cl += ' last'; if (i === ck) cl += ' chk'; const mv = moves.find(m => m.t === i); if (mv) cl += mv.cap ? ' cap' : ' mv'; x.className = cl; x.style.color = p && !p.w ? '#111' : ''; });
    void lm; const cap = { w: 0, b: 0 }; ui.showScore([['Moves', hist.length], ['Check', ck >= 0 ? '⚠' : '–']]);
  }
  function click(i) {
    if (over || busy || S.turn !== me) return; const p = S.b[i];
    if (sel >= 0) { const m = moves.find(x => x.t === i); if (m) return play(m); }
    if (p && p.w === (me === 'w')) { sel = i; moves = legal(S).filter(m => m.f === i); } else { sel = -1; moves = []; } render();
  }
  // a move made on this screen or received from the other player
  function apply(m) { ui.markLive(); hist.push(S); track(S, m); S = make(S, m); last = m; reps[key(S)] = (reps[key(S)] || 0) + 1; sel = -1; moves = []; render(); if (m.promo) ui.toast('Promoted to a queen'); if (finish()) return true; if (isOn()) ui.status(S.turn === me ? (inCheck(S, me === 'w') ? 'Check! Your move.' : 'Your move (' + colourName(me) + ').') : SEL.tr('oppTurn')); return false; }
  async function play(m) {
    if (isOn()) { if (!OL.active) return; OL.send({ k: 'move', f: m.f, t: m.t }); apply(m); return; }
    const mine = my; ui.markLive(); hist.push(S); track(S, m); S = make(S, m); last = m; reps[key(S)] = (reps[key(S)] || 0) + 1; sel = -1; moves = []; render(); if (m.promo) ui.toast('Promoted to a queen'); if (finish()) return;
    busy = true; ui.status('Computer is thinking…'); await sleep(250); if (mine !== my) return; const am = aiMove(S); if (!am) return; hist.push(S); track(S, am); S = make(S, am); last = am; reps[key(S)] = (reps[key(S)] || 0) + 1; busy = false; render(); if (finish()) return; ui.status(inCheck(S, true) ? 'Check! Your move.' : 'Your move.');
  }
  function track(s, m) { quiet = (m.cap || s.b[m.f].t === 'P') ? 0 : quiet + 1; }
  function finish() {
    const ms = legal(S);
    const why = !ms.length ? null : material(S) ? 'Not enough pieces left to checkmate — a draw.' : reps[key(S)] >= 3 ? 'The same position appeared three times — a draw.' : quiet >= 100 ? '50 moves without a capture or pawn move — a draw.' : null;
    if (why) { over = true; ui.status(why); sess.d++; store.set('chess.sess', sess); ui.record(false); setTimeout(() => ui.lose('A draw', '<p>' + why + '</p>'), 500); return true; }
    if (ms.length) return false; over = true; const chk = inCheck(S, S.turn === 'w'), won = chk && S.turn !== me;
    ui.status(chk ? (won ? 'Checkmate — you win!' : isOn() ? 'Checkmate — your opponent wins.' : 'Checkmate — the computer wins.') : 'Stalemate — a draw.'); if (won) sess.w++; else if (chk) sess.l++; else sess.d++; store.set('chess.sess', sess);
    ui.record(won, { metric: hist.length, label: 'Fewest moves', lower: true });
    setTimeout(() => { if (won) { ui.confetti(); ui.win('Checkmate! 🎉', `<p>You won in ${Math.ceil(hist.length / 2)} moves.</p>`); } else ui.lose(chk ? 'Checkmate' : 'Stalemate', `<p>${chk ? (isOn() ? 'Your opponent wins this one.' : 'The computer wins this one.') : 'The game is a draw.'}</p>`); }, 500); return true;
  }
  function undo() { if (busy || over || hist.length < 2) return; [S, hist[hist.length - 1]].forEach(x => { reps[key(x)] = Math.max(0, (reps[key(x)] || 1) - 1); }); quiet = Math.max(0, quiet - 2); S = hist[hist.length - 2]; hist = hist.slice(0, -2); last = null; sel = -1; moves = []; render(); }
  window.__ch = { get me() { return me; }, finish, get reps() { return reps; }, mk, legal, make, perft, get S() { return S; }, set S(v) { S = v; }, inCheck, click, bt };
  ui.onNew(newGame); newGame();
};
