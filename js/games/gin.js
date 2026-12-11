/* Gin Rummy — you vs the computer, first to 100 */
Game.start = function (ui) {
  const { shuffle, sleep, el } = SEL;
  ui.rules(`<p><b>Goal:</b> form <b>melds</b> and keep your leftover cards ("deadwood") as low as possible. First to <b>100 points</b> wins.</p>
  <ul><li><b>Melds</b> are sets (3–4 cards of one rank) or runs (3+ consecutive cards of one suit; Ace is low).</li>
  <li>Each turn: draw the top card of the stock or the discard pile, then discard one card.</li>
  <li>Card values: Ace 1, 2–10 face value, J/Q/K 10. Deadwood = the total of cards not in a meld.</li>
  <li>If your deadwood is <b>10 or less</b> after discarding, you may <b>Knock</b> to end the hand. With <b>0</b> deadwood it's <b>Gin</b> (+25 bonus).</li>
  <li>You score the difference between the two deadwood counts. The defender can lay off cards on the knocker's melds. If the defender ends up with equal or less deadwood it's an <b>undercut</b>: they score the difference +25.</li>
  <li>If the stock is down to 2 cards the hand is a draw.</li></ul>`);
  ui.css('.gin-msg{white-space:normal!important;line-height:1.35;padding:4px 10px}');
  const L = Cards.seats(ui.root, { s: 'You', n: 'Computer' });
  const seats = L.seats;
  seats.w.root.style.display = 'none'; seats.e.root.style.display = 'none';
  L.grid.style.gridTemplateColumns = '1fr'; L.grid.style.gridTemplateAreas = '"n" "c" "s"'; L.grid.style.minHeight = '0';
  L.msg.classList.add('gin-msg');
  L.box.style.height = '150px'; L.box.style.width = '100%'; L.box.innerHTML = '';
  const mid = el('div', { style: 'display:flex;gap:30px;align-items:center;justify-content:center;height:100%' });
  const stockEl = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer' });
  const discEl = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer' });
  mid.append(stockEl, discEl); L.box.append(mid);

  const val = c => Math.min(10, c.r);
  const sum = cs => cs.reduce((s, c) => s + val(c), 0);
  function* combos(a, k, start = 0, cur = []) { if (cur.length === k) { yield cur.slice(); return; } for (let i = start; i < a.length; i++) { cur.push(a[i]); yield* combos(a, k, i + 1, cur); cur.pop(); } }
  function analyze(cards) {
    const n = cards.length, cands = [];
    const byRank = {}, bySuit = {};
    cards.forEach((c, i) => { (byRank[c.r] = byRank[c.r] || []).push(i); (bySuit[c.s] = bySuit[c.s] || []).push(i); });
    for (const r in byRank) { const idx = byRank[r]; if (idx.length >= 3) { for (const cb of combos(idx, 3)) cands.push({ idx: cb, type: 'set' }); if (idx.length === 4) cands.push({ idx: idx.slice(), type: 'set' }); } }
    for (const s in bySuit) {
      const idx = bySuit[s].slice().sort((a, b) => cards[a].r - cards[b].r);
      for (let i = 0; i < idx.length; i++) {
        let j = i; while (j + 1 < idx.length && cards[idx[j + 1]].r === cards[idx[j]].r + 1) j++;
        for (let a = i; a <= j; a++) for (let b = a + 2; b <= j; b++) cands.push({ idx: idx.slice(a, b + 1), type: 'run' });
        i = j;
      }
    }
    cands.forEach(c => { c.mask = c.idx.reduce((m, i) => m | (1 << i), 0); });
    const memo = new Map();
    const dwOf = mask => { let t = 0; for (let i = 0; i < n; i++) if (!(mask & (1 << i))) t += val(cards[i]); return t; };
    function f(mask) {
      if (memo.has(mask)) return memo.get(mask);
      let best = { dw: dwOf(mask), pick: -1 };
      for (let k = 0; k < cands.length; k++) { if (cands[k].mask & mask) continue; const r = f(mask | cands[k].mask); if (r.dw < best.dw) best = { dw: r.dw, pick: k }; }
      memo.set(mask, best); return best;
    }
    const res = f(0), melds = []; let mask = 0, cur = res;
    while (cur.pick >= 0) { const c = cands[cur.pick]; melds.push({ type: c.type, cards: c.idx.map(i => cards[i]) }); mask |= c.mask; cur = f(mask); }
    const dead = cards.filter((c, i) => !(mask & (1 << i)));
    melds.forEach(m => m.cards.sort((a, b) => a.r - b.r));
    return { dw: res.dw, melds, dead };
  }
  window.__gin = { analyze };
  function tryLayoff(melds, card) {
    for (const m of melds) {
      if (m.type === 'set') { if (m.cards[0].r === card.r && m.cards.length < 4) return m; }
      else if (m.cards[0].s === card.s) { const lo = m.cards[0].r, hi = m.cards.at(-1).r; if (card.r === lo - 1 || card.r === hi + 1) return m; }
    }
    return null;
  }

  let g = 0, hands, stock, discard, scores = [0, 0], turn, pending = null, dealer = 0, sel = null, drawnFromDiscard = null, revealOpp = false, phase = '';
  const cancelable = ms => { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const msg = t => { L.msg.textContent = t; };
  const ordered = cards => { const a = analyze(cards); const out = [], gaps = new Set(); a.melds.forEach(m => { if (out.length) gaps.add(out.length); out.push(...m.cards); }); const dead = a.dead.slice().sort((x, y) => x.r - y.r); if (dead.length && out.length) gaps.add(out.length); out.push(...dead); return { cards: out, gaps, a }; };

  function drawAll() {
    if (!hands) return;
    const W = Math.max(260, seats.s.root.clientWidth - 8);
    const my = ordered(hands[0]);
    Cards.renderHand(seats.s.hand, my.cards, { width: W, gapBefore: my.gaps, selected: sel ? new Set([sel]) : null,
      onClick: c => { if (pending && pending.type === 'act') { sel = sel === c.id ? null : c.id; drawAll(); updateActs(); } } });
    if (revealOpp) { const o = ordered(hands[1]); Cards.renderHand(seats.n.hand, o.cards, { width: W, gapBefore: o.gaps, cw: 46 }); }
    else Cards.miniBacks(seats.n.hand, hands[1].length, false, 11);
    seats.n.name.textContent = 'Computer · ' + scores[1]; seats.s.name.textContent = 'You · ' + scores[0];
    seats.n.sub.textContent = hands[1].length + ' cards'; seats.s.sub.textContent = 'Deadwood: ' + my.a.dw;
    stockEl.innerHTML = ''; if (stock.length) { const b = Cards.backEl(true); b.style.setProperty('--cw', '58px'); stockEl.append(b); } else stockEl.append(el('div', { class: 'slot', style: 'position:relative;--cw:58px' }));
    stockEl.append(el('small', { text: 'Stock · ' + stock.length }));
    discEl.innerHTML = ''; const top = discard.at(-1);
    if (top) { const c = Cards.cardEl(top, true, true); c.style.setProperty('--cw', '58px'); c.classList.add('small'); discEl.append(c); }
    discEl.append(el('small', { text: 'Discard' }));
    ui.showScore([['You', scores[0]], ['Computer', scores[1]]]);
  }
  new ResizeObserver(() => drawAll()).observe(L.felt);
  const turnMark = p => { seats.s.name.classList.toggle('turn', p === 0); seats.n.name.classList.toggle('turn', p === 1); };

  function updateActs() {
    const A = L.actions; if (!pending || pending.type !== 'act') return;
    const dis = A.querySelector('[data-k=d]'), kn = A.querySelector('[data-k=k]');
    if (!dis) return;
    dis.disabled = sel == null || sel === drawnFromDiscard;
    let can = false, dw = null;
    if (sel != null) { const rest = hands[0].filter(c => c.id !== sel); dw = analyze(rest).dw; can = dw <= 10 && sel !== drawnFromDiscard; }
    kn.disabled = !can; kn.textContent = dw === 0 && can ? 'Gin! (0)' : can ? `Knock (${dw})` : 'Knock';
    msg(sel == null ? 'Select a card to discard' : sel === drawnFromDiscard ? 'You can’t discard the card you just took' : `Deadwood after discarding: ${dw}${can ? ' — you may knock' : ''}`);
  }
  function userDraw() {
    const mine = g; return new Promise((resolve, reject) => {
      const A = L.actions; A.innerHTML = '';
      const done = v => { A.innerHTML = ''; stockEl.onclick = discEl.onclick = null; resolve(v); };
      A.append(el('button', { class: 'btn primary', text: 'Draw from stock', onclick: () => done('stock') }));
      A.append(el('button', { class: 'btn', text: 'Take ' + Cards.cardName(discard.at(-1)), onclick: () => done('discard') }));
      stockEl.onclick = () => done('stock'); discEl.onclick = () => done('discard');
      pending = { type: 'draw', reject };
    }).finally(() => { if (mine === g) { pending = null; } });
  }
  function userAct() {
    const mine = g; return new Promise((resolve, reject) => {
      const A = L.actions; A.innerHTML = '';
      const done = v => { A.innerHTML = ''; resolve(v); };
      A.append(el('button', { class: 'btn primary', 'data-k': 'd', text: 'Discard', onclick: () => done({ act: 'discard', id: sel }) }));
      A.append(el('button', { class: 'btn', 'data-k': 'k', text: 'Knock', onclick: () => done({ act: 'knock', id: sel }) }));
      pending = { type: 'act', reject }; sel = null; drawAll(); updateActs();
    }).finally(() => { if (mine === g) { pending = null; sel = null; } });
  }

  function aiDraw() {
    const up = discard.at(-1), withUp = analyze([...hands[1], up]);
    return withUp.melds.some(m => m.cards.some(c => c.id === up.id)) ? 'discard' : 'stock';
  }
  function aiDiscard(taken) {
    let best = null;
    for (const c of hands[1]) {
      if (taken && c.id === taken.id) continue;
      const dw = analyze(hands[1].filter(x => x.id !== c.id)).dw;
      const score = dw * 100 - val(c);
      if (!best || score < best.score) best = { c, dw, score };
    }
    return best;
  }

  async function newGame() {
    g++; const my = g; if (pending) { pending.reject('cancel'); pending = null; }
    scores = [0, 0]; dealer = SEL.rand(2); L.actions.innerHTML = ''; ui.live = false; stockEl.onclick = discEl.onclick = null;
    hands = [[], []]; stock = []; discard = []; drawAll();
    try {
      for (;;) {
        const res = await playHand();
        if (scores[0] >= 100 || scores[1] >= 100) break;
        await new Promise((res2, rej) => { L.actions.innerHTML = ''; L.actions.append(el('button', { class: 'btn primary', text: 'Next hand', onclick: () => { L.actions.innerHTML = ''; res2(); } })); pending = { type: 'next', reject: rej }; });
        pending = null;
      }
      const won = scores[0] > scores[1];
      ui.record(won, { metric: scores[0], label: 'Best score' });
      const html = `<p>Final score — You <b>${scores[0]}</b>, Computer <b>${scores[1]}</b></p>`;
      if (won) ui.win('You win! 🥃', html); else ui.lose('The computer wins', html);
    } catch (e) { if (e !== 'cancel') console.error(e); }
  }

  async function playHand() {
    const deck = shuffle(Cards.makeDeck());
    hands = [deck.splice(0, 10), deck.splice(0, 10)]; discard = [deck.pop()]; stock = deck; revealOpp = false; sel = null; drawnFromDiscard = null;
    dealer = 1 - dealer; turn = 1 - dealer; ui.markLive(); L.actions.innerHTML = ''; drawAll();
    for (;;) {
      turnMark(turn); drawAll();
      let knockInfo = null;
      if (turn === 0) {
        msg('Your turn — draw a card');
        const src = await userDraw();
        let c; if (src === 'stock') c = stock.pop(); else c = discard.pop();
        drawnFromDiscard = src === 'discard' ? c.id : null; hands[0].push(c); drawAll();
        for (;;) {
          const r = await userAct();
          if (r.id == null) continue;
          const card = hands[0].find(x => x.id === r.id);
          if (r.act === 'knock') { const dw = analyze(hands[0].filter(x => x.id !== card.id)).dw; if (dw > 10) { ui.toast('Your deadwood is too high to knock'); continue; } }
          hands[0] = hands[0].filter(x => x.id !== card.id); discard.push(card); drawnFromDiscard = null;
          if (r.act === 'knock') knockInfo = { by: 0 };
          break;
        }
      } else {
        msg('Computer is thinking…'); await cancelable(900);
        const src = aiDraw(); let c = src === 'stock' ? stock.pop() : discard.pop(); hands[1].push(c);
        msg(src === 'stock' ? 'Computer draws from the stock' : 'Computer takes the ' + Cards.cardName(c)); drawAll(); await cancelable(900);
        const d = aiDiscard(src === 'discard' ? c : null);
        hands[1] = hands[1].filter(x => x.id !== d.c.id); discard.push(d.c);
        if (d.dw === 0 || (d.dw <= 10 && (d.dw <= 4 || (d.dw <= 7 && Math.random() < .5) || stock.length < 8 && Math.random() < .5))) knockInfo = { by: 1 };
        else msg('Computer discards the ' + Cards.cardName(d.c));
        drawAll(); await cancelable(500);
      }
      drawAll();
      if (knockInfo) return showdown(knockInfo.by);
      if (stock.length <= 2) { turnMark(-1); msg('The stock is nearly empty — this hand is a draw.'); return 'draw'; }
      turn = 1 - turn;
    }
  }
  async function showdown(by) {
    turnMark(-1); revealOpp = true; const def = 1 - by;
    const kA = analyze(hands[by]), gin = kA.dw === 0;
    let dA = analyze(hands[def]); let dead = dA.dead.slice(); const laid = [];
    if (!gin) {
      let changed = true;
      while (changed) { changed = false; for (const c of dead) { const m = tryLayoff(kA.melds, c); if (m) { m.cards.push(c); m.cards.sort((a, b) => a.r - b.r); laid.push(c); dead = dead.filter(x => x.id !== c.id); changed = true; break; } } }
    }
    const kd = kA.dw, dd = sum(dead);
    // show defender's hand with laid-off cards removed from deadwood visually
    let text, pts, who;
    const N = ['You', 'The computer'];
    if (gin) { pts = dd + 25; who = by; text = `${N[by]} ${by ? 'went' : 'go'} <b>Gin</b>! +${pts}`; }
    else if (kd < dd) { pts = dd - kd; who = by; text = `${N[by]} knock${by ? 's' : ''} with ${kd} vs ${dd}: +${pts}`; }
    else { pts = kd - dd + 25; who = def; text = `<b>Undercut!</b> ${N[def]} ${def ? 'has' : 'have'} ${dd} vs knock of ${kd}: +${pts}`; }
    scores[who] += pts;
    if (laid.length) text += ` (laid off ${laid.map(Cards.cardName).join(' ')})`;
    L.msg.innerHTML = text; drawAll();
    return 'done';
  }
  ui.onNew(newGame); newGame();
};
