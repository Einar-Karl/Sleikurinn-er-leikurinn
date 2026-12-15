/* Backgammon — full rules (bar, hitting, bearing off, use-both-dice and larger-die rules) vs the computer */
Game.start = function (ui) {
  const { el, msg, lab, sleep } = SEL; ui.rules('');
  ui.css(`.bg{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .bg svg{width:min(100%,640px);height:auto;touch-action:manipulation;border-radius:12px;box-shadow:var(--shadow)}
  .bg .pt{cursor:pointer}
  .bg-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center}
  .bg-die{font-size:2.6rem;line-height:1;color:var(--ink)}
  .bg-die.u{opacity:.25}`);
  const lvSel = ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard'], ['online', SEL.tr('online')]], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  // online: each screen shows its own player as white moving to the bottom right; the other side's moves arrive in their own view and are mirrored
  const isOn = () => ui.opt('lv') === 'online';
  const OL = SEL.online(ui, 'backgammon', { optKey: 'lv', sel: lvSel, onStart: () => newGame(true), onNew: () => newGame(true), onMsg: d => remote(d),
    onGone: () => { busy = true; ui.status(SEL.tr('opponentLeft')); } });
  let seq = [];
  const FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  // state: b[1..24] (+ = your checkers, - = computer); you move 24 → 1 and bear off below 1. bar/off: [you, computer]
  const start = () => { const b = Array(26).fill(0); b[24] = 2; b[13] = 5; b[8] = 3; b[6] = 5; b[1] = -2; b[12] = -5; b[17] = -3; b[19] = -5; return { b, bar: [0, 0], off: [0, 0] }; };
  const clone = s => ({ b: s.b.slice(), bar: s.bar.slice(), off: s.off.slice() });
  const flip = s => { const b = Array(26).fill(0); for (let i = 1; i <= 24; i++) b[i] = -s.b[25 - i]; return { b, bar: [s.bar[1], s.bar[0]], off: [s.off[1], s.off[0]] }; };
  const key = s => s.b.join(',') + '|' + s.bar + '|' + s.off;
  // single moves for the side to move (always "you" orientation): [from, to] — from 25 = bar, to 0 = borne off
  function singles(s, d) {
    const out = [], b = s.b;
    if (s.bar[0]) { const t = 25 - d; if (b[t] >= -1) out.push([25, t]); return out; }
    let home = true; for (let i = 7; i <= 24; i++) if (b[i] > 0) { home = false; break; }
    for (let p = 24; p >= 1; p--) {
      if (b[p] <= 0) continue; const t = p - d;
      if (t >= 1) { if (b[t] >= -1) out.push([p, t]); }
      else if (home) { let higher = false; for (let q = p + 1; q <= 6; q++) if (b[q] > 0) higher = true; if (t === 0 || !higher) out.push([p, 0]); }
    }
    return out;
  }
  function apply(s, [f, t]) {
    const n = clone(s); if (f === 25) n.bar[0]--; else n.b[f]--;
    if (t === 0) n.off[0]++; else { if (n.b[t] === -1) { n.b[t] = 0; n.bar[1]++; } n.b[t]++; }
    return n;
  }
  const memo = new Map();
  function maxLen(s, dice) {
    if (!dice.length) return 0; const k = key(s) + '#' + dice.join(''); if (memo.has(k)) return memo.get(k);
    let best = 0; for (const d of new Set(dice)) { const rest = dice.slice(); rest.splice(rest.indexOf(d), 1); for (const m of singles(s, d)) { best = Math.max(best, 1 + maxLen(apply(s, m), rest)); if (best === dice.length) break; } if (best === dice.length) break; }
    if (memo.size > 200000) memo.clear(); memo.set(k, best); return best;
  }
  // legal next steps now: each keeps the longest possible use of the dice (and the larger die when only one can be used)
  function legal(s, dice) {
    const L = maxLen(s, dice); if (!L) return [];
    let out = [];
    for (const d of new Set(dice)) { const rest = dice.slice(); rest.splice(rest.indexOf(d), 1); for (const m of singles(s, d)) if (1 + maxLen(apply(s, m), rest) === L) out.push({ m, d }); }
    if (L === 1 && dice.length === 2 && dice[0] !== dice[1]) { const hi = Math.max(...dice); if (out.some(x => x.d === hi)) out = out.filter(x => x.d === hi); }
    return out;
  }
  // every distinct end position reachable with a full legal play
  function finals(s, dice) {
    const res = new Map(), seen = new Set();
    (function rec(st, left, seq) {
      const opts = legal(st, left);
      if (!opts.length) { const k = key(st); if (!res.has(k)) res.set(k, { s: st, seq }); return; }
      for (const { m, d } of opts) { const rest = left.slice(); rest.splice(rest.indexOf(d), 1); const n = apply(st, m), k = key(n) + '#' + rest.join(''); if (seen.has(k)) continue; seen.add(k); rec(n, rest, seq.concat([m])); }
    })(s, dice, []);
    return [...res.values()];
  }
  // position value for the side to move ("you" orientation)
  function evaluate(s, w) {
    const b = s.b; let pipMe = s.bar[0] * 25, pipOp = s.bar[1] * 25, minOp = 25, maxMe = 0;
    for (let i = 1; i <= 24; i++) { if (b[i] > 0) { pipMe += b[i] * i; maxMe = Math.max(maxMe, i); } else if (b[i] < 0) { pipOp += -b[i] * (25 - i); minOp = Math.min(minOp, i); } }
    if (s.bar[1]) minOp = 0;
    let v = (pipOp - pipMe) + s.off[0] * 4 - s.off[1] * 4;
    if (!s.bar[0] && maxMe < minOp) return v * 2 + (s.off[0] - s.off[1]) * 6; // pure race
    let run = 0;
    for (let i = 1; i <= 24; i++) {
      if (b[i] >= 2) { v += w.point + (i <= 6 ? w.home : 0) + (i === 5 || i === 7 ? 2 : 0); run++; if (run >= 3) v += w.prime * (run - 2); } else run = 0;
      if (b[i] === 1) { let shots = 0; for (let j = 0; j < i; j++) { const n = j === 0 ? s.bar[1] : (b[j] < 0 ? -b[j] : 0); if (!n) continue; const dist = i - j; shots += dist <= 6 ? 3 : dist <= 12 ? 1 : 0; } v -= w.blot * Math.min(shots, 8) * (0.4 + i / 24); }
    }
    v += s.bar[1] * w.hit;
    return v;
  }
  const W = { easy: { point: 2, home: 1, prime: 1, blot: 0.6, hit: 6 }, medium: { point: 3, home: 2, prime: 2, blot: 1.4, hit: 9 }, hard: { point: 4, home: 3, prime: 3, blot: 2.2, hit: 11 } };

  let S, turn, dice, left, sel, over, busy, hist, gen = 0;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 330 250'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Backgammon board');
  const diceEl = el('div', { class: 'bg-bar' }), rollBtn = el('button', { class: 'btn primary', onclick: () => humanRoll() });
  ui.root.append(el('div', { class: 'bg', 'data-nopop': '' }, svg, el('div', { class: 'bg-bar' }, diceEl, rollBtn)));
  const PW = 130 / 6;
  const px = i => i <= 6 ? 160 + (6 - i) * PW : i <= 12 ? 10 + (12 - i) * PW : i <= 18 ? 10 + (i - 13) * PW : 160 + (i - 19) * PW;
  const s_ = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
  function draw() {
    svg.innerHTML = '';
    svg.append(s_('rect', { x: 0, y: 0, width: 330, height: 250, rx: 10, fill: '#6d4c2f' }), s_('rect', { x: 8, y: 8, width: 134, height: 234, fill: '#e9d8b4' }), s_('rect', { x: 158, y: 8, width: 134, height: 234, fill: '#e9d8b4' }), s_('rect', { x: 298, y: 8, width: 26, height: 234, rx: 4, fill: '#4e3420' }));
    const tg = sel != null ? new Set(legal(S, left).filter(x => x.m[0] === sel).map(x => x.m[1])) : new Set();
    const from = turn === 0 && !busy && !over ? new Set(legal(S, left).map(x => x.m[0])) : new Set();
    for (let i = 1; i <= 24; i++) {
      const x = px(i), top = i >= 13, y0 = top ? 10 : 240, y1 = top ? 118 : 132;
      const tri = s_('polygon', { points: `${x},${y0} ${x + PW},${y0} ${x + PW / 2},${y1}`, fill: (i % 2) ? '#b23a3a' : '#2f4f6f', class: 'pt' });
      if (tg.has(i)) { tri.setAttribute('fill', '#43a047'); }
      svg.append(tri);
      svg.append(Object.assign(s_('text', { x: x + PW / 2, y: top ? 7 : 249, 'text-anchor': 'middle', 'font-size': 6, fill: '#f5e6c8' }), { textContent: i }));
      const n = Math.abs(S.b[i]), mine = S.b[i] > 0;
      for (let k = 0; k < Math.min(n, 5); k++) {
        const cy = top ? 20 + k * 20 : 230 - k * 20;
        svg.append(s_('circle', { cx: x + PW / 2, cy, r: 9.6, fill: mine ? '#fafafa' : '#212121', stroke: (sel === i && k === Math.min(n, 5) - 1) ? '#f9a825' : mine ? '#9e9e9e' : '#000', 'stroke-width': sel === i && k === Math.min(n, 5) - 1 ? 3 : 1 }));
      }
      if (n > 5) svg.append(Object.assign(s_('text', { x: x + PW / 2, y: (top ? 20 + 4 * 20 : 230 - 4 * 20) + 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: mine ? '#000' : '#fff' }), { textContent: n }));
      if (from.has(i) && sel == null) svg.append(s_('circle', { cx: x + PW / 2, cy: top ? 20 + (Math.min(n, 5) - 1) * 20 : 230 - (Math.min(n, 5) - 1) * 20, r: 11.5, fill: 'none', stroke: '#f9a825', 'stroke-width': 2, 'stroke-dasharray': '3 2' }));
      const hit = s_('rect', { x, y: top ? 8 : 125, width: PW, height: 117, fill: 'transparent', class: 'pt' }); hit.addEventListener('click', () => tap(i)); svg.append(hit);
    }
    // bar
    for (let k = 0; k < S.bar[0]; k++) svg.append(s_('circle', { cx: 150, cy: 150 + k * 16, r: 8, fill: '#fafafa', stroke: sel === 25 ? '#f9a825' : '#9e9e9e', 'stroke-width': sel === 25 ? 3 : 1 }));
    for (let k = 0; k < S.bar[1]; k++) svg.append(s_('circle', { cx: 150, cy: 100 - k * 16, r: 8, fill: '#212121' }));
    const barHit = s_('rect', { x: 142, y: 125, width: 16, height: 117, fill: 'transparent', class: 'pt' }); barHit.addEventListener('click', () => tap(25)); svg.append(barHit);
    // borne off
    for (let k = 0; k < S.off[0]; k++) svg.append(s_('rect', { x: 301, y: 236 - k * 7, width: 20, height: 5, rx: 1.5, fill: '#fafafa' }));
    for (let k = 0; k < S.off[1]; k++) svg.append(s_('rect', { x: 301, y: 10 + k * 7, width: 20, height: 5, rx: 1.5, fill: '#212121', stroke: '#777', 'stroke-width': .5 }));
    if (tg.has(0)) svg.append(s_('rect', { x: 298, y: 125, width: 26, height: 117, rx: 4, fill: 'rgba(67,160,71,.55)' }));
    const offHit = s_('rect', { x: 296, y: 125, width: 30, height: 117, fill: 'transparent', class: 'pt' }); offHit.addEventListener('click', () => tap(0)); svg.append(offHit);
    diceEl.innerHTML = ''; if (dice) { const used = dice.length === 2 ? dice.slice() : [dice[0], dice[0], dice[0], dice[0]]; let l = left.slice(); used.forEach(d => { const i = l.indexOf(d), u = i < 0; if (!u) l.splice(i, 1); diceEl.append(el('span', { class: 'bg-die' + (u ? ' u' : ''), text: FACE[d], 'aria-label': String(d) })); }); }
    rollBtn.textContent = '🎲 ' + msg('Roll'); rollBtn.hidden = !(turn === 0 && !dice && !over);
    ui.showScore([['You', S.off[0] + '/15'], [isOn() ? 'Opponent' : 'Computer', S.off[1] + '/15']]);
  }
  function newGame(fromNet) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) OL.newGame(); } else OL.close();
    gen++; S = start(); over = false; busy = false; sel = null; hist = []; seq = []; ui.live = false; turn = 0; dice = null; left = []; ui.setUndo(undo); ui.undoEnabled(false);
    if (isOn()) { busy = !OL.active; turn = OL.active && OL.role === 2 ? 1 : 0; draw(); ui.status(!OL.active ? '' : turn === 0 ? 'Roll the dice to start. You play white and move toward the bottom right.' : SEL.tr('oppTurn')); return; }
    draw(); ui.status('Roll the dice to start. You play white and move toward the bottom right.');
  }
  // the other player's roll (shown at once) and their whole turn (sent when they finish it)
  async function remote(d) {
    if (!d || over || !OL.active || turn !== 1) return;
    if (d.k === 'roll' && d.a >= 1 && d.a <= 6 && d.b >= 1 && d.b <= 6) { dice = [d.a, d.b]; left = d.a === d.b ? [d.a, d.a, d.a, d.a] : [d.a, d.b]; draw(); ui.status(msg('Your opponent rolled {}.').replace('{}', d.a + '–' + d.b)); return; }
    if (d.k !== 'turn' || !Array.isArray(d.seq)) return;
    const g = gen; busy = true; let cur = flip(S);
    for (const m of d.seq) { if (!Array.isArray(m) || !(m[0] >= 0 && m[0] <= 25 && m[1] >= 0 && m[1] <= 25)) continue; cur = apply(cur, m); S = flip(cur); if (left.length) left.splice(0, 1); draw(); await sleep(window.__fast ? 0 : 380); if (g !== gen) return; }
    if (!d.seq.length) ui.toast(msg('Your opponent has no legal move.'), 1400);
    busy = false; if (S.off[1] === 15) return finish(false);
    turn = 0; dice = null; left = []; draw(); ui.status('Your turn — roll the dice.'); OL.myTurn();
  }
  const roll = () => { const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6); dice = [a, b]; left = a === b ? [a, a, a, a] : [a, b]; };
  function humanRoll() {
    if (turn !== 0 || dice || over || busy) return; ui.markLive(); roll(); hist = []; seq = []; if (isOn()) OL.send({ k: 'roll', a: dice[0], b: dice[1] });
    if (!legal(S, left).length) { draw(); ui.status('No legal move — your turn passes.'); setTimeout(() => endHuman(), window.__fast ? 0 : 1400); return; }
    draw(); ui.status('Tap a checker, then where it should go.');
  }
  function tap(i) {
    if (turn !== 0 || !dice || over || busy) return;
    const opts = legal(S, left);
    if (sel != null) {
      const m = opts.filter(x => x.m[0] === sel && x.m[1] === i);
      if (m.length) { const pick = m.reduce((a, b) => (a.d <= b.d ? a : b)); return doMove(pick); }
      if (i === 0) { // tap tray when a bigger die bears off
        const off = opts.filter(x => x.m[0] === sel && x.m[1] === 0); if (off.length) return doMove(off[0]);
      }
    }
    if (opts.some(x => x.m[0] === i)) { sel = i; draw(); return; }
    if (S.bar[0] && i !== 25) { sel = 25; draw(); return tap(i); }
    sel = null; draw();
  }
  function doMove({ m, d }) {
    hist.push({ S: clone(S), left: left.slice(), n: seq.length }); ui.undoEnabled(true);
    S = apply(S, m); left.splice(left.indexOf(d), 1); sel = null; ui.markLive(); seq.push(m.slice());
    if (S.off[0] === 15) { if (isOn()) OL.send({ k: 'turn', seq }); return finish(true); }
    if (!left.length || !legal(S, left).length) { draw(); setTimeout(endHuman, window.__fast ? 0 : 450); return; }
    draw(); ui.status('Keep going — ' + left.length + ' more.');
  }
  function undo() { if (turn !== 0 || !hist.length) return; const h = hist.pop(); S = h.S; left = h.left; seq.length = h.n || 0; sel = null; ui.undoEnabled(hist.length > 0); draw(); }
  function endHuman() { if (over || turn !== 0) return; turn = 1; dice = null; hist = []; ui.undoEnabled(false); if (isOn()) { OL.send({ k: 'turn', seq }); seq = []; left = []; draw(); ui.status(SEL.tr('oppTurn')); return; } cpu(); }
  async function cpu() {
    const g = gen; busy = true; draw(); ui.status('The computer is rolling…'); await sleep(window.__fast ? 0 : 700); if (g !== gen) return;
    roll(); draw(); await sleep(window.__fast ? 0 : 600); if (g !== gen) return;
    const lv = ui.opt('lv') || 'medium', f = flip(S), opts = finals(f, left.slice());
    if (opts.length) {
      let best = opts[0], bv = -1e9; for (const o of opts) { const v = evaluate(o.s, W[lv]) + (lv === 'easy' ? Math.random() * 30 : lv === 'medium' ? Math.random() * 6 : 0); if (v > bv) { bv = v; best = o; } }
      let cur = f; for (const m of best.seq) { cur = apply(cur, m); S = flip(cur); left.splice(0, 1); draw(); await sleep(window.__fast ? 0 : 420); if (g !== gen) return; }
      S = flip(best.s);
    } else ui.toast(lab('Computer') + ': ' + msg('No legal move'), 1400);
    busy = false; if (S.off[1] === 15) return finish(false);
    turn = 0; dice = null; left = []; draw(); ui.status('Your turn — roll the dice.');
  }
  function finish(won) {
    over = true; busy = false; dice = null; draw(); const gammon = won ? S.off[1] === 0 : S.off[0] === 0;
    ui.record(won); const html = gammon ? `<p>${msg('Gammon! Your opponent bore off no checkers.')}</p>` : '';
    if (won) { ui.status('You win!'); ui.win(gammon ? 'Gammon — you win! 🎉' : 'You win! 🎉', html); } else { ui.status(isOn() ? 'Your opponent wins.' : 'The computer wins'); ui.lose(isOn() ? 'Your opponent wins.' : 'The computer wins', html); }
  }
  window.__bg = { get dice() { return dice; }, get busy() { return busy; }, get S() { return S; }, set S(v) { S = v; draw(); }, get left() { return left; }, set left(v) { left = v; dice = v.length ? [v[0], v[1] || v[0]] : null; draw(); }, get turn() { return turn; }, get over() { return over; }, legal: () => legal(S, left), singles, maxLen, finals, flip, apply, start, tap, roll: humanRoll, evaluate: s => evaluate(s, W.hard), finish };
  ui.onNew(newGame); newGame();
};
