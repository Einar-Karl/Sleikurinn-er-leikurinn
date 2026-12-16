/* Chinchón — Spanish rummy with the 40-card deck: make sets and runs, close the round with few loose points */
Game.start = function (ui) {
  const { el, msg, lab, sleep, shuffle } = SEL; ui.rules('');
  ui.css(`.cn{background:radial-gradient(ellipse at 50% 30%,#2e7d32,#1b5e20);border-radius:16px;padding:10px;color:#fff;display:flex;flex-direction:column;gap:8px;user-select:none;-webkit-user-select:none;--ec:min(11.5vw,64px)}
  .cn-row{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;min-height:calc(var(--ec)*1.5 + 8px);align-items:center}
  .cn-grp{display:flex;gap:2px;padding:3px;border-radius:9px}
  .cn-grp.meld{background:rgba(255,213,74,.35);box-shadow:inset 0 0 0 2px #ffd54a}
  .cn-c{width:var(--ec);height:calc(var(--ec)*1.5);border-radius:6px;background:#fffdf5;border:2px solid var(--sc);color:var(--sc);position:relative;display:grid;place-items:center;box-shadow:0 2px 4px rgba(0,0,0,.4);flex:none}
  .cn-c .n{position:absolute;left:4px;top:3px;font:800 calc(var(--ec)*.28)/1 Georgia,serif}
  .cn-c .s{font-size:calc(var(--ec)*.42);line-height:1}
  .cn-c .f{position:absolute;bottom:3px;left:50%;transform:translateX(-50%);font-size:calc(var(--ec)*.24)}
  .cn-c.back{background:repeating-linear-gradient(45deg,#b71c1c 0 6px,#8e0000 6px 12px);border-color:#fff}.cn-c.back *{display:none}
  .cn-c.mine{cursor:pointer}.cn-c.sel{transform:translateY(-10px);outline:3px solid #00e5ff}.cn-c.new{outline:3px dashed #ffd54a}
  .cn-c.can{cursor:pointer;outline:3px solid #ffd54a}
  .cn-mid{display:flex;justify-content:center;gap:24px;align-items:center;background:rgba(0,0,0,.15);border-radius:12px;padding:8px}
  .cn-mid figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:.8rem}
  .cn-info{display:flex;justify-content:space-between;gap:8px;font-size:.9rem;flex-wrap:wrap}
  .cn-info b{background:rgba(0,0,0,.28);border-radius:999px;padding:2px 10px}
  .cn-act{display:flex;gap:8px;justify-content:center;min-height:42px;flex-wrap:wrap}
  .cn-sum{background:rgba(0,0,0,.25);border-radius:10px;padding:8px 12px;font-size:.9rem}`);
  ui.option('goal', 'Play to', [['50', '50 points'], ['100', '100 points']], '100');
  ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const SUIT = ['🪙', '🏆', '⚔️', '🪵'], SCOL = ['#b8860b', '#c62828', '#1565c0', '#2e7d32'], FIG = { 10: '🧒', 11: '🏇', 12: '👑' };
  const seq = c => c.r <= 7 ? c.r : c.r - 2, pv = c => c.r >= 10 ? 10 : c.r; // sota/caballo/rey follow the 7; figures count 10
  const DECK = []; for (let s = 0; s < 4; s++) [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].forEach(r => DECK.push({ id: s * 13 + r, s, r }));
  const oppInfo = el('div', { class: 'cn-info' }), oppRow = el('div', { class: 'cn-row' }), stockF = el('figure'), discF = el('figure'), actEl = el('div', { class: 'cn-act' }), meRow = el('div', { class: 'cn-row' }), meInfo = el('div', { class: 'cn-info' }), sumEl = el('div');
  ui.root.append(el('div', { class: 'cn' }, oppInfo, oppRow, el('div', { class: 'cn-mid' }, stockF, discF), actEl, meRow, meInfo, sumEl));
  let g = 0, hands, stock, pile, phase, sel, drawn, totals, roundNo, over, busy, oppShow;
  const wait = ms => { const my = g; return sleep(window.__fast ? 0 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const run = p => p.catch(e => { if (e !== 'cancel') throw e; });
  // ---- melds: every set (3–4 of a rank) and run (3+ in a row, same suit) inside a hand ----
  function allMelds(h) {
    const out = [], byR = {}, byS = [[], [], [], []];
    h.forEach(c => { (byR[c.r] = byR[c.r] || []).push(c); byS[c.s].push(c); });
    Object.values(byR).forEach(cs => { if (cs.length >= 3) { out.push(cs.slice()); if (cs.length === 4) for (let i = 0; i < 4; i++) out.push(cs.filter((_, j) => j !== i)); } });
    byS.forEach(cs => { cs.sort((a, b) => seq(a) - seq(b)); for (let i = 0; i < cs.length; i++) { let j = i; while (j + 1 < cs.length && seq(cs[j + 1]) === seq(cs[j]) + 1) { j++; if (j - i >= 2) out.push(cs.slice(i, j + 1)); } } });
    return out;
  }
  // best split into melds: least loose points
  function best(h) {
    const ms = allMelds(h); let bestDw = Infinity, bestSet = [];
    const rec = (k, used, chosen) => {
      const dw = h.filter(c => !used.has(c.id)).reduce((a, c) => a + pv(c), 0); if (dw < bestDw) { bestDw = dw; bestSet = chosen.slice(); }
      for (let i = k; i < ms.length; i++) { if (ms[i].some(c => used.has(c.id))) continue; ms[i].forEach(c => used.add(c.id)); chosen.push(ms[i]); rec(i + 1, used, chosen); chosen.pop(); ms[i].forEach(c => used.delete(c.id)); }
    };
    rec(0, new Set(), []); const inM = new Set(bestSet.flat().map(c => c.id));
    return { dw: bestDw, melds: bestSet, loose: h.filter(c => !inM.has(c.id)) };
  }
  const chinchon = h => h.length === 7 && h.every(c => c.s === h[0].s) && (() => { const s = h.map(seq).sort((a, b) => a - b); return s.every((v, i) => !i || v === s[i - 1] + 1); })();
  const canClose = h => best(h).dw <= 3;
  function cardEl(c, o) {
    o = o || {}; const e = el('div', { class: 'cn-c' + (o.back ? ' back' : '') + (o.cls ? ' ' + o.cls : '') });
    if (o.back || !c) return e; e.style.setProperty('--sc', SCOL[c.s]); e.append(el('span', { class: 'n', text: String(c.r) }), el('span', { class: 's', text: SUIT[c.s] })); if (FIG[c.r]) e.append(el('span', { class: 'f', text: FIG[c.r] })); return e;
  }
  function newGame() { g++; totals = [0, 0]; roundNo = 0; over = false; ui.live = false; deal(); }
  function deal() {
    roundNo++; stock = shuffle(DECK.slice()); hands = [stock.splice(0, 7), stock.splice(0, 7)]; pile = [stock.shift()];
    sel = null; drawn = null; busy = false; oppShow = false; sumEl.innerHTML = ''; phase = roundNo % 2 ? 'draw' : 'cpu'; draw();
    if (phase === 'draw') ui.status('Take a card: tap the deck or the face-up card.'); else run(cpu());
  }
  const refill = () => { if (stock.length) return; const top = pile.pop(); stock = shuffle(pile); pile = [top]; ui.toast('The discards are shuffled into a new deck.'); };
  function draw() {
    oppInfo.innerHTML = ''; oppInfo.append(el('b', { text: '🤖 ' + lab('Computer') + ': ' + totals[1] }), el('b', { text: msg('Round {}').replace('{}', roundNo) }));
    oppRow.innerHTML = ''; if (oppShow) groups(hands[1], oppRow, false); else hands[1].forEach(() => oppRow.append(cardEl(null, { back: true })));
    stockF.innerHTML = ''; const sEl = cardEl(null, { back: true, cls: phase === 'draw' ? 'can' : '' }); sEl.onclick = () => run(take('stock')); stockF.append(sEl, el('figcaption', { text: msg('Deck ({})').replace('{}', stock.length) }));
    discF.innerHTML = ''; const top = pile[pile.length - 1]; const dEl = top ? cardEl(top, { cls: phase === 'draw' ? 'can' : '' }) : el('div', { class: 'cn-c', style: 'opacity:.3' }); dEl.onclick = () => run(take('pile')); discF.append(dEl, el('figcaption', { text: lab('Face-up card') }));
    meRow.innerHTML = ''; groups(hands[0], meRow, true);
    const b = best(hands[0]); meInfo.innerHTML = ''; meInfo.append(el('b', { text: lab('You') + ': ' + totals[0] }), el('b', { text: msg('Loose points: {}').replace('{}', b.dw) }), el('b', { text: msg('Play to {}').replace('{}', ui.opt('goal')) }));
    actEl.innerHTML = '';
    if (phase === 'discard') {
      const c = hands[0].find(x => x.id === sel);
      actEl.append(el('button', { class: 'btn', text: '⬇ ' + lab('Discard'), disabled: !c, onclick: () => run(discard(c, false)) }));
      const closeOK = c && canClose(hands[0].filter(x => x !== c));
      actEl.append(el('button', { class: 'btn', text: '✋ ' + lab('Close the round'), disabled: !closeOK, onclick: () => run(discard(c, true)) }));
    }
  }
  function groups(h, row, mine) {
    const b = best(h); const parts = b.melds.map(m => ({ m: true, cs: m.slice().sort((a, x) => seq(a) - seq(x) || a.s - x.s) })).concat([{ m: false, cs: b.loose.slice().sort((a, x) => a.s - x.s || seq(a) - seq(x)) }]);
    parts.forEach(p => { if (!p.cs.length) return; const gEl = el('div', { class: 'cn-grp' + (p.m ? ' meld' : '') }); p.cs.forEach(c => { const e = cardEl(c, { cls: (mine ? 'mine' : '') + (c.id === sel ? ' sel' : '') + (drawn && c.id === drawn.id ? ' new' : '') }); if (mine) e.onclick = () => { if (phase !== 'discard') return; sel = sel === c.id ? null : c.id; draw(); }; gEl.append(e); }); row.append(gEl); });
  }
  async function take(where) {
    if (phase !== 'draw' || busy || over) return; if (where === 'pile' && !pile.length) return; ui.markLive();
    refill(); const c = where === 'pile' ? pile.pop() : stock.shift(); hands[0].push(c); drawn = c; phase = 'discard'; sel = null; draw();
    ui.status('Now tap a card to throw away, then press Discard — or Close the round if your loose cards add up to 3 or less.');
  }
  async function discard(c, close) {
    if (phase !== 'discard' || !c) return; hands[0].splice(hands[0].indexOf(c), 1); pile.push(c); sel = null; drawn = null;
    if (chinchon(hands[0])) return endMatch(0, 'chinchon');
    if (close) { if (!canClose(hands[0])) { hands[0].push(pile.pop()); return draw(); } return endRound(0); }
    phase = 'cpu'; draw(); await cpu();
  }
  async function cpu() {
    busy = true; phase = 'cpu'; draw(); ui.status('The computer is thinking…'); await wait(700);
    const h = hands[1], lv = ui.opt('lv'), top = pile[pile.length - 1], now = best(h).dw;
    const afterTake = top ? Math.min(...h.map(x => best(h.concat(top).filter(y => y !== x)).dw)) : 99;
    let took;
    if (top && afterTake < now - (lv === 'easy' ? 7 : 1)) { took = pile.pop(); ui.toast('The computer takes the face-up card.'); } else { refill(); took = stock.shift(); }
    h.push(took); await wait(500);
    let out = h.slice().sort((a, b) => (best(h.filter(x => x !== a)).dw - best(h.filter(x => x !== b)).dw) || pv(b) - pv(a))[0];
    if (lv === 'easy' && Math.random() < .55) { const loose = best(h).loose; if (loose.length) out = loose[Math.floor(Math.random() * loose.length)]; }
    if (out === took && took === top && h.length > 1) out = h.filter(x => x !== took).sort((a, b) => best(h.filter(x => x !== a)).dw - best(h.filter(x => x !== b)).dw)[0];
    h.splice(h.indexOf(out), 1); pile.push(out); busy = false;
    if (chinchon(h)) return endMatch(1, 'chinchon');
    const dw = best(h).dw, wantClose = dw <= 3 && (lv !== 'hard' || dw === 0 || stock.length < 12 || totals[1] + 10 < totals[0] || Math.random() < .5);
    if (wantClose) return endRound(1);
    phase = 'draw'; draw(); ui.status('Your turn: take a card from the deck or the face-up card.');
  }
  // the other player may lay loose cards onto the closer's melds; points are added to the totals
  function layOff(cards, melds) {
    let loose = cards.slice(), changed = true; const ms = melds.map(m => m.slice());
    while (changed) { changed = false; for (const c of loose) { const m = ms.find(m => (m.every(x => x.r === m[0].r) && m[0].r === c.r && m.length < 4) || (m.every(x => x.s === m[0].s) && m.some(x => x.r !== m[0].r) && c.s === m[0].s && (seq(c) === Math.min(...m.map(seq)) - 1 || seq(c) === Math.max(...m.map(seq)) + 1))); if (m) { m.push(c); loose = loose.filter(x => x !== c); changed = true; break; } } }
    return loose;
  }
  async function endRound(closer) {
    phase = 'end'; oppShow = true; const bc = best(hands[closer]), other = 1 - closer, bo = best(hands[other]);
    const left = layOff(bo.loose, bc.melds); const pc = bc.dw === 0 ? -10 : bc.dw, po = left.reduce((a, c) => a + pv(c), 0);
    totals[closer] += pc; totals[other] += po; draw();
    const sg = v => (v >= 0 ? '+' + v : '−' + (-v)); sumEl.innerHTML = ''; sumEl.append(el('div', { class: 'cn-sum' }, el('div', { text: (closer === 0 ? lab('You close the round.') : lab('The computer closes the round.')) + (bc.dw === 0 ? ' ' + lab('No loose cards: −10!') : '') }), el('div', { text: msg('This round: you {}, the computer {}.').replace('{}', sg(closer === 0 ? pc : po)).replace('{}', sg(closer === 1 ? pc : po)) })));
    ui.status(closer === 0 ? 'You closed the round.' : 'The computer closed the round.');
    const goal = +ui.opt('goal'); if (totals[0] > goal || totals[1] > goal) return endMatch(totals[0] > totals[1] ? 1 : 0, 'points');
    await wait(2600); deal();
  }
  function endMatch(winner, how) {
    over = true; phase = 'end'; oppShow = true; draw(); const won = winner === 0;
    ui.record(won, { metric: totals[0], label: 'Fewest points', lower: true, onlyWin: true });
    const body = how === 'chinchon' ? `<p>${msg('Chinchón! Seven cards in a row of one suit win the whole game.')}</p>` : `<p>${msg('Final points: you {}, the computer {}.').replace('{}', totals[0]).replace('{}', totals[1])}</p>`;
    if (won) { ui.confetti && ui.confetti(); ui.win(how === 'chinchon' ? 'Chinchón! 🎉' : 'You win! 🎉', body); } else ui.lose(how === 'chinchon' ? 'Chinchón for the computer' : 'The computer wins', body);
  }
  window.__cn = { get hands() { return hands; }, get pile() { return pile; }, get stock() { return stock; }, get phase() { return phase; }, get over() { return over; }, get busy() { return busy; }, get totals() { return totals; }, best, chinchon, canClose, take: w => run(take(w)), discard: (c, cl) => run(discard(c, cl)), select: id => { sel = id; draw(); } };
  ui.onNew(newGame); newGame();
};
