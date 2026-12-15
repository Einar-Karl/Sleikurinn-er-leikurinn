/* Snakes & Ladders — race from 1 to 100 against one or three computer players */
Game.start = function (ui) {
  const { el, msg, lab, sleep } = SEL; ui.rules('');
  ui.css(`.sn{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .sn-b{position:relative;width:min(94vw,480px);aspect-ratio:1;display:grid;grid-template-columns:repeat(10,1fr);border:3px solid #5d4037;border-radius:8px;overflow:hidden;box-shadow:var(--shadow)}
  .sn-b>.c{position:relative;font:700 clamp(.55rem,2.4vw,.85rem)/1 system-ui;color:rgba(0,0,0,.55);padding:2px 3px}
  .sn-b>.c.a{background:#fff3c4}.sn-b>.c.b{background:#ffe0b2}.sn-b>.c.end{background:#ffd54f}
  .sn-b svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  .sn-t{position:absolute;width:6.2%;height:6.2%;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.6);transition:left .18s,top .18s;transform:translate(-50%,-50%);z-index:3}
  .sn-ctl{display:flex;gap:14px;align-items:center;flex-wrap:wrap;justify-content:center}
  .sn-die{font-size:3.2rem;line-height:1;min-width:1.2em;text-align:center}
  .sn-pl{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;font-size:.9rem}
  .sn-pl span{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;background:var(--bg2);border:1px solid var(--line)}
  .sn-pl span.on{outline:3px solid var(--accent)}
  .sn-pl i{width:14px;height:14px;border-radius:50%;display:inline-block}`);
  ui.option('n', 'Players', [['2', '2 players'], ['4', '4 players']], '2');
  ui.option('exact', 'Finish', [['no', 'Any roll reaches 100'], ['yes', 'Exact roll to 100']], 'no');
  const modeSel = ui.option('mode', 'Opponent', [['cpu', 'Computer'], ['online', SEL.tr('online')]], 'cpu');
  const isOn = () => ui.opt('mode') === 'online';
  const OL = SEL.online(ui, 'snakes', { optKey: 'mode', sel: modeSel, seats: () => (ui.opt('n') === '4' ? 4 : 2),
    onStart: (role, info) => newGame(true, info), onNew: () => newGame(true, OL.info), onMsg: d => receive(d), onGone: (role, seat) => gone(seat) });
  // our own board: ladders go up, snakes go down
  const LADDERS = { 3: 22, 8: 30, 20: 41, 28: 55, 36: 57, 51: 72, 63: 81, 71: 92 };
  const SNAKES = { 17: 4, 34: 12, 48: 26, 62: 43, 66: 45, 88: 67, 95: 56, 98: 79 };
  const JUMP = Object.assign({}, LADDERS, SNAKES);
  const COLS = ['#e53935', '#43a047', '#f9a825', '#1e88e5'], NAMES = ['You', 'Green', 'Yellow', 'Blue'], FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  // square n (1..100) → centre in % of the board (row 0 at the bottom, rows snake left/right)
  const xy = n => { const i = n - 1, row = Math.floor(i / 10), col = row % 2 ? 9 - (i % 10) : i % 10; return [col * 10 + 5, (9 - row) * 10 + 5]; };
  const board = el('div', { class: 'sn-b', dir: 'ltr' });
  for (let r = 9; r >= 0; r--) for (let c = 0; c < 10; c++) { const n = r * 10 + (r % 2 ? 10 - c : c + 1); board.append(el('div', { class: 'c ' + (n === 100 ? 'end' : (r + c) % 2 ? 'a' : 'b'), text: String(n) })); }
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100');
  const mk = (tag, at) => { const e = document.createElementNS(NS, tag); Object.keys(at).forEach(k => e.setAttribute(k, at[k])); svg.append(e); return e; };
  Object.keys(LADDERS).forEach(a => {
    const [x1, y1] = xy(+a), [x2, y2] = xy(LADDERS[a]), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * 2, ny = dx / L * 2;
    [[1], [-1]].forEach(([s]) => mk('line', { x1: x1 + nx * s, y1: y1 + ny * s, x2: x2 + nx * s, y2: y2 + ny * s, stroke: '#795548', 'stroke-width': 1.1, 'stroke-linecap': 'round' }));
    for (let k = 1, n = Math.max(2, Math.round(L / 4)); k < n; k++) { const t = k / n; mk('line', { x1: x1 + dx * t + nx, y1: y1 + dy * t + ny, x2: x1 + dx * t - nx, y2: y1 + dy * t - ny, stroke: '#8d6e63', 'stroke-width': .8 }); }
  });
  const SC = ['#7cb342', '#8e24aa', '#00897b', '#d81b60', '#3949ab', '#f4511e', '#6d4c41', '#c0ca33'];
  Object.keys(SNAKES).forEach((a, i) => {
    const [x1, y1] = xy(+a), [x2, y2] = xy(SNAKES[a]), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, w = Math.min(6, L / 5);
    const p = `M${x1},${y1} C${x1 + dx * .33 + nx * w},${y1 + dy * .33 + ny * w} ${x1 + dx * .66 - nx * w},${y1 + dy * .66 - ny * w} ${x2},${y2}`;
    mk('path', { d: p, stroke: '#3e2723', 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round', opacity: .35 });
    mk('path', { d: p, stroke: SC[i % SC.length], 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' });
    mk('circle', { cx: x1, cy: y1, r: 2.1, fill: SC[i % SC.length], stroke: '#3e2723', 'stroke-width': .4 });
    mk('circle', { cx: x1 - .7, cy: y1 - .5, r: .45, fill: '#fff' }); mk('circle', { cx: x1 + .7, cy: y1 - .5, r: .45, fill: '#fff' });
  });
  board.append(svg);
  const toks = COLS.map(c => { const t = el('div', { class: 'sn-t' }); t.style.background = c; board.append(t); return t; });
  const dieEl = el('span', { class: 'sn-die', text: '🎲' }), rollBtn = el('button', { class: 'btn primary', onclick: () => humanRoll() }), plEl = el('div', { class: 'sn-pl' });
  ui.root.append(el('div', { class: 'sn' }, board, el('div', { class: 'sn-ctl' }, dieEl, rollBtn), plEl));
  let pos, players, turn, die, over, busy, gen = 0;
  // who controls each colour: this screen, another person online, or the computer (played by the host's screen)
  let me = 0, names = {}, humanCols = new Set([0]), nstep = 0, queue = {}, chain = Promise.resolve();
  const online = () => isOn() && OL.active;
  const cpuC = c => (online() ? !humanCols.has(c) : c !== me);
  const runsCpu = () => !online() || OL.isHost;
  const name = c => names[c] || lab(NAMES[c]);
  function draw() {
    toks.forEach((t, c) => {
      if (!players.includes(c) || pos[c] === 0) { t.style.display = 'none'; return; }
      t.style.display = ''; const same = players.filter(o => pos[o] === pos[c]), k = same.indexOf(c), [x, y] = xy(pos[c]);
      t.style.left = (x + (same.length > 1 ? (k % 2 ? 2 : -2) : 0)) + '%'; t.style.top = (y + (same.length > 1 ? (k > 1 ? 2 : -2) : 0)) + '%'; t.style.zIndex = 3 + (c === turn ? 1 : 0);
    });
    plEl.innerHTML = ''; players.forEach(c => { const i = el('i'); i.style.background = COLS[c]; plEl.append(el('span', { class: c === turn && !over ? 'on' : '' }, i, name(c) + ' · ' + (pos[c] || 0))); });
    rollBtn.textContent = '🎲 ' + msg('Roll'); rollBtn.disabled = !(turn === me && !over && !busy && (!isOn() || online()));
  }
  function newGame(fromNet, info) {
    if (isOn()) { if (!OL.active) OL.open(); else if (fromNet !== true) { OL.newGame(); info = OL.info; } } else OL.close();
    gen++; nstep = 0; queue = {}; chain = Promise.resolve();
    players = ui.opt('n') === '4' ? [0, 1, 2, 3] : [0, 1]; pos = [0, 0, 0, 0]; die = null; over = false; busy = isOn() && !OL.active; ui.live = false; dieEl.textContent = '🎲';
    me = 0; names = {}; humanCols = new Set([0]);
    if (online() && info) {
      me = info.seat; humanCols = new Set();
      (info.roster || []).forEach((p, i) => { if (p && !p.gone && i < players.length) { humanCols.add(i); names[i] = i === info.seat ? lab('You') : (p.a + ' ' + (p.n || msg('Player'))); } });
      players.forEach(c => { if (!names[c]) names[c] = '🤖 ' + lab(['Red', 'Green', 'Yellow', 'Blue'][c]); });
    }
    turn = players[(online() ? OL.gn : 0) % players.length]; draw();
    if (isOn() && !OL.active) { ui.status(''); return; }
    kick();
  }
  const wait = ms => sleep(window.__fast ? 0 : ms);
  async function step(c, d) {
    const g = gen, exact = ui.opt('exact') === 'yes';
    const target = exact ? (pos[c] + d <= 100 ? pos[c] + d : 200 - pos[c] - d) : Math.min(100, pos[c] + d);
    // walk square by square (bouncing back from 100 when an exact roll is needed)
    let p = pos[c]; const path = [];
    for (let k = 0; k < d; k++) { if (exact) p = pos[c] + k + 1 <= 100 ? p + 1 : p - 1; else { if (p === 100) break; p++; } path.push(p); }
    for (const q of path) { pos[c] = q; draw(); await wait(170); if (g !== gen) return 'x'; }
    pos[c] = target; draw();
    if (JUMP[target]) {
      await wait(250); if (g !== gen) return 'x';
      const up = JUMP[target] > target; pos[c] = JUMP[target]; draw();
      if (c === me) ui.toast(up ? msg(`Ladder! Up to ${pos[c]}.`) : msg(`Snake! Down to ${pos[c]}.`), 1300);
      else ui.toast(up ? msg(`${name(c)} climbs a ladder to ${pos[c]}.`) : msg(`${name(c)} slides down a snake to ${pos[c]}.`), 1300);
      await wait(350); if (g !== gen) return 'x';
    }
    return pos[c] === 100;
  }
  // ---- rolls are events: numbered, sent to everyone online, and played one after another on every screen ----
  function act(d) { if (online()) OL.send({ k: 'roll', d, n: nstep }); enqueue(d); }
  function receive(e) { if (!e || e.k !== 'roll' || !Number.isInteger(e.n) || !(e.d >= 1 && e.d <= 6)) return; queue[e.n] = e; while (queue[nstep]) { const x = queue[nstep]; delete queue[nstep]; enqueue(x.d); } }
  function enqueue(d) { nstep++; const g = gen; busy = true; draw(); chain = chain.then(() => (g === gen ? rolled(d, g) : null)).catch(() => {}); }
  async function rolled(d, g) {
    const c = turn; die = d; dieEl.textContent = FACE[d]; dieEl.animate && dieEl.animate([{ transform: 'rotate(-30deg) scale(.7)' }, { transform: 'none' }], { duration: 300 }); draw();
    const won = await step(c, d); if (won === 'x' || g !== gen) return; busy = false;
    if (won) return finish(c);
    if (d === 6) { if (c === me) { ui.status('You rolled a 6 — roll again!'); draw(); if (online()) OL.myTurn(); return; } return kick(); }
    next();
  }
  function humanRoll() { if (turn !== me || over || busy || (isOn() && !online())) return; ui.markLive(); act(1 + Math.floor(Math.random() * 6)); }
  function next() { const i = players.indexOf(turn); turn = players[(i + 1) % players.length]; kick(); }
  function kick() {
    if (over) return; draw();
    if (turn === me) { ui.status('Your turn — roll the die.'); if (online()) OL.myTurn(); return; }
    ui.status(msg(`${name(turn)} is rolling…`));
    if (cpuC(turn) && runsCpu()) cpu(turn);
  }
  async function cpu(c) {
    const g = gen, s0 = nstep; busy = true; draw(); await wait(650); if (g !== gen || nstep !== s0 || turn !== c || over) return;
    act(1 + Math.floor(Math.random() * 6));
  }
  function gone(seat) {
    if (!isOn() || over || !humanCols.has(seat)) return; humanCols.delete(seat); names[seat] = '🤖 ' + lab(['Red', 'Green', 'Yellow', 'Blue'][seat]); draw();
    if (turn === seat && !busy && runsCpu()) cpu(seat);
  }
  function finish(c) {
    over = true; busy = false; draw(); ui.record(c === me);
    if (c === me) { ui.status('You win!'); ui.win('You win! 🎉', `<p>${msg('You reached square 100 first.')}</p>`); }
    else { ui.status(name(c) + ' wins'); ui.lose(name(c) + ' wins', ''); }
  }
  window.__sn = { get pos() { return pos; }, set pos(v) { pos = v; draw(); }, get turn() { return turn; }, get over() { return over; }, get busy() { return busy; }, get die() { return die; }, roll: humanRoll, LADDERS, SNAKES, xy, get me() { return me; }, get step() { return nstep; } };
  ui.onNew(newGame); newGame();
};
