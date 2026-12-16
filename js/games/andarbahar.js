/* Andar Bahar — Indian card game of luck: guess on which side the card matching the middle card will land */
Game.start = function (ui) {
  const { el, msg, lab, sleep, shuffle } = SEL; ui.rules('');
  ui.css(`.ab{background:radial-gradient(ellipse at 50% 30%,#1b5e20,#0d3b12);border-radius:16px;padding:12px;color:#fff;display:flex;flex-direction:column;gap:10px;user-select:none;-webkit-user-select:none}
  .ab-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
  .ab-coins{font:800 1.15rem system-ui;background:rgba(0,0,0,.3);border-radius:999px;padding:4px 14px}
  .ab-mid{display:flex;align-items:center;justify-content:center;gap:12px}
  .ab-mid .lbl{font-weight:800;font-size:.95rem;text-align:center}
  .ab-side{background:rgba(0,0,0,.18);border-radius:12px;padding:8px;border:3px solid transparent}
  .ab-side.bet{border-color:#ffd54a}.ab-side.win{background:rgba(255,213,74,.28)}
  .ab-side h3{margin:0 0 6px;font-size:1rem;display:flex;justify-content:space-between}
  .ab-row{display:flex;flex-wrap:wrap;min-height:70px;padding-left:22px}
  .ab-row .card{margin-left:-22px;flex:none}
  .ab-row .card.hit{outline:4px solid #ffd54a;z-index:2}
  .ab-bets{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
  .ab-bets button.on{outline:3px solid #ffd54a}
  .ab-chip{border-radius:50%!important;width:56px;height:56px;padding:0!important;font-weight:800}
  .ab-go{display:flex;gap:10px;justify-content:center}
  .ab-go .btn{min-width:130px;font-size:1.1rem}`);
  ui.option('rounds', 'Game length', [['10', '10 rounds'], ['20', '20 rounds']], '10');
  ui.option('speed', 'Speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], 'normal');
  const START = 1000, CHIPS = [10, 50, 100, 250];
  const coinsEl = el('div', { class: 'ab-coins' }), roundEl = el('div', { class: 'ab-coins' });
  const jokerBox = el('div'), sides = {}, rows = {}, counts = {};
  const mkSide = k => { rows[k] = el('div', { class: 'ab-row' }); counts[k] = el('span'); sides[k] = el('div', { class: 'ab-side' }, el('h3', {}, el('span', { text: k === 'a' ? lab('Andar') + ' — ' + lab('inside') : lab('Bahar') + ' — ' + lab('outside') }), counts[k]), rows[k]); return sides[k]; };
  const betsEl = el('div', { class: 'ab-bets' }), goEl = el('div', { class: 'ab-go' });
  const root = el('div', { class: 'ab' }, el('div', { class: 'ab-top' }, coinsEl, roundEl), el('div', { class: 'ab-mid' }, el('div', { class: 'lbl', text: lab('Middle card') }), jokerBox), mkSide('a'), mkSide('b'), betsEl, goEl);
  ui.root.append(root);
  let gen = 0, coins, bet, round, deck, joker, dealt, busy, over, wins;
  const wait = ms => { const g = gen; const f = { slow: 1.6, normal: 1, fast: .45 }[ui.opt('speed')] || 1; return sleep(window.__fast ? 0 : ms * f).then(() => { if (g !== gen) throw 'cancel'; }); };
  function newGame() { gen++; coins = START; bet = 50; round = 0; wins = 0; over = false; ui.live = false; nextRound(); }
  function nextRound() {
    busy = false; round++; deck = shuffle(Cards.makeDeck()); joker = deck.pop(); dealt = { a: [], b: [] };
    if (bet > coins) bet = CHIPS.filter(c => c <= coins).pop() || coins;
    draw(); ui.status(msg('Round {}: choose your stake, then tap Andar or Bahar.').replace('{}', round));
  }
  function draw(side, hit, winSide) {
    coinsEl.textContent = '🪙 ' + coins; roundEl.textContent = msg('Round {} of {}').replace('{}', round).replace('{}', ui.opt('rounds'));
    jokerBox.innerHTML = ''; jokerBox.append(Cards.cardEl(joker, true, true));
    for (const k of ['a', 'b']) {
      rows[k].innerHTML = ''; dealt[k].forEach((c, i) => { const e = Cards.cardEl(c, true, true); if (hit && k === winSide && i === dealt[k].length - 1) e.classList.add('hit'); rows[k].append(e); });
      counts[k].textContent = dealt[k].length ? String(dealt[k].length) : ''; sides[k].classList.toggle('bet', side === k); sides[k].classList.toggle('win', winSide === k);
    }
    betsEl.innerHTML = ''; goEl.innerHTML = '';
    if (busy || over) return;
    CHIPS.forEach(c => betsEl.append(el('button', { class: 'btn ab-chip' + (c === bet ? ' on' : ''), text: String(c), disabled: c > coins, onclick: () => { bet = c; draw(); } })));
    goEl.append(el('button', { class: 'btn', text: lab('Andar') + ' (0.9 : 1)', onclick: () => play('a') }), el('button', { class: 'btn', text: lab('Bahar') + ' (1 : 1)', onclick: () => play('b') }));
  }
  async function play(side) {
    if (busy || over || bet > coins) return; ui.markLive(); busy = true; coins -= bet; draw(side);
    ui.status(msg('You bet {} on {}. Dealing…').replace('{}', bet).replace('{}', lab(side === 'a' ? 'Andar' : 'Bahar')));
    try {
      let k = 'a';
      for (;;) { await wait(550); const c = deck.pop(); dealt[k].push(c); const hit = c.r === joker.r; draw(side, hit, hit ? k : null); if (hit) break; k = k === 'a' ? 'b' : 'a'; }
      const winSide = dealt.a.length && dealt.a[dealt.a.length - 1].r === joker.r ? 'a' : 'b', won = winSide === side;
      const pay = won ? (side === 'a' ? Math.round(bet * 1.9) : bet * 2) : 0; coins += pay; if (won) wins++;
      draw(side, true, winSide); // stays busy until the next round starts
      const where = lab(winSide === 'a' ? 'Andar' : 'Bahar');
      if (won) { ui.toast(msg('{} wins — you get {} coins!').replace('{}', where).replace('{}', pay)); } else ui.toast(msg('{} wins — your stake is lost.').replace('{}', where));
      ui.status(won ? msg('The match landed on {}. You win {}!').replace('{}', where).replace('{}', pay - bet) : msg('The match landed on {}.').replace('{}', where));
      await wait(1400);
      if (coins <= 0 || round >= +ui.opt('rounds')) return finish();
      nextRound();
    } catch (e) { if (e !== 'cancel') throw e; }
  }
  function finish() {
    over = true; busy = false; draw(); const won = coins > START;
    ui.record(won, { metric: coins, label: 'Most coins' });
    const body = `<p>${msg('You finish with {} coins (you started with {}).').replace('{}', coins).replace('{}', START)}</p>`;
    if (won) { ui.confetti && ui.confetti(); ui.win('You win! 🎉', body); } else ui.lose(coins <= 0 ? 'Out of coins' : 'Better luck next time', body);
  }
  window.__ab = { get coins() { return coins; }, get round() { return round; }, get busy() { return busy; }, get over() { return over; }, get joker() { return joker; }, get dealt() { return dealt; }, setBet: v => { bet = v; }, play };
  ui.onNew(newGame); newGame();
};
