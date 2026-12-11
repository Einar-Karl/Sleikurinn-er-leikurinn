/* Old Maid (ババ抜き / 도둑잡기) */
Game.start = function (ui) {
  const { el, shuffle, sleep, rand } = SEL;
  ui.rules(`<p><b>Goal:</b> don't be the one left holding the <b>Joker</b>.</p>
  <ul><li>Everyone discards pairs of cards with the same rank (e.g. two 7s, or 7♥ + 7♣) straight after the deal.</li>
  <li>In turn, each player draws one card — without looking — from the next player's hand, and discards any new pair.</li>
  <li>When your hand is empty you are safe. The last player with the Joker loses.</li>
  <li><b>Tip:</b> after you draw, the order of the other player's cards stays hidden — try to remember where the Joker went.</li></ul>`);
  ui.option('players', 'Players', [['3', 'You + 2 computers'], ['4', 'You + 3 computers'], ['2', 'You + 1 computer']], '3');
  ui.css(`.om{background:radial-gradient(ellipse at 50% 30%,var(--felt) 0%,var(--felt2) 100%);border-radius:16px;padding:12px;color:#fff;box-shadow:inset 0 0 40px rgba(0,0,0,.35);min-height:420px}
  .om .opps{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}
  .om .opp{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px;border-radius:12px;min-width:120px}
  .om .opp.target{background:rgba(255,213,74,.16);outline:2px solid #ffd54a}
  .om .opp.out{opacity:.45}
  .om .nm{font-weight:700;font-size:.9rem;background:rgba(0,0,0,.28);border-radius:999px;padding:2px 12px}
  .om .nm.turn{background:#ffd54a;color:#222}
  .om .row{display:flex;justify-content:center;min-height:90px;align-items:flex-end;max-width:100%}
  .om .row .card.flow{cursor:pointer}
  .om .row.nopick .card.flow{cursor:default}
  .om .mid{text-align:center;min-height:2.6em;font-weight:600;margin:10px 0;line-height:1.3}
  .om .disc{font-size:.8rem;opacity:.85;text-align:center}
  .om .me{display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:6px}
  .om .card.joker{background:#fff;display:grid;place-items:center}
  .om .card.joker .jk{font-size:calc(var(--cw)*.8);line-height:1}`);
  const root = el('div', { class: 'om' }); ui.root.append(root);
  const oppsEl = el('div', { class: 'opps' }), mid = el('div', { class: 'mid' }), disc = el('div', { class: 'disc' }), meEl = el('div', { class: 'me' });
  const meName = el('div', { class: 'nm', text: 'You' }), meHand = el('div', { class: 'row' }); meEl.append(meHand, meName);
  root.append(oppsEl, mid, disc, meEl);
  const NAMES = ['You', 'Haruto', 'Minji', 'Yuna'];
  let g = 0, hands, np, finished, turn, pending = null, over = false, discarded = 0, drawnId = null;
  const JK = { id: 'J', r: 0, s: 4 };
  const isJ = c => c.id === 'J';
  const cancelable = ms => { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const cardNode = (c, w) => { if (isJ(c)) { const e = el('div', { class: 'card flow joker', html: '<span class="jk">🃏</span>' }); e.style.setProperty('--cw', w + 'px'); return e; } const e = Cards.cardEl(c, true, true); e.style.setProperty('--cw', w + 'px'); if (w < 52) e.classList.add('small'); return e; };
  const rv = c => (isJ(c) ? 99 : c.r);
  function removePairs(i) { // discard all pairs; returns list of discarded cards
    const out = []; const by = {}; hands[i].forEach(c => { if (!isJ(c)) (by[c.r] = by[c.r] || []).push(c); });
    Object.values(by).forEach(a => { while (a.length >= 2) { out.push(a.pop(), a.pop()); } });
    const ids = new Set(out.map(c => c.id)); hands[i] = hands[i].filter(c => !ids.has(c.id)); discarded += out.length; return out;
  }
  const alive = () => hands.map((h, i) => i).filter(i => hands[i].length > 0);
  function target(i) { for (let k = 1; k < np; k++) { const j = (i + k) % np; if (hands[j].length) return j; } return -1; }
  function drawAll() {
    oppsEl.innerHTML = ''; const tgt = turn === 0 && pending ? target(0) : -1;
    for (let i = 1; i < np; i++) {
      const box = el('div', { class: 'opp' + (i === tgt ? ' target' : '') + (!hands[i].length ? ' out' : '') }); const nm = el('div', { class: 'nm' + (turn === i && !over ? ' turn' : ''), text: NAMES[i] + (hands[i].length ? ' · ' + hands[i].length : ' · safe ✓') });
      const row = el('div', { class: 'row' + (i === tgt ? '' : ' nopick') }); const n = hands[i].length; const cw = Math.max(36, Math.min(60, Math.floor(Math.min(root.clientWidth / (np > 3 ? 3.2 : 2.2), 300) / Math.max(3, n * 0.45 + 1.4)))); const step = n > 1 ? Math.min(cw * 0.55, (Math.min(root.clientWidth / (np > 3 ? 3.2 : 2.2), 300) - cw) / (n - 1)) : 0;
      hands[i].forEach((c, k) => { const b = Cards.backEl(true); b.style.setProperty('--cw', cw + 'px'); if (k) b.style.marginLeft = (step - cw) + 'px'; if (c.id === drawnId && false) b.classList.add('hl'); if (i === tgt) { b.addEventListener('click', () => pick(i, k)); b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Draw card ' + (k + 1)); } row.append(b); });
      box.append(row, nm); oppsEl.append(box);
    }
    meHand.innerHTML = ''; const n = hands[0].length; const W = Math.max(260, root.clientWidth - 30); const cw = Math.max(40, Math.min(72, Math.floor(W / Math.max(5.2, n * 0.62 + 1)))); const step = n > 1 ? Math.min(cw * 0.62, (W - cw) / (n - 1)) : 0;
    hands[0].forEach((c, k) => { const e = cardNode(c, cw); if (k) e.style.marginLeft = (step - cw) + 'px'; if (c.id === drawnId) e.classList.add('hl'); meHand.append(e); });
    meName.textContent = hands[0].length ? 'You · ' + hands[0].length : 'You · safe ✓'; meName.classList.toggle('turn', turn === 0 && !over);
    disc.textContent = 'Discarded pairs: ' + discarded / 2; ui.showScore([['Your cards', hands[0].length], ['Pairs out', discarded / 2]]);
  }
  new ResizeObserver(() => { if (hands) drawAll(); }).observe(root);
  function pick(i, k) { if (!pending || i !== target(0)) return; const p = pending; pending = null; p.resolve(k); }
  const viol = []; window.__T = { viol, get hands() { return hands; }, get discarded() { return discarded; }, get over() { return over; }, get pending() { return pending; }, get np() { return np; }, get finished() { return finished; }, autoPick() { if (!pending) return false; const t = target(0); const k = rand(hands[t].length); pick(t, k); return true; } };
  async function newGame() {
    g++; const my = g; if (pending) { pending.reject && pending.reject('cancel'); pending = null; }
    np = +ui.opt('players') || 3; over = false; ui.live = false; discarded = 0; finished = []; drawnId = null; mid.textContent = '';
    const deck = shuffle([...Cards.makeDeck(), JK]); hands = Array.from({ length: np }, () => []); deck.forEach((c, i) => hands[i % np].push(c));
    turn = -1; drawAll();
    try {
      mid.textContent = 'Discarding pairs…'; await cancelable(600); for (let i = 0; i < np; i++) removePairs(i); hands[0].sort((a, b) => rv(a) - rv(b)); drawAll(); await cancelable(500);
      for (let i = 0; i < np; i++) if (!hands[i].length) finished.push(i);
      await loop(my);
    } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  function nextTurn(i) { for (let k = 1; k <= np; k++) { const j = (i + k) % np; if (hands[j].length) return j; } return -1; }
  async function loop(my) {
    ui.markLive(); turn = hands[0].length ? 0 : nextTurn(0);
    while (alive().length > 1) {
      drawAll(); const t = target(turn); if (t < 0) break; drawnId = null;
      let k;
      if (turn === 0) { mid.textContent = 'Your turn — pick a card from ' + NAMES[t] + '.'; k = await new Promise((resolve, reject) => { pending = { resolve, reject }; drawAll(); }); pending = null; }
      else { mid.textContent = NAMES[turn] + ' draws from ' + (t === 0 ? 'you' : NAMES[t]) + '…'; await cancelable(800); k = rand(hands[t].length); }
      const c = hands[t].splice(k, 1)[0]; hands[turn].push(c); shuffle(hands[turn]); if (turn === 0) { hands[0].sort((a, b) => rv(a) - rv(b)); drawnId = c.id; }
      mid.textContent = turn === 0 ? 'You drew ' + (isJ(c) ? 'the Joker! 🃏' : Cards.cardName(c)) : (t === 0 ? NAMES[turn] + ' took ' + (isJ(c) ? 'the Joker from you!' : 'your ' + Cards.cardName(c)) : NAMES[turn] + ' drew a card');
      drawAll(); await cancelable(turn === 0 || t === 0 ? 1100 : 600);
      const pairs = removePairs(turn); drawnId = null; if (pairs.length) { mid.textContent = (turn === 0 ? 'You' : NAMES[turn]) + ' discard' + (turn === 0 ? '' : 's') + ' a pair of ' + Cards.RL[pairs[0].r] + 's.'; }
      drawAll(); if (pairs.length) await cancelable(600);
      for (let i = 0; i < np; i++) if (!hands[i].length && !finished.includes(i)) finished.push(i);
      if (!hands[t].length && !finished.includes(t)) finished.push(t);
      turn = nextTurn(turn); if (turn < 0) break;
    }
    over = true; const loser = hands.findIndex(h => h.length); drawAll();
    if (loser >= 0 && !isJ(hands[loser][0])) viol.push('loser does not hold the joker');
    const won = loser !== 0; ui.record(won); mid.textContent = loser === 0 ? 'You are left with the Joker 🃏' : (loser < 0 ? 'Everybody is safe' : NAMES[loser] + ' is left with the Joker 🃏');
    if (won) ui.win('You are safe! 🃏', `<p>${NAMES[loser] || 'Someone'} was left with the Joker.${finished[0] === 0 ? ' You were the first one out!' : ''}</p>`); else ui.lose('Stuck with the Joker 🃏', '<p>Better luck next time — try to pass the Joker on early.</p>');
  }
  ui.onNew(newGame); newGame();
};
