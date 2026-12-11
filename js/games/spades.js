/* Spades — you + North vs West + East */
Game.start = function (ui) {
  const blunder = () => ({ easy: .5, medium: .2, hard: 0 }[ui.opt('lv')] || 0), oops = () => Math.random() < blunder();
  const { shuffle, sleep } = SEL;
  ui.rules(`<p><b>Goal:</b> be the first team to reach <b>250 points</b>. You and <b>North</b> are partners against West and East.</p>
  <ul><li>Everyone bids how many tricks they expect to win. Your team's bid is the total of both partners' bids.</li>
  <li><b>Spades are trump</b>. Follow suit if you can; otherwise you may trump with a spade. Spades can't be led until they've been played (broken).</li>
  <li>Make your bid: +10 per bid trick, +1 per extra trick ("bag"). Miss it: −10 per bid trick. Ten bags cost 100 points.</li>
  <li><b>Nil</b> (bid 0): win no tricks at all for +100, otherwise −100.</li></ul>`);
  const NAMES = ['You', 'West', 'North', 'East'], SEAT = ['s', 'w', 'n', 'e'];
  const rv = c => (c.r === 1 ? 14 : c.r);
  const SORT = [0, 1, 3, 2];
  const sortHand = h => h.sort((a, b) => SORT.indexOf(a.s) - SORT.indexOf(b.s) || rv(a) - rv(b));
  const L = Cards.seats(ui.root, { s: 'You', w: 'West', n: 'North (partner)', e: 'East' });
  const seats = L.seats;
  let g = 0, hands, trick, bids, tricksWon, broken, pending = null, phase = '', team = [{ score: 0, bags: 0 }, { score: 0, bags: 0 }], dealer = 0, trickNo = 0;

  const cancelable = ms => { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const maxBy = (a, f) => a.reduce((b, c) => (f(c) > f(b) ? c : b));
  const minBy = (a, f) => a.reduce((b, c) => (f(c) < f(b) ? c : b));
  const msg = t => { L.msg.textContent = t; };
  const clearTrick = () => SEAT.forEach(k => { seats[k].play.innerHTML = ''; });

  function drawHands() {
    if (!hands) return;
    const W = Math.max(260, seats.s.root.clientWidth - 8);
    const legal = phase === 'play' && pending ? new Set(pending.legal.map(c => c.id)) : null;
    Cards.renderHand(seats.s.hand, hands[0], { width: W, legal: legal ? c => legal.has(c.id) : null, hlLegal: !!legal,
      onClick: c => { if (pending && pending.legal.some(x => x.id === c.id)) { const p = pending; pending = null; p.resolve(c); } } });
    Cards.miniBacks(seats.w.hand, hands[1].length, true); Cards.miniBacks(seats.n.hand, hands[2].length, false); Cards.miniBacks(seats.e.hand, hands[3].length, true);
    for (let p = 0; p < 4; p++) {
      seats[SEAT[p]].name.textContent = NAMES[p] + (p === 2 ? ' (partner)' : '');
      seats[SEAT[p]].sub.textContent = bids[p] == null ? '' : (bids[p] === 0 ? 'Nil' : 'Bid ' + bids[p]) + ' · won ' + tricksWon[p];
    }
    ui.showScore([['Us', team[0].score + (team[0].bags ? ` (${team[0].bags} bags)` : '')], ['Them', team[1].score + (team[1].bags ? ` (${team[1].bags} bags)` : '')]]);
  }
  new ResizeObserver(() => drawHands()).observe(L.felt);
  const turnMark = p => { for (let i = 0; i < 4; i++) seats[SEAT[i]].name.classList.toggle('turn', i === p); };

  function legalPlays(p) {
    const h = hands[p];
    if (!trick.length) { if (!broken) { const ns = h.filter(c => c.s !== 0); if (ns.length) return ns; } return h; }
    const f = h.filter(c => c.s === trick[0].c.s); return f.length ? f : h;
  }
  const beats = (c, cur) => (c.s === cur.s ? rv(c) > rv(cur) : c.s === 0);
  function winner() { return trick.reduce((b, t) => (beats(t.c, b.c) ? t : b)); }

  function estBid(h) {
    const by = s => h.filter(c => c.s === s);
    const sp = by(0), sl = sp.length; let b = 0;
    sp.forEach(c => { if (c.r === 1) b += 1; else if (c.r === 13) b += sl >= 2 ? .9 : .3; else if (c.r === 12) b += sl >= 3 ? .6 : .2; else if (c.r === 11 && sl >= 4) b += .4; });
    b += Math.max(0, sl - 3) * .7;
    for (const s of [1, 2, 3]) {
      const cs = by(s), n = cs.length;
      cs.forEach(c => { if (c.r === 1) b += 1; else if (c.r === 13) b += n >= 2 ? .7 : .2; else if (c.r === 12 && n >= 3) b += .3; });
      if (n === 0 && sl >= 3) b += 1; else if (n === 1 && sl >= 3) b += .5; else if (n === 2 && sl >= 4) b += .3;
    }
    return b;
  }
  function aiBid(p) {
    const h = hands[p], e = estBid(h);
    if (e < .8 && h.filter(c => c.s === 0).length <= 2 && !h.some(c => c.r === 1) && Math.random() < .6) return 0;
    return Math.max(1, Math.min(9, Math.round(e)));
  }
  function aiPlay(p, legal) { if (legal.length > 1 && oops()) return legal[Math.floor(Math.random() * legal.length)]; return aiPlay0(p, legal); }
  function aiPlay0(p, legal) {
    if (legal.length === 1) return legal[0];
    const partner = (p + 2) % 4, nil = bids[p] === 0;
    if (!trick.length) {
      if (nil) return minBy(legal, c => rv(c) + (c.s === 0 ? 20 : 0));
      const aces = legal.filter(c => c.r === 1 && c.s !== 0); if (aces.length) return aces[0];
      const ns = legal.filter(c => c.s !== 0);
      if (ns.length) { const cnt = s => ns.filter(c => c.s === s).length; const suit = maxBy(ns, c => cnt(c.s) * 20 - rv(c)).s; return minBy(ns.filter(c => c.s === suit), rv); }
      return minBy(legal, rv);
    }
    const w = winner(), led = trick[0].c.s;
    if (nil) {
      const safe = legal.filter(c => !beats(c, w.c)); if (safe.length) return maxBy(safe, c => (c.s === led ? 0 : 20) + rv(c));
      return minBy(legal, rv);
    }
    const partnerWinning = w.p === partner && bids[partner] !== 0;
    const lowest = () => { const f = legal.filter(c => c.s === led); if (f.length) return minBy(f, rv); const ns = legal.filter(c => c.s !== 0); return ns.length ? minBy(ns, rv) : minBy(legal, rv); };
    if (partnerWinning) return lowest();
    const wins = legal.filter(c => beats(c, w.c));
    if (wins.length) return minBy(wins, c => (c.s === 0 ? 20 : 0) + rv(c));
    return lowest();
  }

  const viol = [];
  function audit(p, c) {
    const h = hands[p];
    if (trick.length) { const led = trick[0].c.s; if (c.s !== led && h.some(x => x.s === led)) viol.push('failed to follow suit'); }
    else if (c.s === 0 && !broken && h.some(x => x.s !== 0)) viol.push('led unbroken spades');
    if (!h.some(x => x.id === c.id)) viol.push('card not in hand');
  }
  window.__T = { viol };
  function waitUser(legal) { return new Promise((resolve, reject) => { pending = { legal, resolve, reject }; drawHands(); }); }
  function askButtons(label, buttons) {
    const mine = g; return new Promise((resolve, reject) => {
      L.actions.innerHTML = ''; msg(label);
      buttons.forEach(([val, text]) => { const b = document.createElement('button'); b.className = 'btn' + (val === 'primary' ? ' primary' : ''); b.textContent = text; b.style.minWidth = '54px'; b.onclick = () => { L.actions.innerHTML = ''; resolve(val); }; L.actions.append(b); });
      pending = { legal: [], resolve: () => {}, reject };
    }).finally(() => { if (mine === g) { pending = null; } });
  }

  async function newGame() {
    g++; const my = g;
    if (pending) { pending.reject('cancel'); pending = null; }
    team = [{ score: 0, bags: 0 }, { score: 0, bags: 0 }]; dealer = SEL.rand(4); bids = [null, null, null, null]; tricksWon = [0, 0, 0, 0];
    hands = [[], [], [], []]; trick = []; phase = ''; clearTrick(); L.actions.innerHTML = ''; ui.live = false;
    try { await playGame(my); } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  async function playGame() {
    for (;;) {
      await playHand();
      const [a, b] = team;
      if ((a.score >= 250 || b.score >= 250) && a.score !== b.score || a.score <= -200 || b.score <= -200) break;
      await askButtons('Ready for the next hand?', [['go', 'Next hand']]);
    }
    const won = team[0].score > team[1].score;
    ui.record(won, { metric: team[0].score, label: 'Best score' });
    const html = `<p>Final score — <b>Us ${team[0].score}</b> vs <b>Them ${team[1].score}</b></p>`;
    if (won) ui.win('You win! ♠', html); else ui.lose('Game over', html);
  }

  async function playHand() {
    const deck = shuffle(Cards.makeDeck());
    hands = [0, 1, 2, 3].map(i => sortHand(deck.slice(i * 13, i * 13 + 13)));
    bids = [null, null, null, null]; tricksWon = [0, 0, 0, 0]; trick = []; broken = false; clearTrick(); phase = 'bid';
    dealer = (dealer + 1) % 4; drawHands();
    for (let i = 1; i <= 4; i++) {
      const p = (dealer + i) % 4; turnMark(p);
      if (p === 0) {
        const opts = [['0', 'Nil']]; for (let b = 1; b <= 13; b++) opts.push([String(b), String(b)]);
        bids[0] = +(await askButtons('Your bid — how many tricks will you win?', opts));
      } else { msg(NAMES[p] + ' is bidding…'); await cancelable(600); bids[p] = aiBid(p); }
      drawHands();
    }
    turnMark(-1);
    const summary = t => `${NAMES[t]}/${NAMES[t + 2]}: ${bids[t] === 0 ? 'Nil' : bids[t]} + ${bids[t + 2] === 0 ? 'Nil' : bids[t + 2]}`;
    msg('Bids — ' + summary(0) + ' vs ' + summary(1)); await cancelable(1400);
    phase = 'play'; ui.markLive();
    let leader = (dealer + 1) % 4;
    for (trickNo = 0; trickNo < 13; trickNo++) {
      trick = []; clearTrick();
      for (let i = 0; i < 4; i++) {
        const p = (leader + i) % 4; turnMark(p);
        const legal = legalPlays(p); let card;
        if (p === 0) { msg('Your turn'); card = await waitUser(legal); pending = null; }
        else { msg(NAMES[p] + ' is thinking…'); await cancelable(550); card = aiPlay(p, legal); }
        audit(p, card);
        hands[p] = hands[p].filter(c => c.id !== card.id);
        trick.push({ p, c: card }); if (card.s === 0) broken = true;
        Cards.setPlayed(seats[SEAT[p]].play, card, false); drawHands();
      }
      turnMark(-1);
      const w = winner(); tricksWon[w.p]++;
      Cards.setPlayed(seats[SEAT[w.p]].play, w.c, true);
      msg(NAMES[w.p] + (w.p === 0 ? ' win' : ' wins') + ' the trick'); drawHands();
      await cancelable(900); leader = w.p;
    }
    clearTrick(); phase = 'done';
    // scoring
    const lines = [];
    for (let t = 0; t < 2; t++) {
      const a = t, b = t + 2, T = team[t];
      const contract = (bids[a] || 0) + (bids[b] || 0), took = tricksWon[a] + tricksWon[b];
      let d = 0;
      if (contract > 0) { if (took >= contract) { d += 10 * contract + (took - contract); T.bags += took - contract; } else d -= 10 * contract; }
      [a, b].forEach(p => { if (bids[p] === 0) d += tricksWon[p] === 0 ? 100 : -100; });
      while (T.bags >= 10) { T.bags -= 10; d -= 100; lines.push((t ? 'Them' : 'Us') + ': 10 bags, −100'); }
      T.score += d; lines.push((t ? 'Them' : 'Us') + ` took ${took}, ${d >= 0 ? '+' : ''}${d}`);
    }
    msg('Hand over — ' + lines.join(' · ')); drawHands();
  }
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.onNew(newGame); newGame();
};
