/* Yacht Dice — the classic five-dice game: roll up to three times and fill in 13 boxes */
Game.start = function (ui) {
  const { el, msg, lab, sleep } = SEL; ui.rules('');
  ui.css(`.yd{display:flex;flex-direction:column;align-items:center;gap:14px;user-select:none;-webkit-user-select:none}
  .yd-dice{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  .yd button.yd-d{width:min(16vw,68px);height:min(16vw,68px);min-width:0;min-height:0;padding:0;flex:none;border-radius:14px;border:3px solid transparent;background:#fff;box-shadow:var(--shadow);cursor:pointer;position:relative;display:block}
  .yd-d i{position:absolute;width:18%;height:18%;border-radius:50%;background:#1a1a2e;transform:translate(-50%,-50%)}
  .yd-d.h{border-color:#e53935;transform:translateY(-4px)}
  .yd-d.h::after{content:attr(data-hold);position:absolute;bottom:-1.5em;left:0;right:0;text-align:center;font:700 .8rem system-ui;color:#e53935}
  .yd-d.roll{animation:ydR .45s}@keyframes ydR{30%{transform:rotate(-14deg) scale(.9)}70%{transform:rotate(10deg)}}
  .yd table{border-collapse:collapse;width:min(100%,520px);font-size:1.05rem}
  .yd td,.yd th{border:1px solid var(--line);padding:6px 8px;text-align:center}
  .yd td:first-child,.yd th:first-child{text-align:start}
  .yd td.can{cursor:pointer;color:var(--accent2);font-weight:700;background:color-mix(in srgb,var(--accent2) 10%,transparent)}
  .yd td.can:hover{background:color-mix(in srgb,var(--accent2) 22%,transparent)}
  .yd td.zero{color:var(--muted,#888)}
  .yd tr.sum td{font-weight:800;background:var(--bg2)}`);
  ui.option('opp', 'Opponent', [['solo', 'Solo'], ['cpu', 'Computer']], 'cpu');
  const CATS = [['ones', 'Ones'], ['twos', 'Twos'], ['threes', 'Threes'], ['fours', 'Fours'], ['fives', 'Fives'], ['sixes', 'Sixes'], ['three', 'Three of a kind'], ['four', 'Four of a kind'], ['full', 'Full house'], ['small', 'Small straight'], ['large', 'Large straight'], ['yacht', 'Yacht'], ['chance', 'Chance']];
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const box = el('div', { class: 'yd', 'data-nopop': '' }), diceEl = el('div', { class: 'yd-dice' }), rollBtn = el('button', { class: 'btn primary', onclick: () => humanRoll() }), table = el('table');
  box.append(diceEl, rollBtn, table); ui.root.append(box);
  let dice, held, rolls, turn, cards, vsCpu, over, busy, round, gen = 0;
  function calc(cat, d) {
    const c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(v => c[v]++); const sum = d.reduce((a, b) => a + b, 0), has = n => c.some(x => x >= n);
    const run = n => { for (let s = 1; s + n - 1 <= 6; s++) { let ok = true; for (let k = s; k < s + n; k++) if (!c[k]) ok = false; if (ok) return true; } return false; };
    switch (cat) {
      case 'ones': return c[1]; case 'twos': return c[2] * 2; case 'threes': return c[3] * 3; case 'fours': return c[4] * 4; case 'fives': return c[5] * 5; case 'sixes': return c[6] * 6;
      case 'three': return has(3) ? sum : 0; case 'four': return has(4) ? sum : 0;
      case 'full': return (c.includes(3) && c.includes(2)) ? 25 : 0;
      case 'small': return run(4) ? 30 : 0; case 'large': return run(5) ? 40 : 0;
      case 'yacht': return has(5) ? 50 : 0; case 'chance': return sum;
    }
    return 0;
  }
  const upper = cd => CATS.slice(0, 6).reduce((a, [k]) => a + (cd[k] || 0), 0);
  const bonus = cd => upper(cd) >= 63 ? 35 : 0;
  const total = cd => CATS.reduce((a, [k]) => a + (cd[k] || 0), 0) + bonus(cd);
  function newGame() {
    gen++; vsCpu = ui.opt('opp') !== 'solo'; cards = [{}, {}]; turn = 0; over = false; busy = false; round = 1; ui.live = false; startTurn();
  }
  function startTurn() { dice = [1, 2, 3, 4, 5]; held = [false, false, false, false, false]; rolls = 0; draw(); if (turn === 1) cpuTurn(); else ui.status(`Round ${round} of 13 — roll the dice.`); }
  function draw() {
    diceEl.innerHTML = '';
    dice.forEach((v, i) => {
      const d = el('button', { class: 'yd-d' + (held[i] ? ' h' : ''), 'aria-label': 'Die ' + v + (held[i] ? ' (held)' : ''), 'data-hold': msg('Hold'), onclick: () => toggle(i) });
      if (rolls) PIPS[v].forEach(k => { const p = el('i'); p.style.left = (22 + (k % 3) * 28) + '%'; p.style.top = (22 + Math.floor(k / 3) * 28) + '%'; d.append(p); });
      diceEl.append(d);
    });
    rollBtn.textContent = '🎲 ' + msg('Roll') + ' (' + (3 - rolls) + ')'; rollBtn.disabled = turn !== 0 || rolls >= 3 || over || busy;
    const me = cards[0], cp = cards[1], canScore = turn === 0 && rolls > 0 && !over && !busy;
    table.innerHTML = '';
    table.append(el('tr', null, el('th', { text: '' }), el('th', { text: lab('You') }), ...(vsCpu ? [el('th', { text: lab('Computer') })] : [])));
    const row = ([k, name]) => {
      const cell = (cd, mine) => {
        if (cd[k] != null) return el('td', { text: String(cd[k]) });
        if (mine && canScore) { const v = calc(k, dice); return el('td', { class: 'can' + (v ? '' : ' zero'), text: String(v), onclick: () => choose(k) }); }
        return el('td', { text: '' });
      };
      return el('tr', null, el('td', { text: msg(name) }), cell(me, true), ...(vsCpu ? [cell(cp, false)] : []));
    };
    CATS.slice(0, 6).forEach(c => table.append(row(c)));
    table.append(el('tr', { class: 'sum' }, el('td', { text: msg('Bonus (63+)') }), el('td', { text: bonus(me) ? '35' : upper(me) + '/63' }), ...(vsCpu ? [el('td', { text: bonus(cp) ? '35' : upper(cp) + '/63' })] : [])));
    CATS.slice(6).forEach(c => table.append(row(c)));
    table.append(el('tr', { class: 'sum' }, el('td', { text: lab('Total') }), el('td', { text: String(total(me)) }), ...(vsCpu ? [el('td', { text: String(total(cp)) })] : [])));
    ui.showScore([['You', total(me)], ...(vsCpu ? [['Computer', total(cp)]] : [])]);
  }
  function toggle(i) { if (turn !== 0 || !rolls || rolls >= 3 || over || busy) return; held[i] = !held[i]; draw(); }
  async function roll() {
    dice = dice.map((v, i) => held[i] ? v : 1 + Math.floor(Math.random() * 6)); rolls++; draw();
    [...diceEl.children].forEach((d, i) => { if (!held[i]) d.classList.add('roll'); });
  }
  function humanRoll() { if (turn !== 0 || rolls >= 3 || over || busy) return; ui.markLive(); roll(); ui.status(rolls < 3 ? 'Tap dice to hold them, roll again, or pick a box to score.' : 'Pick a box to score.'); }
  function choose(k) {
    if (turn !== 0 || !rolls || cards[0][k] != null || over || busy) return;
    cards[0][k] = calc(k, dice); ui.markLive(); endTurn();
  }
  function endTurn() {
    const done = c => CATS.every(([k]) => c[k] != null);
    if (vsCpu ? (done(cards[0]) && done(cards[1])) : done(cards[0])) return finish();
    if (vsCpu) { turn = 1 - turn; if (turn === 0) round++; } else round++;
    startTurn();
  }
  // ---- computer: keep the most promising dice, then take the best-valued box ----
  function cpuHolds(d, open) {
    const c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(v => c[v]++);
    const want = s => d.map(v => s.includes(v));
    if ((open.large || open.small) ) { for (const s of [[1, 2, 3, 4, 5], [2, 3, 4, 5, 6]]) if (s.filter(v => c[v]).length >= 4 && open.large) { const seen = new Set(); return d.map(v => s.includes(v) && !seen.has(v) && seen.add(v)); } }
    let best = 6, bc = 0; for (let v = 6; v >= 1; v--) if (c[v] > bc) { bc = c[v]; best = v; }
    if (bc === 1) { const seen = new Set(); const s = [3, 4, 5, 2, 6].filter(v => c[v]); if (s.length >= 3 && (open.small || open.large)) return d.map(v => s.includes(v) && !seen.has(v) && seen.add(v)); return want([6, 5].filter(v => c[v]).slice(0, 1)); }
    return want([best]);
  }
  function value(k, s, cd) {
    const up = { ones: 1, twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6 }[k];
    if (up) return s - up * 3 + (s >= up * 3 && upper(cd) < 63 ? 6 : 0);
    if (k === 'chance') return s - 22; if (k === 'yacht') return s ? 60 : -6; if (k === 'three' || k === 'four') return s ? s - 15 : -3;
    return s ? s : -8;
  }
  async function cpuTurn() {
    const g = gen; busy = true; const cd = cards[1], open = Object.fromEntries(CATS.filter(([k]) => cd[k] == null).map(([k]) => [k, 1]));
    ui.status('The computer is rolling…');
    for (let r = 0; r < 3; r++) {
      await sleep(window.__fast ? 0 : 650); if (g !== gen) return; await roll();
      if (r < 2) { if (calc('yacht', dice) || (open.large && calc('large', dice))) break; held = cpuHolds(dice, open); draw(); }
    }
    await sleep(window.__fast ? 0 : 700); if (g !== gen) return;
    let bestK = null, bv = -1e9; Object.keys(open).forEach(k => { const v = value(k, calc(k, dice), cd); if (v > bv) { bv = v; bestK = k; } });
    cd[bestK] = calc(bestK, dice); busy = false; ui.toast(lab('Computer') + ': ' + msg(CATS.find(c => c[0] === bestK)[1]) + ' +' + cd[bestK], 1600); endTurn();
  }
  function finish() {
    over = true; draw(); const me = total(cards[0]), cp = total(cards[1]);
    if (!vsCpu) { ui.record(me >= 200, { metric: me, label: 'Best score' }); ui.status('Final score ' + me); (me >= 200 ? ui.win : ui.lose)('Final score ' + me, `<p>Score: <b>${me}</b></p>`); return; }
    const html = `<p>${lab('You')} <b>${me}</b> · ${lab('Computer')} <b>${cp}</b></p>`;
    if (me > cp) { ui.record(true, { metric: me, label: 'Best score' }); ui.status('You win!'); ui.win('You win! 🎉', html); }
    else if (me === cp) { ui.record(false, { metric: me, label: 'Best score' }); ui.status('A draw'); ui.lose('A draw', html); }
    else { ui.record(false, { metric: me, label: 'Best score' }); ui.status('The computer wins'); ui.lose('The computer wins', html); }
  }
  window.__yd = { calc, get dice() { return dice; }, set dice(v) { dice = v; draw(); }, get cards() { return cards; }, get rolls() { return rolls; }, get turn() { return turn; }, get over() { return over; }, roll: humanRoll, choose, toggle, total };
  ui.onNew(newGame); newGame();
};
