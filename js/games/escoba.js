/* Escoba — Spanish fishing game with the 40-card deck: capture table cards that add up to 15 with the card you play */
Game.start = function (ui) {
  const { el, msg, lab, sleep, shuffle } = SEL; ui.rules('');
  ui.css(`.es{background:radial-gradient(ellipse at 50% 30%,#2e7d32,#1b5e20);border-radius:16px;padding:10px;color:#fff;display:flex;flex-direction:column;gap:8px;user-select:none;-webkit-user-select:none}
  .es-row{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;min-height:calc(var(--ec)*1.5 + 4px)}
  .es{--ec:min(17vw,74px)}
  .es-c{width:var(--ec);height:calc(var(--ec)*1.5);border-radius:7px;background:#fffdf5;border:2px solid var(--sc);color:var(--sc);position:relative;display:grid;place-items:center;box-shadow:0 2px 4px rgba(0,0,0,.4);flex:none;cursor:default;font-family:Georgia,serif;transition:transform .15s}
  .es-c .n{position:absolute;left:5px;top:3px;font:800 calc(var(--ec)*.26)/1 Georgia,serif}
  .es-c .n2{position:absolute;right:5px;bottom:3px;font:800 calc(var(--ec)*.26)/1 Georgia,serif;transform:rotate(180deg)}
  .es-c .s{font-size:calc(var(--ec)*.44);line-height:1}
  .es-c .f{position:absolute;bottom:4px;left:50%;transform:translateX(-50%);font-size:calc(var(--ec)*.24)}
  .es-c .v{position:absolute;right:3px;top:3px;font:700 calc(var(--ec)*.17)/1 system-ui;background:var(--sc);color:#fff;border-radius:4px;padding:1px 3px}
  .es-c.back{background:repeating-linear-gradient(45deg,#b71c1c 0 6px,#8e0000 6px 12px);border-color:#fff}.es-c.back *{display:none}
  .es-c.mine{cursor:pointer}.es-c.sel{transform:translateY(-12px);outline:3px solid #ffd54a}
  .es-c.can{outline:3px dashed #ffd54a;cursor:pointer}.es-c.pick{outline:3px solid #00e676;transform:translateY(-6px)}
  .es-c.sm{--ec:34px}
  .es-info{display:flex;justify-content:space-between;gap:8px;font-size:.85rem;flex-wrap:wrap}
  .es-info b{background:rgba(0,0,0,.28);border-radius:999px;padding:2px 10px}
  .es-tbl{background:rgba(0,0,0,.15);border-radius:12px;padding:8px}
  .es-act{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;min-height:42px}
  .es-sum{background:rgba(0,0,0,.25);border-radius:10px;padding:8px 12px;font-size:.9rem}
  .es-sum table{width:100%;border-collapse:collapse}.es-sum td{padding:2px 6px}.es-sum td+td{text-align:center}`);
  ui.option('goal', 'Play to', [['15', '15 points'], ['21', '21 points'], ['1', 'One round']], '15');
  ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  // suits: oros (coins), copas (cups), espadas (swords), bastos (clubs)
  const SUIT = ['🪙', '🏆', '⚔️', '🪵'], SCOL = ['#b8860b', '#c62828', '#1565c0', '#2e7d32'], FIG = { 10: '🧒', 11: '🏇', 12: '👑' };
  const val = c => c.r <= 7 ? c.r : c.r - 2; // sota 10 → 8, caballo 11 → 9, rey 12 → 10
  const DECK = []; for (let s = 0; s < 4; s++) [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].forEach(r => DECK.push({ id: s * 13 + r, s, r }));
  const root = el('div', { class: 'es' }), oppInfo = el('div', { class: 'es-info' }), oppRow = el('div', { class: 'es-row' }), tblRow = el('div', { class: 'es-row' }), meRow = el('div', { class: 'es-row' }), meInfo = el('div', { class: 'es-info' }), actEl = el('div', { class: 'es-act' }), sumEl = el('div');
  root.append(oppInfo, oppRow, el('div', { class: 'es-tbl' }, tblRow), actEl, meRow, meInfo, sumEl); ui.root.append(root);
  let g = 0, hands, table, deck, caps, esc, scores, last, turn, dealer, sel, picks, busy, over, pending, roundNo;
  const wait = ms => { const my = g; return sleep(window.__fast ? 0 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  function cardEl(c, o) {
    o = o || {}; const e = el('div', { class: 'es-c' + (o.back ? ' back' : '') + (o.sm ? ' sm' : ''), 'data-id': c ? c.id : '' });
    if (o.back || !c) return e; e.style.setProperty('--sc', SCOL[c.s]);
    e.append(el('span', { class: 'n', text: String(c.r) }), el('span', { class: 's', text: SUIT[c.s] }));
    if (FIG[c.r]) { e.append(el('span', { class: 'f', text: FIG[c.r] }), el('span', { class: 'v', text: '=' + val(c) })); } else e.append(el('span', { class: 'n2', text: String(c.r) }));
    return e;
  }
  // every set of table cards that makes 15 together with card c
  function options(c, tbl) {
    const t = tbl || table, need = 15 - val(c), out = [];
    for (let m = 1; m < 1 << t.length; m++) { let s = 0; const set = []; for (let i = 0; i < t.length; i++) if (m & (1 << i)) { s += val(t[i]); set.push(t[i]); } if (s === need) out.push(set); }
    return out;
  }
  function draw() {
    oppInfo.innerHTML = ''; meInfo.innerHTML = '';
    oppInfo.append(el('b', { text: lab('Computer') + ' · ' + scores[1] }), el('b', { text: msg(`Captured ${caps[1].length} · Escobas ${esc[1]}`) }));
    meInfo.append(el('b', { text: lab('You') + ' · ' + scores[0] }), el('b', { text: msg(`Captured ${caps[0].length} · Escobas ${esc[0]}`) }), el('b', { text: msg(`Deck ${deck.length}`) }));
    oppRow.innerHTML = ''; hands[1].forEach(() => oppRow.append(cardEl(null, { back: true })));
    const can = sel ? new Set(options(sel).flat().map(c => c.id)) : new Set();
    tblRow.innerHTML = ''; table.forEach(c => { const e = cardEl(c); if (sel && can.has(c.id)) { e.classList.add('can'); e.onclick = () => togglePick(c); } if (picks.has(c.id)) e.classList.add('pick'); tblRow.append(e); });
    meRow.innerHTML = ''; hands[0].forEach(c => { const e = cardEl(c); if (turn === 0 && !busy && !over) { e.classList.add('mine'); e.onclick = () => select(c); } if (sel && sel.id === c.id) e.classList.add('sel'); meRow.append(e); });
    actEl.innerHTML = '';
    if (sel && turn === 0 && !busy) {
      const opts = options(sel);
      if (opts.length === 1) actEl.append(el('button', { class: 'btn primary', text: msg(`Capture ${opts[0].length + 1} cards`), onclick: () => play(0, sel, opts[0]) }));
      actEl.append(el('button', { class: 'btn', text: lab('Lay it on the table'), onclick: () => play(0, sel, []) }));
    }
    ui.showScore([['You', scores[0]], ['Computer', scores[1]]]);
  }
  function select(c) {
    if (turn !== 0 || busy || over) return; ui.markLive(); sel = sel && sel.id === c.id ? null : c; picks = new Set(); draw();
    if (!sel) return; const n = options(sel).length;
    ui.status(n ? msg(`Your ${val(c)} needs ${15 - val(c)} from the table. Tap the cards to take.`) : msg(`Nothing makes 15 with your ${val(c)}. Lay it on the table.`));
  }
  function togglePick(c) {
    if (!sel) return; if (picks.has(c.id)) picks.delete(c.id); else picks.add(c.id);
    const set = table.filter(x => picks.has(x.id)), sum = set.reduce((a, x) => a + val(x), 0) + val(sel);
    if (sum === 15) return play(0, sel, set);
    draw(); if (sum > 15) ui.status(msg(`That makes ${sum} — too much. Tap a card again to remove it.`));
  }
  async function play(p, c, set) {
    if (busy && p === 0) return; busy = true; sel = null; picks = new Set();
    hands[p] = hands[p].filter(x => x.id !== c.id);
    try {
      if (set.length) {
        table = table.filter(x => !set.includes(x)); caps[p].push(c, ...set); last = p;
        const sweep = !table.length; if (sweep) esc[p]++;
        draw(); ui.status(msg(p === 0 ? `You take ${set.length + 1} cards.` : `The computer takes ${set.length + 1} cards.`));
        if (sweep) ui.toast(msg(p === 0 ? '¡Escoba! You cleared the table (+1).' : '¡Escoba! The computer cleared the table.'), 1400);
        await wait(sweep ? 1100 : 700);
      } else { table.push(c); draw(); ui.status(msg(p === 0 ? 'You lay a card on the table.' : 'The computer lays a card on the table.')); await wait(600); }
      busy = false; await next();
    } catch (e) { if (e !== 'cancel') throw e; }
  }
  async function next() {
    if (!hands[0].length && !hands[1].length) {
      if (deck.length) { hands = [deck.splice(0, 3), deck.splice(0, 3)]; ui.status('New cards are dealt.'); draw(); await wait(500); }
      else return endRound();
    }
    turn = 1 - turn; draw();
    if (turn === 1) await cpu(); else ui.status('Your turn — tap a card from your hand.');
  }
  function moveValue(c, set, lv) {
    let v = 0; const all = set.length ? set.concat(c) : [];
    if (set.length) {
      v += all.length + all.filter(x => x.s === 0).length * 1.2 + all.filter(x => x.r === 7).length * 2.2 + (all.some(x => x.s === 0 && x.r === 7) ? 6 : 0);
      if (set.length === table.length) v += 12;
    } else v -= (c.r === 7 ? 3 : 0) + (c.s === 0 ? 1 : 0) + val(c) * .05;
    if (lv !== 'easy') { // danger: can the rest of the table be swept by one card?
      const rest = set.length ? table.filter(x => !set.includes(x)) : table.concat(c), s = rest.reduce((a, x) => a + val(x), 0);
      if (rest.length && s >= 5 && s <= 14) v -= lv === 'hard' ? 5 : 3;
      if (!rest.length) v += 0; // we just swept
    }
    return v + (lv === 'easy' ? Math.random() * 5 : Math.random() * .3);
  }
  async function cpu() {
    busy = true; draw(); await wait(700); busy = false;
    const lv = ui.opt('lv') || 'medium'; let best = null, bv = -1e9;
    hands[1].forEach(c => { [[]].concat(options(c)).forEach(set => { const v = moveValue(c, set, lv); if (v > bv) { bv = v; best = [c, set]; } }); });
    await play(1, best[0], best[1]);
  }
  function startRound() {
    roundNo++; deck = shuffle(DECK.slice()); hands = [[], []]; caps = [[], []]; esc = [0, 0]; table = deck.splice(0, 4); last = dealer; sel = null; picks = new Set(); busy = false; sumEl.innerHTML = '';
    const s = table.reduce((a, x) => a + val(x), 0);
    if (s === 15 || s === 30) { caps[dealer].push(...table); table = []; esc[dealer] += s / 15; ui.toast(msg(dealer === 0 ? 'The first four cards make 15 — escoba for you!' : 'The first four cards make 15 — escoba for the computer.'), 1600); }
    hands = [deck.splice(0, 3), deck.splice(0, 3)]; turn = dealer; // the player after the dealer starts (turn flips in next())
    next().catch(e => { if (e !== 'cancel') throw e; });
  }
  function endRound() {
    if (table.length) { caps[last].push(...table); table = []; }
    const pts = [esc[0], esc[1]], lines = [];
    const most = (lbl, f) => { const a = f(caps[0]), b = f(caps[1]); lines.push([lbl, a, b]); if (a > b) pts[0]++; else if (b > a) pts[1]++; };
    lines.push(['Escobas', esc[0], esc[1]]);
    most('Most cards', cs => cs.length); most('Most coins', cs => cs.filter(c => c.s === 0).length);
    const sv = caps.map(cs => cs.some(c => c.s === 0 && c.r === 7) ? 1 : 0); lines.push(['Seven of coins', sv[0] ? '✔' : '', sv[1] ? '✔' : '']); pts[0] += sv[0]; pts[1] += sv[1];
    most('Most sevens', cs => cs.filter(c => c.r === 7).length);
    scores[0] += pts[0]; scores[1] += pts[1]; dealer = 1 - dealer; turn = -1; draw();
    sumEl.innerHTML = ''; const tb = el('table'); tb.append(el('tr', {}, el('td'), el('td', { text: lab('You') }), el('td', { text: lab('Computer') })));
    lines.forEach(([l, a, b]) => tb.append(el('tr', {}, el('td', { text: lab(l) }), el('td', { text: String(a) }), el('td', { text: String(b) }))));
    tb.append(el('tr', {}, el('td', { text: lab('Points') }), el('td', { text: '+' + pts[0] }), el('td', { text: '+' + pts[1] })));
    sumEl.append(el('div', { class: 'es-sum' }, tb));
    const goal = +ui.opt('goal') || 15, done = goal === 1 || ((scores[0] >= goal || scores[1] >= goal) && scores[0] !== scores[1]);
    if (done) {
      over = true; const won = scores[0] > scores[1]; ui.record(won, { metric: scores[0] - scores[1], label: 'Best margin', onlyWin: true });
      if (won) ui.win('You win! 🎉', `<p>${msg(`Final score ${scores[0]} – ${scores[1]}.`)}</p>`); else if (scores[0] === scores[1]) ui.lose('Tie game', `<p>${msg(`Final score ${scores[0]} – ${scores[1]}.`)}</p>`); else ui.lose('The computer wins', `<p>${msg(`Final score ${scores[0]} – ${scores[1]}.`)}</p>`);
      return;
    }
    ui.status(msg(`Round over: you +${pts[0]}, computer +${pts[1]}.`));
    actEl.innerHTML = ''; actEl.append(el('button', { class: 'btn primary', text: lab('Next round'), onclick: () => { actEl.innerHTML = ''; startRound(); } }));
  }
  function newGame() { g++; scores = [0, 0]; dealer = 1; roundNo = 0; over = false; ui.live = false; caps = [[], []]; esc = [0, 0]; deck = []; hands = [[], []]; table = []; picks = new Set(); startRound(); }
  window.__es = { val, options, get hands() { return hands; }, get table() { return table; }, set table(v) { table = v; draw(); }, get deck() { return deck; }, get caps() { return caps; }, get scores() { return scores; }, get turn() { return turn; }, get busy() { return busy; }, get over() { return over; }, play: (c, set) => play(0, c, set), select, togglePick, nextRound: () => { if (!over && turn === -1) startRound(); } };
  ui.onNew(newGame); newGame();
};
