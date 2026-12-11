/* Mancala (Kalah, 6 pits × 4 seeds) — vs computer, two players, or online */
Game.start = function (ui) {
  const { el, sleep, store } = SEL;
  ui.rules('');
  ui.css(`.mc{width:min(100%,640px);margin:8px auto;background:#7b4a22;border:4px solid #3b2410;border-radius:30px;padding:8px;display:grid;grid-template-columns:clamp(44px,12vw,70px) minmax(0,1fr) clamp(44px,12vw,70px);gap:6px;max-width:100%;box-sizing:border-box;box-shadow:var(--shadow)}
  .mc .store{background:#5a3417;border-radius:35px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#ffe9b8;font-weight:800;font-size:1.6rem;min-height:150px;border:3px inset #3b2410}.mc .store small{font-size:.7rem;font-weight:600;opacity:.85}
  .mc .rows{display:grid;grid-template-rows:1fr 1fr;gap:8px}.mc .row{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;min-width:0}
  .mc .pit{aspect-ratio:1;border-radius:50%;background:#5a3417;border:3px inset #3b2410;color:#ffe9b8;font-weight:800;font-size:clamp(1rem,4.5vw,1.6rem);cursor:default;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0;position:relative}
  .mc .pit.ok{cursor:pointer;box-shadow:0 0 0 4px #ffd54a}.mc .pit.last{outline:3px solid #fff}.mc .pit i{font-style:normal;font-size:.55rem;letter-spacing:-1px;line-height:1;word-break:break-all;max-width:90%;color:#f4c15a}`);
  const modeSel = ui.option('mode', 'Opponent', [['3', 'Computer — easy'], ['6', 'Computer — medium'], ['9', 'Computer — hard'], ['2p', 'Two players'], ['online', SEL.tr('online')]], '6', { ladder: ['3', '6', '9'] });
  const wrap = el('div', { class: 'mc' }), ls = el('div', { class: 'store' }), rs = el('div', { class: 'store' }), rows = el('div', { class: 'rows' }), top = el('div', { class: 'row' }), bot = el('div', { class: 'row' });
  rows.append(top, bot); wrap.append(ls, rows, rs); ui.root.append(wrap);
  const pits = []; for (let k = 0; k < 6; k++) { top.append(el('button', { class: 'pit', onclick: () => tapPit('top', k) })); bot.append(el('button', { class: 'pit', onclick: () => tapPit('bot', k) })); }
  let s, turn, over, busy, my = 0, lastPit = -1, view = 1;
  const isOn = () => ui.opt('mode') === 'online', ai = () => !['2p', 'online'].includes(ui.opt('mode'));
  const OL = SEL.online(ui, 'mancala', { optKey: 'mode', sel: modeSel, onStart: () => newGame(true), onNew: () => newGame(true),
    onMsg: d => { if (d && d.k === 'move') remote(d.i); }, onGone: () => { busy = true; ui.status(SEL.tr('opponentLeft')); } });
  const remote = i => { if (over || !OL.active) return; if (busy) { setTimeout(() => remote(i), 60); return; } if (turn === OL.role) return; if (legal(s, turn).includes(i)) play(i); };
  const store1 = 6, store2 = 13;
  const legal = (st, p) => { const o = p === 1 ? 0 : 7, out = []; for (let k = 0; k < 6; k++) if (st[o + k] > 0) out.push(o + k); return out; };
  // sow from pit i; returns { s, extra, cap }
  function sow(st, p, i) {
    const n = st.slice(); let seeds = n[i]; n[i] = 0; let j = i; const skip = p === 1 ? store2 : store1, mine = p === 1 ? store1 : store2;
    while (seeds > 0) { j = (j + 1) % 14; if (j === skip) continue; n[j]++; seeds--; }
    let extra = j === mine, cap = 0;
    const own = p === 1 ? j >= 0 && j <= 5 : j >= 7 && j <= 12;
    if (!extra && own && n[j] === 1 && n[12 - j] > 0) { cap = n[12 - j] + 1; n[mine] += cap; n[j] = 0; n[12 - j] = 0; }
    return { s: n, extra, cap, last: j };
  }
  const sideEmpty = (st, p) => legal(st, p).length === 0;
  function finish(st) { const n = st.slice(); for (let k = 0; k < 6; k++) { n[store1] += n[k]; n[k] = 0; n[store2] += n[7 + k]; n[7 + k] = 0; } return n; }
  function search(st, p, me, d, a, bt) {
    if (sideEmpty(st, 1) || sideEmpty(st, 2)) { const f = finish(st); return (f[me === 1 ? store1 : store2] - f[me === 1 ? store2 : store1]) * 100; }
    if (d === 0) return st[me === 1 ? store1 : store2] - st[me === 1 ? store2 : store1];
    const mv = legal(st, p); const maxing = p === me;
    let v = maxing ? -Infinity : Infinity;
    for (const i of mv) { const r = sow(st, p, i); const nx = r.extra ? p : 3 - p; const sc = search(r.s, nx, me, d - 1, a, bt); if (maxing) { v = Math.max(v, sc); a = Math.max(a, v); } else { v = Math.min(v, sc); bt = Math.min(bt, v); } if (a >= bt) break; }
    return v;
  }
  function aiPick() {
    const d = +ui.opt('mode') || 6; let best = -Infinity, pick = []; for (const i of legal(s, 2)) { const r = sow(s, 2, i); const v = search(r.s, r.extra ? 2 : 1, 2, d - 1, -Infinity, Infinity) + (d <= 3 ? Math.random() * 3 : 0); if (v > best + .001) { best = v; pick = [i]; } else if (Math.abs(v - best) <= .001) pick.push(i); }
    return pick[Math.floor(Math.random() * pick.length)];
  }
  function newGame(fromNet) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    my++; s = [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]; turn = 1; over = false; busy = false; lastPit = -1; ui.live = false; view = isOn() && OL.role === 2 ? 2 : 1;
    if (isOn() && !OL.active) busy = true; render(); status();
  }
  const canTap = () => !over && !busy && (isOn() ? OL.active && turn === OL.role : (!ai() || turn === 1));
  const seeds = n => '●'.repeat(Math.min(n, 12));
  function render() {
    if (!isOn()) view = !ai() && turn === 2 ? 2 : 1;
    const bottomIdx = view === 1 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12], topIdx = view === 1 ? [12, 11, 10, 9, 8, 7] : [5, 4, 3, 2, 1, 0];
    const myStore = view === 1 ? store1 : store2, theirStore = view === 1 ? store2 : store1; const ok = canTap() ? legal(s, turn) : [];
    [[top, topIdx], [bot, bottomIdx]].forEach(([row, idx]) => [...row.children].forEach((b, k) => { const i = idx[k]; b.innerHTML = ''; b.append(el('span', { text: String(s[i]) }), el('i', { text: seeds(s[i]) })); b.classList.toggle('ok', ok.includes(i) && bottomIdx.includes(i)); b.classList.toggle('last', i === lastPit); b.dataset.i = i; b.setAttribute('aria-label', 'Pit with ' + s[i] + ' seeds'); }));
    ls.innerHTML = ''; ls.append(el('small', { text: view === 1 ? (ai() || isOn() ? 'Opponent' : 'White') : 'Opponent' }), el('span', { text: String(s[theirStore]) }));
    rs.innerHTML = ''; rs.append(el('small', { text: isOn() ? 'You' : ai() ? 'You' : 'Red' }), el('span', { text: String(s[myStore]) }));
    ui.showScore([[isOn() || ai() ? 'You' : 'Red', s[store1]], [isOn() || ai() ? 'Opponent' : 'White', s[store2]]]);
  }
  function status() {
    if (over) return; ui.status(isOn() ? (OL.active ? (turn === OL.role ? 'Your turn — choose a pit on your side' : SEL.tr('oppTurn')) : '') : ai() ? (turn === 1 ? 'Your turn — choose a pit on your side' : 'Computer is thinking…') : (turn === 1 ? 'Red to move (bottom row)' : 'White to move (top row)'));
  }
  async function play(i) {
    const p = turn, m = my; ui.markLive(); busy = true; const r = sow(s, p, i); s = r.s; lastPit = r.last; render(); await sleep(380); if (m !== my) return; busy = false;
    if (sideEmpty(s, 1) || sideEmpty(s, 2)) return end();
    turn = r.extra ? p : 3 - p; if (r.extra) ui.toast(p === 1 && (ai() || isOn()) ? 'Last seed in your store — go again!' : 'Extra turn!'); render(); status();
    if (ai() && turn === 2) { busy = true; sleep(450).then(() => { if (m !== my) return; const k = aiPick(); busy = false; play(k); }); }
  }
  function end() {
    over = true; busy = false; s = finish(s); render(); const a = s[store1], w = s[store2];
    const mineN = isOn() ? (OL.role === 1 ? a : w) : a, theirN = isOn() ? (OL.role === 1 ? w : a) : w; const win = isOn() || ai() ? mineN > theirN : a > w;
    const t = a === w ? `A tie, ${a}–${w}` : isOn() || ai() ? (win ? `You win ${mineN}–${theirN}! 🎉` : `Your opponent wins ${theirN}–${mineN}`) : a > w ? `Red wins ${a}–${w}` : `White wins ${w}–${a}`;
    ui.status(t); if (ai() || isOn()) ui.record(win, { metric: mineN, label: 'Most seeds' }); else ui.live = false;
    setTimeout(() => { if (win || (!ai() && !isOn() && a !== w)) ui.win(t); else ui.lose(a === w ? 'A tie' : 'Game over', '<p>' + t + '</p>'); }, 400);
  }
  function tapPit(row, k) {
    if (!canTap()) return; if (row === 'top') { return; }
    const i = (view === 1 ? 0 : 7) + k; if (!legal(s, turn).includes(i)) { ui.toast('Pick a pit on your side that has seeds'); return; }
    if (isOn()) OL.send({ k: 'move', i }); play(i);
  }
  // two-player hot seat: the player to move uses the bottom row, so rotate the view each turn
  window.__mc = { sow, legal, get s() { return s; }, set s(v) { s = v; }, finish, get turn() { return turn; } };
  ui.onNew(newGame); newGame();
};
