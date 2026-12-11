/* Crazy Eights */
Game.start = function (ui) {
  const blunder = () => ({ easy: .5, medium: .2, hard: 0 }[ui.opt('lv')] || 0), oops = () => Math.random() < blunder();
  const { shuffle, sleep, el } = SEL;
  ui.rules(`<p><b>Goal:</b> be the first to get rid of all your cards.</p>
  <ul><li>On your turn play a card that matches the top discard by <b>suit</b> or <b>rank</b>.</li>
  <li><b>Eights are wild</b>: play one any time and choose the new suit.</li>
  <li>If you can't play, click the <b>stock</b> to draw until you get a playable card. If the stock runs out you pass.</li>
  <li>Each player starts with 7 cards (5 in games with three or four players).</li></ul>`);
  ui.option('opp', 'Opponents', [['1', '1 opponent'], ['2', '2 opponents'], ['3', '3 opponents']], '2');
  const L = Cards.seats(ui.root, {});
  const seats = L.seats;
  const KEYS = { 2: ['s', 'n'], 3: ['s', 'w', 'e'], 4: ['s', 'w', 'n', 'e'] };
  const OPPN = { w: 'Anna', n: 'Björn', e: 'Katla' };
  L.box.style.height = '170px'; L.box.innerHTML = '';
  const mid = el('div', { style: 'display:flex;gap:26px;align-items:center;justify-content:center;height:100%' });
  const stockEl = el('div', { 'data-pile': 'stock', style: 'position:relative;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px' });
  const discEl = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px' });
  mid.append(stockEl, discEl); L.box.append(mid);

  let g = 0, order, hands, stock, discard, suit, turn, pending = null, over = false;
  const cancelable = ms => { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const msg = t => { L.msg.textContent = t; };
  const nameOf = i => (i === 0 ? 'You' : OPPN[order[i]]);
  const playable = c => c.r === 8 || c.s === suit || c.r === discard.at(-1).r;
  const SORT = [0, 1, 3, 2]; const rv = c => c.r;
  const sortHand = h => h.sort((a, b) => SORT.indexOf(a.s) - SORT.indexOf(b.s) || rv(a) - rv(b));

  function drawStockCard() {
    if (!stock.length) { const top = discard.pop(); stock = shuffle(discard); discard = [top]; }
    return stock.pop() || null;
  }
  function drawAll() {
    const W = Math.max(260, seats.s.root.clientWidth - 8);
    const canPlay = pending && pending.type === 'play';
    Cards.renderHand(seats.s.hand, hands[0], { width: W, legal: canPlay ? playable : null, hlLegal: canPlay,
      onClick: c => { if (pending && pending.type === 'play') { if (playable(c)) { const p = pending; pending = null; p.resolve(c); } else ui.toast('That card doesn’t match'); } } });
    ['w', 'n', 'e'].forEach(k => { seats[k].root.style.display = order.includes(k) ? '' : 'none'; });
    order.forEach((k, i) => { if (i === 0) return; Cards.miniBacks(seats[k].hand, hands[i].length, k !== 'n', 12); seats[k].name.textContent = OPPN[k]; seats[k].sub.textContent = hands[i].length + ' cards'; });
    seats.s.name.textContent = 'You';
    stockEl.innerHTML = ''; const b = Cards.backEl(true); b.style.setProperty('--cw', '62px'); stockEl.append(b, el('small', { text: 'Stock · ' + stock.length }));
    discEl.innerHTML = ''; const top = discard.at(-1); const c = Cards.cardEl(top, true, true); c.style.setProperty('--cw', '62px'); c.classList.add('small');
    discEl.append(c, el('small', { html: top.r === 8 || suit !== top.s ? 'Suit: <b style="font-size:1.2em">' + Cards.SUITS[suit] + '</b>' : '&nbsp;' }));
    stockEl.style.opacity = pending && pending.type === 'play' && !hands[0].some(playable) ? 1 : .85;
    ui.showScore([['Your cards', hands[0].length]]);
  }
  new ResizeObserver(() => { if (hands) drawAll(); }).observe(L.felt);
  stockEl.addEventListener('click', () => { if (pending && pending.type === 'play') { if (hands[0].some(playable)) ui.toast('You have a playable card'); else { const p = pending; pending = null; p.resolve('draw'); } } });
  const turnMark = p => order.forEach((k, i) => seats[k].name.classList.toggle('turn', i === p));
  function chooseSuit() {
    const mine = g; return new Promise((resolve, reject) => {
      L.actions.innerHTML = ''; msg('Choose a suit');
      [0, 1, 2, 3].forEach(s => { const b = el('button', { class: 'btn', text: Cards.SUITS[s], style: 'font-size:1.6rem;min-width:64px;' + (Cards.isRed(s) ? 'color:#d11a3a' : ''), onclick: () => { L.actions.innerHTML = ''; resolve(s); } }); L.actions.append(b); });
      pending = { type: 'suit', reject };
    }).finally(() => { if (mine === g) { pending = null; } });
  }
  function aiPick(h) { if (oops()) { const pl = h.filter(playable); if (pl.length) return pl[Math.floor(Math.random() * pl.length)]; } return aiPick0(h); }
  function aiPick0(h) {
    const pl = h.filter(playable), non8 = pl.filter(c => c.r !== 8);
    const cnt = s => h.filter(c => c.s === s && c.r !== 8).length;
    if (non8.length) return non8.reduce((b, c) => (cnt(c.s) * 3 + (c.r === discard.at(-1).r ? 0 : 1) > cnt(b.s) * 3 + (b.r === discard.at(-1).r ? 0 : 1) ? c : b));
    return pl[0] || null;
  }
  function aiSuit(h) { const cnt = [0, 0, 0, 0]; h.forEach(c => { if (c.r !== 8) cnt[c.s]++; }); return cnt.indexOf(Math.max(...cnt)); }
  const viol = []; window.__T = { viol };
  function place(p, c, newSuit) {
    if (!playable(c) || !hands[p].some(x => x.id === c.id)) viol.push('illegal play by ' + p + ': ' + Cards.cardName(c));
    hands[p] = hands[p].filter(x => x.id !== c.id); discard.push(c); suit = c.r === 8 ? newSuit : c.s;
  }

  async function newGame() {
    g++; const my = g; if (pending) { pending.reject && pending.reject('cancel'); pending = null; }
    const n = 1 + (+ui.opt('opp') || 2); order = KEYS[n]; over = false; ui.live = false; L.actions.innerHTML = '';
    const deck = shuffle(Cards.makeDeck()); const per = n === 2 ? 7 : 5;
    hands = order.map(() => deck.splice(0, per)); sortHand(hands[0]);
    stock = deck; discard = [];
    let first = stock.pop(); while (first.r === 8) { stock.unshift(first); first = stock.pop(); }
    discard.push(first); suit = first.s; turn = 0; turnMark(-1); drawAll();
    try { await loop(my); } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  async function loop(my) {
    ui.markLive();
    for (;;) {
      turnMark(turn); drawAll();
      if (turn === 0) {
        for (;;) {
          msg(hands[0].some(playable) ? 'Your turn — play a card' : (stock.length || discard.length > 1 ? 'No match — click the stock to draw' : 'No cards to play — passing'));
          if (!hands[0].some(playable) && !stock.length && discard.length <= 1) { await cancelable(900); break; }
          const r = await new Promise((resolve, reject) => { pending = { type: 'play', resolve, reject }; drawAll(); }); pending = null;
          if (r === 'draw') { const c = drawStockCard(); if (c) { hands[0].push(c); sortHand(hands[0]); } drawAll(); await cancelable(250); continue; }
          let ns = r.s; if (r.r === 8) { drawAll(); ns = await chooseSuit(); }
          place(0, r, ns); sortHand(hands[0]); L.actions.innerHTML = ''; break;
        }
      } else {
        msg(nameOf(turn) + ' is thinking…'); await cancelable(700);
        let c = aiPick(hands[turn]);
        while (!c) { const d = drawStockCard(); if (!d) break; hands[turn].push(d); drawAll(); await cancelable(350); c = aiPick(hands[turn]); }
        if (c) { place(turn, c, c.r === 8 ? aiSuit(hands[turn]) : c.s); msg(nameOf(turn) + ' plays ' + Cards.cardName(c) + (c.r === 8 ? ' and picks ' + Cards.SUITS[suit] : '')); }
        else msg(nameOf(turn) + ' passes');
        drawAll(); await cancelable(500);
      }
      drawAll();
      if (!hands[turn].length) {
        turnMark(-1); over = true; const won = turn === 0;
        const pts = hands.reduce((s, h, i) => s + (i ? h.reduce((a, c) => a + (c.r === 8 ? 50 : c.r > 10 ? 10 : c.r), 0) : 0), 0);
        ui.record(won, { metric: won ? pts : null, label: 'Best points won' });
        msg(won ? 'You win! 🎉' : nameOf(turn) + ' wins.');
        if (won) ui.win('You win! 8️⃣', `<p>You emptied your hand and scored <b>${pts}</b> from your opponents' cards.</p>`); else ui.lose(nameOf(turn) + ' wins', '<p>Better luck next time!</p>');
        return;
      }
      turn = (turn + 1) % order.length;
    }
  }
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.onNew(newGame); newGame();
};
