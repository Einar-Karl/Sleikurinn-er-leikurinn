/* Ludo (Parchís / Pachisi family) — 2 or 4 players; vs the computer, or online with up to 3 friends (the computer plays empty seats).
 * Online, every roll and every chosen move is an event numbered in order; all screens apply the same events, so the
 * boards stay identical. The host's screen plays the computer seats. */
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
  const lvSel = ui.option('lv', 'Opponent', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard'], ['online', SEL.tr('online')]], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const isOn = () => ui.opt('lv') === 'online';
  const OL = SEL.online(ui, 'ludo', { optKey: 'lv', sel: lvSel, seats: () => (ui.opt('n') === '2' ? 2 : 4),
    onStart: (role, info) => newGame(true, info), onNew: () => newGame(true, OL.info), onMsg: d => receive(d), onGone: (role, seat) => gone(seat) });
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
  // who controls each colour: me (this screen), another person online, or the computer
  let me = 0, names = {}, humanCols = new Set([0]), step = 0, queue = {}, pending = null;
  const online = () => isOn() && OL.active;
  const cpu = c => (online() ? !humanCols.has(c) : c !== me);
  const runsCpu = () => !online() || OL.isHost;
  const cname = c => names[c] || lab(c === me ? 'You' : NAMES[c][0].toUpperCase() + NAMES[c].slice(1));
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
    rollBtn.textContent = '🎲 ' + msg('Roll'); rollBtn.disabled = !(turn === me && die == null && !over && !busy && (!isOn() || online()));
    ui.showScore(players.map(c => [online() ? cname(c) : lab(c === 0 ? 'You' : NAMES[c][0].toUpperCase() + NAMES[c].slice(1)), P[c].filter(r => r === 56).length + '/4']));
  }
  function newGame(fromNet, info) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) { OL.newGame(); info = OL.info; } } else OL.close();
    gen++; pending = null; step = 0; queue = {};
    players = ui.opt('n') === '2' ? [0, 2] : [0, 1, 2, 3]; P = [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]];
    me = 0; names = {}; humanCols = new Set([0]);
    if (isOn() && OL.active && info) {
      const seatCol = i => (players.length === 2 ? [0, 2][i] : i);
      players = info.n <= 2 && (info.roster || []).length <= 2 && ui.opt('n') === '2' ? [0, 2] : players;
      me = seatCol(info.seat); humanCols = new Set();
      (info.roster || []).forEach((p, i) => { if (p && !p.gone && i < players.length) { humanCols.add(seatCol(i)); names[seatCol(i)] = i === info.seat ? lab('You') : (p.a + ' ' + (p.n || msg('Player'))); } });
      players.forEach(c => { if (!names[c]) names[c] = '🤖 ' + lab(NAMES[c][0].toUpperCase() + NAMES[c].slice(1)); });
    }
    turn = players[(online() ? OL.gn : 0) % players.length]; die = null; sixes = 0; over = false; busy = isOn() && !OL.active; rank = []; ui.live = false; dieEl.textContent = '🎲'; draw();
    if (isOn() && !OL.active) { ui.status(''); return; }
    if (online()) { ui.status(msg('You are ' + NAMES[me] + '.') + ' ' + (turn === me ? msg('Your turn — roll the die.') : msg('Waiting for {}…').replace('{}', cname(turn)))); kick(); return; }
    ui.status('You are red. Roll a 6 to bring a piece out.');
  }
  // ---- events: a roll or a chosen move, by whoever controls the colour to play ----
  function act(e) { if (online()) { e.n = step; OL.send(e); } apply(e); }
  function receive(e) {
    if (!e || (e.k !== 'roll' && e.k !== 'move') || !Number.isInteger(e.n)) return;
    queue[e.n] = e; while (queue[step]) { const x = queue[step]; delete queue[step]; apply(x); }
  }
  function apply(e) {
    while (pending) { const f = pending; pending = null; busy = false; f(); } // catch up with anything still waiting on a timer
    step++;
    if (e.k === 'roll' && Number.isInteger(e.d) && e.d >= 1 && e.d <= 6) rolled(e.d);
    else if (e.k === 'move' && die != null && canMove(turn, e.kk, die)) move(turn, e.kk);
  }
  const later = (fn, ms) => { const g = gen; busy = true; pending = fn; draw(); setTimeout(() => { if (g === gen && pending === fn) { pending = null; busy = false; fn(); } }, window.__fast ? 0 : ms); };
  const showDie = d => { dieEl.textContent = FACE[d]; dieEl.animate && dieEl.animate([{ transform: 'rotate(-30deg) scale(.7)' }, { transform: 'none' }], { duration: 300 }); };
  function humanRoll() { if (turn !== me || die != null || over || busy || (isOn() && !online())) return; ui.markLive(); act({ k: 'roll', d: 1 + Math.floor(Math.random() * 6) }); }
  function rolled(d) {
    const c = turn; die = d; showDie(d); if (d === 6) sixes++; else sixes = 0;
    if (sixes === 3) { ui.toast(msg('Three sixes — turn lost'), 1500); sixes = 0; return later(nextTurn, 900); }
    const ks = movable(c, d);
    if (!ks.length) { draw(); if (c === me) ui.status('No move with ' + d + '.'); return later(nextTurn, 1000); }
    if (ks.length === 1 || ks.every(k => P[c][k] === P[c][ks[0]])) return later(() => move(c, ks[0]), c === me ? 0 : 250);
    if (c === me) { draw({ c, ks }); ui.status('Tap a flashing piece to move it ' + d + '.'); return; }
    if (cpu(c) && runsCpu()) { const lv = online() ? 'medium' : (ui.opt('lv') || 'medium'); let best = ks[0], bv = -1e9; ks.forEach(k => { const v = score(c, k, lv); if (v > bv) { bv = v; best = k; } }); later(() => act({ k: 'move', kk: best }), 250); return; }
    draw(); // another person is choosing
  }
  function humanMove(k) { if (turn !== me || die == null || !canMove(me, k, die) || busy) return; act({ k: 'move', kk: k }); }
  // returns true when the player rolls again
  function move(c, k) {
    const t = target(c, k, die), caught = victims(c, t); P[c][k] = t;
    caught.forEach(([o, j]) => { P[o][j] = -1; });
    if (caught.length) ui.toast(c === me ? msg('Captured! Roll again.') : cname(c) + ' ✖ ' + [...new Set(caught.map(([o]) => o))].map(o => cname(o)).join(', '), 1400);
    if (P[c].every(r => r === 56)) return finish(c);
    const again = die === 6 || caught.length > 0 || t === 56;
    die = null; draw();
    if (again) { if (c === me) { ui.status('Roll again!'); return; } return later(kick, 500); }
    later(nextTurn, c === me ? 300 : 500);
  }
  function nextTurn() {
    die = null; sixes = 0; const i = players.indexOf(turn); turn = players[(i + 1) % players.length]; dieEl.textContent = '🎲'; kick();
  }
  // whoever is to play: tell this screen's player, run the computer (host only), or wait for the other person
  function kick() {
    if (over) return; draw();
    if (turn === me) { ui.status(msg('Your turn — roll the die.')); if (online()) OL.myTurn(); return; }
    if (cpu(turn)) { if (runsCpu()) cpuTurn(turn); else ui.status(msg('Waiting for {}…').replace('{}', cname(turn))); return; }
    ui.status(msg('Waiting for {}…').replace('{}', cname(turn)));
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
    const g = gen, s0 = step; busy = true; draw(); await sleep(window.__fast ? 0 : 650); if (g !== gen || step !== s0 || turn !== c || over) return; busy = false;
    act({ k: 'roll', d: 1 + Math.floor(Math.random() * 6) });
  }
  // a player left for good: the computer takes over their colour (the host's screen plays it)
  function gone(seat) {
    if (!isOn() || over) return; const c = players.length === 2 ? [0, 2][seat] : seat; if (c == null || !humanCols.has(c)) return;
    humanCols.delete(c); names[c] = '🤖 ' + lab(NAMES[c][0].toUpperCase() + NAMES[c].slice(1)); draw();
    if (turn === c && !busy && runsCpu()) { if (die == null) cpuTurn(c); else { const ks = movable(c, die); if (ks.length) act({ k: 'move', kk: ks[0] }); } }
  }
  function finish(c) {
    over = true; busy = false; die = null; draw(); const won = c === me;
    ui.record(won); if (won) { ui.status('You win!'); ui.win('You win! 🎉', `<p>${msg('All four pieces are home.')}</p>`); }
    else { const n = cname(c); ui.status(n + ' wins'); ui.lose(n + ' wins', ''); }
  }
  window.__ld = { get P() { return P; }, set P(v) { P = v; draw(); }, get die() { return die; }, set die(v) { die = v; }, get turn() { return turn; }, get over() { return over; }, get busy() { return busy; }, players: () => players, TRACK, abs, victims, movable, roll: humanRoll, move: humanMove, canMove, get me() { return me; }, get step() { return step; }, humanCols: () => [...humanCols] };
  ui.onNew(newGame); newGame();
};
