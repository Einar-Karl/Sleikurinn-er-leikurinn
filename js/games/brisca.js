/* Brisca — Spain's favourite trick-taking game with the 40-card deck: win the aces and threes, beat 60 points */
Game.start = function (ui) {
  const { el, msg, lab, sleep, shuffle } = SEL; ui.rules('');
  ui.css(`.br{background:radial-gradient(ellipse at 50% 30%,#2e7d32,#1b5e20);border-radius:16px;padding:10px;color:#fff;display:flex;flex-direction:column;gap:8px;user-select:none;-webkit-user-select:none;--ec:min(18vw,76px)}
  .br-row{display:flex;gap:8px;justify-content:center;min-height:calc(var(--ec)*1.5 + 4px);align-items:center}
  .br-c{width:var(--ec);height:calc(var(--ec)*1.5);border-radius:7px;background:#fffdf5;border:2px solid var(--sc);color:var(--sc);position:relative;display:grid;place-items:center;box-shadow:0 2px 4px rgba(0,0,0,.4);flex:none}
  .br-c .n{position:absolute;left:5px;top:3px;font:800 calc(var(--ec)*.26)/1 Georgia,serif}
  .br-c .s{font-size:calc(var(--ec)*.44);line-height:1}
  .br-c .f{position:absolute;bottom:4px;left:50%;transform:translateX(-50%);font-size:calc(var(--ec)*.24)}
  .br-c .p{position:absolute;right:3px;top:3px;font:700 calc(var(--ec)*.17)/1 system-ui;background:var(--sc);color:#fff;border-radius:4px;padding:1px 3px}
  .br-c.back{background:repeating-linear-gradient(45deg,#b71c1c 0 6px,#8e0000 6px 12px);border-color:#fff}.br-c.back *{display:none}
  .br-c.mine{cursor:pointer}.br-c.mine:hover{transform:translateY(-6px)}
  .br-c.trump{transform:rotate(90deg);margin:0 calc(var(--ec)*.25)}
  .br-c.win{outline:3px solid #ffd54a}
  .br-mid{display:flex;justify-content:space-between;align-items:center;gap:8px;background:rgba(0,0,0,.15);border-radius:12px;padding:8px}
  .br-deck{display:flex;align-items:center;gap:4px;font-size:.85rem;flex-direction:column}
  .br-info{display:flex;justify-content:space-between;gap:8px;font-size:.9rem;flex-wrap:wrap}
  .br-info b{background:rgba(0,0,0,.28);border-radius:999px;padding:2px 10px}
  .br-act{display:flex;gap:8px;justify-content:center;min-height:42px;flex-wrap:wrap}`);
  ui.option('goal', 'Game length', [['1', 'One game'], ['3', 'Best of 3']], '1');
  ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const SUIT = ['🪙', '🏆', '⚔️', '🪵'], SNAME = ['Oros', 'Copas', 'Espadas', 'Bastos'], SCOL = ['#b8860b', '#c62828', '#1565c0', '#2e7d32'], FIG = { 10: '🧒', 11: '🏇', 12: '👑' };
  const PTS = { 1: 11, 3: 10, 12: 4, 11: 3, 10: 2 }, ORDER = [2, 4, 5, 6, 7, 10, 11, 12, 3, 1]; // low → high
  const pts = c => PTS[c.r] || 0, power = c => ORDER.indexOf(c.r);
  const DECK = []; for (let s = 0; s < 4; s++) [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].forEach(r => DECK.push({ id: s * 13 + r, s, r }));
  const oppInfo = el('div', { class: 'br-info' }), oppRow = el('div', { class: 'br-row' }), trick = el('div', { class: 'br-row' }), deckBox = el('div', { class: 'br-deck' }), meRow = el('div', { class: 'br-row' }), meInfo = el('div', { class: 'br-info' }), actEl = el('div', { class: 'br-act' });
  ui.root.append(el('div', { class: 'br' }, oppInfo, oppRow, el('div', { class: 'br-mid' }, deckBox, trick, el('div', { style: 'width:20%' })), actEl, meRow, meInfo));
  let g = 0, hands, deck, trump, trumpCard, won, table, leader, turn, busy, over, games, gameNo, lastTrick;
  const wait = ms => { const my = g; return sleep(window.__fast ? 0 : ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const run = p => p.catch(e => { if (e !== 'cancel') throw e; });
  function cardEl(c, o) {
    o = o || {}; const e = el('div', { class: 'br-c' + (o.back ? ' back' : '') + (o.cls ? ' ' + o.cls : '') });
    if (o.back || !c) return e; e.style.setProperty('--sc', SCOL[c.s]);
    e.append(el('span', { class: 'n', text: String(c.r) }), el('span', { class: 's', text: SUIT[c.s] }));
    if (FIG[c.r]) e.append(el('span', { class: 'f', text: FIG[c.r] })); if (pts(c)) e.append(el('span', { class: 'p', text: '+' + pts(c) }));
    e.setAttribute('aria-label', c.r + ' ' + SNAME[c.s]); return e;
  }
  // who wins a two-card trick: a trump beats a non-trump; otherwise the higher card of the suit led
  const beats = (b, a) => b.s === a.s ? power(b) > power(a) : b.s === trump;
  function newGame() { g++; games = [0, 0]; gameNo = 0; over = false; ui.live = false; deal(); }
  function deal() {
    gameNo++; deck = shuffle(DECK.slice()); hands = [deck.splice(0, 3), deck.splice(0, 3)]; trumpCard = deck.shift(); trump = trumpCard.s; deck.push(trumpCard);
    won = [[], []]; table = []; leader = gameNo % 2 === 1 ? 0 : 1; turn = leader; busy = false; lastTrick = null; draw();
    ui.status(msg('Trumps are {}. ').replace('{}', lab(SNAME[trump])) + (turn === 0 ? msg('Your lead — tap a card.') : ''));
    if (turn === 1) run(cpu());
  }
  const score = p => won[p].reduce((a, c) => a + pts(c), 0);
  function draw() {
    oppInfo.innerHTML = ''; oppInfo.append(el('b', { text: '🤖 ' + lab('Computer') + ': ' + score(1) }), el('b', { text: msg('Tricks: {}').replace('{}', won[1].length / 2) }));
    oppRow.innerHTML = ''; hands[1].forEach(() => oppRow.append(cardEl(null, { back: true })));
    trick.innerHTML = ''; table.forEach(t => trick.append(cardEl(t.c, { cls: lastTrick && t.p === lastTrick ? 'win' : '' })));
    deckBox.innerHTML = ''; if (deck.length) { deckBox.append(el('span', { text: msg('Cards left: {}').replace('{}', deck.length) })); const tc = cardEl(deck[deck.length - 1], { cls: 'trump' }); deckBox.append(tc); } else deckBox.append(el('span', { text: lab('Trumps') + ': ' + SUIT[trump] }));
    meRow.innerHTML = ''; hands[0].forEach(c => { const e = cardEl(c, { cls: 'mine' }); e.onclick = () => run(playMine(c)); meRow.append(e); });
    meInfo.innerHTML = ''; meInfo.append(el('b', { text: lab('You') + ': ' + score(0) }), el('b', { text: msg('Tricks: {}').replace('{}', won[0].length / 2) }));
    if (+ui.opt('goal') > 1) meInfo.append(el('b', { text: msg('Games: {} – {}').replace('{}', games[0]).replace('{}', games[1]) }));
    actEl.innerHTML = ''; const two = canSwap(0); if (two) actEl.append(el('button', { class: 'btn', text: '🔄 ' + lab('Swap your 2 for the trump card'), onclick: () => swap(0) }));
  }
  // the player holding the 2 of trumps may swap it for the face-up trump card while the deck lasts (before leading)
  const canSwap = p => !busy && !over && turn === p && !table.length && deck.length > 1 && trumpCard.r !== 2 && hands[p].find(c => c.s === trump && c.r === 2);
  function swap(p) { const two = canSwap(p); if (!two) return; hands[p][hands[p].indexOf(two)] = trumpCard; deck[deck.length - 1] = two; trumpCard = two; if (p === 0) ui.toast('Swapped!'); else ui.toast('The computer swaps its 2 for the trump card.'); draw(); }
  async function playMine(c) {
    if (busy || over || turn !== 0 || !hands[0].includes(c)) return; ui.markLive();
    await put(0, c); if (table.length === 2) await finishTrick(); else { turn = 1; await cpu(); }
  }
  async function put(p, c) { hands[p].splice(hands[p].indexOf(c), 1); table.push({ p, c }); lastTrick = null; draw(); }
  async function cpu() {
    busy = true; draw(); await wait(650); if (canSwap(1)) { swap(1); await wait(500); }
    busy = false; const c = choose(); await put(1, c);
    if (table.length === 2) await finishTrick(); else { turn = 0; draw(); ui.status('Your turn — answer with any card.'); }
  }
  function choose() {
    const h = hands[1], lv = ui.opt('lv'); if (lv === 'easy' && Math.random() < .5) return h[Math.floor(Math.random() * h.length)];
    const cheap = cs => cs.slice().sort((a, b) => (pts(a) + (a.s === trump ? 6 : 0)) - (pts(b) + (b.s === trump ? 6 : 0)) || power(a) - power(b))[0];
    if (!table.length) { // leading: throw something cheap that is not a trump
      const non = h.filter(c => c.s !== trump && pts(c) < 10); return cheap(non.length ? non : h);
    }
    const lead = table[0].c, winners = h.filter(c => beats(c, lead)), worth = pts(lead);
    if (winners.length) {
      const sameSuit = winners.filter(c => c.s === lead.s);
      if (sameSuit.length) return sameSuit.sort((a, b) => pts(b) - pts(a))[0]; // win with the suit and collect points
      if (worth >= (lv === 'hard' ? 3 : 4) || (lv === 'hard' && !deck.length)) return winners.sort((a, b) => power(a) - power(b))[0]; // trump it
    }
    return cheap(h);
  }
  async function finishTrick() {
    busy = true; const [a, b] = table, w = beats(b.c, a.c) ? b.p : a.p; lastTrick = w; draw(); await wait(1100);
    won[w].push(a.c, b.c); table = []; leader = w; turn = w;
    if (deck.length) { hands[w].push(deck.shift()); hands[1 - w].push(deck.shift()); }
    busy = false; draw();
    if (!hands[0].length && !hands[1].length) return endGame();
    if (turn === 1) await cpu(); else ui.status(w === 0 ? 'You won the trick — your lead.' : 'Your lead.');
  }
  async function endGame() {
    const s0 = score(0), s1 = score(1), res = Math.sign(s0 - s1); if (res > 0) games[0]++; else if (res < 0) games[1]++;
    const need = Math.ceil(+ui.opt('goal') / 2 + .01), body = `<p>${msg('Points: you {}, the computer {}.').replace('{}', s0).replace('{}', s1)}</p>`;
    if (+ui.opt('goal') > 1 && Math.max(...games) < need && gameNo < 5) { ui.toast(res > 0 ? 'You win this game!' : res < 0 ? 'The computer wins this game.' : 'This game is a draw (60–60).', 2000); draw(); await wait(1800); return deal(); }
    over = true; draw(); const won2 = +ui.opt('goal') > 1 ? games[0] > games[1] : res > 0;
    ui.record(won2, { metric: s0, label: 'Most points' });
    if (won2) { ui.confetti && ui.confetti(); ui.win('You win! 🎉', body); } else if (res === 0 && +ui.opt('goal') === 1) ui.lose('A draw', body); else ui.lose('The computer wins', body);
  }
  window.__br = { get hands() { return hands; }, get turn() { return turn; }, get busy() { return busy; }, get over() { return over; }, get trump() { return trump; }, get deck() { return deck; }, score, play: c => run(playMine(c)), beats };
  ui.onNew(newGame); newGame();
};
