/* Ludo (Parchís / Pachisi family) — 2 or 4 players, you are red; roll a 6 to come out, capture, race home */
Game.start = function (ui) {
  const { el, msg, lab, sleep } = SEL; ui.rules('');
  ui.css(`.ld{display:flex;flex-direction:column;align-items:center;gap:12px;user-select:none;-webkit-user-select:none}
  .ld-b{display:grid;grid-template-columns:repeat(15,var(--c));grid-template-rows:repeat(15,var(--c));--c:min(6.1vw,34px);border:3px solid #333;border-radius:8px;overflow:hidden;box-shadow:var(--shadow);background:#fff}
  .ld-b>div{position:relative;display:grid;place-items:center;font-size:calc(var(--c)*.55);color:#999}
  .ld-b .t{background:#fff;outline:1px solid #ccc}
  .ld-b .r{background:#e53935}.ld-b .g{background:#43a047}.ld-b .y{background:#fdd835}.ld-b .bl{background:#1e88e5}
  .ld-b .hr{background:#ef9a9a}.ld-b .hg{background:#a5d6a7}.ld-b .hy{background:#fff59d}.ld-b .hb{background:#90caf9}
  .ld-b .ctr{background:conic-gradient(from 45deg,#43a047 0 25%,#fdd835 0 50%,#1e88e5 0 75%,#e53935 0)}
  .ld-b .yard{background:#fff;border-radius:50%;margin:8%}
  .ld-p{position:absolute;width:78%;height:78%;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.6);display:grid;place-items:center;font:800 calc(var(--c)*.42)/1 system-ui;color:#fff;cursor:default;padding:0}
  .ld-p.m{cursor:pointer;animation:ldP 1s infinite}@keyframes ldP{50%{box-shadow:0 0 0 4px #212121}}
  .ld-p.s{width:56%;height:56%}
  .ld-ctl{display:flex;gap:12px;align-items:center}
  .ld-die{font-size:3rem;line-height:1;min-width:1.2em;text-align:center}`);
  ui.option('n', 'Players', [['2', '2 players'], ['4', '4 players']], '4');
  ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const COLS = ['#e53935', '#43a047', '#f9a825', '#1e88e5'], NAMES = ['red', 'green', 'yellow', 'blue'], START = [0, 13, 26, 39], SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  // the 52 track squares on a 15×15 board, clockwise from red's start
  const TRACK = []; { const seg = (r, c, dr, dc, n) => { for (let i = 0; i < n; i++) TRACK.push([r + dr * i, c + dc * i]); };
    seg(6, 1, 0, 1, 5); seg(5, 6, -1, 0, 6); seg(0, 7, 0, 0, 1); seg(0, 8, 1, 0, 6); seg(6, 9, 0, 1, 6); seg(7, 14, 0, 0, 1); seg(8, 14, 0, -1, 6); seg(9, 8, 1, 0, 6); seg(14, 7, 0, 0, 1); seg(14, 6, -1, 0, 6); seg(8, 5, 0, -1, 6); seg(7, 0, 0, 0, 1); seg(6, 0, 0, 0, 1); }
  const HOME = [[[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]], [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]], [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]], [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]];
  const DONE = [[7, 6], [6, 7], [7, 8], [8, 7]];
  const YARD = [[[2, 2], [2, 3], [3, 2], [3, 3]], [[2, 11], [2, 12], [3, 11], [3, 12]], [[11, 11], [11, 12], [12, 11], [12, 12]], [[11, 2], [11, 3], [12, 2], [12, 3]]];
  const abs = (c, rel) => (START[c] + rel) % 52;
  const cellOf = (c, k, rel) => rel < 0 ? YARD[c][k] : rel <= 50 ? TRACK[abs(c, rel)] : rel <= 55 ? HOME[c][rel - 51] : DONE[c];
  let P, players, turn, die, sixes, over, busy, gen = 0, rank;
  const board = el('div', { class: 'ld-b', dir: 'ltr', 'data-nopop': '' }), dieEl = el('span', { class: 'ld-die', text: '🎲' }), rollBtn = el('button', { class: 'btn primary', onclick: () => humanRoll() });
  ui.root.append(el('div', { class: 'ld' }, board, el('div', { class: 'ld-ctl' }, dieEl, rollBtn)));
  const cells = []; for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) { const d = el('div'); cells.push(d); board.append(d); }
  (function paint() {
    const cls = (r, c) => {
      if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return 'ctr';
      if (r < 6 && c < 6) return (r >= 1 && r <= 4 && c >= 1 && c <= 4) ? 'hr' : 'r';
      if (r < 6 && c > 8) return (r >= 1 && r <= 4 && c >= 10 && c <= 13) ? 'hg' : 'g';
      if (r > 8 && c > 8) return (r >= 10 && r <= 13 && c >= 10 && c <= 13) ? 'hy' : 'y';
      if (r > 8 && c < 6) return (r >= 10 && r <= 13 && c >= 1 && c <= 4) ? 'hb' : 'bl';
      return 't';
    };
    for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) cells[r * 15 + c].className = cls(r, c);
    HOME.forEach((h, k) => h.forEach(([r, c]) => { cells[r * 15 + c].className = ['r', 'g', 'y', 'bl'][k]; }));
    START.forEach((s, k) => { const [r, c] = TRACK[s]; cells[r * 15 + c].className = ['r', 'g', 'y', 'bl'][k]; });
    SAFE.forEach(s => { if (!START.includes(s)) { const [r, c] = TRACK[s]; cells[r * 15 + c].textContent = '★'; } });
    YARD.forEach(y => y.forEach(([r, c]) => { cells[r * 15 + c].classList.add('yard'); }));
  })();
  function canMove(c, k, d) { const r = P[c][k]; if (r === 56) return false; if (r < 0) return d === 6; return r + d <= 56; }
  const movable = (c, d) => [0, 1, 2, 3].filter(k => canMove(c, k, d));
  function target(c, k, d) { return P[c][k] < 0 ? 0 : P[c][k] + d; }
  // opponents' pieces sitting on the absolute track square
  const victims = (c, rel) => { if (rel > 50) return []; const a = abs(c, rel); if (SAFE.has(a)) return []; const out = []; players.forEach(o => { if (o !== c) P[o].forEach((r, k) => { if (r >= 0 && r <= 50 && abs(o, r) === a) out.push([o, k]); }); }); return out; };
  function draw(hl) {
    cells.forEach(d => d.querySelectorAll('.ld-p').forEach(x => x.remove()));
    const at = new Map();
    players.forEach(c => P[c].forEach((rel, k) => { const [r, cc] = cellOf(c, k, rel); const key = r * 15 + cc; (at.get(key) || at.set(key, []).get(key)).push([c, k]); }));
    at.forEach((list, key) => {
      list.forEach(([c, k], i) => {
        const m = hl && hl.c === c && hl.ks.includes(k);
        const b = el('button', { class: 'ld-p' + (m ? ' m' : '') + (list.length > 1 ? ' s' : ''), 'aria-label': NAMES[c] + ' ' + (k + 1), text: list.length > 1 && i === list.length - 1 ? String(list.length) : '' });
        b.style.background = COLS[c]; if (list.length > 1) { b.style.transform = `translate(${(i % 2 ? 22 : -22)}%,${(i > 1 ? 22 : -22)}%)`; }
        if (m) b.onclick = () => humanMove(k);
        cells[key].append(b);
      });
    });
    rollBtn.textContent = '🎲 ' + msg('Roll'); rollBtn.disabled = !(turn === 0 && die == null && !over && !busy);
    ui.showScore(players.map(c => [lab(c === 0 ? 'You' : NAMES[c][0].toUpperCase() + NAMES[c].slice(1)), P[c].filter(r => r === 56).length + '/4']));
  }
  function newGame() {
    gen++; players = ui.opt('n') === '2' ? [0, 2] : [0, 1, 2, 3]; P = [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]];
    turn = 0; die = null; sixes = 0; over = false; busy = false; rank = []; ui.live = false; dieEl.textContent = '🎲'; draw(); ui.status('You are red. Roll a 6 to bring a piece out.');
  }
  const rollDie = () => { die = 1 + Math.floor(Math.random() * 6); dieEl.textContent = FACE[die]; dieEl.animate && dieEl.animate([{ transform: 'rotate(-30deg) scale(.7)' }, { transform: 'none' }], { duration: 300 }); };
  function humanRoll() {
    if (turn !== 0 || die != null || over || busy) return; ui.markLive(); rollDie();
    if (die === 6) sixes++; else sixes = 0;
    if (sixes === 3) { ui.toast(msg('Three sixes — turn lost'), 1500); sixes = 0; return later(nextTurn, 900); }
    const ks = movable(0, die);
    if (!ks.length) { draw(); ui.status('No move with ' + die + '.'); return later(nextTurn, 1000); }
    if (ks.length === 1 || ks.every(k => P[0][k] === P[0][ks[0]])) return humanMove(ks[0]);
    draw({ c: 0, ks }); ui.status('Tap a flashing piece to move it ' + die + '.');
  }
  const later = (fn, ms) => { const g = gen; busy = true; draw(); setTimeout(() => { if (g === gen) { busy = false; fn(); } }, window.__fast ? 0 : ms); };
  function humanMove(k) { if (turn !== 0 || die == null || !canMove(0, k, die)) return; move(0, k); }
  // returns true when the player rolls again
  function move(c, k) {
    const t = target(c, k, die), caught = victims(c, t); P[c][k] = t;
    caught.forEach(([o, j]) => { P[o][j] = -1; });
    if (caught.length) ui.toast(c === 0 ? msg('Captured! Roll again.') : lab(NAMES[c][0].toUpperCase() + NAMES[c].slice(1)) + ' ✖ ' + [...new Set(caught.map(([o]) => o))].map(o => lab(o === 0 ? 'You' : NAMES[o][0].toUpperCase() + NAMES[o].slice(1))).join(', '), 1400);
    if (P[c].every(r => r === 56)) return finish(c);
    const again = die === 6 || caught.length > 0 || t === 56;
    die = null; draw();
    if (again) { if (c === 0) { ui.status('Roll again!'); return; } return later(() => cpuTurn(c), 500); }
    later(nextTurn, c === 0 ? 300 : 500);
  }
  function nextTurn() {
    die = null; sixes = 0; const i = players.indexOf(turn); turn = players[(i + 1) % players.length]; dieEl.textContent = '🎲';
    if (turn === 0) { draw(); ui.status('Your turn — roll the die.'); } else cpuTurn(turn);
  }
  function score(c, k, lv) {
    const r = P[c][k], t = target(c, k, die); if (lv === 'easy') return Math.random();
    let v = 0; const caught = victims(c, t).length;
    v += caught * 60; if (t === 56) v += 45; if (r < 0) v += 35; if (t > 50 && r <= 50) v += 25;
    if (t <= 50 && SAFE.has(abs(c, t))) v += 14;
    const danger = rel => { if (rel > 50 || rel < 0 || SAFE.has(abs(c, rel))) return 0; const a = abs(c, rel); let n = 0; players.forEach(o => { if (o !== c) P[o].forEach(x => { if (x >= 0 && x <= 50) { const dist = (a - abs(o, x) + 52) % 52; if (dist >= 1 && dist <= 6) n++; } }); }); return n; };
    v -= danger(t) * (lv === 'hard' ? 16 : 9); v += danger(r) * (lv === 'hard' ? 12 : 5); v += t / 8;
    return v + Math.random() * (lv === 'hard' ? .5 : 4);
  }
  async function cpuTurn(c) {
    const g = gen; busy = true; draw(); await sleep(window.__fast ? 0 : 550); if (g !== gen) return;
    rollDie(); if (die === 6) sixes++; else sixes = 0; await sleep(window.__fast ? 0 : 500); if (g !== gen) return; busy = false;
    if (sixes === 3) { sixes = 0; return nextTurn(); }
    const ks = movable(c, die); if (!ks.length) return later(nextTurn, 300);
    const lv = ui.opt('lv') || 'medium'; let best = ks[0], bv = -1e9; ks.forEach(k => { const v = score(c, k, lv); if (v > bv) { bv = v; best = k; } });
    move(c, best);
  }
  function finish(c) {
    over = true; busy = false; die = null; draw(); const won = c === 0;
    ui.record(won); if (won) { ui.status('You win!'); ui.win('You win! 🎉', `<p>${msg('All four pieces are home.')}</p>`); }
    else { const n = lab(NAMES[c][0].toUpperCase() + NAMES[c].slice(1)); ui.status(n + ' wins'); ui.lose(n + ' wins', ''); }
  }
  window.__ld = { get P() { return P; }, set P(v) { P = v; draw(); }, get die() { return die; }, set die(v) { die = v; }, get turn() { return turn; }, get over() { return over; }, get busy() { return busy; }, players: () => players, TRACK, abs, victims, movable, roll: humanRoll, move: humanMove, canMove };
  ui.onNew(newGame); newGame();
};
