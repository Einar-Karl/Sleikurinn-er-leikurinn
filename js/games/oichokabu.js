/* Oicho-Kabu — Japanese card game with flower cards 1–10: get as close to 9 (kabu) as you can; only the last digit counts */
Game.start = function (ui) {
  const { el, msg, lab, sleep, shuffle } = SEL; ui.rules('');
  ui.css(`.ok{background:radial-gradient(ellipse at 50% 30%,#4e342e,#2b1a14);border-radius:16px;padding:12px;color:#fff;display:flex;flex-direction:column;gap:10px;user-select:none;-webkit-user-select:none}
  .ok-top{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
  .ok-pill{font:800 1.1rem system-ui;background:rgba(0,0,0,.3);border-radius:999px;padding:4px 14px}
  .ok-hand{background:rgba(0,0,0,.2);border-radius:12px;padding:8px;display:flex;flex-direction:column;gap:6px;align-items:center}
  .ok-hand h3{margin:0;font-size:1rem;display:flex;gap:10px;align-items:center}
  .ok-val{background:#ffd54a;color:#3e2723;border-radius:999px;padding:1px 10px;font-weight:900}
  .ok-cards{display:flex;gap:8px;min-height:calc(var(--oc)*1.55);justify-content:center}
  .ok{--oc:min(20vw,78px)}
  .ok-c{width:var(--oc);height:calc(var(--oc)*1.55);border-radius:8px;background:#1a1a1a;border:3px solid #c62828;display:flex;flex-direction:column;align-items:center;justify-content:space-around;box-shadow:0 3px 6px rgba(0,0,0,.5)}
  .ok-c .k{font:900 calc(var(--oc)*.5)/1 'Hiragino Mincho ProN','Yu Mincho',serif;color:#fff}
  .ok-c .f{font-size:calc(var(--oc)*.34)}.ok-c .d{font:800 calc(var(--oc)*.2)/1 system-ui;color:#ffcdd2}
  .ok-c.back{background:repeating-linear-gradient(45deg,#b71c1c 0 6px,#7f0000 6px 12px);border-color:#fff}.ok-c.back *{display:none}
  .ok-c.new{animation:okIn .3s ease-out}@keyframes okIn{from{transform:translateY(-20px);opacity:0}}
  .ok-bets{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}.ok-bets button.on{outline:3px solid #ffd54a}
  .ok-chip{border-radius:50%!important;width:56px;height:56px;padding:0!important;font-weight:800}
  .ok-act{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;min-height:46px}.ok-act .btn{min-width:120px;font-size:1.1rem}`);
  ui.option('rounds', 'Game length', [['10', '10 rounds'], ['20', '20 rounds']], '10');
  const START = 1000, CHIPS = [10, 50, 100, 250], KANJI = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'], FLOWER = ['', '🌲', '🌺', '🌸', '🪻', '🪷', '🦋', '🐗', '🌕', '🍶', '🍁'];
  const NAME = ['Buta', 'Pin', 'Nizō', 'Santa', 'Yotsuya', 'Goke', 'Roppō', 'Shichiken', 'Oicho', 'Kabu'], KANA = ['ブタ', 'ピン', 'ニゾー', 'サンタ', 'ヨツヤ', 'ゴケ', 'ロッポー', 'シチケン', 'オイチョ', 'カブ'];
  const coinsEl = el('div', { class: 'ok-pill' }), roundEl = el('div', { class: 'ok-pill' });
  const mkHand = t => { const h3 = el('h3'), row = el('div', { class: 'ok-cards' }); return { box: el('div', { class: 'ok-hand' }, h3, row), h3, row, t }; };
  const dealerH = mkHand('Dealer'), meH = mkHand('You'), betsEl = el('div', { class: 'ok-bets' }), actEl = el('div', { class: 'ok-act' });
  ui.root.append(el('div', { class: 'ok' }, el('div', { class: 'ok-top' }, coinsEl, roundEl), dealerH.box, meH.box, betsEl, actEl));
  let gen = 0, coins, bet, round, deck, mine, dealer, phase, over, shown;
  const wait = ms => { const g = gen; return sleep(window.__fast ? 0 : ms).then(() => { if (g !== gen) throw 'cancel'; }); };
  const value = cs => cs.reduce((a, c) => a + c, 0) % 10;
  const arashi = cs => cs.length === 3 && cs[0] === cs[1] && cs[1] === cs[2];
  const vname = cs => arashi(cs) ? lab('Arashi (three of a kind)') : `${value(cs)} · ${NAME[value(cs)]}${SEL.getLang() === 'ja' ? '' : ' (' + KANA[value(cs)] + ')'}`;
  function card(v, back, isNew) { const e = el('div', { class: 'ok-c' + (back ? ' back' : '') + (isNew ? ' new' : '') }); if (!back) e.append(el('span', { class: 'd', text: String(v) }), el('span', { class: 'k', text: KANJI[v] }), el('span', { class: 'f', text: FLOWER[v] })); return e; }
  function newGame() { gen++; coins = START; bet = 50; round = 0; over = false; ui.live = false; nextRound(); }
  function nextRound() {
    round++; if (!deck || deck.length < 12) { deck = []; for (let v = 1; v <= 10; v++) for (let k = 0; k < 4; k++) deck.push(v); shuffle(deck); }
    mine = []; dealer = []; phase = 'bet'; shown = false; if (bet > coins) bet = CHIPS.filter(c => c <= coins).pop() || coins;
    draw(); ui.status(msg('Round {}: choose your stake, then tap Deal.').replace('{}', round));
  }
  function draw(newIdx) {
    coinsEl.textContent = '🪙 ' + coins; roundEl.textContent = msg('Round {} of {}').replace('{}', round).replace('{}', ui.opt('rounds'));
    const fill = (H, cs, hide) => { H.row.innerHTML = ''; cs.forEach((v, i) => H.row.append(card(v, hide, newIdx && newIdx[0] === H && newIdx[1] === i))); H.h3.innerHTML = ''; H.h3.append(el('span', { text: lab(H.t) })); if (cs.length && !hide) H.h3.append(el('span', { class: 'ok-val', text: vname(cs) })); };
    fill(dealerH, dealer, !shown); fill(meH, mine, false);
    betsEl.innerHTML = ''; actEl.innerHTML = '';
    if (over) return;
    if (phase === 'bet') {
      CHIPS.forEach(c => betsEl.append(el('button', { class: 'btn ok-chip' + (c === bet ? ' on' : ''), text: String(c), disabled: c > coins, onclick: () => { bet = c; draw(); } })));
      actEl.append(el('button', { class: 'btn', text: '🎴 ' + lab('Deal'), onclick: deal }));
    } else if (phase === 'me') {
      const v = value(mine);
      actEl.append(el('button', { class: 'btn', text: '➕ ' + lab('Take a card'), disabled: v >= 7, onclick: () => hit() }), el('button', { class: 'btn', text: '✋ ' + lab('Stand'), disabled: v <= 3, onclick: () => stand() }));
    }
  }
  async function deal() {
    if (phase !== 'bet' || bet > coins) return; ui.markLive(); coins -= bet; phase = 'deal';
    try {
      for (let i = 0; i < 2; i++) { await wait(300); mine.push(deck.pop()); draw([meH, mine.length - 1]); await wait(300); dealer.push(deck.pop()); draw([dealerH, dealer.length - 1]); }
      phase = 'me'; const v = value(mine); draw();
      ui.status(v <= 3 ? msg('You have {}. With 3 or less you must take a card.').replace('{}', v) : v >= 7 ? msg('You have {}. With 7 or more you stand.').replace('{}', v) : msg('You have {}. Take a third card, or stand?').replace('{}', v));
      if (v >= 7) { await wait(700); stand(); }
    } catch (e) { if (e !== 'cancel') throw e; }
  }
  async function hit() { if (phase !== 'me' || value(mine) >= 7) return; mine.push(deck.pop()); phase = 'x'; draw([meH, 2]); try { await wait(500); stand(); } catch (e) { if (e !== 'cancel') throw e; } }
  async function stand() {
    if (phase !== 'me' && phase !== 'x') return; if (phase === 'me' && value(mine) <= 3) return; phase = 'dealer'; shown = true; draw();
    try {
      await wait(700); if (value(dealer) <= 5) { ui.status('The dealer takes a card.'); dealer.push(deck.pop()); draw([dealerH, 2]); await wait(800); }
      settle();
    } catch (e) { if (e !== 'cancel') throw e; }
  }
  // Arashi beats everything; otherwise higher last digit wins; a tie gives the stake back
  async function settle() {
    const a = arashi(mine), b = arashi(dealer), vm = value(mine), vd = value(dealer);
    const res = a && !b ? 1 : b && !a ? -1 : a && b ? Math.sign(mine[0] - dealer[0]) : Math.sign(vm - vd);
    const pay = res > 0 ? bet * (a ? 3 : 2) : res === 0 ? bet : 0; coins += pay; phase = 'done'; draw();
    if (res > 0) { ui.status(msg('You win {} coins!').replace('{}', pay - bet)); ui.toast(a ? 'Arashi! Paid 2 to 1.' : 'You win this round!'); }
    else if (res === 0) ui.status('A tie — you get your stake back.'); else ui.status('The dealer wins this round.');
    try { await wait(1600); if (coins <= 0 || round >= +ui.opt('rounds')) return finish(); nextRound(); } catch (e) { if (e !== 'cancel') throw e; }
  }
  function finish() {
    over = true; draw(); const won = coins > START; ui.record(won, { metric: coins, label: 'Most coins' });
    const body = `<p>${msg('You finish with {} coins (you started with {}).').replace('{}', coins).replace('{}', START)}</p>`;
    if (won) { ui.confetti && ui.confetti(); ui.win('You win! 🎉', body); } else ui.lose(coins <= 0 ? 'Out of coins' : 'Better luck next time', body);
  }
  window.__ok = { get coins() { return coins; }, get round() { return round; }, get phase() { return phase; }, get over() { return over; }, get mine() { return mine; }, get dealer() { return dealer; }, deal, hit, stand, value };
  ui.onNew(newGame); newGame();
};
