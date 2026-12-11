/* Battleship vs the computer */
Game.start = function (ui) {
  const { el, sleep } = SEL; ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] }); ui.rules('');
  ui.css(`.bs{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}.bs .bb{flex:1 1 280px;max-width:420px}.bs h3{margin:0 0 4px;font-size:.95rem;text-align:center}
  .bg{display:grid;grid-template-columns:repeat(10,1fr);gap:2px;background:#0a3d62;padding:4px;border-radius:8px;aspect-ratio:1}.bg button{border:0;padding:0;background:#1e6fa8;position:relative;cursor:pointer;border-radius:2px}
  .bg button.ship{background:#8a96a3}.bg button.miss::after{content:"";position:absolute;inset:36%;border-radius:50%;background:#e8f1ff}.bg button.hit{background:#c0392b}.bg button.hit::after{content:"✕";position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-weight:800}
  .bg button.sunk{background:#5a1a12}.bg.mine button{cursor:default}`);
  const SIZES = [5, 4, 3, 3, 2], N = 10;
  const enemy = el('div', { class: 'bg' }), mine = el('div', { class: 'bg mine' }); const ebtn = [], mbtn = [];
  for (let i = 0; i < 100; i++) { const b = el('button', { 'aria-label': 'Target ' + (i + 1), onclick: () => fire(i) }); enemy.append(b); ebtn.push(b); const m = el('button', { 'aria-label': 'Your sea ' + (i + 1), tabindex: '-1' }); mine.append(m); mbtn.push(m); }
  ui.root.append(el('div', { class: 'bs' }, el('div', { class: 'bb' }, el('h3', { text: 'Enemy waters — tap to fire' }), enemy), el('div', { class: 'bb' }, el('h3', { text: 'Your fleet' }), mine)));
  let E, M, eShots, mShots, over, busy, my = 0, aiTargets;
  function place() { const g = Array(100).fill(-1), ships = []; SIZES.forEach((sz, id) => { for (;;) { const horiz = Math.random() < .5, r = Math.floor(Math.random() * (horiz ? N : N - sz + 1)), c = Math.floor(Math.random() * (horiz ? N - sz + 1 : N)); const cells = Array.from({ length: sz }, (_, k) => (horiz ? r * N + c + k : (r + k) * N + c)); if (cells.every(x => g[x] === -1)) { cells.forEach(x => { g[x] = id; }); ships.push({ id, cells, hits: 0 }); break; } } }); return { g, ships }; }
  function newGame() { my++; E = place(); M = place(); eShots = Array(100).fill(0); mShots = Array(100).fill(0); over = false; busy = false; aiTargets = []; ui.live = false; render(); ui.status('Your turn — tap a square in enemy waters to fire.'); }
  const sunk = (F, s) => s.hits === s.cells.length;
  function render() {
    for (let i = 0; i < 100; i++) { const b = ebtn[i], s = eShots[i]; const ship = s ? E.ships[E.g[i]] : null; b.className = s ? (E.g[i] >= 0 ? (sunk(E, ship) ? 'hit sunk' : 'hit') : 'miss') : ''; const m = mbtn[i], ms = mShots[i]; const mship = M.g[i] >= 0 ? M.ships[M.g[i]] : null; m.className = (mship ? 'ship' : '') + (ms ? (mship ? (sunk(M, mship) ? ' hit sunk' : ' hit') : ' miss') : ''); }
    ui.showScore([['Enemy ships left', E.ships.filter(s => !sunk(E, s)).length], ['Your ships left', M.ships.filter(s => !sunk(M, s)).length]]);
  }
  function shoot(F, shots, i) { shots[i] = 1; const id = F.g[i]; if (id < 0) return { hit: false }; const s = F.ships[id]; s.hits++; return { hit: true, sunk: sunk(F, s), size: s.cells.length }; }
  async function fire(i) {
    if (over || busy || eShots[i]) return; ui.markLive(); const r = shoot(E, eShots, i); render();
    if (E.ships.every(s => sunk(E, s))) return end(true);
    ui.status(r.hit ? (r.sunk ? `You sank a ship (${r.size} squares)! Fire again.` : 'Hit! Fire again.') : 'Miss. The enemy fires…');
    if (r.hit) return; busy = true; const m = my; await sleep(600); if (m !== my) return;
    for (;;) { const j = aiPick(); const q = shoot(M, mShots, j); if (q.hit) { if (q.sunk) aiTargets = aiTargets.filter(t => M.ships[M.g[t]] && !sunk(M, M.ships[M.g[t]])); else { aiTargets.push(j); } } render(); if (M.ships.every(s => sunk(M, s))) return end(false); if (!q.hit) { ui.status('The enemy missed. Your turn.'); break; } await sleep(450); if (m !== my) return; }
    busy = false;
  }
  function aiPick() {
    const open = i => !mShots[i]; const nb = i => { const r = (i / N) | 0, c = i % N, o = []; if (r > 0) o.push(i - N); if (r < N - 1) o.push(i + N); if (c > 0) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; };
    const lv = ui.opt('lv'); if (lv === 'easy') { const all = Array.from({ length: 100 }, (_, i) => i).filter(open); return all[Math.floor(Math.random() * all.length)]; }
    const hits = aiTargets.filter(t => mShots[t] && M.g[t] >= 0 && !sunk(M, M.ships[M.g[t]])); const cand = []; hits.forEach(t => nb(t).filter(open).forEach(x => cand.push(x)));
    if (cand.length) return cand[Math.floor(Math.random() * cand.length)];
    const par = []; for (let i = 0; i < 100; i++) if (open(i) && (lv !== 'hard' || (((i / N) | 0) + (i % N)) % 2 === 0)) par.push(i); const pool = par.length ? par : Array.from({ length: 100 }, (_, i) => i).filter(open); return pool[Math.floor(Math.random() * pool.length)];
  }
  function end(win) { over = true; busy = false; render(); ui.status(win ? 'You sank the whole enemy fleet! 🎉' : 'The enemy sank your fleet.'); ui.record(win, { metric: eShots.filter(Boolean).length, label: 'Fewest shots', lower: true, onlyWin: true }); setTimeout(() => win ? ui.win('Victory! 🎉', '<p>The enemy fleet is at the bottom of the sea.</p>') : ui.lose('Defeat', '<p>Your fleet was sunk. Try again!</p>'), 400); }
  window.__bs = { get E() { return E; }, get M() { return M; }, get eShots() { return eShots; }, fire, aiPick, SIZES };
  ui.onNew(newGame); newGame();
};
