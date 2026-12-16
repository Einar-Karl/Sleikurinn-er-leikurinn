/* Schafkopf — Bavaria's classic 4-player trick game with the 32-card German deck: Sauspiel, Wenz and Solo */
Game.start = function (ui) {
  const { el, msg, lab, sleep, shuffle } = SEL; ui.rules('');
  ui.css(`.sf{background:radial-gradient(ellipse at 50% 35%,#33691e,#1b3d0f);border-radius:16px;padding:10px;color:#fff;display:flex;flex-direction:column;gap:8px;user-select:none;-webkit-user-select:none;--sc2:min(11vw,62px)}
  .sf-opp{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap}
  .sf-p{background:rgba(0,0,0,.28);border-radius:10px;padding:4px 10px;font-size:.85rem;text-align:center;flex:1;min-width:90px;border:2px solid transparent}
  .sf-p.turn{border-color:#ffd54a}.sf-p b{display:block;font-size:.95rem}.sf-p .tag{color:#ffd54a;font-weight:800}
  .sf-ann{text-align:center;font-weight:800;background:rgba(0,0,0,.22);border-radius:999px;padding:3px 12px;min-height:1.4em}
  .sf-trick{display:grid;grid-template-columns:repeat(3,auto);grid-template-rows:repeat(3,auto);justify-content:center;align-items:center;gap:2px;min-height:calc(var(--sc2)*3.2)}
  .sf-c{width:var(--sc2);height:calc(var(--sc2)*1.5);border-radius:6px;background:#fffdf5;border:2px solid var(--sc);color:var(--sc);position:relative;display:grid;place-items:center;box-shadow:0 2px 4px rgba(0,0,0,.4);flex:none}
  .sf-c .n{position:absolute;left:4px;top:2px;font:800 calc(var(--sc2)*.3)/1 Georgia,serif}
  .sf-c .s{font-size:calc(var(--sc2)*.42);line-height:1;margin-top:20%}
  .sf-c.tr{background:#fff8e1}.sf-c.tr::after{content:'★';position:absolute;right:3px;top:1px;font-size:calc(var(--sc2)*.22);color:#ff8f00}
  .sf-c.mine{cursor:pointer}.sf-c.off{opacity:.45;filter:grayscale(.5)}.sf-c.win{outline:3px solid #ffd54a}
  .sf-hand{display:flex;gap:3px;justify-content:center;flex-wrap:wrap}
  .sf-act{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;min-height:42px}
  .sf-act .btn{font-size:.95rem}
  .sf-sum{background:rgba(0,0,0,.25);border-radius:10px;padding:8px 12px;font-size:.9rem;text-align:center}`);
  ui.option('rounds', 'Game length', [['4', '4 deals'], ['8', '8 deals'], ['12', '12 deals']], '4');
  ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  // suits 0 Eichel (acorns), 1 Gras (leaves), 2 Herz (hearts), 3 Schellen (bells); ranks 7 8 9 10 U=11 O=12 K=13 A=14
  const SU = ['🌰', '🍃', '❤️', '🔔'], SN = ['Eichel', 'Gras', 'Herz', 'Schellen'], SC = ['#6d4c41', '#2e7d32', '#c62828', '#f9a825'];
  const RN = { 7: '7', 8: '8', 9: '9', 10: '10', 11: 'U', 12: 'O', 13: 'K', 14: 'A' }, PT = { 10: 10, 11: 2, 12: 3, 13: 4, 14: 11 };
  const NAMES = ['You', 'Sepp', 'Resi', 'Franz'], RANKG = { sau: 1, wenz: 2, solo: 3 };
  const DECK = []; for (let s = 0; s < 4; s++) for (let r = 7; r <= 14; r++) DECK.push({ id: s * 20 + r, s, r });
  const pts = c => PT[c.r] || 0, pname = p => p === 0 ? lab('You') : NAMES[p];
  const oppEl = el('div', { class: 'sf-opp' }), annEl = el('div', { class: 'sf-ann' }), trickEl = el('div', { class: 'sf-trick' }), handEl = el('div', { class: 'sf-hand' }), actEl = el('div', { class: 'sf-act' }), meEl = el('div', { class: 'sf-opp' }), sumEl = el('div');
  ui.root.append(el('div', { class: 'sf' }, oppEl, annEl, trickEl, actEl, handEl, meEl, sumEl));
  let g = 0, hands, game, declarer, partner, revealed, trick, leader, turn, taken, totals, dealer, dealNo, phase, bids, busy, over, lastWin;
  const wait = ms => { const my = g; return sleep(window.__fast ? 0 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const run = p => p.catch(e => { if (e !== 'cancel') throw e; });
  // ---- rules ----
  const isTrump = (c, gm) => gm.type === 'wenz' ? c.r === 11 : c.r === 11 || c.r === 12 || c.s === (gm.type === 'solo' ? gm.suit : 2);
  const eff = (c, gm) => isTrump(c, gm) ? 'T' : c.s;
  const SUITORD = gm => gm.type === 'wenz' ? [7, 8, 9, 12, 13, 10, 14] : [7, 8, 9, 13, 10, 14];
  const power = (c, gm) => { if (isTrump(c, gm)) { if (c.r === 12) return 200 + (3 - c.s); if (c.r === 11) return 100 + (3 - c.s); return 50 + [7, 8, 9, 13, 10, 14].indexOf(c.r); } return SUITORD(gm).indexOf(c.r); };
  const trickWinner = (tr, gm) => { const led = eff(tr[0].c, gm); let w = tr[0]; for (const t of tr.slice(1)) { const e = eff(t.c, gm), we = eff(w.c, gm); if (e === we ? power(t.c, gm) > power(w.c, gm) : e === 'T') w = t; } return w.p; };
  function legal(p, gm) {
    const h = hands[p]; const ace = gm.type === 'sau' ? h.find(c => c.s === gm.suit && c.r === 14) : null;
    if (!trick.length) { if (ace && h.length > 1) { const others = h.filter(c => eff(c, gm) === gm.suit && c !== ace); if (others.length && others.length < 3) return h.filter(c => eff(c, gm) !== gm.suit || c === ace); } return h.slice(); }
    const led = eff(trick[0].c, gm), follow = h.filter(c => eff(c, gm) === led);
    if (follow.length) return ace && led === gm.suit ? [ace] : follow;
    return ace && h.length > 1 ? h.filter(c => c !== ace) : h.slice();
  }
  // callable aces for a Sauspiel: a suit (not hearts) where you hold a plain card but not the ace
  const callable = h => [0, 1, 3].filter(s => !h.some(c => c.s === s && c.r === 14) && h.some(c => c.s === s && c.r !== 11 && c.r !== 12));
  // ---- bidding strength (computer) ----
  function wish(p) {
    const h = hands[p], lv = ui.opt('lv'), O = h.filter(c => c.r === 12).length, U = h.filter(c => c.r === 11).length;
    const aces = s => h.filter(c => c.r === 14 && (s == null || c.s !== s)).length;
    let bestW = null;
    for (const s of [0, 1, 2, 3]) { const gm = { type: 'solo', suit: s }, tr = h.filter(c => isTrump(c, gm)); const st = tr.length + O * .8 + U * .4 + (h.some(c => c.r === 12 && c.s === 0) ? .6 : 0) + aces(s) * .5;
      if (tr.length >= 6 && O + U >= 3 && st >= (lv === 'hard' ? 9.4 : 9.8)) { if (!bestW || st > bestW.st) bestW = { type: 'solo', suit: s, st }; } }
    if (bestW) return bestW;
    if (U >= 3 && aces(null) >= 2 && h.some(c => c.r === 11 && c.s <= 1)) return { type: 'wenz' };
    const tr = h.filter(c => isTrump(c, { type: 'sau' })).length, calls = callable(h);
    if (calls.length && tr >= 4 && (O >= 1 || tr >= 5) && tr + O * .5 >= (lv === 'easy' ? 4.5 : 5)) { const s = calls.sort((a, b) => h.filter(c => c.s === a).length - h.filter(c => c.s === b).length)[0]; return { type: 'sau', suit: s }; }
    return null;
  }
  // ---- flow ----
  function newGame() { g++; totals = [0, 0, 0, 0]; dealer = 3; dealNo = 0; over = false; ui.live = false; sumEl.innerHTML = ''; run(deal()); }
  async function deal() {
    dealer = (dealer + 1) % 4; const d = shuffle(DECK.slice()); hands = [0, 1, 2, 3].map(i => d.slice(i * 8, i * 8 + 8).sort(sortFn({ type: 'sau' })));
    game = null; declarer = -1; partner = -1; revealed = false; trick = []; taken = [[], [], [], []]; lastWin = null; bids = []; busy = false; phase = 'bid';
    turn = (dealer + 1) % 4; draw(); await bidLoop();
  }
  const sortFn = gm => (a, b) => (isTrump(b, gm) - isTrump(a, gm)) || (isTrump(a, gm) ? power(b, gm) - power(a, gm) : a.s - b.s || power(b, gm) - power(a, gm));
  const outranks = (w, cur) => !cur || RANKG[w.type] > RANKG[cur.type];
  async function bidLoop() {
    while (bids.length < 4) {
      const p = turn; draw();
      if (p === 0) { ui.status(game ? msg('{} wants to play. Do you want something higher?').replace('{}', pname(declarer)) : 'Do you want to play? Choose a game or pass.'); return; }
      await wait(700); const w = wish(p); const say = w && outranks(w, game) ? w : null; bid(p, say);
    }
    await startPlay();
  }
  function bid(p, w) {
    bids.push({ p, w }); if (w) { game = { type: w.type, suit: w.suit }; declarer = p; }
    ui.toast(w ? msg('{}: I would play!').replace('{}', pname(p)) : msg('{}: pass').replace('{}', pname(p)), 900); turn = (turn + 1) % 4;
  }
  async function humanBid(w) { if (phase !== 'bid' || turn !== 0) return; ui.markLive(); if (w && !outranks(w, game)) return; bid(0, w); await bidLoop(); }
  async function startPlay() {
    if (!game) { annEl.textContent = lab('Everybody passed — new deal.'); ui.status('Everybody passed — the cards are dealt again.'); await wait(1500); dealer = (dealer + 3) % 4; return deal(); }
    if (game.type === 'sau') partner = hands.findIndex(h => h.some(c => c.s === game.suit && c.r === 14));
    hands = hands.map(h => h.slice().sort(sortFn(game))); phase = 'play'; leader = (dealer + 1) % 4; turn = leader; draw();
    ui.status(msg('{} plays {}.').replace('{}', pname(declarer)).replace('{}', gameName(game)) + (partner === 0 && declarer !== 0 ? ' ' + msg('You hold the called ace — you are the secret partner!') : ''));
    await loop();
  }
  const gameName = gm => gm.type === 'sau' ? msg('a Sauspiel with the {} ace').replace('{}', SU[gm.suit] + ' ' + SN[gm.suit]) : gm.type === 'wenz' ? 'Wenz' : msg('a {} Solo').replace('{}', SU[gm.suit] + ' ' + SN[gm.suit]);
  const team = p => p === declarer || p === partner ? 'D' : 'O';
  // what player p knows about q: 1 = same side, -1 = other side, 0 = not known yet
  const knows = (p, q) => { if (p === q) return 1; if (game.type !== 'sau' || revealed || p === partner) return team(p) === team(q) ? 1 : -1; if (q === declarer || p === declarer) return team(p) === team(q) ? 1 : 0; return 0; };
  async function loop() {
    while (phase === 'play') {
      if (turn === 0) { draw(); ui.status(trick.length ? 'Your turn — highlighted cards may be played.' : 'Your lead.'); return; }
      busy = true; draw(); await wait(650); busy = false; await play(turn, choose(turn));
    }
  }
  async function play(p, c) {
    hands[p].splice(hands[p].indexOf(c), 1); trick.push({ p, c }); lastWin = null;
    if (game.type === 'sau' && c.s === game.suit && c.r === 14) { revealed = true; if (p !== 0) ui.toast(msg('{} is the partner!').replace('{}', pname(p)), 1500); }
    turn = (turn + 1) % 4; draw();
    if (trick.length === 4) {
      const w = trickWinner(trick, game); lastWin = w; busy = true; draw(); await wait(1200); busy = false;
      taken[w].push(...trick.map(t => t.c)); trick = []; leader = w; turn = w; lastWin = null;
      if (!hands[0].length) return endDeal();
      draw();
    }
  }
  async function humanPlay(c) {
    if (phase !== 'play' || turn !== 0 || busy) return; if (!legal(0, game).includes(c)) { ui.toast('You must follow suit (trumps count as one suit).'); return; }
    ui.markLive(); await play(0, c); await loop();
  }
  function choose(p) {
    const L = legal(p, game), lv = ui.opt('lv'); if (L.length === 1) return L[0];
    if (lv === 'easy' && Math.random() < .3) return L[Math.floor(Math.random() * L.length)];
    const gm = game, low = cs => cs.slice().sort((a, b) => (pts(a) + (isTrump(a, gm) ? 8 : 0)) - (pts(b) + (isTrump(b, gm) ? 8 : 0)) || power(a, gm) - power(b, gm))[0];
    const myTr = L.filter(c => isTrump(c, gm));
    if (!trick.length) {
      if (team(p) === 'D' && myTr.length >= (gm.type === 'sau' ? 2 : 1)) return myTr.sort((a, b) => power(b, gm) - power(a, gm))[0];
      if (gm.type === 'sau' && team(p) === 'O' && !revealed) { const cs = L.filter(c => eff(c, gm) === gm.suit); if (cs.length) return low(cs); }
      const aces = L.filter(c => !isTrump(c, gm) && c.r === 14); if (aces.length) return aces[0];
      return low(L);
    }
    const w = trickWinner(trick, gm), friend = knows(p, w) === 1, last = trick.length === 3, worth = trick.reduce((a, t) => a + pts(t.c), 0);
    const strong = friend && (last || power(trick.find(t => t.p === w).c, gm) >= 200);
    if (friend && (strong || (lv === 'hard' && trick.length === 2 && power(trick.find(t => t.p === w).c, gm) >= 100))) { const fat = L.filter(c => !isTrump(c, gm)).sort((a, b) => pts(b) - pts(a))[0]; return fat && pts(fat) >= 10 ? fat : L.slice().sort((a, b) => pts(b) - pts(a) || power(a, gm) - power(b, gm))[0]; }
    const winners = L.filter(c => trickWinner(trick.concat({ p, c }), gm) === p);
    if (winners.length && !friend && (last || worth >= 4 || lv !== 'easy')) return winners.sort((a, b) => power(a, gm) - power(b, gm))[0];
    return low(L);
  }
  async function endDeal() {
    phase = 'end'; const dPts = [0, 1, 2, 3].filter(p => team(p) === 'D').reduce((a, p) => a + taken[p].reduce((x, c) => x + pts(c), 0), 0), oPts = 120 - dPts;
    const dTricks = [0, 1, 2, 3].filter(p => team(p) === 'D').reduce((a, p) => a + taken[p].length, 0) / 4;
    const dWin = dPts >= 61, schneider = dWin ? oPts <= 30 : dPts <= 30, schwarz = dWin ? dTricks === 8 : dTricks === 0;
    const base = (game.type === 'sau' ? 10 : 50) + (schneider ? 10 : 0) + (schwarz ? 10 : 0), sign = dWin ? 1 : -1;
    for (let p = 0; p < 4; p++) { if (game.type === 'sau') totals[p] += (team(p) === 'D' ? sign : -sign) * base; else totals[p] += p === declarer ? sign * base * 3 : -sign * base; }
    dealNo++; draw();
    const youWon = (team(0) === 'D') === dWin;
    sumEl.innerHTML = ''; sumEl.append(el('div', { class: 'sf-sum' }, el('div', { text: msg('{} — playing side {} points, others {}.').replace('{}', gameName(game)).replace('{}', dPts).replace('{}', oPts) }), el('div', { text: (dWin ? lab('The players win') : lab('The players lose')) + (schwarz ? ' · Schwarz' : schneider ? ' · Schneider' : '') + ' · ' + (youWon ? lab('your side wins this deal') : lab('your side loses this deal')) })));
    ui.status(youWon ? 'Your side wins this deal!' : 'Your side loses this deal.');
    if (dealNo >= +ui.opt('rounds')) return endMatch();
    await wait(3000); sumEl.innerHTML = ''; await deal();
  }
  function endMatch() {
    over = true; draw(); const won = totals[0] > Math.max(totals[1], totals[2], totals[3]);
    ui.record(won, { metric: totals[0], label: 'Most points' });
    const body = `<p>${[0, 1, 2, 3].map(p => pname(p) + ': ' + totals[p]).join(' · ')}</p>`;
    if (won) { ui.confetti && ui.confetti(); ui.win('You win! 🎉', body); } else ui.lose(msg('{} wins').replace('{}', pname(totals.indexOf(Math.max(...totals)))), body);
  }
  // ---- drawing ----
  function cardEl(c, cls) { const e = el('div', { class: 'sf-c' + (cls ? ' ' + cls : '') }); e.style.setProperty('--sc', SC[c.s]); e.append(el('span', { class: 'n', text: RN[c.r] }), el('span', { class: 's', text: SU[c.s] })); e.setAttribute('aria-label', SN[c.s] + ' ' + RN[c.r]); return e; }
  function pill(p) {
    const tag = !game || phase === 'bid' ? (bids.find(b => b.p === p) ? (bids.find(b => b.p === p).w ? '✋' : '—') : '') : p === declarer ? '★ ' + lab('player') : game.type === 'sau' && (revealed || p === 0 && partner === 0) && p === partner ? '★ ' + lab('partner') : '';
    return el('div', { class: 'sf-p' + (turn === p && !over ? ' turn' : '') }, el('b', { text: (p ? '🤖 ' : '') + pname(p) }), el('span', { text: msg('Points: {}').replace('{}', totals[p]) + (phase === 'play' || phase === 'end' ? ' · ' + msg('Tricks: {}').replace('{}', taken[p].length / 4) : '') }), el('div', { class: 'tag', text: tag }));
  }
  function draw() {
    oppEl.innerHTML = ''; [1, 2, 3].forEach(p => oppEl.append(pill(p))); meEl.innerHTML = ''; meEl.append(pill(0));
    annEl.textContent = game ? msg('{} plays {}.').replace('{}', pname(declarer)).replace('{}', gameName(game)) : phase === 'bid' ? lab('Bidding') : '';
    trickEl.innerHTML = ''; const POS = { 2: [1, 2], 1: [2, 1], 3: [2, 3], 0: [3, 2] }; // grid row/col for N, W, E, S
    trick.forEach(t => { const e = cardEl(t.c, (game && isTrump(t.c, game) ? 'tr' : '') + (lastWin === t.p ? ' win' : '')); e.style.gridRow = POS[t.p][0]; e.style.gridColumn = POS[t.p][1]; trickEl.append(e); });
    const ok = phase === 'play' && turn === 0 && !busy ? new Set(legal(0, game)) : null;
    handEl.innerHTML = ''; hands[0].forEach(c => { const e = cardEl(c, 'mine' + (game && isTrump(c, game) ? ' tr' : !game && (c.r === 11 || c.r === 12 || c.s === 2) ? ' tr' : '') + (ok && !ok.has(c) ? ' off' : '')); e.onclick = () => run(humanPlay(c)); handEl.append(e); });
    actEl.innerHTML = '';
    if (phase === 'bid' && turn === 0) {
      actEl.append(el('button', { class: 'btn', text: lab('Pass'), onclick: () => run(humanBid(null)) }));
      if (outranks({ type: 'sau' }, game)) callable(hands[0]).forEach(s => actEl.append(el('button', { class: 'btn', text: 'Sauspiel ' + SU[s], title: SN[s], onclick: () => run(humanBid({ type: 'sau', suit: s })) })));
      if (outranks({ type: 'wenz' }, game)) actEl.append(el('button', { class: 'btn', text: 'Wenz', onclick: () => run(humanBid({ type: 'wenz' })) }));
      if (outranks({ type: 'solo' }, game)) [0, 1, 2, 3].forEach(s => actEl.append(el('button', { class: 'btn', text: 'Solo ' + SU[s], title: SN[s], onclick: () => run(humanBid({ type: 'solo', suit: s })) })));
    }
  }
  window.__sf = { get hands() { return hands; }, get game() { return game; }, get phase() { return phase; }, get turn() { return turn; }, get busy() { return busy; }, get over() { return over; }, get totals() { return totals; }, get trick() { return trick; }, get taken() { return taken; }, get declarer() { return declarer; }, get partner() { return partner; }, legal: () => legal(0, game), callable: () => callable(hands[0]), bid: w => run(humanBid(w)), play: c => run(humanPlay(c)), isTrump: c => isTrump(c, game), trickWinner: tr => trickWinner(tr, game) };
  ui.onNew(newGame); newGame();
};
