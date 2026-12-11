/* Daifugō / Daihinmin (大富豪) */
Game.start = function (ui) {
  const blunder = () => ({ easy: .5, medium: .2, hard: 0 }[ui.opt('lv')] || 0), oops = () => Math.random() < blunder();
  const { el, shuffle, sleep } = SEL;
  ui.rules(`<p><b>Goal:</b> get rid of all your cards as early as possible. The first one out is the <b>Daifugō</b> (Millionaire), the last is the <b>Daihinmin</b> (Beggar).</p>
  <ul><li><b>Card strength</b> (weak → strong): 3 4 5 6 7 8 9 10 J Q K A <b>2</b>.</li>
  <li>The leader plays 1–4 cards of the <b>same rank</b>. Everyone else must beat it with the <b>same number of cards</b> of a higher rank — or pass.</li>
  <li>When all other players pass, the pile is cleared and the last player to play leads again.</li>
  <li><b>8-cut (8切り):</b> an 8 clears the pile at once and you lead again.</li>
  <li><b>Revolution (革命):</b> playing four of a kind reverses the strength order (3 becomes the strongest) until the next revolution.</li>
  <li>Tap cards to select them, then press <b>Play</b>. Cards that cannot be part of a legal play are dimmed.</li></ul>`);
  ui.css(`.dfc{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;min-height:90px}
  .dfc .tag{font-size:.8rem;font-weight:700;background:rgba(0,0,0,.35);padding:2px 10px;border-radius:999px}
  .dfc .tag.rev{background:#d32f2f}
  .dfbtn{display:flex;gap:10px;justify-content:center}`);
  const L = Cards.seats(ui.root, {}); const seats = L.seats;
  const NAMES = ['You', 'Haruto', 'Minji', 'Yuna']; const KEY = ['s', 'w', 'n', 'e'];
  L.box.style.height = '190px'; L.box.innerHTML = ''; const mid = el('div', { class: 'dfc' }); L.box.append(mid);
  const playBtn = el('button', { class: 'btn primary', text: 'Play', onclick: () => humanPlay() }), passBtn = el('button', { class: 'btn', text: 'Pass', onclick: () => humanPass() });
  const dfbtn = el('div', { class: 'dfbtn' }, playBtn, passBtn); L.actions.append(dfbtn);
  let g = 0, hands, pile, rev, turn, lastP, passed, finished, pending = null, over = false, sel = new Set(), humanDone = false;
  const viol = [];
  const cancelable = ms => { const my = g; return sleep(humanDone ? 5 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const str = r => (r + 10) % 13; const beats = (a, b) => (rev ? str(a) < str(b) : str(a) > str(b)); // a beats b
  const msg = t => { L.msg.textContent = t; };
  const alive = () => hands.map((h, i) => i).filter(i => hands[i].length > 0);
  const countRank = (h, r) => h.filter(c => c.r === r).length;
  const valid = (h, cards) => { if (!cards.length) return false; const r = cards[0].r; if (!cards.every(c => c.r === r)) return false; if (!cards.every(c => h.some(x => x.id === c.id))) return false; if (new Set(cards.map(c => c.id)).size !== cards.length) return false; if (!pile) return true; return cards.length === pile.cards.length && beats(r, pile.cards[0].r); };
  const couldBe = (h, c) => { const n = countRank(h, c.r); if (!pile) return true; return n >= pile.cards.length && beats(c.r, pile.cards[0].r); };
  const sortHand = h => h.sort((a, b) => str(a.r) - str(b.r) || a.s - b.s);
  function options(h) { const out = []; const need = pile ? pile.cards.length : 0; const by = {}; h.forEach(c => (by[c.r] = by[c.r] || []).push(c)); Object.values(by).forEach(a => { const ks = pile ? [need] : [1, 2, 3, 4].filter(k => k <= a.length); ks.forEach(k => { if (a.length >= k && (!pile || beats(a[0].r, pile.cards[0].r))) out.push(a.slice(0, k)); }); }); return out; }
  function aiChoose(p) { const op = options(hands[p]); if (op.length && oops()) return op[Math.floor(Math.random() * op.length)]; return aiChoose0(p); }
  function aiChoose0(p) {
    const h = hands[p]; const op = options(h); if (!op.length) return null;
    const left = h.length; const goOut = op.find(o => o.length === left); if (goOut) return goOut;
    const score = o => { const r = o[0].r; const s = rev ? 12 - str(r) : str(r); let v = s * 2 - o.length * 1.6; if (r === 8 && left > o.length + 1) v += 10; if (o.length === 4 && left > 4) v += 3; if (s >= 11) v += 6; return v + Math.random() * 1.2; };
    return op.reduce((b, o) => (score(o) < score(b) ? o : b));
  }
  function place(p, cards) {
    if (!valid(hands[p], cards)) viol.push('illegal play by ' + p + ': ' + cards.map(Cards.cardName).join(' '));
    const ids = new Set(cards.map(c => c.id)); hands[p] = hands[p].filter(c => !ids.has(c.id)); pile = { cards, who: p }; lastP = p; passed = new Set();
    let note = '';
    if (cards.length === 4) { rev = !rev; note = ' — REVOLUTION! 革命'; }
    return note;
  }
  const clearPile = () => { pile = null; passed = new Set(); };
  function drawAll() {
    KEY.forEach((k, i) => { seats[k].name.textContent = NAMES[i] + (finished.includes(i) ? ' · #' + (finished.indexOf(i) + 1) : ''); seats[k].name.classList.toggle('turn', i === turn && !over); });
    const canAct = pending && pending.type === 'play';
    Cards.renderHand(seats.s.hand, hands[0], { width: Math.max(260, seats.s.root.clientWidth - 8), legal: canAct ? (c => couldBe(hands[0], c)) : null, selected: sel, onClick: c => tapCard(c) });
    [1, 2, 3].forEach(i => { Cards.miniBacks(seats[KEY[i]].hand, hands[i].length, i !== 2, 13); seats[KEY[i]].sub.textContent = hands[i].length + ' cards'; });
    seats.s.sub.textContent = hands[0].length + ' cards';
    mid.innerHTML = ''; if (rev) mid.append(el('span', { class: 'tag rev', text: 'REVOLUTION 革命' }));
    if (pile) { pile.cards.forEach(c => { const e = Cards.cardEl(c, true, true); e.style.setProperty('--cw', '54px'); e.classList.add('small'); mid.append(e); }); mid.append(el('span', { class: 'tag', text: NAMES[pile.who] })); } else mid.append(el('span', { class: 'tag', text: 'Empty table' }));
    const sc = [...sel].map(id => hands[0].find(c => c.id === id)).filter(Boolean);
    playBtn.disabled = !(canAct && sc.length && valid(hands[0], sc)); passBtn.disabled = !(canAct && pile); dfbtn.style.visibility = canAct ? '' : 'hidden';
    ui.showScore([['Your cards', hands[0].length], ['Strength', rev ? '3 ▸ 2 (reversed)' : '3 ▸ 2']]);
  }
  new ResizeObserver(() => { if (hands) drawAll(); }).observe(L.felt);
  function tapCard(c) {
    if (!(pending && pending.type === 'play')) return;
    if (!couldBe(hands[0], c)) { ui.toast(pile ? 'That cannot beat the pile' : '', 900); return; }
    if (sel.has(c.id)) sel.delete(c.id); else { const cur = [...sel].map(id => hands[0].find(x => x.id === id)); if (cur.length && cur[0].r !== c.r) sel.clear(); if (pile && sel.size >= pile.cards.length) sel.clear(); sel.add(c.id); }
    drawAll();
  }
  function humanPlay() { if (!(pending && pending.type === 'play')) return; const cards = [...sel].map(id => hands[0].find(c => c.id === id)).filter(Boolean); if (!valid(hands[0], cards)) { ui.toast('That is not a legal play', 1000); return; } const p = pending; pending = null; sel.clear(); p.resolve(cards); }
  function humanPass() { if (!(pending && pending.type === 'play') || !pile) return; const p = pending; pending = null; sel.clear(); p.resolve('pass'); }
  async function newGame() {
    g++; const my = g; if (pending) { pending.reject && pending.reject('cancel'); pending = null; }
    over = false; ui.live = false; rev = false; pile = null; passed = new Set(); finished = []; sel = new Set(); humanDone = false; viol.length = 0;
    const deck = shuffle(Cards.makeDeck()); hands = [0, 1, 2, 3].map(() => []); deck.forEach((c, i) => hands[i % 4].push(c)); hands.forEach(sortHand);
    turn = hands.findIndex(h => h.some(c => c.r === 3 && c.s === 2)); if (turn < 0) turn = 0; lastP = turn; drawAll();
    try { await loop(my); } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  const nextAlive = i => { for (let k = 1; k <= 4; k++) { const j = (i + k) % 4; if (hands[j].length) return j; } return -1; };
  async function loop(my) {
    ui.markLive();
    for (;;) {
      if (alive().length <= 1) break;
      if (!hands[turn].length) { turn = nextAlive(turn); continue; }
      drawAll(); let act;
      if (turn === 0) {
        msg(pile ? 'Your turn — beat ' + pile.cards.length + ' card' + (pile.cards.length > 1 ? 's' : '') + ' or pass' : 'You lead — select cards of one rank and press Play');
        act = await new Promise((resolve, reject) => { pending = { type: 'play', resolve, reject }; drawAll(); }); pending = null;
      } else { msg(NAMES[turn] + ' is thinking…'); await cancelable(750); act = aiChoose(turn) || 'pass'; }
      if (act === 'pass') { passed.add(turn); msg((turn === 0 ? 'You pass' : NAMES[turn] + ' passes') + '.'); }
      else {
        const note = place(turn, act); const who = turn === 0 ? 'You play' : NAMES[turn] + ' plays'; msg(who + ' ' + act.map(c => Cards.cardName(c)).join(' ') + note);
        if (!hands[turn].length) { finished.push(turn); if (turn === 0) humanDone = true; }
        drawAll(); await cancelable(600);
        if (act[0].r === 8) { msg('8-cut! 8切り'); await cancelable(500); clearPile(); if (!hands[turn].length) turn = nextAlive(turn); lastP = turn; drawAll(); continue; }
      }
      // everyone else passed? (only count alive players other than lastP)
      const others = alive().filter(i => i !== lastP);
      if (pile && others.every(i => passed.has(i))) { await cancelable(400); clearPile(); turn = hands[lastP].length ? lastP : nextAlive(lastP); drawAll(); continue; }
      turn = nextAlive(turn); drawAll();
    }
    const rest = alive(); rest.forEach(i => finished.push(i)); over = true; turn = -1; drawAll();
    const rank = finished.indexOf(0) + 1; const titles = ['大富豪 Daifugō', '富豪 Fugō', '貧民 Hinmin', '大貧民 Daihinmin']; const won = rank === 1;
    ui.record(won, { metric: rank, lower: true, label: 'Best rank' }); msg('Final: ' + finished.map(i => NAMES[i]).join(' › '));
    const html = '<p>' + finished.map((i, k) => (i === 0 ? '<b>' : '') + (k + 1) + '. ' + NAMES[i] + ' — ' + titles[k] + (i === 0 ? '</b>' : '')).join('<br>') + '</p>';
    if (won) ui.win('You are the Daifugō! 👑', html); else ui.lose(rank === 2 ? 'Fugō — second place' : 'You finished #' + rank, html);
  }
  window.__T = { viol, get hands() { return hands; }, get over() { return over; }, get pending() { return pending; }, get finished() { return finished; }, get rev() { return rev; }, get pile() { return pile; }, valid, beats, str, options,
    humanAct() { if (!pending) return false; const op = options(hands[0]); const p = pending; pending = null; sel.clear(); p.resolve(op.length && (!pile || Math.random() < 0.85) ? op[Math.floor(Math.random() * op.length)] : (pile ? 'pass' : op[0])); return true; },
    setRev(v) { rev = v; }, setPile(cards) { pile = cards ? { cards, who: 1 } : null; } };
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.onNew(newGame); newGame();
};
