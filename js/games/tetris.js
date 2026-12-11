/* Tetris */
Game.start = function (ui) {
  const { el, store, shuffle } = SEL;
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'easy', { ladder: ['easy', 'medium', 'hard'] });
  const startLv = () => ({ easy: 1, medium: 4, hard: 7 }[ui.opt('lv')] || 1);
  ui.rules(`<p><b>Goal:</b> stack the falling blocks to complete horizontal lines. Don't let the stack reach the top!</p>
  <ul><li><b>← →</b> move · <b>↑ / X</b> rotate · <b>Z</b> rotate back · <b>↓</b> soft drop · <b>Space</b> hard drop · <b>C / Shift</b> hold · <b>P</b> pause.</li>
  <li>On a phone use the on-screen buttons.</li>
  <li>Clearing 1/2/3/4 lines scores 100/300/500/800 × level. Every 10 lines raises the level and the speed.</li>
  <li>The faint outline shows where the piece will land.</li></ul>`);
  const W = 10, H = 20;
  const SH = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]], L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    O: [[1, 1], [1, 1]], S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]], Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  };
  const COL = { I: '#26c6da', J: '#3f6bdc', L: '#ff9800', O: '#fdd835', S: '#43a047', T: '#ab47bc', Z: '#e53935' };
  const rot = m => m[0].map((_, c) => m.map((_, r) => m[m.length - 1 - r][c]));
  const ROT = {}; for (const k in SH) { ROT[k] = [SH[k]]; for (let i = 0; i < 3; i++) ROT[k].push(rot(ROT[k][i])); }
  const KJ = { '01': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '10': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '12': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '21': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '23': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '32': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '30': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '03': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]] };
  const KI = { '01': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '10': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '12': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '21': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '23': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '32': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '30': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '03': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]] };

  const wrap = el('div', { class: 'board-wrap' }); const cv = el('canvas'); wrap.append(cv);
  const mk = (txt, id, label) => el('button', { text: txt, 'data-a': id, 'aria-label': label });
  const pad = el('div', { class: 'touch-only', style: 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%;max-width:420px' });
  [['◀', 'l', 'Left'], ['▶', 'r', 'Right'], ['⟳', 'rot', 'Rotate'], ['▼', 'sd', 'Soft drop'], ['⤓', 'hd', 'Hard drop'], ['⇄', 'hold', 'Hold']].forEach(([t, a, l]) => { const b = mk(t, a, l); b.className = 'btn'; b.style.cssText = 'flex:1 1 56px;min-height:52px;font-size:1.3rem;touch-action:manipulation'; pad.append(b); });
  wrap.append(pad); ui.root.append(wrap);
  const ctx = cv.getContext('2d'); let cs = 24;
  let board, cur, bag, queue, hold, canHold, score, lines, level, state, grav, lockT, lockResets, last, raf, keys, das, best = store.get('tetris.best', 0), flash;

  function size() { const w = Math.min(560, Math.max(280, ui.root.clientWidth || 360)); cs = Math.floor(Math.min(w / 18, 32)); cv.width = cs * 18; cv.height = cs * H; cv.style.width = cv.width + 'px'; draw(); }
  const refill = () => { if (bag.length < 7) bag.push(...shuffle(Object.keys(SH))); };
  function next() { refill(); return bag.shift(); }
  function spawn(t) {
    const m = ROT[t][0]; cur = { t, r: 0, x: Math.floor((W - m.length) / 2), y: t === 'I' ? -1 : 0 };
    lockT = 0; lockResets = 0; grav = 0;
    if (collide(cur)) { over(); return false; } return true;
  }
  function cells(p, r = p.r, x = p.x, y = p.y) { const m = ROT[p.t][r], out = []; for (let i = 0; i < m.length; i++) for (let j = 0; j < m.length; j++) if (m[i][j]) out.push([x + j, y + i]); return out; }
  function collide(p, r = p.r, x = p.x, y = p.y) { return cells(p, r, x, y).some(([cx, cy]) => cx < 0 || cx >= W || cy >= H || (cy >= 0 && board[cy][cx])); }
  function newGame() {
    cancelAnimationFrame(raf); board = Array.from({ length: H }, () => Array(W).fill(null)); bag = []; queue = []; hold = null; canHold = true; score = 0; lines = 0; level = startLv(); flash = null;
    keys = {}; das = { dir: 0, t: 0, rep: 0 }; ui.live = false; state = 'ready';
    for (let i = 0; i < 4; i++) queue.push(next());
    spawn(queue.shift()); queue.push(next()); show(); size();
    ui.status('Press any move key (or tap a button) to start.'); last = performance.now(); loop(last);
  }
  const show = () => ui.showScore([['Score', score], ['Level', level], ['Lines', lines], ['Best', best]]);
  function begin() { if (state === 'ready') { state = 'run'; ui.markLive(); ui.status('Good luck!'); } }
  function move(dx) { if (state !== 'run') return begin(); if (!collide(cur, cur.r, cur.x + dx, cur.y)) { cur.x += dx; resetLock(); } }
  function resetLock() { if (onGround() && lockResets < 15) { lockT = 0; lockResets++; } }
  const onGround = () => collide(cur, cur.r, cur.x, cur.y + 1);
  function rotate(dir) {
    if (state !== 'run') return begin(); if (cur.t === 'O') return;
    const from = cur.r, to = (cur.r + dir + 4) % 4, tbl = cur.t === 'I' ? KI : KJ;
    for (const [dx, dy] of tbl['' + from + to]) { if (!collide(cur, to, cur.x + dx, cur.y - dy)) { cur.r = to; cur.x += dx; cur.y -= dy; resetLock(); return; } }
  }
  function softDrop() { if (state !== 'run') return begin(); if (!collide(cur, cur.r, cur.x, cur.y + 1)) { cur.y++; score += 1; grav = 0; show(); } }
  function hardDrop() { if (state !== 'run') return begin(); let n = 0; while (!collide(cur, cur.r, cur.x, cur.y + 1)) { cur.y++; n++; } score += 2 * n; lock(); }
  function doHold() {
    if (state !== 'run') return begin(); if (!canHold) return;
    const t = cur.t; if (hold) { const h = hold; hold = t; spawn(h); } else { hold = t; spawn(queue.shift()); queue.push(next()); }
    canHold = false;
  }
  function lock() {
    cells(cur).forEach(([x, y]) => { if (y >= 0) board[y][x] = cur.t; });
    let cleared = []; for (let y = 0; y < H; y++) if (board[y].every(Boolean)) cleared.push(y);
    if (cleared.length) {
      const pts = [0, 100, 300, 500, 800][cleared.length] * level; score += pts; lines += cleared.length; flash = { rows: cleared, t: 0 };
      cleared.forEach(y => { board.splice(y, 1); board.unshift(Array(W).fill(null)); });
      const nl = startLv() + Math.floor(lines / 10); if (nl > level) { level = nl; ui.toast('Level ' + level); }
    }
    if (score > best) { best = score; store.set('tetris.best', best); }
    canHold = true; show();
    spawn(queue.shift()); queue.push(next());
  }
  function over() {
    state = 'over'; ui.record(false, { metric: score, label: 'Best score' }); ui.status('Game over — score ' + score + ', ' + lines + ' lines');
    setTimeout(() => ui.lose('Game over', `<p>Score <b>${score}</b> · ${lines} lines · level ${level}${score >= best && score > 0 ? '<br>🏆 New best score!' : ''}</p>`), 300);
  }
  function loop(ts) {
    const dt = Math.min(100, ts - last); last = ts;
    if (state === 'run') {
      // DAS
      if (das.dir) { das.t += dt; if (das.t > 150) { das.rep += dt; while (das.rep > 45) { das.rep -= 45; move(das.dir); } } }
      const gi = Math.max(40, 1000 * Math.pow(Math.max(0.05, 0.8 - (level - 1) * 0.007), level - 1)); const sd = keys.ArrowDown || keys.sd;
      grav += dt; const iv = sd ? Math.min(gi, 45) : gi;
      while (grav >= iv) { grav -= iv; if (!collide(cur, cur.r, cur.x, cur.y + 1)) { cur.y++; if (sd) score++; } else break; }
      if (onGround()) { lockT += dt; if (lockT >= 500) lock(); } else lockT = 0;
      show();
    }
    if (flash) { flash.t += dt; if (flash.t > 160) flash = null; }
    draw(); raf = requestAnimationFrame(loop);
  }
  function box(x, y, c, a = 1) {
    ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(x, y, cs, cs);
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, y, cs, cs * .14); ctx.fillRect(x, y, cs * .14, cs);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y + cs * .86, cs, cs * .14); ctx.fillRect(x + cs * .86, y, cs * .14, cs); ctx.globalAlpha = 1;
  }
  function mini(t, ox, oy, s) { const m = ROT[t][0], n = m.length, sz = s || cs * .78, off = (4 - n) * sz / 2; ctx.fillStyle = COL[t]; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (m[i][j]) { ctx.fillRect(ox + off + j * sz, oy + i * sz + (t === 'I' ? -sz * .5 : 0), sz - 1, sz - 1); } }
  function draw() {
    if (!board) return; const dark = document.documentElement.dataset.theme === 'dark';
    const bg = dark ? '#171625' : '#f0eef8', grid = dark ? '#252338' : '#e0dcf0', txt = dark ? '#cfcbe6' : '#4a4766';
    ctx.fillStyle = dark ? '#0f0e19' : '#e6e2f4'; ctx.fillRect(0, 0, cv.width, cv.height);
    const bx = 4 * cs; ctx.fillStyle = bg; ctx.fillRect(bx, 0, W * cs, H * cs);
    ctx.strokeStyle = grid; ctx.lineWidth = 1; for (let i = 0; i <= W; i++) { ctx.beginPath(); ctx.moveTo(bx + i * cs + .5, 0); ctx.lineTo(bx + i * cs + .5, H * cs); ctx.stroke(); } for (let j = 0; j <= H; j++) { ctx.beginPath(); ctx.moveTo(bx, j * cs + .5); ctx.lineTo(bx + W * cs, j * cs + .5); ctx.stroke(); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (board[y][x]) box(bx + x * cs, y * cs, COL[board[y][x]]);
    if (cur && state !== 'over') {
      let gy = cur.y; while (!collide(cur, cur.r, cur.x, gy + 1)) gy++;
      cells(cur, cur.r, cur.x, gy).forEach(([x, y]) => { if (y >= 0) { ctx.strokeStyle = COL[cur.t]; ctx.globalAlpha = .55; ctx.lineWidth = 2; ctx.strokeRect(bx + x * cs + 2, y * cs + 2, cs - 4, cs - 4); ctx.globalAlpha = 1; } });
      cells(cur).forEach(([x, y]) => { if (y >= 0) box(bx + x * cs, y * cs, COL[cur.t]); });
    }
    if (flash) { ctx.fillStyle = 'rgba(255,255,255,' + (0.6 * (1 - flash.t / 160)) + ')'; ctx.fillRect(bx, 0, W * cs, H * cs * 0.0); }
    ctx.fillStyle = txt; ctx.font = `bold ${Math.round(cs * .55)}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('HOLD', 2 * cs, cs * .8); ctx.fillText('NEXT', (4 + W + 2) * cs, cs * .8);
    if (hold) { ctx.globalAlpha = canHold ? 1 : .4; mini(hold, cs * .45, cs * 1.5); ctx.globalAlpha = 1; }
    queue.slice(0, 3).forEach((t, i) => mini(t, (4 + W) * cs + cs * .45, cs * 1.5 + i * cs * 3));
    if (state === 'ready' || state === 'pause') { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(bx, 0, W * cs, H * cs); ctx.fillStyle = '#fff'; ctx.font = `bold ${cs}px system-ui`; ctx.fillText(state === 'pause' ? 'Paused' : 'Ready?', bx + W * cs / 2, H * cs / 2); }
  }
  const KM = { ArrowLeft: () => { das.dir = -1; das.t = 0; das.rep = 0; move(-1); }, ArrowRight: () => { das.dir = 1; das.t = 0; das.rep = 0; move(1); }, ArrowUp: () => rotate(1), x: () => rotate(1), X: () => rotate(1), z: () => rotate(-1), Z: () => rotate(-1), ' ': hardDrop, c: doHold, C: doHold, Shift: doHold, ArrowDown: () => { if (state !== 'run') begin(); } };
  document.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('select,input')) return; if (document.querySelector('.modal-back')) return;
    if (e.key === 'p' || e.key === 'P') { if (state === 'run') state = 'pause'; else if (state === 'pause') { state = 'run'; last = performance.now(); } return; }
    if (e.key in KM) { e.preventDefault(); if (!e.repeat) { keys[e.key] = true; if (state !== 'pause') KM[e.key](); } }
  });
  document.addEventListener('keyup', e => { keys[e.key] = false; if ((e.key === 'ArrowLeft' && das.dir === -1) || (e.key === 'ArrowRight' && das.dir === 1)) das.dir = 0; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'run') state = 'pause'; });
  const act = { l: () => move(-1), r: () => move(1), rot: () => rotate(1), hd: hardDrop, hold: doHold };
  pad.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); const a = b.dataset.a; if (a === 'sd') { keys.sd = true; softDrop(); } else if (state !== 'pause') act[a](); });
  const rel = () => { keys.sd = false; }; pad.addEventListener('pointerup', rel); pad.addEventListener('pointerleave', rel); pad.addEventListener('pointercancel', rel);
  cv.addEventListener('click', () => { if (state === 'pause') { state = 'run'; last = performance.now(); } });
  new ResizeObserver(size).observe(ui.root);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.__T = { get board() { return board; }, get cur() { return cur; }, set cur(v) { cur = v; }, hardDrop, get score() { return score; }, get lines() { return lines; }, get state() { return state; }, ROT, collide };
  ui.onNew(newGame); newGame();
};
