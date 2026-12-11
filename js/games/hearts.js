/* Hearts — you (south) vs three computer players */
Game.start = function (ui) {
  const blunder = () => ({ easy: .5, medium: .2, hard: 0 }[ui.opt('lv')] || 0), oops = () => Math.random() < blunder();
  const { shuffle, sleep } = SEL;
  ui.rules(`<p><b>Goal:</b> finish with the <b>lowest score</b> when someone reaches 100 points.</p>
  <ul><li>Each <b>heart</b> you take is 1 point; the <b>Queen of ♠</b> is 13 points.</li>
  <li>Before each hand (except every 4th) you pass 3 cards: left, right, across, then none.</li>
  <li>The holder of the <b>2♣</b> leads. You must follow suit if you can.</li>
  <li>No points on the first trick, and hearts can't be led until a heart has been played.</li>
  <li><b>Shooting the moon:</b> take all 26 points and everyone else gets 26 instead.</li></ul>`);
  const NAMES = ['You', 'West', 'North', 'East'];
  const SEAT = ['s', 'w', 'n', 'e'];
  const rv = c => (c.r === 1 ? 14 : c.r);
  const isQS = c => c.s === 0 && c.r === 12;
  const pts = c => (c.s === 1 ? 1 : isQS(c) ? 13 : 0);
  const SORT = [0, 1, 3, 2];
  const sortHand = h => h.sort((a, b) => SORT.indexOf(a.s) - SORT.indexOf(b.s) || rv(a) - rv(b));

  const L = Cards.seats(ui.root, { s: 'You', w: 'West', n: 'North', e: 'East' });
  const seats = L.seats;
  let g = 0, hands, trick, scores, roundPts, broken, trickNo, round, pending = null, selected = new Set(), phase = '';

  function cancelable(ms) { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); }

  function drawHands() {
    if (!hands) return;
    const W = Math.max(260, seats.s.root.clientWidth - 8);
    const legal = phase === 'play' && pending ? new Set(pending.legal.map(c => c.id)) : null;
    Cards.renderHand(seats.s.hand, hands[0], {
      width: W,
      legal: legal ? c => legal.has(c.id) : (phase === 'pass' ? () => true : null),
      hlLegal: !!legal, selected,
      onClick: c => {
        if (phase === 'pass') { if (selected.has(c.id)) selected.delete(c.id); else if (selected.size < 3) selected.add(c.id); drawHands(); updatePass(); }
        else if (pending && pending.legal.some(x => x.id === c.id)) { const p = pending; pending = null; p.resolve(c); }
      },
    });
    Cards.miniBacks(seats.w.hand, hands[1].length, true); Cards.miniBacks(seats.n.hand, hands[2].length, false); Cards.miniBacks(seats.e.hand, hands[3].length, true);
    for (let p = 0; p < 4; p++) { seats[SEAT[p]].name.textContent = NAMES[p] + ' · ' + scores[p]; seats[SEAT[p]].sub.textContent = roundPts[p] ? roundPts[p] + ' this hand' : ''; }
    ui.showScore(NAMES.map((n, i) => [n, scores[i]]));
  }
  new ResizeObserver(() => drawHands()).observe(L.felt);
  function turnMark(p) { for (let i = 0; i < 4; i++) seats[SEAT[i]].name.classList.toggle('turn', i === p); }
  function msg(t) { L.msg.textContent = t; }
  function clearTrick() { SEAT.forEach(k => { seats[k].play.innerHTML = ''; }); }

  function legalPlays(p) {
    const h = hands[p];
    if (!trick.length) {
      if (trickNo === 0) return h.filter(c => c.s === 3 && c.r === 2);
      if (!broken) { const nh = h.filter(c => c.s !== 1); if (nh.length) return nh; }
      return h;
    }
    const led = trick[0].c.s;
    const f = h.filter(c => c.s === led);
    if (f.length) return f;
    if (trickNo === 0) { const np = h.filter(c => !pts(c)); if (np.length) return np; }
    return h;
  }
  const maxBy = (a, f) => a.reduce((b, c) => (f(c) > f(b) ? c : b));
  const minBy = (a, f) => a.reduce((b, c) => (f(c) < f(b) ? c : b));
  function winningPlay() { const led = trick[0].c.s; return maxBy(trick.filter(t => t.c.s === led), t => rv(t.c)); }
  function aiChoose(p, legal) { if (legal.length > 1 && oops()) return legal[Math.floor(Math.random() * legal.length)]; return aiChoose0(p, legal); }
  function aiChoose0(p, legal) {
    const h = hands[p];
    if (legal.length === 1) return legal[0];
    if (!trick.length) {
      let c = legal.filter(x => x.s !== 1); if (!c.length) c = legal;
      if (h.some(isQS)) { const ns = c.filter(x => x.s !== 0); if (ns.length) c = ns; }
      return minBy(c, x => rv(x) + (x.s === 0 && rv(x) >= 12 ? 20 : 0));
    }
    const led = trick[0].c.s, w = winningPlay(), tp = trick.reduce((s, t) => s + pts(t.c), 0), last = trick.length === 3;
    const follow = legal.filter(c => c.s === led);
    if (follow.length) {
      const q = follow.find(isQS); if (q && led === 0 && rv(w.c) > 12) return q;
      const lower = follow.filter(c => rv(c) < rv(w.c));
      if (lower.length) return maxBy(lower, rv);
      if (last) { const nq = follow.filter(c => !isQS(c)); return maxBy(nq.length ? nq : follow, rv); }
      const nq = follow.filter(c => !isQS(c)); return minBy(nq.length ? nq : follow, rv);
    }
    const qs = legal.find(isQS); if (qs) return qs;
    const hs = legal.filter(c => c.s === 1); if (hs.length) return maxBy(hs, rv);
    return maxBy(legal, c => rv(c) + (c.s === 0 && rv(c) >= 13 ? 10 : 0));
  }
  function aiPass(p) {
    const h = hands[p], spadeLen = h.filter(c => c.s === 0).length;
    const len = s => h.filter(c => c.s === s).length;
    const danger = c => {
      if (isQS(c)) return spadeLen >= 6 ? 20 : 100;
      if (c.s === 0 && rv(c) >= 13) return h.some(isQS) ? 5 : (spadeLen <= 4 ? 70 : 10);
      let d = c.s === 1 ? 12 + rv(c) * 2.5 : (rv(c) >= 11 ? rv(c) * 2 : rv(c) * .5);
      if (c.s !== 1 && c.s !== 0 && len(c.s) <= 2) d += 14;
      return d;
    };
    return [...h].sort((a, b) => danger(b) - danger(a)).slice(0, 3);
  }

  const viol = [];
  function audit(p, c) { // test hook: records any rule violation
    const h = hands[p];
    if (trick.length) { const led = trick[0].c.s; if (c.s !== led && h.some(x => x.s === led)) viol.push('failed to follow suit'); if (trickNo === 0 && c.s !== led && pts(c) && h.some(x => !pts(x) && x.s !== led)) viol.push('points on first trick'); }
    else { if (trickNo === 0 && !(c.s === 3 && c.r === 2)) viol.push('first lead not 2C'); if (c.s === 1 && !broken && h.some(x => x.s !== 1)) viol.push('led unbroken hearts'); }
    if (!h.some(x => x.id === c.id)) viol.push('card not in hand');
  }
  window.__T = { viol };
  function updatePass() {
    const b = L.actions.querySelector('button'); if (b) b.disabled = selected.size !== 3;
  }
  function waitUser(legal) { return new Promise((resolve, reject) => { pending = { legal, resolve, reject }; drawHands(); }); }

  async function newGame() {
    g++; const my = g;
    if (pending) { pending.reject('cancel'); pending = null; }
    scores = [0, 0, 0, 0]; round = 0; roundPts = [0, 0, 0, 0]; hands = [[], [], [], []]; trick = []; phase = '';
    clearTrick(); L.actions.innerHTML = ''; ui.live = false;
    try { await playGame(my); } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  async function playGame(my) {
    for (;;) {
      await playRound(my);
      const max = Math.max(...scores);
      if (max >= 100) break;
      await new Promise((res, rej) => {
        L.actions.innerHTML = ''; const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = 'Next hand';
        b.onclick = () => { L.actions.innerHTML = ''; res(); }; L.actions.append(b);
        pending = { legal: [], resolve: () => {}, reject: rej };
      });
      pending = null;
    }
    const low = Math.min(...scores), won = scores[0] === low;
    ui.record(won, { metric: scores[0], label: 'Best (lowest) score', lower: true });
    const order = [0, 1, 2, 3].sort((a, b) => scores[a] - scores[b]);
    const table = '<p>' + order.map((p, i) => `${i + 1}. <b>${NAMES[p]}</b> — ${scores[p]}`).join('<br>') + '</p>';
    msg(won ? 'You win the game! 🎉' : 'Game over — ' + NAMES[order[0]] + ' wins.');
    if (won) ui.win('You win! ♥', table); else ui.lose('Game over', table);
  }

  async function playRound(my) {
    const deck = shuffle(Cards.makeDeck());
    hands = [0, 1, 2, 3].map(i => sortHand(deck.slice(i * 13, i * 13 + 13)));
    roundPts = [0, 0, 0, 0]; trick = []; broken = false; trickNo = 0; clearTrick();
    const dirs = ['left', 'right', 'across', 'none'], dir = dirs[round % 4]; round++;
    // ---- passing ----
    if (dir !== 'none') {
      phase = 'pass'; selected = new Set(); drawHands();
      msg('Choose 3 cards to pass ' + dir);
      await new Promise((res, rej) => {
        L.actions.innerHTML = ''; const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = 'Pass ' + dir; b.disabled = true;
        b.onclick = () => { L.actions.innerHTML = ''; res(); }; L.actions.append(b);
        pending = { legal: [], resolve: () => {}, reject: rej };
      });
      pending = null;
      const k = dir === 'left' ? 1 : dir === 'right' ? 3 : 2;
      const out = [0, 1, 2, 3].map(p => p === 0 ? hands[0].filter(c => selected.has(c.id)) : aiPass(p));
      const incoming = [0, 1, 2, 3].map(p => out[(p - k + 4) % 4]);
      for (let p = 0; p < 4; p++) { const ids = new Set(out[p].map(c => c.id)); hands[p] = hands[p].filter(c => !ids.has(c.id)); }
      for (let p = 0; p < 4; p++) hands[p] = sortHand(hands[p].concat(incoming[p]));
      selected = new Set(incoming[0].map(c => c.id));
      phase = 'recv'; drawHands(); msg('You received: ' + incoming[0].map(Cards.cardName).join(' '));
      await cancelable(1500); selected = new Set();
    }
    phase = 'play'; ui.markLive();
    let leader = hands.findIndex(h => h.some(c => c.s === 3 && c.r === 2));
    for (trickNo = 0; trickNo < 13; trickNo++) {
      trick = []; clearTrick();
      for (let i = 0; i < 4; i++) {
        const p = (leader + i) % 4;
        turnMark(p);
        const legal = legalPlays(p);
        let card;
        if (p === 0) { msg(trickNo === 0 && i === 0 ? 'You lead — play the 2♣' : 'Your turn'); card = await waitUser(legal); pending = null; }
        else { msg(NAMES[p] + ' is thinking…'); await cancelable(550); card = aiChoose(p, legal); }
        audit(p, card);
        hands[p] = hands[p].filter(c => c.id !== card.id);
        trick.push({ p, c: card }); if (card.s === 1) broken = true;
        Cards.setPlayed(seats[SEAT[p]].play, card, false);
        drawHands();
      }
      turnMark(-1);
      const w = winningPlay(); const gain = trick.reduce((s, t) => s + pts(t.c), 0);
      roundPts[w.p] += gain;
      Cards.setPlayed(seats[SEAT[w.p]].play, w.c, true);
      msg(NAMES[w.p] + (w.p === 0 ? ' take' : ' takes') + ' the trick' + (gain ? ' (+' + gain + ')' : ''));
      drawHands();
      await cancelable(950);
      leader = w.p;
    }
    // ---- scoring ----
    clearTrick(); phase = 'done';
    const moon = roundPts.findIndex(x => x === 26);
    if (moon >= 0) { for (let p = 0; p < 4; p++) scores[p] += p === moon ? 0 : 26; msg(NAMES[moon] + (moon === 0 ? ' shot' : ' shoots') + ' the moon! 🌙'); }
    else { for (let p = 0; p < 4; p++) scores[p] += roundPts[p]; msg('Hand over: ' + NAMES.map((n, p) => n + ' +' + roundPts[p]).join(' · ')); }
    drawHands();
  }
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.onNew(newGame); newGame();
};
