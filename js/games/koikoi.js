/* Koi-Koi — Japan's favourite hanafuda (flower card) game for two: match months, build scoring sets, then call Koi-Koi or stop */
Game.start = function (ui) {
  const { el, msg, lab, sleep, shuffle } = SEL; ui.rules('');
  ui.css(`.kk{background:radial-gradient(ellipse at 50% 35%,#3e2723 0%,#1b0f0c 100%);border-radius:16px;padding:10px;color:#fff;display:flex;flex-direction:column;gap:6px;user-select:none;-webkit-user-select:none;--kw:min(11.4vw,54px)}
  .kk-row{display:flex;gap:5px;justify-content:center;flex-wrap:wrap}
  .kk-c{width:var(--kw);height:calc(var(--kw)*1.55);border-radius:5px;background:#fff8e7;border:2px solid #7a5b2b;color:#222;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:2px 0 3px;box-shadow:0 1px 3px rgba(0,0,0,.5);flex:none;position:relative;transition:transform .15s}
  .kk-c .mn{font:800 calc(var(--kw)*.26)/1 system-ui}.kk-c .fl{font-size:calc(var(--kw)*.42);line-height:1}.kk-c .pc{font-size:calc(var(--kw)*.34);line-height:1;min-height:calc(var(--kw)*.34)}
  .kk-c .rb{width:70%;height:calc(var(--kw)*.2);border-radius:2px}
  .kk-c.kL{background:#fff2b0;border-color:#c79100}.kk-c.kA{background:#ffe0d6;border-color:#b5502d}
  .kk-c .rb.p{background:repeating-linear-gradient(90deg,#e53935 0 5px,#fff 5px 7px)}.kk-c .rb.r{background:#e53935}.kk-c .rb.b{background:#1e88e5}
  .kk-c.back{background:repeating-linear-gradient(45deg,#3e2723 0 6px,#5d4037 6px 12px);border-color:#d7a86e}.kk-c.back *{display:none}
  .kk-c.sm{--kw:26px;padding:0}.kk-c.sm .mn,.kk-c.sm .rb{display:none}
  .kk-c.mine{cursor:pointer}.kk-c.mine:hover{transform:translateY(-5px)}.kk-c.hl{outline:3px solid #ffd54a}
  .kk-c.match{outline:3px solid #00e676;cursor:pointer;animation:kkp .8s infinite alternate}@keyframes kkp{to{box-shadow:0 0 12px 3px #00e676}}
  .kk-caps{display:flex;flex-wrap:wrap;gap:3px 10px;justify-content:center;min-height:30px;font-size:.75rem}
  .kk-g{display:flex;align-items:center;gap:3px;background:rgba(255,255,255,.08);border-radius:6px;padding:2px 5px}
  .kk-g .cs{display:flex}.kk-g .cs .kk-c{margin-left:-12px}.kk-g .cs .kk-c:first-child{margin-left:0}
  .kk-tbl{display:flex;gap:10px;align-items:center;justify-content:center;background:rgba(255,255,255,.06);border-radius:12px;padding:8px;flex-wrap:wrap}
  .kk-deck{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:.75rem}
  .kk-nm{display:flex;justify-content:space-between;gap:8px;font-size:.85rem;flex-wrap:wrap}
  .kk-nm b{background:rgba(0,0,0,.35);border-radius:999px;padding:2px 10px}.kk-nm b.turn{background:#ffd54a;color:#222}
  .kk-yk{font-size:.8rem;text-align:center;min-height:1.2em;color:#ffe082}
  .kk-act{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;min-height:42px}`);
  ui.option('rounds', 'Game length', [['3', '3 months'], ['6', '6 months'], ['12', '12 months']], '6');
  ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  // kinds: L bright (光), A animal (タネ), R ribbon (短冊: p poetry, r red, b blue), C chaff (カス)
  const SPEC = [['L🦢', 'Rp', 'C', 'C'], ['A🐦', 'Rp', 'C', 'C'], ['L🎪', 'Rp', 'C', 'C'], ['A🐦', 'Rr', 'C', 'C'], ['A🌉', 'Rr', 'C', 'C'], ['A🦋', 'Rb', 'C', 'C'],
    ['A🐗', 'Rr', 'C', 'C'], ['L🌕', 'A🪿', 'C', 'C'], ['A🍶', 'Rb', 'C', 'C'], ['A🦌', 'Rb', 'C', 'C'], ['L☂️', 'A🐦', 'Rr', 'C⚡'], ['L🦚', 'C', 'C', 'C']];
  const FLOWER = ['🌲', '🌺', '🌸', '🪻', '🌷', '🌹', '🍀', '🌾', '🌼', '🍁', '🌿', '🌳'];
  const DECK = []; SPEC.forEach((row, mi) => row.forEach((t, k) => { DECK.push({ id: mi * 4 + k, m: mi + 1, k: t[0], sub: t[0] === 'R' ? t[1] : '', pic: t[0] === 'R' ? '' : t.slice(1) }); }));
  const is = (c, m, k) => c.m === m && c.k === k;
  const RAIN = c => is(c, 11, 'L'), SAKE = c => is(c, 9, 'A'), ISC = c => c.k === 'A' && [6, 7, 10].includes(c.m);
  // scoring sets (yaku) of a pile of captured cards
  function yaku(a) {
    const out = [], add = (n, p) => out.push([n, p]);
    const L = a.filter(c => c.k === 'L'), rain = L.some(RAIN), A = a.filter(c => c.k === 'A'), R = a.filter(c => c.k === 'R');
    const chaff = a.filter(c => c.k === 'C').length + (a.some(SAKE) ? 1 : 0);
    if (L.length === 5) add('Five Brights', 15); else if (L.length === 4) add(rain ? 'Rainy Four Brights' : 'Four Brights', rain ? 7 : 8); else if (L.length === 3 && !rain) add('Three Brights', 5);
    if (A.filter(ISC).length === 3) add('Boar, Deer & Butterflies', 5 + A.length - 3); else if (A.length >= 5) add('Animals', A.length - 4);
    const aka = R.filter(c => c.sub === 'p').length === 3, ao = R.filter(c => c.sub === 'b').length === 3;
    if (aka && ao) add('Red & Blue Ribbons', 10 + R.length - 6); else if (aka) add('Red Poetry Ribbons', 5 + R.length - 3); else if (ao) add('Blue Ribbons', 5 + R.length - 3); else if (R.length >= 5) add('Ribbons', R.length - 4);
    if (chaff >= 10) add('Chaff', chaff - 9);
    if (a.some(SAKE) && a.some(c => is(c, 3, 'L'))) add('Flower-Viewing Sake', 5);
    if (a.some(SAKE) && a.some(c => is(c, 8, 'L'))) add('Moon-Viewing Sake', 5);
    return { list: out, total: out.reduce((s, x) => s + x[1], 0) };
  }
  const worth = c => c.k === 'L' ? (RAIN(c) ? 14 : 20) : c.k === 'A' ? (SAKE(c) ? 16 : ISC(c) ? 13 : 8) : c.k === 'R' ? (c.sub === 'r' ? 5 : 8) : 1;
  const root = el('div', { class: 'kk' }), oppNm = el('div', { class: 'kk-nm' }), oppHand = el('div', { class: 'kk-row' }), oppCaps = el('div', { class: 'kk-caps' }), oppYk = el('div', { class: 'kk-yk' });
  const tblRow = el('div', { class: 'kk-row', style: 'flex:1' }), deckEl = el('div', { class: 'kk-deck' }), tbl = el('div', { class: 'kk-tbl' }, tblRow, deckEl);
  const meYk = el('div', { class: 'kk-yk' }), meCaps = el('div', { class: 'kk-caps' }), meHand = el('div', { class: 'kk-row' }), actEl = el('div', { class: 'kk-act' }), meNm = el('div', { class: 'kk-nm' });
  root.append(oppNm, oppHand, oppCaps, oppYk, tbl, actEl, meYk, meCaps, meHand, meNm); ui.root.append(root);
  let g = 0, hands, table, deck, caps, koi, best, scores, round, dealer, turn, pending, busy, over, flipped;
  const wait = ms => { const my = g; return sleep(window.__fast ? 0 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  function cardEl(c, o) {
    o = o || {}; const e = el('div', { class: 'kk-c' + (c && c.k ? ' k' + c.k : '') + (o.back ? ' back' : '') + (o.sm ? ' sm' : ''), 'data-id': c ? c.id : '' });
    if (!c || o.back) return e;
    e.append(el('span', { class: 'mn', text: String(c.m) }), el('span', { class: 'fl', text: FLOWER[c.m - 1] }));
    if (c.k === 'R') e.append(el('span', { class: 'rb ' + c.sub })); else e.append(el('span', { class: 'pc', text: c.pic }));
    return e;
  }
  function capsEl(box, a) {
    box.innerHTML = '';
    [['L', '★'], ['A', '🐾'], ['R', '🎀'], ['C', '🍃']].forEach(([k, s]) => { const cs = a.filter(c => c.k === k); if (!cs.length) return; const w = el('div', { class: 'cs' }); cs.forEach(c => w.append(cardEl(c, { sm: true }))); box.append(el('div', { class: 'kk-g' }, el('b', { text: s + cs.length }), w)); });
  }
  const ykText = a => { const y = yaku(a); return y.list.map(([n, p]) => lab(n) + ' ' + p).join(' · '); };
  function draw() {
    const need = pending && pending.type === 'pick' ? pending.cands : [];
    oppNm.innerHTML = ''; oppNm.append(el('b', { class: turn === 1 && !over ? 'turn' : '', text: lab('Computer') + (koi[1] ? ' · Koi-Koi ×' + koi[1] : '') }), el('b', { text: lab('Score') + ' ' + scores[1] }));
    meNm.innerHTML = ''; meNm.append(el('b', { class: turn === 0 && !over ? 'turn' : '', text: lab('You') + (koi[0] ? ' · Koi-Koi ×' + koi[0] : '') }), el('b', { text: lab('Score') + ' ' + scores[0] }), el('b', { text: msg(`Month ${round} of ${+ui.opt('rounds') || 6}`) }));
    oppHand.innerHTML = ''; hands[1].forEach(() => oppHand.append(cardEl({}, { back: true, sm: true })));
    capsEl(oppCaps, caps[1]); capsEl(meCaps, caps[0]); oppYk.textContent = ykText(caps[1]); meYk.textContent = ykText(caps[0]);
    tblRow.innerHTML = ''; table.forEach(c => { const e = cardEl(c); if (need.includes(c)) { e.classList.add('match'); e.onclick = () => { const p = pending; pending = null; p.resolve(c); }; } tblRow.append(e); });
    deckEl.innerHTML = ''; deckEl.append(deck.length ? cardEl({}, { back: true }) : el('div'), el('span', { text: String(deck.length) })); if (flipped) deckEl.append(cardEl(flipped));
    meHand.innerHTML = ''; const myTurn = turn === 0 && pending && pending.type === 'hand';
    hands[0].forEach(c => { const e = cardEl(c); if (myTurn) { e.classList.add('mine'); if (table.some(t => t.m === c.m)) e.classList.add('hl'); e.onclick = () => { const p = pending; pending = null; p.resolve(c); }; } meHand.append(e); });
    ui.showScore([['You', scores[0]], ['Computer', scores[1]]]);
  }
  const ask = (type, extra) => new Promise(resolve => { pending = Object.assign({ type, resolve }, extra || {}); draw(); });
  // match card c against the table: returns the captured cards (empty: c stays on the table)
  async function matchCard(p, c) {
    const same = table.filter(t => t.m === c.m);
    if (!same.length) { table.push(c); return []; }
    let take;
    if (same.length === 1) take = same; else if (same.length === 3) take = same;
    else if (p === 0) { ui.status('Two cards match — tap the one you want.'); take = [await ask('pick', { cands: same })]; }
    else take = [same.slice().sort((a, b) => worth(b) - worth(a))[0]];
    table = table.filter(t => !take.includes(t)); caps[p].push(c, ...take); return take;
  }
  async function turnOf(p) {
    turn = p; draw(); let c;
    if (p === 0) { ui.status('Your turn — tap a card. Highlighted cards match a month on the table.'); c = await ask('hand'); ui.markLive(); }
    else { await wait(650); c = cpuPick(); }
    hands[p] = hands[p].filter(x => x !== c); await matchCard(p, c); draw(); await wait(450);
    flipped = deck.shift(); draw(); await wait(550); const f = flipped; flipped = null; await matchCard(p, f); draw(); await wait(400);
    const y = yaku(caps[p]).total;
    if (y > best[p]) {
      best[p] = y;
      const lastCards = !hands[p].length;
      const stop = p === 0 ? (lastCards ? true : await decide(y)) : cpuStop(y);
      if (stop) return endRound(p, y);
      koi[p]++; ui.toast(msg(p === 0 ? 'Koi-Koi! You keep playing.' : 'The computer calls Koi-Koi!'), 1400); draw(); await wait(600);
    }
    return null;
  }
  async function decide(y) {
    ui.status(msg(`You have ${y} points. Stop now, or call Koi-Koi to play on for more?`));
    actEl.innerHTML = ''; const r = await new Promise(res => { pending = { type: 'koi', resolve: res };
      actEl.append(el('button', { class: 'btn primary', text: msg(`Stop (${y})`), onclick: () => res(true) }), el('button', { class: 'btn', text: lab('Koi-Koi'), onclick: () => res(false) })); });
    pending = null; actEl.innerHTML = ''; return r;
  }
  function cpuPick() {
    const lv = ui.opt('lv') || 'medium';
    let best = null, bv = -1e9;
    hands[1].forEach(c => {
      const same = table.filter(t => t.m === c.m); let v;
      if (same.length) { const take = same.length === 2 ? [same.slice().sort((a, b) => worth(b) - worth(a))[0]] : same; const after = yaku(caps[1].concat(c, take)).total - yaku(caps[1]).total; v = worth(c) + take.reduce((s, x) => s + worth(x), 0) + after * 6; }
      else { v = -worth(c) * (lv === 'hard' ? 1.5 : 1); if (lv !== 'easy' && hands[0].length && DECK.filter(x => x.m === c.m).length) v -= 0; }
      v += lv === 'easy' ? Math.random() * 20 : Math.random() * 2;
      if (v > bv) { bv = v; best = c; }
    });
    return best;
  }
  function cpuStop(y) {
    const lv = ui.opt('lv') || 'medium'; if (!hands[1].length) return true;
    if (lv === 'easy') return Math.random() < .6;
    const threat = yaku(caps[0]).total;
    if (lv === 'hard') return y >= 6 || threat >= 3 || hands[1].length <= 3 || koi[0] > 0;
    return y >= 5 || threat >= 4 || hands[1].length <= 2;
  }
  function endRound(p, y) {
    let pts = 0; const notes = [];
    if (p != null) { pts = y; if (pts >= 7) { pts *= 2; notes.push(lab('7 or more: double')); } if (koi[1 - p]) { pts *= 2; notes.push(lab('Opponent called Koi-Koi: double')); } scores[p] += pts; }
    turn = -1; draw();
    const list = p != null ? yaku(caps[p]).list.map(([n, v]) => lab(n) + ' ' + v).join(', ') : '';
    const txt = p == null ? msg('No one scored this month.') : p === 0 ? msg(`You stop and score ${pts}: ${list}.`) : msg(`The computer stops and scores ${pts}: ${list}.`);
    ui.status(txt + (notes.length ? ' (' + notes.join(', ') + ')' : ''));
    return 'end';
  }
  async function playRound() {
    for (;;) { deck = shuffle(DECK.slice()); table = deck.splice(0, 8); const cnt = {}; table.forEach(c => { cnt[c.m] = (cnt[c.m] || 0) + 1; }); if (!Object.values(cnt).some(n => n === 4)) break; }
    hands = [deck.splice(0, 8), deck.splice(0, 8)]; caps = [[], []]; koi = [0, 0]; best = [0, 0]; flipped = null; actEl.innerHTML = '';
    let p = dealer; draw();
    ui.status(dealer === 0 ? msg(`Month ${round}: you play first.`) : msg(`Month ${round}: the computer plays first.`)); await wait(600);
    while (hands[0].length || hands[1].length) { if (hands[p].length) { const r = await turnOf(p); if (r === 'end') return; } p = 1 - p; }
    endRound(null);
  }
  async function run() {
    const my = g, total = +ui.opt('rounds') || 6;
    for (round = 1; round <= total; round++) {
      await playRound(); if (my !== g) return;
      dealer = 1 - dealer;
      if (round < total) { await new Promise(res => { actEl.innerHTML = ''; actEl.append(el('button', { class: 'btn primary', text: lab('Next month'), onclick: () => { actEl.innerHTML = ''; pending = null; res(); } })); pending = { type: 'next', resolve: res }; }); pending = null; }
    }
    over = true; draw(); const won = scores[0] > scores[1];
    ui.record(won, { metric: scores[0] - scores[1], label: 'Best margin', onlyWin: true });
    if (won) ui.win('You win! 🎉', `<p>${msg(`Final score ${scores[0]} – ${scores[1]}.`)}</p>`);
    else ui.lose(scores[0] === scores[1] ? 'Tie game' : 'The computer wins', `<p>${msg(`Final score ${scores[0]} – ${scores[1]}.`)}</p>`);
  }
  function newGame() { g++; scores = [0, 0]; dealer = 0; over = false; pending = null; turn = -1; ui.live = false; round = 1; hands = [[], []]; table = []; deck = []; caps = [[], []]; koi = [0, 0]; run().catch(e => { if (e !== 'cancel') throw e; }); }
  window.__koi = { DECK, yaku, get hands() { return hands; }, get table() { return table; }, get caps() { return caps; }, set caps(v) { caps = v; }, get scores() { return scores; }, get pending() { return pending; }, get over() { return over; }, get turn() { return turn; }, resolve: v => { const p = pending; if (p) { pending = null; p.resolve(v); } } };
  ui.onNew(newGame); newGame();
};
