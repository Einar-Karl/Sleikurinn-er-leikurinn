/* Euchre — you + North vs West + East, 24-card deck, bowers, order up / name trump, first team to 10 */
Game.start = function (ui) {
  const { shuffle, sleep, msg: T, lab } = SEL;
  ui.rules('');
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const NAMES = ['You', 'West', 'North', 'East'], SEAT = ['s', 'w', 'n', 'e'], SUITN = ['Spades', 'Hearts', 'Diamonds', 'Clubs'];
  const L = Cards.seats(ui.root, { s: lab('You'), w: lab('West'), n: lab('North') + ' (' + T('partner') + ')', e: lab('East') });
  const seats = L.seats;
  let g = 0, hands, trick, trump, maker, tricksWon, pending = null, phase = '', score = [0, 0], dealer = 0, turnCard = null;
  const blunder = () => ({ easy: .35, medium: .1, hard: 0 }[ui.opt('lv')] || 0);
  const cancelable = ms => { const my = g; return sleep(window.__fast ? 0 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const say = t => { L.msg.textContent = T(t); };
  const clearTrick = () => SEAT.forEach(k => { seats[k].play.innerHTML = ''; });
  const sameColor = s => ({ 0: 3, 3: 0, 1: 2, 2: 1 })[s];
  const isRight = c => c.r === 11 && c.s === trump, isLeft = c => c.r === 11 && c.s === sameColor(trump);
  const suitOf = c => (trump != null && isLeft(c)) ? trump : c.s;
  // rank inside its effective suit: right 100, left 99, then A K Q (J) 10 9
  const rank = c => isRight(c) ? 100 : isLeft(c) ? 99 : (c.r === 1 ? 14 : c.r);
  const power = (c, led) => suitOf(c) === trump ? 200 + rank(c) : suitOf(c) === led ? 100 + rank(c) : rank(c);
  const sortHand = h => h.sort((a, b) => (suitOf(a) === trump) - (suitOf(b) === trump) || [0, 1, 3, 2].indexOf(suitOf(a)) - [0, 1, 3, 2].indexOf(suitOf(b)) || rank(a) - rank(b));
  function drawHands() {
    if (!hands) return; const W = Math.max(240, seats.s.root.clientWidth - 8);
    const legal = phase && pending ? new Set(pending.legal.map(c => c.id)) : null;
    Cards.renderHand(seats.s.hand, hands[0], { width: W, legal: legal ? c => legal.has(c.id) : null, hlLegal: !!legal, onClick: c => { if (pending && pending.legal.some(x => x.id === c.id)) { const p = pending; pending = null; p.resolve(c); } } });
    Cards.miniBacks(seats.w.hand, hands[1].length, true); Cards.miniBacks(seats.n.hand, hands[2].length, false); Cards.miniBacks(seats.e.hand, hands[3].length, true);
    for (let p = 0; p < 4; p++) seats[SEAT[p]].sub.textContent = (trump != null ? T(`Tricks: ${tricksWon[p]}`) : '') + (maker === p ? ' · ' + T('maker') : '') + (dealer === p ? ' · ' + T('dealer') : '');
    ui.showScore([['Us', score[0]], ['Them', score[1]], ['Trump', trump == null ? '–' : Cards.SUITS[trump]]]);
  }
  new ResizeObserver(() => drawHands()).observe(L.felt);
  const turnMark = p => { for (let i = 0; i < 4; i++) seats[SEAT[i]].name.classList.toggle('turn', i === p); };
  function legalPlays(p) { const h = hands[p]; if (!trick.length) return h; const led = suitOf(trick[0].c), f = h.filter(c => suitOf(c) === led); return f.length ? f : h; }
  const winner = () => { const led = suitOf(trick[0].c); return trick.reduce((b, t) => power(t.c, led) > power(b.c, led) ? t : b); };
  // how good a hand is if suit s were trump
  function strength(h, s, extra) {
    const old = trump; trump = s; let v = 0;
    (extra ? h.concat([extra]) : h).forEach(c => { if (suitOf(c) === s) v += isRight(c) ? 3.2 : isLeft(c) ? 2.6 : ({ 14: 1.7, 13: 1.3, 12: 1.1, 10: .9, 9: .8 })[rank(c)] || 0; else if (c.r === 1) v += .9; });
    const voids = [0, 1, 2, 3].filter(x => x !== s && !h.some(c => suitOf(c) === x)).length; v += voids * .4; trump = old; return v;
  }
  function waitUser(legal) { return new Promise((resolve, reject) => { pending = { legal, resolve, reject }; drawHands(); }); }
  function ask(label, buttons) {
    const mine = g; return new Promise((resolve, reject) => {
      L.actions.innerHTML = ''; say(label);
      buttons.forEach(([val, text, primary]) => { const b = document.createElement('button'); b.className = 'btn' + (primary ? ' primary' : ''); b.textContent = T(text); b.onclick = () => { L.actions.innerHTML = ''; resolve(val); }; L.actions.append(b); });
      pending = { legal: [], resolve: () => {}, reject };
    }).finally(() => { if (mine === g) pending = null; });
  }
  async function newGame() {
    g++; const my = g; if (pending) { pending.reject('cancel'); pending = null; }
    score = [0, 0]; dealer = SEL.rand(4); hands = [[], [], [], []]; trick = []; trump = null; maker = null; tricksWon = [0, 0, 0, 0]; phase = ''; clearTrick(); L.actions.innerHTML = ''; ui.live = false;
    try { await playGame(my); } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  async function playGame() {
    while (score[0] < 10 && score[1] < 10) { await playHand(); if (score[0] < 10 && score[1] < 10) await ask('Ready for the next hand?', [['go', 'Next hand', true]]); }
    const won = score[0] > score[1]; ui.record(won, { metric: score[0], label: 'Best score' });
    const html = `<p>${lab('Us')} <b>${score[0]}</b> · ${lab('Them')} <b>${score[1]}</b></p>`;
    if (won) ui.win('You win! 🎉', html); else ui.lose('Game over', html);
  }
  async function playHand() {
    dealer = (dealer + 1) % 4; trump = null; maker = null; tricksWon = [0, 0, 0, 0]; trick = []; clearTrick(); phase = '';
    const deck = shuffle(Cards.makeDeck().filter(c => c.r === 1 || c.r >= 9)).map(c => ({ id: c.id, r: c.r, s: c.s }));
    hands = [0, 1, 2, 3].map(i => deck.slice(i * 5, i * 5 + 5)); turnCard = deck[20]; hands.forEach(sortHand); drawHands();
    Cards.setPlayed(seats[SEAT[dealer]].play, turnCard, false);
    say(dealer === 0 ? `You deal. Turned up: ${Cards.cardName(turnCard)}` : `${lab(NAMES[dealer])} deals. Turned up: ${Cards.cardName(turnCard)}`);
    await cancelable(900);
    // round 1: order up the turned card's suit
    for (let i = 1; i <= 4 && trump == null; i++) {
      const p = (dealer + i) % 4; turnMark(p);
      if (p === 0) { const a = await ask(dealer === 0 ? `Make ${Cards.SUITS[turnCard.s]} trump? (you pick up the card)` : `Make ${Cards.SUITS[turnCard.s]} trump?`, [['up', dealer === 0 ? 'Pick it up' : 'Order it up', true], ['pass', 'Pass']]); if (a === 'up') { trump = turnCard.s; maker = 0; } }
      else { await cancelable(600); const need = (p === dealer ? 5.2 : (p + 2) % 4 === dealer ? 5.6 : 6.2) + (Math.random() < blunder() ? -1.5 : 0); const st = strength(hands[p], turnCard.s, p === dealer ? turnCard : null); if (st >= need) { trump = turnCard.s; maker = p; } say(lab(NAMES[p]) + ': ' + T(trump != null ? 'Order it up' : 'Pass')); await cancelable(500); }
    }
    if (trump != null) {
      // dealer picks up the card and throws one away
      if (dealer === 0) { hands[0].push(turnCard); sortHand(hands[0]); phase = 'discard'; say('Tap a card to discard.'); const c = await waitUser(hands[0].slice()); hands[0] = hands[0].filter(x => x.id !== c.id); phase = ''; }
      else { const h = hands[dealer].concat([turnCard]); const worst = h.filter(c => suitOf(c) !== trump).sort((a, b) => rank(a) - rank(b))[0] || h.sort((a, b) => rank(a) - rank(b))[0]; hands[dealer] = h.filter(c => c.id !== worst.id); }
    } else {
      // round 2: name any other suit; the dealer must choose (stick the dealer)
      clearTrick();
      for (let i = 1; i <= 4 && trump == null; i++) {
        const p = (dealer + i) % 4; turnMark(p); const opts = [0, 1, 2, 3].filter(s => s !== turnCard.s);
        if (p === 0) { const btns = opts.map(s => [String(s), Cards.SUITS[s] + ' ' + T(SUITN[s]), true]); if (dealer !== 0) btns.push(['pass', 'Pass']); const a = await ask(dealer === 0 ? 'You are the dealer: choose trump.' : 'Name a trump suit, or pass.', btns); if (a !== 'pass') { trump = +a; maker = 0; } }
        else { await cancelable(600); const best = opts.reduce((a, b) => strength(hands[p], b) > strength(hands[p], a) ? b : a); if (p === dealer || strength(hands[p], best) >= 6 - (Math.random() < blunder() ? 1.5 : 0)) { trump = best; maker = p; } say(lab(NAMES[p]) + ': ' + (trump != null ? Cards.SUITS[trump] : T('Pass'))); await cancelable(500); }
      }
    }
    turnMark(-1); hands.forEach(sortHand); clearTrick(); say(maker === 0 ? `You chose trump: ${Cards.SUITS[trump]} ${T(SUITN[trump])}` : `${lab(NAMES[maker])} chose trump: ${Cards.SUITS[trump]} ${T(SUITN[trump])}`); drawHands(); await cancelable(1100);
    phase = 'play'; ui.markLive(); let leader = (dealer + 1) % 4;
    for (let k = 0; k < 5; k++) {
      trick = []; clearTrick();
      for (let i = 0; i < 4; i++) {
        const p = (leader + i) % 4; turnMark(p); const legal = legalPlays(p); let c;
        if (p === 0) { say('Your turn'); c = await waitUser(legal); pending = null; }
        else { await cancelable(550); c = aiPlay(p, legal); }
        hands[p] = hands[p].filter(x => x.id !== c.id); trick.push({ p, c }); Cards.setPlayed(seats[SEAT[p]].play, c, false); drawHands();
      }
      turnMark(-1); const w = winner(); tricksWon[w.p]++; Cards.setPlayed(seats[SEAT[w.p]].play, w.c, true);
      say(w.p === 0 ? 'You take the trick' : `${lab(NAMES[w.p])} takes the trick`); drawHands(); await cancelable(900); leader = w.p;
    }
    clearTrick(); phase = '';
    const mt = maker % 2, took = tricksWon[mt] + tricksWon[mt + 2]; let pts, who;
    if (took >= 3) { who = mt; pts = took === 5 ? 2 : 1; } else { who = 1 - mt; pts = 2; }
    score[who] += pts; drawHands();
    say((who === 0 ? lab('Us') : lab('Them')) + ' +' + pts + (took < 3 ? ' — ' + T('Euchred!') : took === 5 ? ' — ' + T('March! All five tricks.') : ''));
    ui.toast((who === 0 ? lab('Us') : lab('Them')) + ' +' + pts, 1600);
  }
  function aiPlay(p, legal) {
    if (legal.length === 1) return legal[0]; if (Math.random() < blunder()) return legal[Math.floor(Math.random() * legal.length)];
    const partner = (p + 2) % 4, lo = a => a.reduce((x, y) => power(y, led()) < power(x, led()) ? y : x), hi = a => a.reduce((x, y) => power(y, led()) > power(x, led()) ? y : x);
    function led() { return trick.length ? suitOf(trick[0].c) : -1; }
    if (!trick.length) {
      const tr = legal.filter(c => suitOf(c) === trump);
      if ((maker === p || maker === partner) && tr.some(isRight)) return tr.find(isRight);
      const aces = legal.filter(c => suitOf(c) !== trump && c.r === 1); if (aces.length) return aces[0];
      const off = legal.filter(c => suitOf(c) !== trump); return off.length ? lo(off) : lo(legal);
    }
    const w = winner(); if (w.p === partner && (trick.length === 3 || power(w.c, led()) >= 213)) return lo(legal);
    const wins = legal.filter(c => power(c, led()) > power(w.c, led())); if (wins.length) return lo(wins);
    return lo(legal);
  }
  window.__eu = { get hands() { return hands; }, get trump() { return trump; }, set trump(v) { trump = v; }, get score() { return score; }, get phase() { return phase; }, get pending() { return pending; }, power, suitOf, isLeft, isRight, legalPlays, strength };
  ui.onNew(newGame); newGame();
};
