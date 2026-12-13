/* Skat — three players, bidding, the skat, suit / grand / null games, official game values */
Game.start = function (ui) {
  const { shuffle, sleep, msg: T, lab } = SEL, rand = n => Math.floor(Math.random() * n);
  ui.rules('');
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.option('deals', 'Deals', [['3', '3'], ['6', '6'], ['9', '9']], '3');
  const NAMES = ['You', 'West', 'East'], SEAT = ['s', 'w', 'e'];
  const L = Cards.seats(ui.root, { s: lab('You'), w: lab('West'), n: T('Skat'), e: lab('East') });
  const seats = L.seats;
  const BIDS = [18, 20, 22, 23, 24, 27, 30, 33, 35, 36, 40, 44, 45, 46, 48, 50, 54, 55, 59, 60, 63, 66, 70, 72, 77, 80, 81, 84, 88, 90, 96, 99, 100, 108, 110, 117, 120];
  const BASE = { 3: 12, 0: 11, 1: 10, 2: 9, grand: 24, null: 23 }, JORD = { 3: 4, 0: 3, 1: 2, 2: 1 }, PTS = { 1: 11, 10: 10, 13: 4, 12: 3, 11: 2 };
  const GNAME = { 3: '♣ Clubs', 0: '♠ Spades', 1: '♥ Hearts', 2: '♦ Diamonds', grand: 'Grand', null: 'Null' };
  let g = 0, hands, skat, game, decl, bid, hand, pending = null, phase = '', trick, won, scores, dealer, dealNo, tricksBy;
  const blunder = () => ({ easy: .3, medium: .08, hard: 0 }[ui.opt('lv')] || 0);
  const cancelable = ms => { const my = g; return sleep(window.__fast ? 0 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const say = t => { L.msg.textContent = T(t); };
  const clearTrick = () => SEAT.forEach(k => { seats[k].play.innerHTML = ''; });
  const pts = c => PTS[c.r] || 0;
  const isTrump = (c, gm = game) => gm == null || gm === 'null' ? false : gm === 'grand' ? c.r === 11 : (c.r === 11 || c.s === gm);
  const NORMAL = { 1: 8, 10: 7, 13: 6, 12: 5, 9: 4, 8: 3, 7: 2 }, NULLR = { 1: 8, 13: 7, 12: 6, 11: 5, 10: 4, 9: 3, 8: 2, 7: 1 };
  const rank = (c, gm = game) => gm === 'null' ? NULLR[c.r] : c.r === 11 ? 20 + JORD[c.s] : NORMAL[c.r];
  const suitOf = (c, gm = game) => isTrump(c, gm) ? 'T' : c.s;
  const power = (c, led) => suitOf(c) === 'T' ? 200 + rank(c) : suitOf(c) === led ? 100 + rank(c) : 0;
  const sortHand = h => h.sort((a, b) => (isTrump(b) - isTrump(a)) || (isTrump(a) ? rank(b) - rank(a) : [3, 0, 1, 2].indexOf(a.s) - [3, 0, 1, 2].indexOf(b.s) || rank(b) - rank(a)));
  // matadors: how many top trumps in an unbroken row the declarer holds ("with") or lacks ("without")
  function matadors(cards, gm) {
    const order = [[11, 3], [11, 0], [11, 1], [11, 2]]; if (gm !== 'grand') [1, 10, 13, 12, 9, 8, 7].forEach(r => order.push([r, gm]));
    const has = ([r, s]) => cards.some(c => c.r === r && c.s === s), first = has(order[0]); let n = 0; while (n < order.length && has(order[n]) === first) n++; return n;
  }
  function value(gm, cards, o) {
    if (gm === 'null') return o.hand ? 35 : 23;
    return BASE[gm] * (matadors(cards, gm) + 1 + (o.hand ? 1 : 0) + (o.schneider ? 1 : 0) + (o.schwarz ? 1 : 0));
  }
  function drawHands() {
    if (!hands) return; const W = Math.max(240, seats.s.root.clientWidth - 8);
    const legal = pending && pending.legal ? new Set(pending.legal.map(c => c.id)) : null;
    Cards.renderHand(seats.s.hand, hands[0], { width: W, selected: pending && pending.sel, legal: legal ? c => legal.has(c.id) : null, hlLegal: !!legal, onClick: c => { if (!pending || !legal || !legal.has(c.id)) return; if (pending.multi) { pending.pick(c); return; } const p = pending; pending = null; p.resolve(c); } });
    Cards.miniBacks(seats.w.hand, hands[1].length, true); Cards.miniBacks(seats.e.hand, hands[2].length, true);
    Cards.miniBacks(seats.n.hand, skat ? skat.length : 0, false, 2);
    for (let p = 0; p < 3; p++) seats[SEAT[p]].sub.textContent = [decl === p ? T('declarer') : '', tricksBy ? T(`${tricksBy[p]} card points`) : '', lab('Total') + ' ' + scores[p]].filter(Boolean).join(' · ');
    ui.showScore([['Deal', dealNo + '/' + (+ui.opt('deals') || 3)], ['Game', game == null ? '–' : T(GNAME[game])], ['Bid', bid || '–']]);
  }
  new ResizeObserver(() => drawHands()).observe(L.felt);
  const turnMark = p => { for (let i = 0; i < 3; i++) seats[SEAT[i]].name.classList.toggle('turn', i === p); };
  function ask(label, buttons) {
    const mine = g; return new Promise((resolve, reject) => {
      L.actions.innerHTML = ''; say(label);
      buttons.forEach(([v, t, pr]) => { const b = document.createElement('button'); b.className = 'btn' + (pr ? ' primary' : ''); b.textContent = T(t); b.onclick = () => { L.actions.innerHTML = ''; resolve(v); }; L.actions.append(b); });
      pending = { reject };
    }).finally(() => { if (mine === g) pending = null; });
  }
  // ---- computer judgement ----
  function bestGame(h, withSkat) {
    const cards = h.concat(withSkat || []); let best = { gm: null, v: 0, s: -1 };
    const jacks = cards.filter(c => c.r === 11).length, aces = cards.filter(c => c.r === 1).length;
    for (const s of [3, 0, 1, 2]) {
      const tr = cards.filter(c => isTrump(c, s)).length, offA = cards.filter(c => c.r === 1 && c.s !== s).length, offT = cards.filter(c => c.r === 10 && c.s !== s && cards.some(x => x.r === 1 && x.s === c.s)).length;
      const st = tr + offA * .9 + offT * .5 + jacks * .4; const v = value(s, cards, {});
      if (st > best.s || (Math.abs(st - best.s) < .01 && v > best.v)) best = { gm: s, v, s: st };
    }
    const gs = jacks * 1.4 + aces * 1.2 + cards.filter(c => c.r === 10 && cards.some(x => x.r === 1 && x.s === c.s)).length * .6;
    if (jacks >= 2 && gs >= 6.4 && gs + 1 > best.s) best = { gm: 'grand', v: value('grand', cards, {}), s: gs + 1 };
    // null: every suit low (7/8/9 heavy) and few high cards
    const hiCards = cards.filter(c => [1, 13, 12].includes(c.r)).length; if (hiCards === 0 && cards.filter(c => c.r <= 9 && c.r >= 7).length >= 6 && best.s < 6.5) best = { gm: 'null', v: 23, s: 7 };
    return best;
  }
  const need = () => ({ easy: 6.2, medium: 6.6, hard: 6.9 }[ui.opt('lv')] || 6.6);
  const maxBid = p => { const b = bestGame(hands[p]); return b.s >= need() - (Math.random() < blunder() ? 1 : 0) ? b.v : 0; };
  // ---- one bidding duel: "bidder" names values, "holder" says yes or passes ----
  async function duel(bidder, holder, cur) {
    if (bidder == null) return { w: holder, cur }; if (holder == null) return { w: bidder, cur };
    for (;;) {
      const next = BIDS.find(b => b > cur); turnMark(bidder);
      let raise;
      if (bidder === 0) raise = (await ask(`Bid ${next}?`, [['y', `Bid ${next}`, true], ['n', 'Pass']])) === 'y';
      else { await cancelable(550); raise = maxBid(bidder) >= next; say(lab(NAMES[bidder]) + ': ' + (raise ? next : T('Pass'))); await cancelable(450); }
      if (!raise) return { w: holder, cur };
      cur = next; turnMark(holder); let hold;
      if (holder === 0) hold = (await ask(`${lab(NAMES[bidder])} bids ${cur}. Hold?`, [['y', 'Yes', true], ['n', 'Pass']])) === 'y';
      else { await cancelable(500); hold = maxBid(holder) >= cur; say(lab(NAMES[holder]) + ': ' + (hold ? T('Yes') : T('Pass'))); await cancelable(450); }
      if (!hold) return { w: bidder, cur };
    }
  }
  async function newGame() {
    g++; const my = g; if (pending && pending.reject) { pending.reject('cancel'); pending = null; }
    scores = [0, 0, 0]; dealer = rand(3); dealNo = 0; hands = [[], [], []]; skat = []; game = null; decl = null; bid = 0; tricksBy = null; clearTrick(); L.actions.innerHTML = ''; ui.live = false;
    try {
      const n = +ui.opt('deals') || 3;
      while (dealNo < n) { dealNo++; await playDeal(); if (dealNo < n) await ask('Ready for the next deal?', [['go', 'Next deal', true]]); }
      const won = scores[0] > Math.max(scores[1], scores[2]); ui.record(won, { metric: scores[0], label: 'Best score' });
      const html = `<p>${NAMES.map((x, i) => lab(x) + ' <b>' + scores[i] + '</b>').join(' · ')}</p>`; if (won) ui.win('You win! 🎉', html); else ui.lose('Game over', html);
    } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  async function playDeal() {
    for (;;) {
      dealer = (dealer + 1) % 3; game = null; decl = null; bid = 0; tricksBy = null; hand = false; clearTrick();
      const deck = shuffle(Cards.makeDeck().filter(c => c.r === 1 || c.r >= 7)).map(c => ({ id: c.id, r: c.r, s: c.s }));
      hands = [deck.slice(0, 10), deck.slice(10, 20), deck.slice(20, 30)]; skat = deck.slice(30); hands.forEach(sortHand); drawHands();
      const fore = (dealer + 1) % 3, mid = (dealer + 2) % 3, rear = dealer;
      say(dealer === 0 ? 'You deal.' : `${lab(NAMES[dealer])} deals.`); await cancelable(600);
      let r = await duel(mid, fore, 0); r = await duel(rear, r.w, r.cur);
      if (r.cur === 0) { // nobody bid yet: the last player left may open at 18
        turnMark(r.w); let open;
        if (r.w === 0) open = (await ask('Nobody has bid. Play for 18?', [['y', 'Bid 18', true], ['n', 'Pass']])) === 'y';
        else { await cancelable(500); open = maxBid(r.w) >= 18; }
        if (!open) { say('Everyone passed — new deal.'); ui.toast(T('Everyone passed — new deal.'), 1500); await cancelable(1200); continue; }
        r.cur = 18;
      }
      decl = r.w; bid = r.cur; turnMark(-1); break;
    }
    ui.markLive(); drawHands();
    // declarer: skat and game
    if (decl === 0) {
      hand = (await ask(`You won the bidding at ${bid}. Take the skat?`, [['take', 'Take the skat', true], ['hand', 'Play from hand']])) === 'hand';
      if (!hand) {
        hands[0] = sortHand(hands[0].concat(skat)); skat = []; drawHands();
        const sel = new Set(); await new Promise((resolve, reject) => {
          L.actions.innerHTML = ''; const btn = document.createElement('button'); btn.className = 'btn primary'; btn.textContent = T('Put these two in the skat'); btn.disabled = true; btn.onclick = () => { L.actions.innerHTML = ''; pending = null; resolve(); }; L.actions.append(btn);
          say('Choose two cards to put back in the skat.');
          pending = { multi: true, sel, legal: hands[0].slice(), reject, pick: c => { if (sel.has(c.id)) sel.delete(c.id); else if (sel.size < 2) sel.add(c.id); btn.disabled = sel.size !== 2; drawHands(); } }; drawHands();
        });
        skat = hands[0].filter(c => sel.has(c.id)); hands[0] = hands[0].filter(c => !sel.has(c.id)); drawHands();
      }
      const opts = [[3, '♣'], [0, '♠'], [1, '♥'], [2, '♦'], ['grand', 'Grand'], ['null', 'Null']].map(([v, t]) => [String(v), T(t) + (v === 'null' ? ' (' + (hand ? 35 : 23) + ')' : ' (' + value(v, hands[0].concat(skat), { hand }) + '+)'), true]);
      const a = await ask('Choose the game.', opts); game = a === 'grand' || a === 'null' ? a : +a;
    } else {
      const bg = bestGame(hands[decl], skat); hand = false;
      hands[decl] = hands[decl].concat(skat); game = bg.gm == null ? 3 : bg.gm;
      if (value(game, hands[decl], {}) < bid && game !== 'null') { const alt = [3, 0, 1, 2, 'grand'].find(x => value(x, hands[decl], {}) >= bid); if (alt != null) game = alt; }
      // put away the least useful two cards (points in the skat count for the declarer)
      const keep = c => (isTrump(c) ? 100 + rank(c) : 0) + (c.r === 1 ? 60 : 0) + (game === 'null' ? -NULLR[c.r] * 5 : 0) - hands[decl].filter(x => x.s === c.s && !isTrump(x)).length * 3 + (c.r === 10 && hands[decl].some(x => x.r === 1 && x.s === c.s) ? 30 : 0) - pts(c) * .5;
      const sorted = hands[decl].slice().sort((x, y) => keep(x) - keep(y)); skat = sorted.slice(0, 2); hands[decl] = hands[decl].filter(c => !skat.includes(c));
      say(`${lab(NAMES[decl])} plays ${T(GNAME[game])} (bid ${bid})`); await cancelable(1300);
    }
    origCards = hands[decl].concat(skat); hands.forEach(sortHand); drawHands();
    // play ten tricks; forehand leads
    tricksBy = [0, 0, 0]; won = [[], [], []]; let leader = (dealer + 1) % 3, declTricks = 0;
    for (let k = 0; k < 10; k++) {
      trick = []; clearTrick();
      for (let i = 0; i < 3; i++) {
        const p = (leader + i) % 3; turnMark(p); const legal = legalPlays(p); let c;
        if (p === 0) { say('Your turn'); c = await new Promise((resolve, reject) => { pending = { legal, resolve, reject }; drawHands(); }); pending = null; }
        else { await cancelable(550); c = aiPlay(p, legal); }
        hands[p] = hands[p].filter(x => x.id !== c.id); trick.push({ p, c }); Cards.setPlayed(seats[SEAT[p]].play, c, false); drawHands();
      }
      turnMark(-1); const w = winner(); won[w.p].push(...trick.map(t => t.c)); tricksBy[w.p] += trick.reduce((a, t) => a + pts(t.c), 0); if (w.p === decl) declTricks++;
      Cards.setPlayed(seats[SEAT[w.p]].play, w.c, true); say(w.p === 0 ? 'You take the trick' : `${lab(NAMES[w.p])} takes the trick`); drawHands(); await cancelable(900); leader = w.p;
      if (game === 'null' && declTricks) break;
    }
    clearTrick();
    // settle
    let dp = won[decl].reduce((a, c) => a + pts(c), 0) + skat.reduce((a, c) => a + pts(c), 0), defP = 120 - dp; let win, v, why;
    if (game === 'null') { win = declTricks === 0; v = value('null', [], { hand }); why = T(win ? 'no tricks taken' : 'took a trick'); }
    else {
      const schneider = dp >= 90 || defP >= 90, schwarz = declTricks === 10 || declTricks === 0; win = dp >= 61;
      // matadors count on the declarer's 12 cards (hand + skat) as they were when the game was named
      v = value(game, origCards, { hand, schneider, schwarz }); why = T(`${dp} card points`);
    }
    if (v < bid) { win = false; v = game === 'null' ? v : Math.ceil(bid / BASE[game]) * BASE[game]; why += ' — ' + T('overbid'); }
    const delta = win ? v : -2 * v; scores[decl] += delta; drawHands();
    say(`${lab(NAMES[decl])}: ${T(GNAME[game])} ${win ? 'won' : 'lost'} (${why}) ${delta > 0 ? '+' : ''}${delta}`);
    ui.toast(lab(NAMES[decl]) + ' ' + (delta > 0 ? '+' : '') + delta, 1800);
  }
  let origCards = [];
  function legalPlays(p) { const h = hands[p]; if (!trick.length) return h; const led = suitOf(trick[0].c), f = h.filter(c => suitOf(c) === led); return f.length ? f : h; }
  const winner = () => { const led = suitOf(trick[0].c); return trick.reduce((b, t) => power(t.c, led) > power(b.c, led) ? t : b); };
  function aiPlay(p, legal) {
    if (legal.length === 1) return legal[0]; if (Math.random() < blunder()) return legal[Math.floor(Math.random() * legal.length)];
    const led = trick.length ? suitOf(trick[0].c) : null, pw = c => power(c, led == null ? suitOf(c) : led), lo = a => a.reduce((x, y) => (pw(y) * 20 + pts(y)) < (pw(x) * 20 + pts(x)) ? y : x);
    if (game === 'null') {
      if (p === decl) { if (!trick.length) return legal.reduce((x, y) => rank(y) < rank(x) ? y : x); const w = winner(), under = legal.filter(c => pw(c) < power(w.c, led)); return under.length ? under.reduce((x, y) => rank(y) > rank(x) ? y : x) : legal.reduce((x, y) => rank(y) < rank(x) ? y : x); }
      return legal.reduce((x, y) => rank(y) < rank(x) ? y : x);
    }
    const partnerOf = q => q !== decl && p !== decl;
    if (!trick.length) {
      if (p === decl) { const tr = legal.filter(c => isTrump(c)); if (tr.length >= 3) return tr.reduce((x, y) => rank(y) > rank(x) ? y : x); }
      const aces = legal.filter(c => c.r === 1 && !isTrump(c)); if (aces.length) return aces[0];
      const off = legal.filter(c => !isTrump(c)); return off.length ? lo(off) : lo(legal);
    }
    const w = winner(), points = trick.reduce((a, t) => a + pts(t.c), 0), last = trick.length === 2;
    if (partnerOf(w.p) && w.p !== p && (last || pw(w.c) >= 200 + 21 || (pw(w.c) > 100 && w.c.r === 1))) { const sm = legal.filter(c => !isTrump(c)); return (sm.length ? sm : legal).reduce((x, y) => pts(y) > pts(x) ? y : x); }
    const wins = legal.filter(c => pw(c) > power(w.c, led));
    if (wins.length && (points >= 3 || last || p === decl)) return wins.reduce((x, y) => (last ? pts(y) - pts(x) : pw(x) - pw(y)) > 0 ? y : x);
    return lo(legal);
  }
  window.__sk = { get hands() { return hands; }, get game() { return game; }, set game(v) { game = v; }, get decl() { return decl; }, get scores() { return scores; }, get pending() { return pending; }, matadors, value, power, isTrump, rank, bestGame };
  ui.onNew(newGame); newGame();
};
