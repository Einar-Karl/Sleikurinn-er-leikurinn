/* Teen Patti — Indian three-card poker for play chips: you vs three computer players */
Game.start = function (ui) {
  const { el, msg, lab, sleep, shuffle } = SEL; ui.rules('');
  ui.css(`.tp-mid{display:flex;flex-direction:column;align-items:center;gap:6px}
  .tp-pot{font-weight:800;background:rgba(0,0,0,.3);border-radius:999px;padding:4px 16px;font-size:1.05rem}
  .tp-stake{font-size:.85rem;opacity:.9}
  .seat .sub{font-size:.78rem;min-height:1.1em}
  .seat.out{opacity:.45}
  .tp-hn{font-size:.78rem;font-weight:700;background:rgba(255,255,255,.18);border-radius:6px;padding:1px 6px;margin-top:3px;display:inline-block}`);
  ui.option('hands', 'Game length', [['10', '10 hands'], ['20', '20 hands'], ['all', 'Until one player has all the chips']], '10');
  ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const NAMES = ['You', 'Priya', 'Arjun', 'Vikram'], SEAT = ['s', 'w', 'n', 'e'], BOOT = 10, MAXSTAKE = 160, POTLIMIT = 1280;
  const CATN = ['High card', 'Pair', 'Colour', 'Sequence', 'Pure sequence', 'Trail'];
  const rk = c => (c.r === 1 ? 14 : c.r);
  // hand value: category then ranks; A-K-Q is the best sequence, A-2-3 the second best
  function value(cs) {
    const r = cs.map(rk).sort((a, b) => b - a), flush = cs.every(c => c.s === cs[0].s);
    let seq = 0; if (r[0] - r[1] === 1 && r[1] - r[2] === 1) seq = r[0] === 14 ? 16 : r[0]; else if (r[0] === 14 && r[1] === 3 && r[2] === 2) seq = 15;
    let cat, v;
    if (r[0] === r[2]) { cat = 5; v = [r[0], 0, 0]; }
    else if (seq && flush) { cat = 4; v = [seq, 0, 0]; }
    else if (seq) { cat = 3; v = [seq, 0, 0]; }
    else if (flush) { cat = 2; v = r; }
    else if (r[0] === r[1] || r[1] === r[2]) { cat = 1; const p = r[1], k = r[0] === r[1] ? r[2] : r[0]; v = [p, k, 0]; }
    else { cat = 0; v = r; }
    return ((cat * 17 + v[0]) * 17 + v[1]) * 17 + v[2];
  }
  const catOf = v => Math.floor(v / (17 * 17 * 17));
  // rough strength 0..1 (share of random hands this beats), from a sample made once
  const SAMPLE = (() => { const d = Cards.makeDeck(), out = []; for (let i = 0; i < 3000; i++) { const s = shuffle(d.slice()).slice(0, 3); out.push(value(s)); } return out.sort((a, b) => a - b); })();
  const strength = v => { let lo = 0, hi = SAMPLE.length; while (lo < hi) { const m = (lo + hi) >> 1; if (SAMPLE[m] < v) lo = m + 1; else hi = m; } return lo / SAMPLE.length; };
  const L = Cards.seats(ui.root, { s: lab('You'), w: NAMES[1], n: NAMES[2], e: NAMES[3] });
  const potEl = el('div', { class: 'tp-pot' }), stakeEl = el('div', { class: 'tp-stake' }); L.box.style.height = 'auto'; L.box.innerHTML = ''; L.box.append(el('div', { class: 'tp-mid' }, potEl, stakeEl));
  let g = 0, chips, hands, packed, seen, pot, stake, dealer, handNo, turn, pending = null, show = false, over = false, out;
  const wait = ms => { const my = g; return sleep(window.__fast ? 0 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const active = () => [0, 1, 2, 3].filter(p => !out[p] && !packed[p]);
  const pname = p => p === 0 ? lab('You') : NAMES[p];
  const cost = p => seen[p] ? stake * 2 : stake;
  function draw() {
    potEl.textContent = msg(`Pot ${pot}`); stakeEl.textContent = msg(`Stake ${stake} · blind ${stake} / seen ${stake * 2}`);
    for (let p = 0; p < 4; p++) {
      const S = L.seats[SEAT[p]]; S.root.classList.toggle('out', !!(out[p] || packed[p]));
      S.name.textContent = pname(p) + ' · ' + chips[p]; S.name.classList.toggle('turn', turn === p && !show && !over);
      const tag = out[p] ? lab('Out') : packed[p] ? lab('Packed') : !hands[p] ? '' : seen[p] ? lab('Seen') : lab('Blind');
      S.sub.innerHTML = ''; S.sub.append(tag);
      if (!hands[p]) { S.hand.innerHTML = ''; continue; }
      const faceUp = p === 0 ? seen[0] || show : show && !packed[p];
      if (faceUp) { Cards.renderHand(S.hand, hands[p], { width: p === 0 ? 230 : 130, cw: p === 0 ? 64 : 40 }); if (show && !packed[p] || p === 0) S.sub.append(' ', el('span', { class: 'tp-hn', text: lab(CATN[catOf(value(hands[p]))]) })); }
      else if (p === 0) Cards.renderHand(S.hand, hands[0], { width: 230, cw: 64, faceDown: true });
      else if (packed[p] || out[p]) S.hand.innerHTML = ''; else Cards.miniBacks(S.hand, 3, false, 3);
    }
  }
  function newGame() {
    g++; chips = [1000, 1000, 1000, 1000]; out = [false, false, false, false]; hands = [null, null, null, null]; packed = [false, false, false, false]; seen = [false, false, false, false];
    pot = 0; stake = BOOT; dealer = 3; handNo = 0; over = false; show = false; turn = -1; pending = null; ui.live = false; L.actions.innerHTML = '';
    draw(); run().catch(e => { if (e !== 'cancel') throw e; });
  }
  async function run() {
    const my = g;
    for (;;) {
      await hand(); if (my !== g) return;
      const lim = ui.opt('hands'); if (out[0] || [1, 2, 3].every(p => out[p]) || (lim !== 'all' && handNo >= +lim)) return finish();
      await new Promise(res => { L.actions.innerHTML = ''; L.actions.append(el('button', { class: 'btn primary', text: lab('Next hand'), onclick: () => { L.actions.innerHTML = ''; pending = null; res(); } })); pending = { next: () => { L.actions.innerHTML = ''; pending = null; res(); } }; });
      if (my !== g) return;
    }
  }
  async function hand() {
    handNo++;
    const deck = shuffle(Cards.makeDeck()); hands = [0, 1, 2, 3].map(p => out[p] ? null : deck.splice(0, 3));
    packed = out.slice(); seen = [false, false, false, false]; show = false; pot = 0; stake = BOOT;
    [0, 1, 2, 3].forEach(p => { if (!out[p]) { const b = Math.min(BOOT, chips[p]); chips[p] -= b; pot += b; } });
    do dealer = (dealer + 1) % 4; while (out[dealer]);
    turn = dealer; draw(); ui.status(msg(`Hand ${handNo}: everyone puts ${BOOT} in the pot.`)); await wait(700);
    let p = dealer, n = 0;
    for (;;) {
      do p = (p + 1) % 4; while (out[p] || packed[p]);
      if (active().length === 1) return win([active()[0]], false);
      if (pot >= POTLIMIT || ++n > 80) { ui.status('The pot limit is reached — everyone shows.'); await wait(700); return doShow(active()); }
      turn = p; draw();
      const a = p === 0 ? await human() : await bot(p);
      const r = await doAction(p, a);
      if (r === 'show') return;
    }
  }
  function bet(p, amt) { const a = Math.min(amt, chips[p]); chips[p] -= a; pot += a; return a; }
  function human() { return new Promise(res => { pending = { res: a => { pending = null; L.actions.innerHTML = ''; res(a); } }; buttons(); }); }
  function buttons() {
    const A = L.actions; A.innerHTML = ''; const c = cost(0), two = active().length === 2;
    const b = (t, f, cls) => A.append(el('button', { class: 'btn' + (cls ? ' ' + cls : ''), text: t, onclick: f }));
    if (!seen[0]) b('👀 ' + lab('See cards'), () => { seen[0] = true; ui.markLive(); draw(); buttons(); ui.status(msg(`Your hand: ${lab(CATN[catOf(value(hands[0]))])}. Chaal costs ${cost(0)}.`)); });
    b('🏳 ' + lab('Pack'), () => act('pack'));
    b(msg(`Chaal ${Math.min(c, chips[0])}`), () => act('chaal'), 'primary');
    if (stake < MAXSTAKE && chips[0] > c * 2) b(msg(`Raise ${c * 2}`), () => act('raise'));
    if (two) b('🃏 ' + msg(`Show (${Math.min(c, chips[0])})`), () => act('show'));
    if (!seen[0]) ui.status(msg(`Your turn. You are playing blind: ${c}. Or look at your cards.`)); else ui.status(msg(`Your turn. Chaal costs ${c}.`));
  }
  function act(a) { if (!pending || !pending.res) return; ui.markLive(); pending.res(a); }
  async function doAction(p, a) {
    const c = cost(p);
    if (a === 'pack') { packed[p] = true; ui.status(msg(p === 0 ? 'You pack.' : `${pname(p)} packs.`)); draw(); await wait(500); return; }
    if (a === 'show') { bet(p, c); ui.status(msg(p === 0 ? 'You ask for a show.' : `${pname(p)} asks for a show.`)); draw(); await wait(600); await doShow(active(), p); return 'show'; }
    if (a === 'raise') { stake = Math.min(MAXSTAKE, stake * 2); const amt = bet(p, cost(p)); ui.status(msg(p === 0 ? `You raise to ${amt}.` : `${pname(p)} raises to ${amt}.`)); }
    else { const amt = bet(p, c); ui.status(msg(p === 0 ? `You chaal ${amt}.` : seen[p] ? `${pname(p)} chaals ${amt}.` : `${pname(p)} plays blind: ${amt}.`)); }
    draw();
    if (chips[p] === 0) { await wait(600); ui.status(msg(p === 0 ? 'You are all in — everyone shows.' : `${pname(p)} is all in — everyone shows.`)); await wait(700); await doShow(active()); return 'show'; }
    await wait(p === 0 ? 300 : 650);
  }
  async function bot(p) {
    await wait(650);
    const lv = ui.opt('lv') || 'medium', v = value(hands[p]), s = strength(v), two = active().length === 2;
    if (!seen[p] && (stake >= (lv === 'easy' ? 80 : 40) || Math.random() < (lv === 'hard' ? .55 : .35))) { seen[p] = true; draw(); ui.status(msg(`${pname(p)} looks at the cards.`)); await wait(500); }
    if (!seen[p]) return 'chaal';
    const pressure = stake / MAXSTAKE, noise = lv === 'easy' ? .3 : lv === 'medium' ? .15 : .06, q = s + (Math.random() - .5) * noise * 2;
    if (q < .25 + pressure * .45 && !(lv === 'easy' && Math.random() < .3)) return 'pack';
    if (two && (q > .8 || (stake >= 80 && q > .55))) return 'show';
    if (q > .82 - (lv === 'hard' ? .05 : 0) && stake < MAXSTAKE && chips[p] > cost(p) * 2 && Math.random() < .6) return 'raise';
    return 'chaal';
  }
  async function doShow(players, caller) {
    show = true; turn = -1; draw();
    const best = Math.max(...players.map(p => value(hands[p])));
    let ws = players.filter(p => value(hands[p]) === best);
    if (ws.length === 2 && caller != null && ws.includes(caller)) ws = ws.filter(p => p !== caller); // a tie goes against the player who asked for the show
    await wait(400); return win(ws, true);
  }
  function win(ws, shown) {
    const share = Math.floor(pot / ws.length); ws.forEach(p => { chips[p] += share; }); chips[ws[0]] += pot - share * ws.length;
    const names = ws.map(pname).join(', '), hn = lab(CATN[catOf(value(hands[ws[0]]))]);
    if (shown) { show = true; ui.status(msg(ws[0] === 0 && ws.length === 1 ? `You win the pot of ${pot} with ${hn}!` : `${names} wins the pot of ${pot} with ${hn}.`)); }
    else ui.status(msg(ws[0] === 0 ? `Everyone else packed — you win ${pot}!` : `${names} wins ${pot}.`));
    pot = 0; [0, 1, 2, 3].forEach(p => { if (chips[p] <= 0) out[p] = true; }); turn = -1; draw();
    return 'show';
  }
  function finish() {
    over = true; show = true; draw(); const top = Math.max(...chips), won = !out[0] && chips[0] === top;
    ui.record(won, { metric: chips[0], label: 'Most chips' });
    if (won) ui.win('You win! 🎉', `<p>${msg(`You finish with ${chips[0]} chips.`)}</p>`);
    else ui.lose(out[0] ? 'Out of chips' : msg(`${pname(chips.indexOf(top))} wins`), `<p>${msg(`You finish with ${chips[0]} chips.`)}</p>`);
  }
  window.__tp = { value, catOf, strength, get hands() { return hands; }, set hands(v) { hands = v; }, get chips() { return chips; }, get over() { return over; }, get pending() { return pending; }, get seen() { return seen; }, act, next: () => pending && pending.next && pending.next() };
  ui.onNew(newGame); newGame();
};
