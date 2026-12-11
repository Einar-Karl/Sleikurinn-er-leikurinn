/* Blackjack — 6-deck shoe, dealer stands on all 17s, blackjack pays 3:2 */
Game.start = function (ui) {
  const { shuffle, sleep, store, el } = SEL;
  ui.rules(`<p><b>Goal:</b> get closer to <b>21</b> than the dealer without going over.</p>
  <ul><li>Number cards are worth their number, J/Q/K are 10, and an Ace is 1 or 11.</li>
  <li><b>Hit</b> to take a card, <b>Stand</b> to stop, <b>Double</b> to double your bet and take exactly one more card, <b>Split</b> a pair into two hands (one split per round).</li>
  <li>A natural <b>Blackjack</b> pays <b>3:2</b>. Winning pays 1:1. The dealer must hit to 16 and stands on all 17s.</li>
  <li>Split aces receive only one card each. No insurance or surrender.</li>
  <li>Start with 1000 chips. Choose a bet with the chips, then press Deal.</li></ul>`);
  ui.css(`.bj{padding:14px 10px 18px}.bj .lab{font-weight:700;text-align:center;margin:4px 0}.bj .lab small{opacity:.8;font-weight:500;margin-left:6px}
  .bj .row{display:flex;flex-wrap:wrap;gap:18px;justify-content:center;min-height:120px;align-items:flex-start}
  .bj .hand{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 8px;border-radius:12px;min-width:120px}
  .bj .hand.act{background:rgba(255,213,74,.18);box-shadow:0 0 0 2px #ffd54a}
  .bj .cards{display:flex;min-height:96px;align-items:flex-start}
  .bj .res{font-weight:800;min-height:20px}.bj .res.win{color:#8dff9c}.bj .res.lose{color:#ff9a9a}
  .bj .bank{display:flex;justify-content:center;gap:22px;margin:8px 0;font-weight:700}`);
  const root = el('div', { class: 'felt bj' });
  root.innerHTML = `<div class="lab">Dealer <small id="dt"></small></div><div class="row"><div class="hand"><div class="cards" id="dh"></div></div></div>
  <div class="msgbar" id="bm"></div><div class="row" id="ph"></div>
  <div class="bank"><span>Bankroll: <span id="bk"></span></span><span>Bet: <span id="bt"></span></span></div>
  <div class="chips" id="chips"></div><div class="actions" id="acts"></div>`;
  ui.root.append(root);
  const $ = s => root.querySelector(s);
  const val = cards => { let t = 0, a = 0; cards.forEach(c => { if (c.r === 1) { a++; t += 11; } else t += Math.min(10, c.r); }); while (t > 21 && a) { t -= 10; a--; } return { t, soft: a > 0 }; };
  const isBJ = h => h.cards.length === 2 && val(h.cards).t === 21 && !h.split;
  let g = 0, shoe = [], bank = store.get('bj.bank', 1000), bet = 0, lastBet = 0, hands = [], dealer = [], active = 0, phase = 'bet', hole = true, resolveAct = null;
  if (bank < 5) bank = 1000;
  const cancelable = ms => { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); };

  let fixedShoe = false;
  function draw() { if (!fixedShoe && shoe.length < 60) shoe = shuffle(Cards.makeDeck(6)); return shoe.pop(); }
  function showCards(container, cards, hideSecond) {
    container.innerHTML = '';
    const n = cards.length, cw = Math.min(70, Math.max(46, Math.floor((root.clientWidth - 40) / Math.max(4, n + 2))));
    cards.forEach((c, i) => {
      const e = hideSecond && i === 1 ? Cards.backEl(true) : Cards.cardEl(c, true, true);
      e.style.setProperty('--cw', cw + 'px'); if (cw < 52 && !(hideSecond && i === 1)) e.classList.add('small');
      if (i) e.style.marginLeft = (-cw * .45) + 'px';
      container.append(e);
    });
  }
  function render() {
    $('#bk').textContent = bank; $('#bt').textContent = bet;
    showCards($('#dh'), dealer, hole && phase !== 'bet' && phase !== 'done' && dealer.length > 1);
    const dv = val(dealer); $('#dt').textContent = dealer.length ? (hole && phase !== 'done' ? (dealer.length > 1 ? '' : '') : dv.t + (dv.soft && dv.t < 21 ? ' (soft)' : '')) : '';
    const ph = $('#ph'); ph.innerHTML = '';
    hands.forEach((h, i) => {
      const d = el('div', { class: 'hand' + (phase === 'play' && i === active ? ' act' : '') });
      const cs = el('div', { class: 'cards' }); showCards(cs, h.cards, false);
      const v = val(h.cards);
      d.append(cs, el('div', { class: 'lab', html: `${v.t}${v.soft && v.t < 21 ? ' (soft)' : ''}<small>bet ${h.bet}${h.doubled ? ' (doubled)' : ''}</small>` }), el('div', { class: 'res ' + (h.cls || ''), text: h.res || '' }));
      ph.append(d);
    });
    const acts = $('#acts'), chips = $('#chips'); acts.innerHTML = ''; chips.innerHTML = '';
    if (phase === 'bet') {
      [5, 25, 100, 500].forEach(v => { const c = el('button', { class: 'chip c' + v, text: v, onclick: () => { if (bet + v <= bank) { bet += v; render(); } } }); if (bet + v > bank) c.disabled = true; chips.append(c); });
      acts.append(el('button', { class: 'btn', text: 'Clear', onclick: () => { bet = 0; render(); } }),
        el('button', { class: 'btn', text: 'Rebet', disabled: !lastBet || lastBet > bank, onclick: () => { bet = lastBet; render(); } }),
        el('button', { class: 'btn primary', text: 'Deal', disabled: bet < 5, onclick: deal }));
    } else if (phase === 'play') {
      const h = hands[active], can2 = h.cards.length === 2 && bank >= h.bet;
      acts.append(el('button', { class: 'btn primary', text: 'Hit', onclick: () => act('hit') }), el('button', { class: 'btn', text: 'Stand', onclick: () => act('stand') }),
        el('button', { class: 'btn', text: 'Double', disabled: !can2, onclick: () => act('double') }),
        el('button', { class: 'btn', text: 'Split', disabled: !(can2 && hands.length === 1 && Math.min(10, h.cards[0].r) === Math.min(10, h.cards[1].r)), onclick: () => act('split') }));
    } else if (phase === 'done') {
      acts.append(el('button', { class: 'btn primary', text: bank < 5 ? 'Reset bankroll' : 'Next round', onclick: () => { if (bank < 5) { bank = 1000; store.set('bj.bank', bank); } toBet(); } }));
    }
    ui.showScore([['Bankroll', bank]]);
  }
  function toBet() { phase = 'bet'; hands = []; dealer = []; hole = true; bet = Math.min(lastBet, bank) >= 5 ? Math.min(lastBet, bank) : 0; $('#bm').textContent = 'Place your bet'; ui.status('Choose your bet with the chips, then press Deal.'); render(); }
  function act(a) { if (resolveAct) { const r = resolveAct; resolveAct = null; r(a); } }
  function waitAct() { return new Promise(r => { resolveAct = r; }); }

  async function deal() {
    const my = g; ui.markLive(); lastBet = bet; bank -= bet; store.set('bj.bank', bank);
    hands = [{ cards: [], bet, doubled: false }]; dealer = []; hole = true; phase = 'deal'; active = 0; bet = 0;
    $('#bm').textContent = ''; ui.status('Dealing…');
    try {
      for (let i = 0; i < 2; i++) { hands[0].cards.push(draw()); render(); await cancelable(260); dealer.push(draw()); render(); await cancelable(260); }
      const up = dealer[0], dBJ = val(dealer).t === 21, pBJ = isBJ(hands[0]);
      if ((up.r === 1 || up.r >= 10) && dBJ || pBJ) { phase = 'dealer'; hole = false; render(); await cancelable(500); return settle(); }
      phase = 'play';
      for (active = 0; active < hands.length; active++) {
        const h = hands[active];
        for (;;) {
          if (val(h.cards).t >= 21 || h.stop) break;
          ui.status(hands.length > 1 ? `Playing hand ${active + 1} of ${hands.length}` : 'Your move: hit, stand, double or split.');
          $('#bm').textContent = 'Your move'; render();
          const a = await waitAct(); if (my !== g) return;
          if (a === 'hit') { h.cards.push(draw()); render(); await cancelable(200); }
          else if (a === 'stand') break;
          else if (a === 'double') { bank -= h.bet; h.bet *= 2; h.doubled = true; store.set('bj.bank', bank); h.cards.push(draw()); render(); await cancelable(500); break; }
          else if (a === 'split') {
            bank -= h.bet; store.set('bj.bank', bank);
            const c2 = h.cards.pop(); h.split = true;
            hands.push({ cards: [c2], bet: h.bet, doubled: false, split: true });
            h.cards.push(draw()); hands[1].cards.push(draw());
            if (h.cards[0].r === 1) { h.stop = true; hands[1].stop = true; }
            render(); await cancelable(300);
          }
        }
        render();
      }
      active = -1; phase = 'dealer'; hole = false; render(); await cancelable(500);
      if (hands.some(h => val(h.cards).t <= 21)) {
        while (val(dealer).t < 17) { dealer.push(draw()); render(); await cancelable(550); }
      }
      settle();
    } catch (e) { if (e !== 'cancel') throw e; }
  }
  function settle() {
    const dv = val(dealer).t, dBJ = dealer.length === 2 && dv === 21;
    let net = 0, wins = 0, losses = 0;
    hands.forEach(h => {
      const v = val(h.cards).t; let back = 0;
      if (isBJ(h) && !dBJ) { const bonus = Math.round(h.bet * 1.5); back = h.bet + bonus; h.res = 'Blackjack! +' + bonus; h.cls = 'win'; }
      else if (v > 21) { h.res = 'Bust'; h.cls = 'lose'; }
      else if (dBJ && !isBJ(h)) { h.res = 'Dealer blackjack'; h.cls = 'lose'; }
      else if (dv > 21 || v > dv) { back = h.bet * 2; h.res = 'Win +' + h.bet; h.cls = 'win'; }
      else if (v === dv) { back = h.bet; h.res = 'Push'; }
      else { h.res = 'Lose'; h.cls = 'lose'; }
      bank += back; const n = back - h.bet; net += n; if (n > 0) wins++; else if (n < 0) losses++;
    });
    store.set('bj.bank', bank);
    phase = 'done'; active = -1;
    const m = net > 0 ? `You win ${net} 🎉` : net < 0 ? `You lose ${-net}` : 'Push — bet returned';
    $('#bm').textContent = m; ui.status(m);
    ui.record(net > 0, { metric: bank, label: 'Best bankroll' });
    if (bank < 5) { $('#bm').textContent = m + ' — you are out of chips!'; }
    render();
  }

  function newGame() { g++; resolveAct = null; shoe = []; bank = 1000; store.set('bj.bank', bank); lastBet = 0; ui.live = false; toBet(); }
  ui.onNew(newGame);
  new ResizeObserver(() => { if (phase !== 'deal') render(); }).observe(root);
  window.__T = { setShoe(a) { shoe = a; fixedShoe = true; }, get bank() { return bank; }, set bank(v) { bank = v; } };
  g++; toBet();
};
