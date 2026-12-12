/* Nine Men's Morris */
Game.start = function (ui) {
  const { el, sleep, store } = SEL; ui.rules('');
  ui.css(`.nm{position:relative;width:min(100%,460px);aspect-ratio:1;margin:8px auto;background:#e8c98f;border-radius:14px;box-shadow:var(--shadow)}.nm svg{position:absolute;inset:0;width:100%;height:100%}
  .nm button{position:absolute;width:11%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:0;padding:0;background:rgba(80,50,20,.35);cursor:pointer;transition:transform .12s}
  .nm button.b{background:radial-gradient(circle at 35% 30%,#666,#111);box-shadow:0 2px 4px rgba(0,0,0,.5)}.nm button.w{background:radial-gradient(circle at 35% 30%,#fff,#cfcfcf);box-shadow:0 2px 4px rgba(0,0,0,.5)}
  .nm button.sel{outline:4px solid #ffd54a}.nm button.ok{outline:4px dashed #2e7d32}.nm button.rm{outline:4px solid #e53935}`);
  ui.option('lv', 'Difficulty', [['1', 'Easy'], ['2', 'Medium'], ['3', 'Hard']], '2', { ladder: ['1', '2', '3'] });
  const P = []; for (let k = 0; k < 3; k++) { const d = k; [[d, d], [3, d], [6 - d, d], [6 - d, 3], [6 - d, 6 - d], [3, 6 - d], [d, 6 - d], [d, 3]].forEach(([x, y]) => P.push([x, y])); }
  const ADJ = P.map(() => []); const link = (a, b) => { ADJ[a].push(b); ADJ[b].push(a); };
  for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) link(k * 8 + i, k * 8 + (i + 1) % 8);
  for (let i = 1; i < 8; i += 2) { link(i, 8 + i); link(8 + i, 16 + i); }
  const MILLS = []; for (let k = 0; k < 3; k++) for (let s = 0; s < 4; s++) MILLS.push([k * 8 + 2 * s, k * 8 + 2 * s + 1, k * 8 + (2 * s + 2) % 8]); for (let i = 1; i < 8; i += 2) MILLS.push([i, 8 + i, 16 + i]);
  const svg = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><g stroke="#5d4037" stroke-width="1" fill="none">${[0, 1, 2].map(d => `<rect x="${8 + d * 14.67}" y="${8 + d * 14.67}" width="${84 - d * 29.34}" height="${84 - d * 29.34}"/>`).join('')}<path d="M50 8V37.34M50 62.66V92M8 50H37.34M62.66 50H92"/></g></svg>`;
  const bd = el('div', { class: 'nm', html: svg }); const bt = P.map((p, i) => { const b = el('button', { 'aria-label': 'Point ' + (i + 1), onclick: () => click(i) }); b.style.left = (8 + p[0] * 14.67) + '%'; b.style.top = (8 + p[1] * 14.67) + '%'; bd.append(b); return b; }); ui.root.append(bd);
  const inMill = (b, i, p) => MILLS.some(m => m.includes(i) && m.every(j => b[j] === p));
  const cnt = (b, p) => b.filter(x => x === p).length;
  function removable(b, opp) { const all = []; b.forEach((v, i) => { if (v === opp) all.push(i); }); const free = all.filter(i => !inMill(b, i, opp)); return free.length ? free : all; }
  // state: {b, hand:[_,h1,h2], turn}
  function gen(s) {
    const p = s.turn, o = 3 - p, out = [], push = (from, to) => { const nb = s.b.slice(); if (from != null) nb[from] = 0; nb[to] = p; if (inMill(nb, to, p)) removable(nb, o).forEach(r => out.push({ from, to, rm: r })); else out.push({ from, to, rm: null }); };
    if (s.hand[p] > 0) { s.b.forEach((v, i) => { if (!v) push(null, i); }); return out; }
    const fly = cnt(s.b, p) === 3; s.b.forEach((v, i) => { if (v !== p) return; if (fly) s.b.forEach((w, j) => { if (!w) push(i, j); }); else ADJ[i].forEach(j => { if (!s.b[j]) push(i, j); }); }); return out;
  }
  function apply(s, m) { const b = s.b.slice(), p = s.turn, hand = s.hand.slice(); if (m.from != null) b[m.from] = 0; else hand[p]--; b[m.to] = p; if (m.rm != null) b[m.rm] = 0; return { b, hand, turn: 3 - p }; }
  const lost = (s, p) => s.hand[p] + cnt(s.b, p) < 3 || (!s.hand[p] && !gen({ ...s, turn: p }).length);
  function ev(s) { const a = cnt(s.b, 2) + s.hand[2], h = cnt(s.b, 1) + s.hand[1]; let v = (a - h) * 12; MILLS.forEach(m => { const c2 = m.filter(i => s.b[i] === 2).length, c1 = m.filter(i => s.b[i] === 1).length; if (c2 === 2 && !c1) v += 4; if (c1 === 2 && !c2) v -= 5; }); const mob = (p) => gen({ ...s, turn: p }).length; if (!s.hand[1] && !s.hand[2]) v += (mob(2) - mob(1)) * 1.5; return v; }
  function search(s, d, a, b2) {
    if (lost(s, 1)) return 1000 + d; if (lost(s, 2)) return -1000 - d; if (!d) return ev(s);
    const ms = gen(s); ms.sort((x, y) => (y.rm != null) - (x.rm != null));
    if (s.turn === 2) { let v = -1e9; for (const m of ms) { v = Math.max(v, search(apply(s, m), d - 1, a, b2)); a = Math.max(a, v); if (a >= b2) break; } return v; }
    let v = 1e9; for (const m of ms) { v = Math.min(v, search(apply(s, m), d - 1, a, b2)); b2 = Math.min(b2, v); if (a >= b2) break; } return v;
  }
  function aiPick() { const d = (+ui.opt('lv') || 2) + 0, ms = gen(S); let bv = -1e9, ties = []; for (const m of ms) { const v = search(apply(S, m), d, -1e9, 1e9) + Math.random() * (d === 1 ? 8 : .5); if (v > bv + .001) { bv = v; ties = [m]; } else if (Math.abs(v - bv) <= .001) ties.push(m); } return ties[Math.floor(Math.random() * ties.length)]; }
  let S, sel, pend, over, busy, my = 0, quiet, hist;
  function newGame() { my++; S = { b: Array(24).fill(0), hand: [0, 9, 9], turn: 1 }; sel = -1; pend = null; over = false; busy = false; quiet = 0; hist = []; ui.live = false; render(); ui.status('Your move (white). Place a piece on any point.'); }
  function render() {
    const vb = S.b.slice(); if (pend) { if (pend.m.from != null) vb[pend.m.from] = 0; vb[pend.m.to] = 1; }
    bt.forEach((x, i) => { const v = vb[i]; let cl = v === 1 ? 'w' : v === 2 ? 'b' : ''; if (i === sel) cl += ' sel'; if (pend && pend.opts.includes(i)) cl += ' rm'; x.className = cl; });
    ui.showScore([['⚪ You', cnt(S.b, 1) + S.hand[1]], ['⚫ Computer', cnt(S.b, 2) + S.hand[2]], ['In hand', S.hand[1]]]);
  }
  function click(i) {
    if (over || busy || S.turn !== 1) return;
    if (pend) { if (pend.opts.includes(i)) { const m = { ...pend.m, rm: i }; pend = null; return play(m); } return; }
    const v = S.b[i];
    if (S.hand[1] > 0) { if (!v) tryMove({ from: null, to: i }); return; }
    if (v === 1) { sel = sel === i ? -1 : i; render(); return; }
    if (sel >= 0 && !v) tryMove({ from: sel, to: i });
  }
  function tryMove(m) {
    const ms = gen(S).filter(x => x.from === m.from && x.to === m.to); if (!ms.length) { if (m.from != null) ui.toast('Move along a line to a neighbouring empty point'); return; }
    if (ms[0].rm == null) return play(ms[0]);
    pend = { m, opts: ms.map(x => x.rm) }; sel = -1; render(); ui.status('Mill! Tap a highlighted black piece to remove it.');
  }
  async function play(m) {
    const mine = my; ui.markLive(); const was = cnt(S.b, 2) + S.hand[2]; S = apply(S, m); sel = -1; render(); if (m.rm != null) ui.toast('Mill! Piece removed.');
    quiet = (m.rm != null || S.hand[1] || S.hand[2]) ? 0 : quiet + 1; void was; if (done()) return;
    busy = true; ui.status('Computer is thinking…'); await sleep(350); if (mine !== my) return; const am = aiPick(); S = apply(S, am); quiet = (am.rm != null || S.hand[1] || S.hand[2]) ? 0 : quiet + 1; busy = false; render(); if (am.rm != null) ui.toast('The computer made a mill and removed one of your pieces.'); if (done()) return;
    ui.status(S.hand[1] ? 'Your move — place a piece.' : cnt(S.b, 1) === 3 ? 'Your move — you can fly to any empty point.' : 'Your move — slide a piece to a neighbouring point.');
  }
  function done() {
    let res = null; if (lost(S, 2)) res = 'win'; else if (lost(S, 1)) res = 'lose'; else if (quiet >= 40) res = 'draw'; if (!res) return false; over = true;
    ui.status(res === 'win' ? 'You win!' : res === 'lose' ? 'The computer wins.' : 'Draw — no progress for 40 moves.'); ui.record(res === 'win', { metric: cnt(S.b, 1) + S.hand[1], label: 'Most pieces left' });
    setTimeout(() => { if (res === 'win') { ui.confetti(); ui.win('You win! 🎉', '<p>The computer is blocked or down to two pieces.</p>'); } else ui.lose(res === 'lose' ? 'Game over' : 'A draw', '<p>' + (res === 'lose' ? 'You are blocked or down to two pieces.' : 'Neither side could make progress.') + '</p>'); }, 450); return true;
  }
  window.__nm = { get S() { return S; }, set S(v) { S = v; }, gen, apply, MILLS, ADJ, click, lost };
  ui.onNew(newGame); newGame();
};
