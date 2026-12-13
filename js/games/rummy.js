/* Indian Rummy (13 cards) — you vs the computer; two decks, a cut wild-joker rank, sequences and sets, declare with 0 points */
Game.start = function (ui) {
  const { shuffle, sleep, el, msg: T, lab } = SEL;
  ui.rules('');
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.option('deals', 'Deals', [['1', '1'], ['3', '3'], ['5', '5']], '3');
  ui.css(`.ir-msg{white-space:normal!important;line-height:1.35;padding:4px 10px}
  .ir .card .jk{position:absolute;right:2px;bottom:1px;font-size:calc(var(--cw)*.28);line-height:1;color:#b8860b;font-weight:900}
  .ir-tag{display:inline-block;margin:0 3px;padding:1px 7px;border-radius:9px;background:#ffffff26;font-size:.8em}
  .ir-tag.ok{background:#2e7d3260}`);
  ui.root.classList.add('ir');
  const L = Cards.seats(ui.root, { s: lab('You'), n: lab('Computer') }), seats = L.seats;
  seats.w.root.style.display = 'none'; seats.e.root.style.display = 'none';
  L.grid.style.gridTemplateColumns = '1fr'; L.grid.style.gridTemplateAreas = '"n" "c" "s"'; L.grid.style.minHeight = '0';
  L.msg.classList.add('ir-msg'); L.box.style.height = '150px'; L.box.style.width = '100%'; L.box.innerHTML = '';
  const mid = el('div', { style: 'display:flex;gap:22px;align-items:center;justify-content:center;height:100%' });
  const stockEl = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer' });
  const discEl = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer' });
  const wildEl = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px;opacity:.95' });
  mid.append(wildEl, stockEl, discEl); L.box.append(mid);

  let wild = 0; // rank whose cards are jokers this deal
  const isJ = c => c.r === wild;
  const val = c => isJ(c) ? 0 : (c.r === 1 || c.r >= 11) ? 10 : c.r;
  // ---- grouping solver: best arrangement and penalty points ----
  function analyze(cards) {
    const nat = cards.filter(c => !isJ(c)), jok = cards.filter(isJ), n = nat.length, J = jok.length;
    const total = Math.min(80, nat.reduce((a, c) => a + val(c), 0));
    const cands = []; // {mask, j, seq, pure}
    for (let s = 0; s < 4; s++) {
      const byR = {}; nat.forEach((c, i) => { if (c.s === s) (byR[c.r] = byR[c.r] || []).push(i); });
      if (!Object.keys(byR).length) continue;
      const has = r => byR[r === 14 ? 1 : r];
      for (let lo = 1; lo <= 12; lo++) for (let hi = lo + 2; hi <= 14; hi++) {
        const ranks = []; for (let r = lo; r <= hi; r++) ranks.push(r);
        const present = ranks.filter(has), need = ranks.length - present.length;
        if (!present.length || need > J || (hi === 14 && lo === 1)) continue;
        let mask = 0; present.forEach(r => { mask |= 1 << has(r)[0]; });
        cands.push({ mask, j: need, seq: true, pure: need === 0, ranks });
        // second copy (two decks): use the other card of a rank where there is one
        present.forEach(r => { if (has(r).length > 1) { const m2 = (mask & ~(1 << has(r)[0])) | (1 << has(r)[1]); cands.push({ mask: m2, j: need, seq: true, pure: need === 0, ranks }); } });
      }
    }
    for (let r = 1; r <= 13; r++) {
      const bySuit = {}; nat.forEach((c, i) => { if (c.r === r && !bySuit[c.s]) bySuit[c.s] = i; });
      const idx = Object.values(bySuit); if (!idx.length) continue;
      for (let sub = 1; sub < (1 << idx.length); sub++) {
        const pick = idx.filter((_, k) => sub & (1 << k)); for (let size = Math.max(3, pick.length); size <= 4; size++) {
          const need = size - pick.length; if (need > J) continue; cands.push({ mask: pick.reduce((m, i) => m | (1 << i), 0), j: need, seq: false, pure: false });
        }
      }
    }
    const byLow = Array.from({ length: n }, () => []);
    cands.forEach((c, k) => { for (let i = 0; i < n; i++) if (c.mask & (1 << i)) { byLow[i].push(k); break; } });
    const memo = new Map(), INF = 1e9;
    // st: 0 none, 1 impure seq(s) only, 2 one pure, 3 pure + another sequence
    const nextSt = (st, c) => !c.seq ? st : c.pure ? (st === 0 ? 2 : 3) : (st === 0 ? 1 : st === 2 ? 3 : st);
    function f(mask, jl, st) {
      const key = (mask * 16 + jl) * 4 + st; if (memo.has(key)) return memo.get(key);
      let i = 0; while (i < n && (mask & (1 << i))) i++;
      let best;
      if (i === n) best = { v: st === 3 ? 0 : INF };
      else {
        const r = f(mask | (1 << i), jl, st); best = { v: r.v + val(nat[i]), k: -1 };
        for (const k of byLow[i]) { const c = cands[k]; if ((c.mask & mask) || c.j > jl) continue; const q = f(mask | c.mask, jl - c.j, nextSt(st, c)); if (q.v < best.v) best = { v: q.v, k }; }
      }
      memo.set(key, best); return best;
    }
    const top = f(0, J, 0);
    let pen = total, groups = [];
    const rebuild = () => { const gs = []; let mask = 0, jl = J, st = 0, jPool = jok.slice(); while (true) { let i = 0; while (i < n && (mask & (1 << i))) i++; if (i === n) break; const b = f(mask, jl, st); if (b.k === -1 || b.k == null) { mask |= 1 << i; continue; } const c = cands[b.k]; const cs = nat.filter((_, x) => c.mask & (1 << x)); const used = jPool.splice(0, c.j); gs.push({ seq: c.seq, pure: c.pure, cards: orderMeld(cs, used, c) }); mask |= c.mask; jl -= c.j; st = nextSt(st, c); } return gs; };
    if (top.v < INF && top.v < total) {
      pen = Math.min(80, top.v); groups = rebuild();
      const used = new Set(groups.flatMap(gq => gq.cards.map(c => c.id))), spare = jok.filter(c => !used.has(c.id)), host = groups.find(gq => gq.seq);
      if (host && spare.length) host.cards.push(...spare); // a spare joker can always extend a sequence
    }
    else {
      // no full arrangement: a pure sequence alone still protects its own cards
      let bestPure = null; cands.forEach(c => { if (!c.pure) return; const v = nat.filter((_, x) => c.mask & (1 << x)).reduce((a, x) => a + val(x), 0); if (!bestPure || v > bestPure.v) bestPure = { c, v }; });
      if (bestPure) { pen = Math.min(80, total - bestPure.v); groups = [{ seq: true, pure: true, cards: orderMeld(nat.filter((_, x) => bestPure.c.mask & (1 << x)), [], bestPure.c) }]; }
    }
    const inG = new Set(groups.flatMap(gq => gq.cards.map(c => c.id)));
    const rest = cards.filter(c => !inG.has(c.id)).sort((a, b) => isJ(b) - isJ(a) || a.s - b.s || a.r - b.r);
    const seqs = groups.filter(x => x.seq).length, pure = groups.some(x => x.pure);
    return { pen, groups, rest, seqs, pure, valid: pen === 0 && rest.length === 0 };
  }
  function orderMeld(cs, jokers, c) {
    if (!c.seq) return cs.concat(jokers);
    const out = [], left = jokers.slice(); c.ranks.forEach(r => { const x = cs.find(k => (k.r === r || (r === 14 && k.r === 1)) && !out.includes(k)); out.push(x || left.shift()); }); return out.filter(Boolean);
  }

  let g = 0, hands, stock, discard, scores = [0, 0], turn, pending = null, dealer = 0, sel = null, takenId = null, reveal = false, dealNo = 0;
  const cancelable = ms => { const my = g; return sleep(window.__fast ? 0 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const say = t => { L.msg.textContent = t; };
  function layout(cards) { const a = analyze(cards), out = [], gaps = new Set(); a.groups.forEach(gq => { if (out.length) gaps.add(out.length); out.push(...gq.cards); }); if (a.rest.length && out.length) gaps.add(out.length); out.push(...a.rest); return { cards: out, gaps, a }; }
  function markJokers(container, cards) { [...container.children].forEach((e, i) => { const c = cards[i]; if (c && isJ(c) && !e.classList.contains('down')) e.append(el('span', { class: 'jk', text: '★' })); }); }
  function drawAll() {
    if (!hands) return; const W = Math.max(260, seats.s.root.clientWidth - 8);
    const my = layout(hands[0]);
    Cards.renderHand(seats.s.hand, my.cards, { width: W, gapBefore: my.gaps, selected: sel != null ? new Set([sel]) : null, onClick: c => { if (pending && pending.type === 'act') { sel = sel === c.id ? null : c.id; drawAll(); updateActs(); } } });
    markJokers(seats.s.hand, my.cards);
    if (reveal) { const o = layout(hands[1]); Cards.renderHand(seats.n.hand, o.cards, { width: W, gapBefore: o.gaps, cw: 40 }); markJokers(seats.n.hand, o.cards); } else Cards.miniBacks(seats.n.hand, hands[1].length, false, 13);
    seats.n.name.textContent = lab('Computer') + ' · ' + scores[1]; seats.s.name.textContent = lab('You') + ' · ' + scores[0];
    seats.n.sub.textContent = T(`${hands[1].length} cards`);
    seats.s.sub.innerHTML = ''; seats.s.sub.append(el('span', { class: 'ir-tag' + (my.a.pure ? ' ok' : ''), text: (my.a.pure ? '✓ ' : '') + T('Pure sequence') }), el('span', { class: 'ir-tag' + (my.a.seqs >= 2 ? ' ok' : ''), text: T(`Sequences: ${my.a.seqs}`) }), el('span', { class: 'ir-tag', text: T(`Points: ${my.a.pen}`) }));
    wildEl.innerHTML = ''; const wc = Cards.cardEl({ id: -1, r: wild, s: 3 }, true, true); wc.style.setProperty('--cw', '44px'); wc.classList.add('small'); wc.append(el('span', { class: 'jk', text: '★' })); wildEl.append(wc, el('small', { text: T('Joker') }));
    stockEl.innerHTML = ''; if (stock.length) { const b = Cards.backEl(true); b.style.setProperty('--cw', '58px'); stockEl.append(b); } stockEl.append(el('small', { text: lab('Stock') + ' · ' + stock.length }));
    discEl.innerHTML = ''; const top = discard.at(-1); if (top) { const c = Cards.cardEl(top, true, true); c.style.setProperty('--cw', '58px'); c.classList.add('small'); if (isJ(top)) c.append(el('span', { class: 'jk', text: '★' })); discEl.append(c); } discEl.append(el('small', { text: T('Discard') }));
    ui.showScore([['Deal', dealNo + '/' + (+ui.opt('deals') || 3)], ['You', scores[0]], ['Computer', scores[1]]]);
  }
  new ResizeObserver(() => drawAll()).observe(L.felt);
  const turnMark = p => { seats.s.name.classList.toggle('turn', p === 0); seats.n.name.classList.toggle('turn', p === 1); };
  function updateActs() {
    const A = L.actions; if (!pending || pending.type !== 'act') return;
    const dis = A.querySelector('[data-k=d]'), dec = A.querySelector('[data-k=k]'); if (!dis) return;
    dis.disabled = sel == null || sel === takenId; let ok = false;
    if (sel != null) ok = analyze(hands[0].filter(c => c.id !== sel)).valid;
    dec.disabled = !ok || sel === takenId; dec.classList.toggle('primary', ok);
    say(sel == null ? T('Choose a card to discard') : sel === takenId ? T('You can’t discard the card you just took') : ok ? T('Your hand is complete — you can Declare!') : T('Discard it, or choose another card'));
  }
  function userDraw() {
    const mine = g; return new Promise((resolve, reject) => {
      const A = L.actions; A.innerHTML = ''; const done = v => { A.innerHTML = ''; stockEl.onclick = discEl.onclick = null; resolve(v); };
      A.append(el('button', { class: 'btn primary', text: T('Draw from stock'), onclick: () => done('stock') }));
      const top = discard.at(-1), b = el('button', { class: 'btn', text: T(`Take ${Cards.cardName(top)}`), onclick: () => done('discard') }); if (isJ(top)) b.disabled = true; A.append(b);
      stockEl.onclick = () => done('stock'); discEl.onclick = () => { if (!isJ(top)) done('discard'); }; pending = { type: 'draw', reject };
    }).finally(() => { if (mine === g) pending = null; });
  }
  function userAct() {
    const mine = g; return new Promise((resolve, reject) => {
      const A = L.actions; A.innerHTML = ''; const done = v => { A.innerHTML = ''; resolve(v); };
      A.append(el('button', { class: 'btn primary', 'data-k': 'd', text: T('Discard'), onclick: () => done({ act: 'discard', id: sel }) }));
      A.append(el('button', { class: 'btn', 'data-k': 'k', text: T('Declare'), onclick: () => done({ act: 'declare', id: sel }) }));
      pending = { type: 'act', reject }; sel = null; drawAll(); updateActs();
    }).finally(() => { if (mine === g) { pending = null; sel = null; } });
  }
  const blunder = () => ({ easy: .35, medium: .1, hard: 0 }[ui.opt('lv')] || 0);
  function aiDiscard(h, taken) {
    let best = null; const seen = new Set();
    for (const c of h) {
      if (taken && c.id === taken.id) continue; const key = c.r + '/' + c.s; if (seen.has(key)) continue; seen.add(key);
      const a = analyze(h.filter(x => x.id !== c.id)); const score = (a.valid ? -1000 : 0) + a.pen * 10 - (a.pure ? 15 : 0) - a.seqs * 4 + (isJ(c) ? 500 : 0) - val(c);
      if (!best || score < best.score) best = { c, a, score };
    }
    if (Math.random() < blunder()) { const pool = h.filter(c => !isJ(c) && (!taken || c.id !== taken.id)); const c = pool[Math.floor(Math.random() * pool.length)]; if (c) best = { c, a: analyze(h.filter(x => x.id !== c.id)) }; }
    return best;
  }
  function aiDraw() {
    const up = discard.at(-1); if (!up || isJ(up)) return 'stock';
    const now = analyze(hands[1]).pen, d = aiDiscard(hands[1].concat(up), up); return d && d.a.pen < now - 3 ? 'discard' : 'stock';
  }
  function refill() { if (stock.length) return; const top = discard.pop(); stock = shuffle(discard); discard = [top]; ui.toast(T('The discards are shuffled into a new stock'), 1400); }
  async function newGame() {
    g++; if (pending) { pending.reject('cancel'); pending = null; }
    scores = [0, 0]; dealer = SEL.rand(2); dealNo = 0; L.actions.innerHTML = ''; ui.live = false; stockEl.onclick = discEl.onclick = null;
    hands = [[], []]; stock = []; discard = []; wild = 0; drawAll();
    try {
      const n = +ui.opt('deals') || 3;
      while (dealNo < n) { dealNo++; await playDeal(); if (dealNo < n) await new Promise((res, rej) => { L.actions.innerHTML = ''; L.actions.append(el('button', { class: 'btn primary', text: T('Next deal'), onclick: () => { L.actions.innerHTML = ''; res(); } })); pending = { type: 'next', reject: rej }; }); pending = null; }
      const won = scores[0] < scores[1]; ui.record(won, { metric: scores[0], label: 'Fewest points', lower: true });
      const html = `<p>${lab('You')} <b>${scores[0]}</b> · ${lab('Computer')} <b>${scores[1]}</b></p><p>${T('Lowest points wins.')}</p>`;
      if (won) ui.win('You win! 🎉', html); else if (scores[0] === scores[1]) ui.lose('It’s a draw', html); else ui.lose('The computer wins', html);
    } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  async function playDeal() {
    const deck = shuffle(Cards.makeDeck(2)); dealer = 1 - dealer; turn = 1 - dealer;
    hands = [deck.splice(0, 13), deck.splice(0, 13)]; const cut = deck.pop(); wild = cut.r; deck.unshift(cut); discard = [deck.pop()]; stock = deck; reveal = false; sel = null; takenId = null;
    ui.markLive(); L.actions.innerHTML = ''; drawAll(); say(T(`Joker this deal: ${Cards.RL[wild]} ★`));
    await cancelable(900);
    for (let guard = 0; guard < 400; guard++) {
      turnMark(turn); drawAll(); refill(); let declared = false;
      if (turn === 0) {
        say(T('Your turn — draw a card'));
        const src = await userDraw(); const c = src === 'stock' ? stock.pop() : discard.pop(); takenId = src === 'discard' ? c.id : null; hands[0].push(c); drawAll();
        for (;;) {
          const r = await userAct(); if (r.id == null) continue; const card = hands[0].find(x => x.id === r.id);
          const rest = hands[0].filter(x => x.id !== card.id);
          if (r.act === 'declare' && !analyze(rest).valid) { ui.toast(T('Not yet — you need two sequences, one of them pure, and every card grouped')); continue; }
          hands[0] = rest; discard.push(card); takenId = null; declared = r.act === 'declare'; break;
        }
      } else {
        say(T('Computer is thinking…')); await cancelable(800);
        const src = aiDraw(); const c = src === 'stock' ? stock.pop() : discard.pop(); hands[1].push(c);
        say(T(src === 'stock' ? 'Computer draws from the stock' : `Computer takes ${Cards.cardName(c)}`)); drawAll(); await cancelable(800);
        const d = aiDiscard(hands[1], src === 'discard' ? c : null); hands[1] = hands[1].filter(x => x.id !== d.c.id); discard.push(d.c);
        declared = d.a.valid; if (!declared) say(T(`Computer discards ${Cards.cardName(d.c)}`)); drawAll(); await cancelable(500);
      }
      if (declared) return settle(turn);
      turn = 1 - turn;
    }
    return settle(-1);
  }
  async function settle(by) {
    turnMark(-1); reveal = true; L.actions.innerHTML = '';
    const pen = [analyze(hands[0]).pen, analyze(hands[1]).pen];
    if (by >= 0) { pen[by] = 0; const loser = 1 - by; scores[loser] += pen[loser]; } else { scores[0] += pen[0]; scores[1] += pen[1]; }
    drawAll();
    const who = by === 0 ? T('You declared!') : by === 1 ? T('The computer declared.') : T('No one declared.');
    say(who + ' ' + lab('You') + ' +' + (by === 0 ? 0 : pen[0]) + ' · ' + lab('Computer') + ' +' + (by === 1 ? 0 : pen[1]));
    ui.toast(who, 1600); await cancelable(400);
  }
  window.__ir = { analyze, set wild(v) { wild = v; }, get wild() { return wild; }, get hands() { return hands; }, get scores() { return scores; }, get pending() { return pending; }, get discard() { return discard; } };
  ui.onNew(newGame); newGame();
};
