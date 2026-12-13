/* Cribbage — two players, crib, pegging and the show; first to 121 */
Game.start = function (ui) {
  const { el, shuffle, sleep, msg: T, lab } = SEL;
  ui.rules('');
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.css(`.cb-felt{display:flex;flex-direction:column;gap:10px;align-items:center}
  .cb-row{display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;min-height:40px}
  .cb-hand{display:flex;justify-content:center;width:100%}
  .cb-mid{display:flex;gap:14px;align-items:flex-start;justify-content:center;flex-wrap:wrap}
  .cb-box{display:flex;flex-direction:column;align-items:center;gap:4px;font-weight:600;color:#fff}
  .cb-peg{display:flex;flex-wrap:wrap;justify-content:center;max-width:360px;min-height:60px}
  .cb-count{font:800 1.8rem system-ui;color:#fff;min-width:2.4em;text-align:center}
  .cb-track{width:min(100%,520px);display:grid;gap:4px}
  .cb-bar{position:relative;height:20px;border-radius:10px;background:rgba(255,255,255,.2);overflow:hidden}
  .cb-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:10px}
  .cb-bar span{position:absolute;inset:0;display:flex;align-items:center;padding:0 8px;font:700 .85rem system-ui;color:#fff;text-shadow:0 1px 2px #000}`);
  const felt = el('div', { class: 'felt cb-felt' }), track = el('div', { class: 'cb-track' }), cpuEl = el('div', { class: 'cb-hand' }), mid = el('div', { class: 'cb-mid' }), meEl = el('div', { class: 'cb-hand cb-me' }), msgEl = el('div', { class: 'msgbar' }), acts = el('div', { class: 'actions' });
  felt.append(track, cpuEl, mid, meEl, msgEl, acts); ui.root.append(felt);
  let g = 0, hands, crib, starter, dealer, score, pile, count, peg, pending = null, sel = new Set(), phase = '', shown = [[], []];
  const val = c => Math.min(10, c.r);
  const cancelable = ms => { const my = g; return sleep(window.__fast ? 0 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const say = t => { msgEl.textContent = T(t); };
  // ---- scoring ----
  function fifteens(cs) { let n = 0; const v = cs.map(val), k = v.length; for (let m = 1; m < (1 << k); m++) { let s = 0; for (let i = 0; i < k; i++) if (m & (1 << i)) s += v[i]; if (s === 15) n++; } return n * 2; }
  function pairs(cs) { let n = 0; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (cs[i].r === cs[j].r) n += 2; return n; }
  function runs(cs) {
    const cnt = Array(15).fill(0); cs.forEach(c => cnt[c.r]++); let best = 0;
    for (let s = 1; s <= 13; s++) { let e = s; while (e <= 13 && cnt[e]) e++; const len = e - s; if (len >= 3) { let mult = 1; for (let r = s; r < e; r++) mult *= cnt[r]; best += len * mult; } s = Math.max(s, e - 1); }
    return best;
  }
  function handScore(hand, st, isCrib) {
    const all = st ? hand.concat([st]) : hand, parts = [];
    const f = fifteens(all), p = pairs(all), r = runs(all);
    let fl = 0; if (hand.every(c => c.s === hand[0].s)) { fl = (st && st.s === hand[0].s) ? 5 : (isCrib ? 0 : 4); }
    const nobs = st && hand.some(c => c.r === 11 && c.s === st.s) ? 1 : 0;
    if (f) parts.push(T('Fifteens') + ' ' + f); if (p) parts.push(lab('Pairs') + ' ' + p); if (r) parts.push(T('Runs') + ' ' + r); if (fl) parts.push(T('Flush') + ' ' + fl); if (nobs) parts.push(T('Nobs') + ' 1');
    return { total: f + p + r + fl + nobs, parts };
  }
  // points for the card just played onto the pegging pile
  function pegPoints(pl, cnt) {
    let pts = 0; const why = [];
    if (cnt === 15) { pts += 2; why.push('15'); } if (cnt === 31) { pts += 2; why.push('31'); }
    let k = 1; while (k < pl.length && pl[pl.length - 1 - k].r === pl[pl.length - 1].r) k++; if (k >= 2) { const v = { 2: 2, 3: 6, 4: 12 }[k]; pts += v; why.push(T('Pair') + ' ' + v); }
    for (let n = pl.length; n >= 3; n--) { const last = pl.slice(-n).map(c => c.r).sort((a, b) => a - b); if (last.every((r, i) => !i || r === last[i - 1] + 1)) { pts += n; why.push(T('Run') + ' ' + n); break; } }
    return { pts, why };
  }
  function add(p, n, why) {
    if (!n) return false; score[p] = Math.min(121, score[p] + n); drawTrack(); if (why) ui.toast(lab(p ? 'Computer' : 'You') + ' +' + n + (why ? ' (' + why + ')' : ''), 1300);
    if (score[p] >= 121) throw { win: p }; return true;
  }
  function drawTrack() {
    track.innerHTML = '';
    [[0, '#43a047'], [1, '#e53935']].forEach(([p, col]) => { const b = el('div', { class: 'cb-bar' }), fill = el('i'); fill.style.width = (score[p] / 121 * 100) + '%'; fill.style.background = col; b.append(fill, el('span', { text: lab(p ? 'Computer' : 'You') + ' ' + score[p] + ' / 121' })); track.append(b); });
    ui.showScore([['You', score[0]], ['Computer', score[1]]]);
  }
  function draw() {
    if (!hands) return; drawTrack();
    const W = Math.max(240, felt.clientWidth - 16);
    if (phase === 'show' || phase === 'done') Cards.renderHand(cpuEl, shown[1], { width: Math.min(W, 340) }); else Cards.miniBacks(cpuEl, hands[1].length, false);
    mid.innerHTML = '';
    const st = el('div', { class: 'cb-box' }, el('span', { text: T('Starter') })); if (starter) { const c = Cards.cardEl(starter, true, true); c.style.setProperty('--cw', '52px'); c.classList.add('small'); st.append(c); } else st.append(Object.assign(Cards.backEl(true), { style: '--cw:52px' }));
    const cr = el('div', { class: 'cb-box' }, el('span', { text: T('Crib') + ' (' + lab(dealer ? 'Computer' : 'You') + ')' })); const cc = el('div', { class: 'cb-peg' }); if (phase === 'crib-show' || phase === 'done') Cards.renderHand(cc, crib, { width: 200, cw: 42 }); else Cards.miniBacks(cc, crib.length, false); cr.append(cc);
    const pg = el('div', { class: 'cb-box' }, el('span', { text: T('Count') }), el('div', { class: 'cb-count', text: phase === 'peg' ? String(count) : '–' })); const pp = el('div', { class: 'cb-peg' }); if (phase === 'peg' && pile.length) Cards.renderHand(pp, pile, { width: 220, cw: 42 }); pg.append(pp);
    mid.append(st, pg, cr);
    const legal = pending ? new Set(pending.legal.map(c => c.id)) : null;
    const mine = phase === 'show' || phase === 'done' ? shown[0] : hands[0];
    Cards.renderHand(meEl, mine, { width: Math.min(W, 420), selected: sel, legal: legal ? c => legal.has(c.id) : null, hlLegal: !!legal, onClick: c => { if (!pending) return; if (pending.multi) { if (sel.has(c.id)) sel.delete(c.id); else if (sel.size < 2) sel.add(c.id); draw(); pending.update(); return; } if (legal.has(c.id)) { const p = pending; pending = null; p.resolve(c); } } });
  }
  new ResizeObserver(() => draw()).observe(felt);
  function ask(label, buttons) {
    return new Promise((resolve, reject) => { acts.innerHTML = ''; say(label); buttons.forEach(([v, t, pr]) => acts.append(el('button', { class: 'btn' + (pr ? ' primary' : ''), text: T(t), onclick: () => { acts.innerHTML = ''; pending = null; resolve(v); } }))); pending = { legal: [], reject }; });
  }
  async function newGame() {
    g++; const my = g; if (pending && pending.reject) pending.reject('cancel'); pending = null;
    score = [0, 0]; dealer = Math.random() < .5 ? 0 : 1; hands = [[], []]; crib = []; starter = null; phase = ''; acts.innerHTML = ''; ui.live = false;
    try { for (;;) { await playHand(); await ask('Ready for the next hand?', [['go', 'Next hand', true]]); } }
    catch (e) {
      if (e === 'cancel') return; if (!e || e.win == null) { console.error(e); return; }
      if (my !== g) return; phase = 'done'; draw(); const won = e.win === 0; ui.record(won, { metric: score[0], label: 'Best score' });
      const html = `<p>${lab('You')} <b>${score[0]}</b> · ${lab('Computer')} <b>${score[1]}</b></p>`;
      if (won) ui.win('You win! 🎉', html); else ui.lose('The computer wins', html);
    }
  }
  function aiDiscard(h, own, lv) {
    let best = null, bv = -1e9; const rest = Cards.makeDeck().filter(c => !h.some(x => x.r === c.r && x.s === c.s));
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      const keep = h.filter((_, k) => k !== i && k !== j), toss = [h[i], h[j]];
      let v = lv === 'hard' ? rest.reduce((a, st) => a + handScore(keep, st).total, 0) / rest.length : handScore(keep).total;
      const tv = fifteens(toss) + pairs(toss) + (toss.some(c => c.r === 5) ? 1.5 : 0); v += own ? tv : -tv;
      if (lv === 'easy') v += Math.random() * 6;
      if (v > bv) { bv = v; best = [i, j]; }
    }
    return best;
  }
  function aiPeg(h, lv) {
    const ok = h.filter(c => count + val(c) <= 31); if (!ok.length) return null; if (lv === 'easy' && Math.random() < .5) return ok[Math.floor(Math.random() * ok.length)];
    return ok.reduce((a, c) => { const sc = x => { const n = count + val(x), r = pegPoints(pile.concat([x]), n).pts * 10; return r - (n === 5 || n === 21 ? 4 : 0) - (n < 15 && 15 - n <= 10 ? 1 : 0) + val(x) * .1; }; return sc(c) > sc(a) ? c : a; });
  }
  async function playHand() {
    dealer = 1 - dealer; const deck = shuffle(Cards.makeDeck()).map(c => ({ id: c.id, r: c.r, s: c.s }));
    const sortH = h => h.sort((a, b) => a.r - b.r || a.s - b.s);
    hands = [sortH(deck.splice(0, 6)), sortH(deck.splice(0, 6))]; crib = []; starter = null; sel = new Set(); phase = 'discard'; draw();
    // discard two to the crib
    const lv = ui.opt('lv') || 'medium', [a, b] = aiDiscard(hands[1], dealer === 1, lv); crib.push(hands[1][a], hands[1][b]); hands[1] = hands[1].filter((_, k) => k !== a && k !== b);
    await new Promise((resolve, reject) => {
      acts.innerHTML = ''; const btn = el('button', { class: 'btn primary', text: T('Send to crib'), disabled: true, onclick: () => { acts.innerHTML = ''; pending = null; resolve(); } }); acts.append(btn);
      say(dealer === 0 ? 'Choose two cards for your crib.' : 'Choose two cards for the computer’s crib.');
      pending = { multi: true, legal: hands[0].slice(), reject, update: () => { btn.disabled = sel.size !== 2; } }; draw();
    });
    crib.push(...hands[0].filter(c => sel.has(c.id))); hands[0] = hands[0].filter(c => !sel.has(c.id)); sel = new Set(); ui.markLive();
    shown = [hands[0].slice(), hands[1].slice()];
    starter = deck[Math.floor(Math.random() * deck.length)]; draw();
    if (starter.r === 11) { say(lab(dealer ? 'Computer' : 'You') + ': ' + T('His heels! +2')); add(dealer, 2, T('His heels')); await cancelable(1000); }
    // pegging
    phase = 'peg'; pile = []; count = 0; const left = [hands[0].slice(), hands[1].slice()]; let turn = 1 - dealer, lastPlayer = null, said = [false, false];
    while (left[0].length || left[1].length) {
      const can = p => left[p].some(c => count + val(c) <= 31);
      if (!can(0) && !can(1)) { if (count !== 31 && lastPlayer != null) add(lastPlayer, 1, T('Go')); count = 0; pile = []; said = [false, false]; turn = lastPlayer == null ? turn : 1 - lastPlayer; draw(); await cancelable(700); continue; }
      if (!can(turn)) { if (!said[turn]) { said[turn] = true; say(lab(turn ? 'Computer' : 'You') + ': ' + T('Go')); await cancelable(700); } turn = 1 - turn; continue; }
      let c;
      if (turn === 0) { const legal = left[0].filter(x => count + val(x) <= 31); hands[0] = left[0]; draw(); say(`Your turn — play a card (count ${count}).`); c = await new Promise((resolve, reject) => { pending = { legal, resolve, reject }; draw(); }); }
      else { await cancelable(650); c = aiPeg(left[1], lv); }
      left[turn] = left[turn].filter(x => x.id !== c.id); hands[turn] = left[turn]; pile.push(c); count += val(c); lastPlayer = turn; draw();
      const pp = pegPoints(pile, count); if (pp.pts) add(turn, pp.pts, pp.why.join(', '));
      if (count === 31) { count = 0; pile = []; said = [false, false]; await cancelable(600); }
      turn = 1 - turn;
    }
    if (count > 0 && lastPlayer != null) add(lastPlayer, 1, T('Last card'));
    await cancelable(700);
    // the show: non-dealer first, then dealer, then crib
    phase = 'show'; hands = [shown[0], shown[1]]; draw();
    for (const p of [1 - dealer, dealer]) {
      const s = handScore(shown[p], starter); say(lab(p ? 'Computer' : 'You') + ': ' + (s.parts.join(' · ') || T('nothing')) + ' = ' + s.total); add(p, s.total, null); draw(); await cancelable(1600);
    }
    phase = 'crib-show'; draw(); const cs = handScore(crib, starter, true);
    say(T('Crib') + ' (' + lab(dealer ? 'Computer' : 'You') + '): ' + (cs.parts.join(' · ') || T('nothing')) + ' = ' + cs.total); add(dealer, cs.total, null); draw(); await cancelable(1400);
  }
  window.__cb = { handScore, pegPoints, get score() { return score; }, get phase() { return phase; }, get pending() { return pending; }, get hands() { return hands; }, get crib() { return crib; }, sel: () => sel, draw };
  ui.onNew(newGame); newGame();
};
