/* Texas Hold'em — no-limit tournament: you vs three bots */
Game.start = function (ui) {
  const { shuffle, sleep, el, rand } = SEL;
  ui.rules(`<p><b>Goal:</b> win every chip at the table. Everyone starts with 1,000.</p>
  <ul><li>Each player gets two private cards; five community cards are dealt (flop, turn, river). Make the best 5-card hand from your 7.</li>
  <li>Blinds force a bit of betting each hand and <b>rise every 6 hands</b>.</li>
  <li>On your turn: <b>Fold</b>, <b>Check/Call</b>, or <b>Raise</b> (choose an amount with the slider or presets). <b>All-in</b> bets everything.</li>
  <li>Hand ranks, best to worst: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card.</li></ul>`);
  ui.css(`.hd-box{display:flex;flex-direction:column;align-items:center;gap:8px}.hd-board{display:flex;gap:6px;min-height:90px;align-items:center;justify-content:center}
  .hd-pot{font-weight:800;background:rgba(0,0,0,.3);border-radius:999px;padding:3px 14px}.hd-ph{width:var(--cw);height:calc(var(--cw)*1.4);border:2px dashed rgba(255,255,255,.25);border-radius:6px}
  .hd-raise{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;width:100%;margin-top:4px}.hd-raise input[type=range]{flex:1 1 160px;max-width:260px}
  .seat .name .dbtn{display:inline-block;background:#fff;color:#222;border-radius:50%;width:16px;height:16px;line-height:16px;font-size:.65rem;margin-left:5px;text-align:center}
  .seat.fold{opacity:.45}
  @media(max-width:560px){.seats.wide-c{grid-template-columns:1fr 1fr 1fr;grid-template-areas:"n n n" "c c c" "w . e" "s s s";min-height:0}.seats.wide-c .center{min-height:120px}}`);
  const NAMES = ['You', 'Anna', 'Björn', 'Katla'], SEAT = ['s', 'w', 'n', 'e'];
  const LEVELS = [[10, 20], [15, 30], [25, 50], [50, 100], [100, 200], [200, 400], [400, 800], [800, 1600]];
  const CATS = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];

  // ---------- hand evaluation ----------
  const rk = c => (c.r === 1 ? 14 : c.r);
  function eval5(cs) {
    const r = cs.map(rk).sort((a, b) => b - a);
    const flush = cs.every(c => c.s === cs[0].s);
    let straight = false, top = r[0];
    if (new Set(r).size === 5) { if (r[0] - r[4] === 4) straight = true; else if (r[0] === 14 && r[1] === 5) { straight = true; top = 5; } }
    const cnt = {}; r.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; });
    const groups = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || b - a);
    const pat = groups.map(x => cnt[x]).join('');
    let cat, vals;
    if (straight && flush) { cat = 8; vals = [top, top - 1, top - 2, top - 3, top === 5 ? 1 : top - 4]; }
    else if (pat === '41') { cat = 7; vals = [groups[0], groups[0], groups[0], groups[0], groups[1]]; }
    else if (pat === '32') { cat = 6; vals = [groups[0], groups[0], groups[0], groups[1], groups[1]]; }
    else if (flush) { cat = 5; vals = r; }
    else if (straight) { cat = 4; vals = [top, top - 1, top - 2, top - 3, top === 5 ? 1 : top - 4]; }
    else if (pat === '311') { cat = 3; vals = [groups[0], groups[0], groups[0], groups[1], groups[2]]; }
    else if (pat === '221') { cat = 2; vals = [groups[0], groups[0], groups[1], groups[1], groups[2]]; }
    else if (pat === '2111') { cat = 1; vals = [groups[0], groups[0], groups[1], groups[2], groups[3]]; }
    else { cat = 0; vals = r; }
    let s = cat; for (const v of vals) s = s * 15 + v; return s;
  }
  function eval7(cards) {
    let best = -1; const n = cards.length;
    for (let a = 0; a < n - 4; a++) for (let b = a + 1; b < n - 3; b++) for (let c = b + 1; c < n - 2; c++) for (let d = c + 1; d < n - 1; d++) for (let e = d + 1; e < n; e++) {
      const s = eval5([cards[a], cards[b], cards[c], cards[d], cards[e]]); if (s > best) best = s;
    }
    return best;
  }
  const catOf = s => Math.floor(s / Math.pow(15, 5));
  window.__poker = { eval5, eval7, catOf };

  // ---------- layout ----------
  const L = Cards.seats(ui.root, { s: 'You', w: 'Anna', n: 'Björn', e: 'Katla' });
  const seats = L.seats;
  L.box.style.height = 'auto'; L.box.innerHTML = ''; L.grid.classList.add('wide-c');
  const box = el('div', { class: 'hd-box' }); const boardEl = el('div', { class: 'hd-board' }); const potEl = el('div', { class: 'hd-pot', text: 'Pot 0' });
  box.append(boardEl, potEl); L.box.append(box);

  let g = 0, stack, hole, folded, allin, committed, bets, board, pot, dealer, handNo, pending = null, level, showAll, curBet, minRaise, bb, sb, deck, lastAction = [];
  const full = Cards.makeDeck();
  const cancelable = ms => { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const msg = t => { L.msg.textContent = t; };
  const inHand = () => [0, 1, 2, 3].filter(p => !folded[p]);
  const canAct = () => [0, 1, 2, 3].filter(p => !folded[p] && !allin[p] && stack[p] > 0);
  const nextIdx = (p, f) => { for (let i = 1; i <= 4; i++) { const q = (p + i) % 4; if (f(q)) return q; } return p; };

  function drawAll(turnP) {
    if (!stack) return;
    const W = Math.max(260, seats.s.root.clientWidth - 8);
    seats.s.hand.innerHTML = '';
    if (hole[0]) Cards.renderHand(seats.s.hand, hole[0], { width: Math.min(W, 260), cw: 64 });
    for (let p = 1; p < 4; p++) {
      const k = SEAT[p], h = seats[k].hand;
      if (!hole[p] || folded[p]) h.innerHTML = '';
      else if (showAll) Cards.renderHand(h, hole[p], { width: 120, cw: 42, vertical: false });
      else Cards.miniBacks(h, 2, false, 2);
    }
    for (let p = 0; p < 4; p++) {
      const k = SEAT[p], s = seats[k];
      s.name.innerHTML = '';
      s.name.append(NAMES[p] + (stack[p] === 0 && !hole[p] ? ' (out)' : ''));
      if (p === dealer && hole[0]) s.name.append(el('span', { class: 'dbtn', text: 'D' }));
      s.name.classList.toggle('turn', turnP === p);
      s.root.classList.toggle('fold', !!(folded[p] && hole[p]) || (stack[p] === 0 && !hole[p]));
      s.sub.textContent = '💰 ' + stack[p] + (bets[p] ? ' · bet ' + bets[p] : '') + (allin[p] && !folded[p] ? ' · ALL-IN' : '') + (folded[p] && hole[p] ? ' · folded' : '') + (lastAction[p] && !folded[p] ? '' : '');
    }
    boardEl.innerHTML = '';
    const bcw = Math.max(38, Math.min(58, Math.floor((L.center.clientWidth - 36) / 5))) + 'px';
    for (let i = 0; i < 5; i++) { if (board[i]) { const e = Cards.cardEl(board[i], true, true); e.style.setProperty('--cw', bcw); e.classList.add('small'); boardEl.append(e); } else { const ph = el('div', { class: 'hd-ph' }); ph.style.setProperty('--cw', bcw); boardEl.append(ph); } }
    potEl.textContent = 'Pot ' + pot + (level ? '  ·  Blinds ' + sb + '/' + bb : '');
    ui.showScore([['Chips', stack[0]], ['Hand', handNo]]);
  }
  new ResizeObserver(() => drawAll()).observe(L.felt);

  // ---------- betting ----------
  function put(p, amt) {
    amt = Math.min(amt, stack[p]); stack[p] -= amt; bets[p] += amt; committed[p] += amt; pot += amt; if (stack[p] === 0) allin[p] = true; return amt;
  }
  function equity(p, sims) {
    const known = new Set(hole[p].concat(board).map(c => c.id));
    const rest = full.filter(c => !known.has(c.id));
    const opps = inHand().filter(q => q !== p).length || 1;
    const need = (5 - board.length) + 2 * opps;
    let win = 0;
    for (let s = 0; s < sims; s++) {
      for (let i = 0; i < need; i++) { const j = i + rand(rest.length - i); const t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
      const fb = board.concat(rest.slice(0, 5 - board.length));
      const mine = eval7(hole[p].concat(fb)); let bestO = -1;
      for (let o = 0; o < opps; o++) { const oh = rest.slice(5 - board.length + o * 2, 5 - board.length + o * 2 + 2); const sc = eval7(oh.concat(fb)); if (sc > bestO) bestO = sc; }
      win += mine > bestO ? 1 : mine === bestO ? .5 : 0;
    }
    return win / sims;
  }
  const personality = [0, 1.05, .9, 1.2];
  function botAct(p) {
    const need = Math.max(0, curBet - bets[p]), toCall = Math.min(need, stack[p]);
    const live = inHand().length;
    let eq = equity(p, board.length ? 110 : 90) + (Math.random() - .5) * .06;
    const ag = personality[p];
    const potOdds = toCall / (pot + toCall || 1);
    const stk = stack[p] + bets[p];
    const raiseTo = frac => Math.min(stk, Math.max(curBet + minRaise, Math.round((curBet + frac * (pot + toCall)) / 5) * 5));
    if (need === 0) {
      if (eq > .66 / ag && Math.random() < .85) return { a: 'raise', to: raiseTo(.5 + Math.random() * .4) };
      if (eq > .52 && Math.random() < .35 * ag) return { a: 'raise', to: raiseTo(.4) };
      if (eq < .3 && live === 2 && Math.random() < .08 * ag) return { a: 'raise', to: raiseTo(.6) };
      return { a: 'call' };
    }
    if (eq > .78 && Math.random() < .8 * ag) return { a: 'raise', to: raiseTo(.7 + Math.random() * .6) };
    if (eq > .62 && Math.random() < .3 * ag) return { a: 'raise', to: raiseTo(.5) };
    if (eq + .02 < potOdds * (1.05 - (ag - 1) * .5) && toCall > bb * .6) return { a: 'fold' };
    if (toCall >= stack[p] && eq < .45) return { a: 'fold' };
    return { a: 'call' };
  }
  function userAct() {
    const mine = g; return new Promise((resolve, reject) => {
      const need = Math.max(0, curBet - bets[0]), toCall = Math.min(need, stack[0]);
      const minTo = Math.min(stack[0] + bets[0], curBet + minRaise), maxTo = stack[0] + bets[0];
      const A = L.actions; A.innerHTML = '';
      const done = v => { A.innerHTML = ''; resolve(v); };
      A.append(el('button', { class: 'btn', text: 'Fold', onclick: () => done({ a: 'fold' }) }));
      A.append(el('button', { class: 'btn primary', text: need === 0 ? 'Check' : (toCall >= stack[0] ? 'Call all-in ' + toCall : 'Call ' + toCall), onclick: () => done({ a: 'call' }) }));
      if (maxTo > curBet && stack[0] > toCall) {
        const row = el('div', { class: 'hd-raise' });
        const rng = el('input', { type: 'range', min: minTo, max: maxTo, step: 5, value: minTo, 'aria-label': 'Raise amount' });
        const btn = el('button', { class: 'btn', text: '' });
        const upd = () => { const v = +rng.value; btn.textContent = (curBet === 0 ? 'Bet ' : 'Raise to ') + (v >= maxTo ? maxTo + ' (all-in)' : v); };
        const set = v => { rng.value = Math.max(minTo, Math.min(maxTo, Math.round(v / 5) * 5)); upd(); };
        rng.addEventListener('input', upd); upd();
        btn.onclick = () => done({ a: 'raise', to: +rng.value });
        const pre = (t, f) => el('button', { class: 'btn sm', text: t, onclick: () => set(f()) });
        row.append(pre('Min', () => minTo), pre('½ pot', () => curBet + (pot + toCall) / 2), pre('Pot', () => curBet + pot + toCall), pre('All-in', () => maxTo), rng, btn);
        A.append(row);
      }
      pending = { reject };
    }).finally(() => { if (mine === g) { pending = null; } });
  }
  async function betRound(first) {
    const acted = [false, false, false, false]; let p = first;
    for (let guard = 0; guard < 80; guard++) {
      if (inHand().length === 1) return;
      const el_ = canAct();
      if (!el_.length) return;
      if (el_.every(q => bets[q] === curBet && (acted[q] || el_.length === 1))) return;
      if (!el_.includes(p) || (acted[p] && bets[p] === curBet)) { p = (p + 1) % 4; continue; }
      drawAll(p);
      let act;
      if (p === 0) { msg(curBet > bets[0] ? 'Your turn — ' + (curBet - bets[0]) + ' to call' : 'Your turn — check or bet'); act = await userAct(); }
      else { msg(NAMES[p] + ' is thinking…'); await cancelable(500); act = botAct(p); }
      if (act.a === 'fold') { folded[p] = true; msg(NAMES[p] + (p ? ' folds' : ' fold')); }
      else if (act.a === 'raise' && Math.min(act.to, stack[p] + bets[p]) > curBet) {
        const to = Math.max(curBet + Math.min(minRaise, stack[p] + bets[p] - curBet), Math.min(act.to, stack[p] + bets[p]));
        const size = to - curBet; put(p, to - bets[p]);
        if (size >= minRaise) minRaise = size; curBet = Math.max(curBet, bets[p]);
        for (let q = 0; q < 4; q++) if (q !== p) acted[q] = false;
        msg(NAMES[p] + (p ? ' raises to ' : ' raise to ') + bets[p] + (allin[p] ? ' (all-in)' : ''));
      } else {
        const amt = put(p, Math.max(0, curBet - bets[p]));
        msg(NAMES[p] + (amt ? (p ? ' calls ' : ' call ') + amt + (allin[p] ? ' (all-in)' : '') : (p ? ' checks' : ' check')));
      }
      acted[p] = true; drawAll(p); await cancelable(p ? 450 : 250);
      p = (p + 1) % 4;
    }
  }

  // ---------- one hand ----------
  async function playHand() {
    handNo++; level = Math.min(LEVELS.length - 1, Math.floor((handNo - 1) / 6)); [sb, bb] = LEVELS[level];
    const alive = [0, 1, 2, 3].filter(p => stack[p] > 0);
    deck = shuffle(Cards.makeDeck()); board = []; pot = 0; showAll = false;
    hole = [null, null, null, null]; folded = [true, true, true, true]; allin = [false, false, false, false]; committed = [0, 0, 0, 0]; bets = [0, 0, 0, 0];
    alive.forEach(p => { folded[p] = false; hole[p] = [deck.pop(), deck.pop()]; });
    dealer = nextIdx(dealer, q => stack[q] > 0);
    let sbP, bbP, firstPre, firstPost;
    if (alive.length === 2) { sbP = dealer; bbP = nextIdx(dealer, q => stack[q] > 0); firstPre = sbP; firstPost = bbP; }
    else { sbP = nextIdx(dealer, q => stack[q] > 0); bbP = nextIdx(sbP, q => stack[q] > 0); firstPre = nextIdx(bbP, q => stack[q] > 0); firstPost = nextIdx(dealer, q => stack[q] > 0); }
    put(sbP, sb); put(bbP, bb); curBet = bb; minRaise = bb;
    ui.markLive(); L.actions.innerHTML = '';
    msg(`Hand ${handNo}: ${NAMES[sbP]} post${sbP ? 's' : ''} ${sb}, ${NAMES[bbP]} post${bbP ? 's' : ''} ${bb}`); drawAll(); await cancelable(900);
    const streets = [['Pre-flop', 0], ['Flop', 3], ['Turn', 1], ['River', 1]];
    for (let s = 0; s < 4; s++) {
      if (s > 0) {
        for (let i = 0; i < streets[s][1]; i++) board.push(deck.pop());
        for (let q = 0; q < 4; q++) bets[q] = 0; curBet = 0; minRaise = bb; msg(streets[s][0]); drawAll(); await cancelable(600);
      }
      const ca = canAct();
      if (inHand().length > 1 && (ca.length > 1 || (ca.length === 1 && bets[ca[0]] < curBet))) await betRound(s === 0 ? firstPre : firstPost);
      if (inHand().length === 1) break;
    }
    return showdown();
  }
  // Splits the pot into main/side pots by contribution level and awards each to the best eligible hand(s).
  function awardPots(committed, live, score) {
    const levels = [...new Set(committed.filter(x => x > 0))].sort((a, b) => a - b);
    let prev = 0; const wins = {};
    for (const lv of levels) {
      let slice = 0; for (let q = 0; q < 4; q++) slice += Math.max(0, Math.min(committed[q], lv) - Math.min(committed[q], prev));
      let elig = live.filter(p => committed[p] >= lv); prev = lv; if (!slice) continue;
      if (!elig.length) elig = live.slice();
      const best = Math.max(...elig.map(p => score[p])); const ws = elig.filter(p => score[p] === best);
      const each = Math.floor(slice / ws.length); ws.forEach((p, i) => { wins[p] = (wins[p] || 0) + each + (i === 0 ? slice - each * ws.length : 0); });
    }
    return wins;
  }
  async function showdown() {
    const live = inHand();
    for (let q = 0; q < 4; q++) bets[q] = 0;
    const results = [];
    if (live.length === 1) { const w = live[0]; stack[w] += pot; msg(NAMES[w] + (w ? ' wins ' : ' win ') + pot + ' — everyone else folded'); results.push([w, pot]); pot = 0; drawAll(); }
    else {
      while (board.length < 5) board.push(deck.pop());
      showAll = true; drawAll();
      const score = {}; live.forEach(p => { score[p] = eval7(hole[p].concat(board)); });
      const wins = awardPots(committed, live, score);
      const parts = [];
      for (const p in wins) { stack[p] += wins[p]; parts.push(`${NAMES[p]} ${+p ? 'wins' : 'win'} ${wins[p]} with ${CATS[catOf(score[p])]}`); results.push([+p, wins[p]]); }
      pot = 0; msg(parts.join(' · ')); drawAll();
    }
    return results;
  }

  async function newGame() {
    g++; const my = g; if (pending) { pending.reject('cancel'); pending = null; }
    stack = [1000, 1000, 1000, 1000]; hole = [null, null, null, null]; folded = [false, false, false, false]; allin = [false, false, false, false]; committed = [0, 0, 0, 0]; bets = [0, 0, 0, 0];
    board = []; pot = 0; dealer = 3; handNo = 0; level = 0; [sb, bb] = LEVELS[0]; showAll = false; L.actions.innerHTML = ''; ui.live = false;
    msg('Welcome! You start with 1000 chips.'); drawAll();
    try {
      for (;;) {
        await playHand();
        await cancelable(300);
        if (stack[0] === 0) { ui.record(false, { metric: handNo, label: 'Hands survived' }); ui.lose('You’re out of chips', `<p>You lasted <b>${handNo}</b> hands.</p>`); return; }
        if (stack.slice(1).every(s => s === 0)) { ui.record(true, { metric: handNo, label: 'Fastest win (hands)', lower: true }); ui.win('You cleaned out the table! 🤠', `<p>Won in <b>${handNo}</b> hands.</p>`); return; }
        await new Promise((res, rej) => { L.actions.innerHTML = ''; L.actions.append(el('button', { class: 'btn primary', text: 'Deal next hand', onclick: () => { L.actions.innerHTML = ''; res(); } })); pending = { reject: rej }; });
        pending = null; if (my !== g) return;
      }
    } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  window.__T = { awardPots, get stack() { return stack; }, get pot() { return pot; } };
  ui.onNew(newGame); newGame();
};
