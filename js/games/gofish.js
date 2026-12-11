/* Go Fish */
Game.start = function (ui) {
  const { shuffle, sleep, el } = SEL;
  ui.rules(`<p><b>Goal:</b> collect the most <b>books</b> — sets of four cards of the same rank.</p>
  <ul><li>On your turn, click a card in your hand to ask an opponent for every card of that rank. You must hold at least one.</li>
  <li>If they have any, they hand them over and you go again.</li>
  <li>If not, they say <b>"Go Fish!"</b> and you draw from the stock. Draw the rank you asked for and you go again; otherwise the turn passes.</li>
  <li>When you hold all four of a rank, it is laid down as a book. The game ends when all 13 books are made.</li></ul>`);
  ui.option('opp', 'Opponents', [['1', '1 opponent'], ['2', '2 opponents'], ['3', '3 opponents']], '2');
  const L = Cards.seats(ui.root, {});
  const seats = L.seats;
  const KEYS = { 2: ['s', 'n'], 3: ['s', 'w', 'e'], 4: ['s', 'w', 'n', 'e'] };
  const OPPN = { w: 'Anna', n: 'Björn', e: 'Katla' };
  L.box.innerHTML = ''; L.box.style.height = '150px';
  const mid = el('div', { style: 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;height:100%' });
  const stockEl = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px' });
  const logEl = el('div', { style: 'font-size:.82rem;line-height:1.35;text-align:center;opacity:.95;min-height:64px' });
  mid.append(stockEl, logEl); L.box.append(mid);
  const RL = Cards.RL;

  let g = 0, order, hands, books, stock, turn, pending = null, known, log = [];
  const cancelable = ms => { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const msg = t => { L.msg.textContent = t; };
  const nameOf = i => (i === 0 ? 'You' : OPPN[order[i]]);
  const say = t => { log.push(t); if (log.length > 4) log.shift(); logEl.innerHTML = log.map(x => '<div>' + x + '</div>').join(''); };
  const sortHand = h => h.sort((a, b) => a.r - b.r || a.s - b.s);
  const total = () => books.reduce((s, b) => s + b.length, 0);

  function drawAll(sel) {
    const W = Math.max(260, seats.s.root.clientWidth - 8);
    const canAsk = pending && pending.type === 'ask';
    Cards.renderHand(seats.s.hand, hands[0], { width: W, selected: sel ? new Set(hands[0].filter(c => c.r === sel).map(c => c.id)) : null, hlLegal: canAsk, legal: canAsk ? () => true : null,
      onClick: c => { if (pending && pending.type === 'ask') { const p = pending; pending = null; p.resolve(c.r); } } });
    ['w', 'n', 'e'].forEach(k => { seats[k].root.style.display = order.includes(k) ? '' : 'none'; });
    order.forEach((k, i) => {
      if (i) { Cards.miniBacks(seats[k].hand, hands[i].length, k !== 'n', 12); seats[k].name.textContent = OPPN[k]; seats[k].sub.textContent = hands[i].length + ' cards'; }
      const sub = seats[k].sub; const bk = books[i].length;
      sub.textContent = (i ? hands[i].length + ' cards · ' : '') + bk + (bk === 1 ? ' book' : ' books') + (bk ? ' (' + books[i].map(r => RL[r]).join(' ') + ')' : '');
    });
    stockEl.innerHTML = ''; if (stock.length) { const b = Cards.backEl(true); b.style.setProperty('--cw', '54px'); stockEl.append(b); }
    stockEl.append(el('small', { text: stock.length ? 'Stock · ' + stock.length : 'Stock empty' }));
    ui.showScore([['Your books', books[0].length], ['Total', total() + '/13']]);
  }
  new ResizeObserver(() => { if (hands) drawAll(); }).observe(L.felt);
  const turnMark = p => order.forEach((k, i) => seats[k].name.classList.toggle('turn', i === p));

  function checkBooks(p) {
    const cnt = {}; hands[p].forEach(c => { cnt[c.r] = (cnt[c.r] || 0) + 1; });
    const out = [];
    for (const r in cnt) if (cnt[r] === 4) { hands[p] = hands[p].filter(c => c.r !== +r); books[p].push(+r); out.push(+r); for (const k in known) known[k].delete(+r); }
    return out;
  }
  function refill(p) { // empty hand draws
    const n = Math.min(order.length > 2 ? 5 : 7, stock.length);
    for (let i = 0; i < n; i++) hands[p].push(stock.pop());
    sortHand(hands[p]); checkBooks(p);
  }

  async function newGame() {
    g++; const my = g; if (pending) { pending.reject && pending.reject('cancel'); pending = null; }
    const n = 1 + (+ui.opt('opp') || 2); order = KEYS[n]; L.actions.innerHTML = ''; log = []; logEl.innerHTML = ''; ui.live = false;
    const deck = shuffle(Cards.makeDeck()); const per = n === 2 ? 7 : 5;
    hands = order.map(() => deck.splice(0, per).map(c => c)); stock = deck; books = order.map(() => []);
    known = {}; for (let i = 0; i < n; i++) known[i] = new Set();
    hands.forEach((h, i) => { sortHand(h); checkBooks(i); });
    turn = 0; turnMark(-1); drawAll();
    try { await loop(my); } catch (e) { if (e !== 'cancel') console.error(e); }
  }

  function ask() { const mine = g; return new Promise((resolve, reject) => { pending = { type: 'ask', resolve, reject }; }).finally(() => { if (mine === g) { pending = null; } }); }
  function pickTarget() {
    const mine = g; return new Promise((resolve, reject) => {
      L.actions.innerHTML = '';
      for (let i = 1; i < order.length; i++) L.actions.append(el('button', { class: 'btn', text: 'Ask ' + nameOf(i) + ' (' + hands[i].length + ')', disabled: !hands[i].length && false, onclick: () => { L.actions.innerHTML = ''; resolve(i); } }));
      pending = { type: 'target', reject };
    }).finally(() => { if (mine === g) { pending = null; } });
  }

  async function loop(my) {
    ui.markLive();
    let guard = 0;
    for (;;) {
      if (total() >= 13) break;
      const p = turn; turnMark(p);
      if (!hands[p].length) { if (stock.length) { refill(p); drawAll(); await cancelable(300); } if (!hands[p].length) { // nothing to do
        if (hands.every(h => !h.length) || ++guard > 12) break; turn = (turn + 1) % order.length; continue; } }
      guard = 0;
      let extra = true;
      while (extra && hands[p].length && total() < 13) {
        extra = false; let rank, target;
        if (p === 0) {
          msg('Your turn — click a card to ask for its rank'); drawAll();
          rank = await ask(); drawAll(rank);
          const opts = order.map((k, i) => i).filter(i => i > 0);
          target = opts.length === 1 ? opts[0] : await pickTarget();
        } else {
          msg(nameOf(p) + ' is thinking…'); await cancelable(750);
          const counts = {}; hands[p].forEach(c => { counts[c.r] = (counts[c.r] || 0) + 1; });
          const ranks = Object.keys(counts).map(Number);
          const others = order.map((k, i) => i).filter(i => i !== p);
          // prefer a rank + opponent we know holds it
          let best = null;
          for (const r of ranks) for (const o of others) if (known[o].has(r) && hands[o].some(c => c.r === r)) { const sc = counts[r] + 5; if (!best || sc > best.sc) best = { r, o, sc }; }
          if (best) { rank = best.r; target = best.o; }
          else { rank = ranks.reduce((b, r) => (counts[r] + Math.random() * .9 > counts[b] + Math.random() * .9 ? r : b)); target = others.filter(o => hands[o].length)[0] ?? others[0]; const cand = others.filter(o => hands[o].length); if (cand.length) target = cand[SEL.rand(cand.length)]; }
        }
        known[p].add(rank);
        say(`${nameOf(p)} ask${p ? 's' : ''} ${nameOf(target)} for <b>${RL[rank]}s</b>`);
        const got = hands[target].filter(c => c.r === rank);
        if (got.length) {
          hands[target] = hands[target].filter(c => c.r !== rank); hands[p].push(...got); sortHand(hands[p]); known[target].delete(rank);
          say(`→ ${nameOf(target)} ${target ? 'gives' : 'give'} ${got.length} card${got.length > 1 ? 's' : ''}!`);
          const b = checkBooks(p); if (b.length) say(`📚 ${nameOf(p)} complete${p ? 's' : ''} a book of ${RL[b[0]]}s`);
          if (!hands[target].length && stock.length) { refill(target); }
          drawAll(); await cancelable(900); extra = true;
        } else {
          say(`→ <i>Go Fish!</i>`); drawAll(); await cancelable(600);
          if (stock.length) {
            const c = stock.pop(); hands[p].push(c); sortHand(hands[p]);
            const lucky = c.r === rank; if (p === 0) say(`You drew ${Cards.cardName(c)}${lucky ? ' — just what you wanted!' : ''}`); else if (lucky) say(`${nameOf(p)} fished the rank they wanted!`);
            const b = checkBooks(p); if (b.length) say(`📚 ${nameOf(p)} complete${p ? 's' : ''} a book of ${RL[b[0]]}s`);
            if (lucky) extra = true;
            drawAll(); await cancelable(700);
          }
        }
        if (!hands[p].length && stock.length) { refill(p); drawAll(); extra = true; }
      }
      turn = (turn + 1) % order.length;
    }
    turnMark(-1);
    const max = Math.max(...books.map(b => b.length)); const winners = books.map((b, i) => (b.length === max ? i : -1)).filter(i => i >= 0);
    const won = winners.length === 1 && winners[0] === 0, tie = winners.includes(0) && winners.length > 1;
    ui.record(won, { metric: books[0].length, label: 'Most books' });
    const table = '<p>' + order.map((k, i) => `${nameOf(i)}: <b>${books[i].length}</b> books`).join('<br>') + '</p>';
    msg(won ? 'You win! 🐟' : tie ? 'It’s a tie!' : nameOf(winners[0]) + ' wins.');
    if (won) ui.win('You win! 🐟', table); else ui.lose(tie ? 'A tie!' : nameOf(winners[0]) + ' wins', table);
  }
  ui.onNew(newGame); newGame();
};
