/* Dominoes (Draw game) — double-six set, you vs the computer, first to the target score */
Game.start = function (ui) {
  const { el, msg, lab, sleep, shuffle } = SEL; ui.rules('');
  ui.css(`.dm{display:flex;flex-direction:column;align-items:center;gap:14px;user-select:none;-webkit-user-select:none;width:100%}
  .dm-chain{display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:center;min-height:70px;padding:10px;border-radius:14px;background:#1f6f43;box-shadow:inset 0 2px 8px rgba(0,0,0,.35);width:min(100%,720px)}
  .dm-hand{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
  .dm-t{display:flex;background:#fffdf5;border:1.5px solid #333;border-radius:7px;padding:0;box-shadow:0 1px 3px rgba(0,0,0,.35);cursor:default}
  .dm-t.v{flex-direction:column}
  .dm-t .h{width:var(--s);height:var(--s);position:relative}
  .dm-t:not(.v) .h+.h{border-left:1.5px solid #555}.dm-t.v .h+.h{border-top:1.5px solid #555}
  .dm-t .h i{position:absolute;width:20%;height:20%;border-radius:50%;background:#1a1a2e;transform:translate(-50%,-50%)}
  .dm-chain .dm-t{--s:min(6.2vw,28px)}
  .dm-hand .dm-t{--s:min(10vw,42px)}
  .dm-hand .dm-t.ok{cursor:pointer;outline:3px solid #f9a825;outline-offset:2px}
  .dm-hand .dm-t.sel{transform:translateY(-8px);outline-color:#e53935}
  .dm-hand .dm-t.no{opacity:.55}
  .dm-end{font:700 1rem system-ui;border-radius:999px;padding:8px 12px}
  .dm-info{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;font-weight:600}
  .dm-cpu{display:flex;gap:3px;flex-wrap:wrap;justify-content:center}
  .dm-back{width:18px;height:34px;border-radius:4px;background:linear-gradient(135deg,var(--accent),var(--accent2));border:1px solid #333}`);
  ui.option('goal', 'Points to win', [['50', '50'], ['100', '100']], '50');
  ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const PIPS = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const box = el('div', { class: 'dm', 'data-nopop': '' }), cpuEl = el('div', { class: 'dm-cpu' }), chainEl = el('div', { class: 'dm-chain', dir: 'ltr' }), info = el('div', { class: 'dm-info' }), handEl = el('div', { class: 'dm-hand' });
  box.append(cpuEl, chainEl, info, handEl); ui.root.append(box);
  let hands, yard, chain, turn, sel, over, busy, scores, passes, leader, gen = 0, roundOver;
  const ends = () => chain.length ? [chain[0][0], chain[chain.length - 1][1]] : null;
  const fits = t => { const e = ends(); if (!e) return ['L']; const out = []; if (t[0] === e[0] || t[1] === e[0]) out.push('L'); if (t[0] === e[1] || t[1] === e[1]) out.push('R'); return out; };
  const pips = h => h.reduce((a, t) => a + t[0] + t[1], 0);
  function tileEl(t, vert) {
    const d = el('div', { class: 'dm-t' + (vert ? ' v' : ''), 'aria-label': t[0] + '-' + t[1] });
    t.forEach(n => { const h = el('div', { class: 'h' }); PIPS[n].forEach(k => { const p = el('i'); p.style.left = (22 + (k % 3) * 28) + '%'; p.style.top = (22 + Math.floor(k / 3) * 28) + '%'; h.append(p); }); d.append(h); });
    return d;
  }
  function draw() {
    cpuEl.innerHTML = ''; hands[1].forEach(() => cpuEl.append(el('div', { class: 'dm-back' })));
    chainEl.innerHTML = '';
    const lr = sel != null && chain.length ? fits(hands[0][sel]) : [];
    if (lr.length === 2 && ends()[0] !== ends()[1]) chainEl.append(el('button', { class: 'btn primary dm-end', text: '◀ ' + msg('Here'), onclick: () => play(0, sel, 'L') }));
    chain.forEach(t => chainEl.append(tileEl(t, t[0] === t[1])));
    if (lr.length === 2 && ends()[0] !== ends()[1]) chainEl.append(el('button', { class: 'btn primary dm-end', text: msg('Here') + ' ▶', onclick: () => play(0, sel, 'R') }));
    if (!chain.length) chainEl.append(el('span', { style: 'color:#e8f5e9;font-weight:600', text: msg('Play the first tile') }));
    handEl.innerHTML = '';
    const can = turn === 0 && !busy && !over && !roundOver;
    hands[0].forEach((t, i) => {
      const ok = can && fits(t).length && (chain.length || !leader || leaderOk(t));
      const d = tileEl(t, false); d.classList.add(ok ? 'ok' : 'no'); if (sel === i) d.classList.add('sel');
      if (ok) d.onclick = () => pick(i); handEl.append(d);
    });
    const e = ends();
    info.innerHTML = ''; info.append(el('span', { text: msg('Boneyard') + ': ' + yard.length }), el('span', { text: e ? msg('Ends') + ': ' + e[0] + ' · ' + e[1] : '' }));
    ui.showScore([['You', scores[0]], ['Computer', scores[1]], ['Goal', +ui.opt('goal') || 50]]);
  }
  let leadTile = null; const leaderOk = t => !leadTile || (t[0] === leadTile[0] && t[1] === leadTile[1]);
  function newGame() { gen++; scores = [0, 0]; over = false; leader = null; ui.live = false; deal(); }
  function deal() {
    const all = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push([a, b]);
    yard = shuffle(all); hands = [yard.splice(0, 7), yard.splice(0, 7)]; chain = []; sel = null; passes = 0; roundOver = false; busy = false;
    hands.forEach(h => h.sort((x, y) => (x[0] + x[1]) - (y[0] + y[1])));
    // first round: the highest double (or highest tile) starts and must be played
    if (leader == null) {
      let best = null; for (const p of [0, 1]) for (const t of hands[p]) { const v = (t[0] === t[1] ? 100 : 0) + t[0] + t[1]; if (!best || v > best.v) best = { p, t, v }; }
      turn = best.p; leadTile = best.t; leader = best.p;
    } else { turn = leader; leadTile = null; }
    draw();
    if (turn === 0) ui.status(leadTile ? `You start: play the ${leadTile[0]}-${leadTile[1]}.` : 'You start: play any tile.'); else later(cpu, 600);
  }
  const later = (fn, ms) => { const g = gen; busy = true; draw(); setTimeout(() => { if (g === gen) { busy = false; fn(); } }, window.__fast ? 0 : ms); };
  function pick(i) {
    if (turn !== 0 || busy || over || roundOver) return; ui.markLive(); const f = fits(hands[0][i]);
    if (!chain.length || f.length === 1 || ends()[0] === ends()[1]) return play(0, i, f[0]);
    sel = sel === i ? null : i; draw(); ui.status('It fits both ends — tap ◀ or ▶ to choose.');
  }
  function play(p, i, side) {
    let t = hands[p].splice(i, 1)[0]; sel = null; leadTile = null; passes = 0;
    if (!chain.length) chain.push(t);
    else if (side === 'L') { const e = chain[0][0]; chain.unshift(t[1] === e ? t : [t[1], t[0]]); }
    else { const e = chain[chain.length - 1][1]; chain.push(t[0] === e ? t : [t[1], t[0]]); }
    if (!hands[p].length) return endRound(p, false);
    turn = 1 - p; draw();
    if (turn === 1) later(cpu, 700); else startHumanTurn();
  }
  function startHumanTurn() {
    let drew = 0; while (!hands[0].some(t => fits(t).length) && yard.length) { hands[0].push(yard.pop()); drew++; }
    if (drew) ui.toast(`You drew ${drew}`, 1400);
    if (!hands[0].some(t => fits(t).length)) { passes++; draw(); ui.status('No tile fits and the boneyard is empty — you pass.'); if (passes >= 2) return later(() => endRound(null, true), 900); turn = 1; return later(cpu, 1100); }
    draw(); ui.status('Your turn — tap a tile with a yellow border.');
  }
  function choose(lv) {
    const opts = []; hands[1].forEach((t, i) => fits(t).forEach(s => { if (chain.length || leaderOk(t)) opts.push({ i, s, t }); }));
    if (!opts.length) return null; if (lv === 'easy') return opts[Math.floor(Math.random() * opts.length)];
    const count = n => hands[1].filter(t => t[0] === n || t[1] === n).length;
    const val = o => { let v = o.t[0] + o.t[1] + (o.t[0] === o.t[1] ? 4 : 0); if (lv === 'hard' && chain.length) { const e = ends(), keep = o.s === 'L' ? e[1] : e[0], open = o.t[0] === (o.s === 'L' ? e[0] : e[1]) ? o.t[1] : o.t[0]; v += (count(open) - 1) * 3 + (count(keep) > 0 ? 1 : 0); } return v; };
    return opts.reduce((a, b) => val(b) > val(a) ? b : a);
  }
  function cpu() {
    if (over || roundOver) return; let drew = 0;
    while (!hands[1].some(t => fits(t).length) && yard.length) { hands[1].push(yard.pop()); drew++; }
    if (drew) ui.toast(`Computer drew ${drew}`, 1200);
    const o = choose(ui.opt('lv') || 'medium');
    if (!o) { passes++; ui.toast(lab('Computer') + ': ' + lab('Pass'), 1200); if (passes >= 2) return later(() => endRound(null, true), 900); turn = 0; draw(); return startHumanTurn(); }
    play(1, o.i, o.s);
  }
  function endRound(p, blocked) {
    roundOver = true; draw();
    if (blocked) { const a = pips(hands[0]), b = pips(hands[1]); p = a < b ? 0 : b < a ? 1 : null; }
    let pts = 0; if (p != null) { pts = pips(hands[1 - p]); scores[p] += pts; leader = p; }
    draw(); const goal = +ui.opt('goal') || 50, who = p == null ? msg('Nobody') : lab(p === 0 ? 'You' : 'Computer');
    const head = (blocked ? msg('Blocked!') + ' ' : '') + who + ' +' + pts;
    if (scores[0] >= goal || scores[1] >= goal) {
      over = true; const won = scores[0] > scores[1]; ui.record(won, { metric: scores[0], label: 'Best score' });
      const html = `<p>${head}</p><p>${lab('You')} <b>${scores[0]}</b> · ${lab('Computer')} <b>${scores[1]}</b></p>`;
      if (won) { ui.status('You win!'); ui.win('You win! 🎉', html); } else { ui.status('The computer wins'); ui.lose('The computer wins', html); }
      return;
    }
    ui.status(head + ' — ' + msg('next round…')); ui.toast(head, 1800); later(deal, 2200);
  }
  window.__dm = { get hands() { return hands; }, get chain() { return chain; }, get yard() { return yard; }, get turn() { return turn; }, get over() { return over; }, get busy() { return busy; }, get scores() { return scores; }, fits, pick, play: (i, s) => play(0, i, s), ends };
  ui.onNew(newGame); newGame();
};
