/* Sevens (七並べ) */
Game.start = function (ui) {
  const blunder = () => ({ easy: .5, medium: .2, hard: 0 }[ui.opt('lv')] || 0), oops = () => Math.random() < blunder();
  const { el, shuffle, sleep } = SEL;
  ui.rules(`<p><b>Goal:</b> be the first to get rid of all your cards.</p>
  <ul><li>The player holding the <b>7♦</b> starts by playing it. After that, <b>any 7</b> may be played at any time, and each suit grows outward from its 7: 6 and 8 next, then 5 and 9, and so on up to the Ace and King.</li>
  <li>You must play a card if you can. If you cannot, press <b>Pass</b>. You may pass only <b>3 times</b> (the limit can be changed in the options) — one pass more and you are out, and your remaining cards are laid on the table.</li>
  <li>Highlighted cards in your hand are the ones you can play.</li></ul>`);
  ui.option('players', 'Players', [['3', 'You + 2 computers'], ['4', 'You + 3 computers']], '4');
  ui.option('limit', 'Passes allowed', [['3', '3 passes'], ['5', '5 passes (relaxed)'], ['99', 'No limit']], '3');
  ui.css(`.sv{background:radial-gradient(ellipse at 50% 30%,var(--felt) 0%,var(--felt2) 100%);border-radius:16px;padding:10px;color:#fff;box-shadow:inset 0 0 40px rgba(0,0,0,.35)}
  .svt{display:grid;grid-template-columns:22px repeat(13,minmax(0,1fr));gap:3px;margin:8px 0 12px}
  .svt .h{font-size:.7rem;text-align:center;opacity:.8;align-self:end}
  .svt .s{font-size:1.1rem;display:grid;place-items:center}
  .svt .s.red{color:#ff8a80}
  .svt .sl{aspect-ratio:.72;border-radius:5px;background:rgba(255,255,255,.1);border:1px dashed rgba(255,255,255,.28);display:grid;place-items:center;font-size:.72rem;color:rgba(255,255,255,.6);position:relative}
  .svt .sl.on{background:#fff;color:#1b1b1b;border:1px solid #bbb;font-weight:700;font-family:Georgia,serif}
  .svt .sl.on.red{color:#d11a3a}
  .svt .sl.new{box-shadow:0 0 0 2px #ffd54a}
  .svp{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:6px 0}
  .svp .pc{background:rgba(0,0,0,.28);border-radius:999px;padding:3px 12px;font-size:.85rem;font-weight:600}
  .svp .pc.turn{background:#ffd54a;color:#222}.svp .pc.out{opacity:.5;text-decoration:line-through}
  .svh{display:flex;justify-content:center;min-height:100px;padding:4px 0}
  .svm{text-align:center;min-height:1.5em;font-weight:600;margin:4px 0}
  .sva{display:flex;justify-content:center;gap:10px;margin:6px 0}`);
  const root = el('div', { class: 'sv' }); ui.root.append(root);
  const tbl = el('div', { class: 'svt' }), pl = el('div', { class: 'svp' }), msgEl = el('div', { class: 'svm' }), hand = el('div', { class: 'svh' }), act = el('div', { class: 'sva' });
  const passBtn = el('button', { class: 'btn', text: 'Pass', onclick: () => humanPass() }); act.append(passBtn);
  root.append(pl, tbl, msgEl, hand, act);
  const NAMES = ['You', 'Haruto', 'Minji', 'Yuna'];
  const RL = Cards.RL, SU = Cards.SUITS; const SORT = [3, 2, 1, 0];
  let g = 0, hands, placed, turn, passes, out, np, limit, pending = null, over = false, last = null, started;
  const viol = []; 
  const cancelable = ms => { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const playable = c => (started ? c.r === 7 || (c.r < 7 ? placed[c.s][c.r + 1] : placed[c.s][c.r - 1]) : c.r === 7 && c.s === 2);
  const msg = t => { msgEl.textContent = t; };
  function drawTable() {
    tbl.innerHTML = ''; tbl.append(el('div'));
    for (let r = 1; r <= 13; r++) tbl.append(el('div', { class: 'h', text: RL[r] }));
    [0, 1, 2, 3].forEach(s => { tbl.append(el('div', { class: 's' + (Cards.isRed(s) ? ' red' : ''), text: SU[s] })); for (let r = 1; r <= 13; r++) { const on = placed[s][r]; tbl.append(el('div', { class: 'sl' + (on ? ' on' : '') + (Cards.isRed(s) ? ' red' : '') + (last && last.s === s && last.r === r ? ' new' : ''), text: on ? RL[r] : '' })); } });
  }
  function drawAll() {
    drawTable(); pl.innerHTML = '';
    for (let i = 0; i < np; i++) pl.append(el('span', { class: 'pc' + (i === turn && !over ? ' turn' : '') + (out[i] ? ' out' : ''), text: NAMES[i] + ' · ' + (hands[i].length) + ' 🂠' + (passes[i] ? ' · pass ' + passes[i] + (limit < 99 ? '/' + limit : '') : '') }));
    const can = pending && pending.type === 'play';
    Cards.renderHand(hand, hands[0], { width: Math.max(280, root.clientWidth - 24), legal: can ? playable : null, hlLegal: can, onClick: c => { if (pending && pending.type === 'play') { if (playable(c)) { const p = pending; pending = null; p.resolve(c); } else ui.toast(started ? 'You can only play next to a laid card (or any 7)' : 'The game starts with the 7♦', 1400); } } });
    passBtn.disabled = !(can && !hands[0].some(playable)); passBtn.style.visibility = can ? '' : 'hidden';
    ui.showScore([['Your cards', hands[0].length], ['Passes', passes[0] + (limit < 99 ? '/' + limit : '')]]);
  }
  new ResizeObserver(() => { if (hands) drawAll(); }).observe(root);
  function lay(p, c) {
    if (!hands[p].some(x => x.id === c.id) || !playable(c)) viol.push('illegal play ' + p + ' ' + Cards.cardName(c));
    hands[p] = hands[p].filter(x => x.id !== c.id); placed[c.s][c.r] = true; last = c; started = true;
  }
  function aiChoose(p) { const pl = hands[p].filter(playable); if (pl.length && oops()) return pl[Math.floor(Math.random() * pl.length)]; return aiChoose0(p); }
  function aiChoose0(p) {
    const h = hands[p], pl2 = h.filter(playable); if (!pl2.length) return null;
    const score = c => { let v = 0; const dir = c.r <= 7 ? -1 : 1; for (let r = c.r + dir; r >= 1 && r <= 13; r += dir) { if (h.some(x => x.s === c.s && x.r === r)) v += 3; else break; } // chain we can follow
      if (c.r === 7) v -= 2; // opening a new suit helps opponents
      v += Math.abs(c.r - 7) * 0.2; v += Math.random() * 0.5; return v; };
    return pl2.reduce((b, c) => (score(c) > score(b) ? c : b));
  }
  function eliminate(p) { out[p] = true; hands[p].forEach(c => { placed[c.s][c.r] = true; }); hands[p] = []; }
  async function newGame() {
    g++; const my = g; if (pending) { pending.reject && pending.reject('cancel'); pending = null; }
    np = +ui.opt('players') || 4; limit = +ui.opt('limit') || 3; over = false; ui.live = false; started = false; last = null;
    const deck = shuffle(Cards.makeDeck()); hands = Array.from({ length: np }, () => []); deck.forEach((c, i) => hands[i % np].push(c));
    hands.forEach(h => h.sort((a, b) => SORT.indexOf(a.s) - SORT.indexOf(b.s) || a.r - b.r)); placed = [0, 1, 2, 3].map(() => Array(14).fill(false)); passes = Array(np).fill(0); out = Array(np).fill(false);
    turn = hands.findIndex(h => h.some(c => c.r === 7 && c.s === 2)); drawAll();
    try { await loop(my); } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  async function loop(my) {
    ui.markLive();
    for (;;) {
      if (out[turn]) { turn = (turn + 1) % np; continue; }
      drawAll();
      if (turn === 0) {
        const can = hands[0].some(playable); msg(can ? (started ? 'Your turn — play a highlighted card' : 'You hold the 7♦ — play it to start') : 'You cannot play — press Pass');
        const r = await new Promise((resolve, reject) => { pending = { type: can ? 'play' : 'play', resolve, reject }; drawAll(); }); pending = null;
        if (r === 'pass') { passes[0]++; msg('You pass.'); if (passes[0] > limit) { eliminate(0); return finish(my, true); } } else { lay(0, r); }
      } else {
        msg(NAMES[turn] + ' is thinking…'); await cancelable(650); const c = aiChoose(turn);
        if (c) { lay(turn, c); msg(NAMES[turn] + ' plays ' + Cards.cardName(c)); } else { passes[turn]++; msg(NAMES[turn] + ' passes (' + passes[turn] + ')'); if (passes[turn] > limit) { msg(NAMES[turn] + ' is out — cards laid on the table'); eliminate(turn); } }
        drawAll(); await cancelable(350);
      }
      drawAll();
      if (!out[turn] && !hands[turn].length) return finish(my, false);
      if (out.filter(x => !x).length === 1) return finish(my, false);
      turn = (turn + 1) % np;
    }
  }
  function humanPass() { if (pending && pending.type === 'play' && !hands[0].some(playable)) { const p = pending; pending = null; p.resolve('pass'); } else ui.toast('You can play a card — you must', 1200); }
  function finish(my, humanOut) {
    over = true; drawAll();
    let winner = humanOut ? -1 : (hands.findIndex((h, i) => !out[i] && !h.length)); if (winner < 0 && !humanOut) winner = out.findIndex(x => !x);
    const won = winner === 0; ui.record(won);
    if (humanOut) { msg('You passed too often and are out.'); ui.lose('You are out', '<p>You used up all your passes. Your cards were laid on the table.</p>'); }
    else if (won) { msg('You win! 🎉'); ui.win('You win! 7️⃣', '<p>You played your last card first.</p>'); }
    else { msg((winner >= 0 ? NAMES[winner] : 'Someone') + ' wins.'); ui.lose((winner >= 0 ? NAMES[winner] : 'The computer') + ' wins', '<p>Hold on to cards that open suits for others.</p>'); }
  }
  window.__T = { viol, get hands() { return hands; }, get placed() { return placed; }, get over() { return over; }, get pending() { return pending; }, get turn() { return turn; }, playable, get out() { return out; }, get passes() { return passes; },
    humanAct() { if (!pending) return false; const pl3 = hands[0].filter(playable); const p = pending; pending = null; p.resolve(pl3.length ? pl3[Math.floor(Math.random() * pl3.length)] : 'pass'); return true; } };
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.onNew(newGame); newGame();
};
