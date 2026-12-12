/* Bubble Shooter */
Game.start = function (ui) {
  const { el, store, rand } = SEL;
  ui.rules('');
  ui.option('lv', 'Difficulty', [['4', 'Easy'], ['5', 'Medium'], ['6', 'Hard']], '5', { ladder: ['4', '5', '6'] });
  const W = 440, H = 600, R = 20, COLS = 11, DX = R * 2, DY = R * 1.78, TOP = 10, LIMIT = 11;
  const wrap = el('div', { class: 'board-wrap' }); const cv = el('canvas', { width: W, height: H }); wrap.append(cv); ui.root.append(wrap);
  cv.style.cssText = 'width:min(100%,440px);border-radius:12px;box-shadow:var(--shadow);touch-action:none;background:#12163a';
  const ctx = cv.getContext('2d'), COL = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#b388ff', '#ff9800'];
  let g, cur, next, shot, aim, score, shots, over, best = store.get('bubbles.best', 0), nc, pops, raf;
  let off = 0; const par = r => (r + off) % 2; const cnt = r => (par(r) ? COLS - 1 : COLS);
  const pos = (r, c) => ({ x: R + c * DX + (par(r) ? R : 0), y: TOP + R + r * DY });
  const get = (r, c) => (r >= 0 && c >= 0 && g[r] && c < cnt(r) ? g[r][c] : undefined);
  const nbrs = (r, c) => { const o = par(r) ? 1 : 0; return [[r, c - 1], [r, c + 1], [r - 1, c - 1 + o], [r - 1, c + o], [r + 1, c - 1 + o], [r + 1, c + o]].filter(([a, b]) => a >= 0 && b >= 0 && b < cnt(a)); };
  const colorsLeft = () => { const s = new Set(); g.forEach(row => row.forEach(v => { if (v != null) s.add(v); })); return [...s]; };
  const pick = () => { const l = colorsLeft(); return l.length ? l[rand(l.length)] : rand(nc); };
  function newGame() {
    cancelAnimationFrame(raf); off = 0; nc = +ui.opt('lv') || 5; g = []; for (let r = 0; r < 6; r++) g.push(Array.from({ length: cnt(r) }, () => rand(nc)));
    score = 0; shots = 0; over = false; shot = null; pops = []; aim = { x: W / 2, y: 100 }; cur = pick(); next = pick(); ui.live = false; show();
    ui.status('Aim with the mouse or finger, click / tap to shoot. Match 3 or more of a colour.'); loop();
  }
  const show = () => ui.showScore([['Score', score], ['Left', g.reduce((s, r) => s + r.filter(v => v != null).length, 0)], ['Best', best]]);
  const origin = () => ({ x: W / 2, y: H - 36 });
  function shoot() {
    if (over || shot) return; const o = origin(); let dx = aim.x - o.x, dy = aim.y - o.y; if (dy > -20) dy = -20; const l = Math.hypot(dx, dy); ui.markLive();
    shot = { x: o.x, y: o.y, vx: dx / l * 16, vy: dy / l * 16, c: cur }; cur = next; next = pick();
  }
  function place(r, c, col) {
    while (g.length <= r) g.push(Array(cnt(g.length)).fill(null)); g[r][c] = col;
    const grp = flood(r, c, v => v === col);
    if (grp.length >= 3) { grp.forEach(([a, b]) => { g[a][b] = null; spawn(a, b, col); }); score += grp.length * 10; drop(); } 
    shots++; if (shots % 6 === 0) addRow();
    while (g.length && g[g.length - 1].every(v => v == null)) g.pop();
    if (score > best) { best = score; store.set('bubbles.best', best); }
    show(); if (!g.length || !g.some(r => r.some(v => v != null))) return end(true);
    if (g.length >= LIMIT && g[LIMIT - 1].some(v => v != null)) return end(false);
    if (!colorsLeft().includes(cur)) cur = pick(); if (!colorsLeft().includes(next)) next = pick();
  }
  function flood(r, c, ok) { const seen = new Set([r + ',' + c]), q = [[r, c]], out = []; while (q.length) { const [a, b] = q.pop(); out.push([a, b]); nbrs(a, b).forEach(([x, y]) => { const k = x + ',' + y; if (!seen.has(k) && g[x] && g[x][y] != null && ok(g[x][y])) { seen.add(k); q.push([x, y]); } }); } return out; }
  function drop() {
    const keep = new Set(), q = []; for (let c = 0; c < cnt(0); c++) if (g[0][c] != null) { keep.add('0,' + c); q.push([0, c]); }
    while (q.length) { const [a, b] = q.pop(); nbrs(a, b).forEach(([x, y]) => { const k = x + ',' + y; if (!keep.has(k) && g[x] && g[x][y] != null) { keep.add(k); q.push([x, y]); } }); }
    let n = 0; g.forEach((row, r) => row.forEach((v, c) => { if (v != null && !keep.has(r + ',' + c)) { g[r][c] = null; spawn(r, c, v, true); n++; } })); score += n * 20;
  }
  function addRow() { off ^= 1; g.unshift(Array.from({ length: cnt(0) }, () => rand(nc))); }
  function spawn(r, c, col, fall) { const p = pos(r, c); for (let i = 0; i < 4; i++) pops.push({ x: p.x, y: p.y, vx: (Math.random() - .5) * 5, vy: fall ? 2 + Math.random() * 3 : (Math.random() - .5) * 5, life: 26, c: COL[col] }); }
  function end(won) {
    over = true; ui.record(won, { metric: score, label: 'Best score' });
    ui.status(won ? 'Board cleared!' : 'The bubbles reached the bottom.');
    setTimeout(() => { if (won) { ui.confetti(); ui.win('Board cleared! 🎉', `<p>Score <b>${score}</b>.</p>`); } else ui.lose('Game over', `<p>Score <b>${score}</b>${score >= best && score > 0 ? ' — a new best!' : ''}</p>`); }, 400);
  }
  function step() {
    if (!shot) return; const s = shot;
    for (let i = 0; i < 2; i++) {
      s.x += s.vx / 2; s.y += s.vy / 2; if (s.x < R) { s.x = R; s.vx = -s.vx; } if (s.x > W - R) { s.x = W - R; s.vx = -s.vx; }
      let hit = s.y <= TOP + R;
      if (!hit) outer: for (let r = 0; r < g.length; r++) for (let c = 0; c < cnt(r); c++) if (g[r][c] != null) { const p = pos(r, c); if (Math.hypot(p.x - s.x, p.y - s.y) < R * 1.8) { hit = true; break outer; } }
      if (hit) { let best2 = null, bd = 1e9; for (let r = 0; r <= g.length; r++) for (let c = 0; c < cnt(r); c++) { if (get(r, c) != null) continue; const p = pos(r, c), d = Math.hypot(p.x - s.x, p.y - s.y); if (d < bd) { bd = d; best2 = [r, c]; } } shot = null; place(best2[0], best2[1], s.c); return; }
    }
  }
  function loop() { step(); pops.forEach(p => { p.x += p.vx; p.y += p.vy; p.life--; }); pops = pops.filter(p => p.life > 0); draw(); raf = requestAnimationFrame(loop); }
  const bub = (x, y, c, r = R - 1) => { const gr = ctx.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, COL[c]); gr.addColorStop(1, COL[c]); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke(); };
  function draw() {
    ctx.fillStyle = '#12163a'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,82,82,.5)'; ctx.setLineDash([6, 6]); ctx.beginPath(); const ly = TOP + R + (LIMIT - 1) * DY - R; ctx.moveTo(0, ly); ctx.lineTo(W, ly); ctx.stroke(); ctx.setLineDash([]);
    g.forEach((row, r) => row.forEach((v, c) => { if (v != null) { const p = pos(r, c); bub(p.x, p.y, v); } }));
    pops.forEach(p => { ctx.globalAlpha = p.life / 26; ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 6, 6); }); ctx.globalAlpha = 1;
    const o = origin(); if (!over) { let dx = aim.x - o.x, dy = Math.min(aim.y - o.y, -20); const l = Math.hypot(dx, dy); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.setLineDash([4, 8]); ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + dx / l * 140, o.y + dy / l * 140); ctx.stroke(); ctx.setLineDash([]); }
    if (shot) bub(shot.x, shot.y, shot.c); else if (!over) bub(o.x, o.y, cur);
    bub(o.x - 90, o.y + 4, next, 13); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = '12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('NEXT', o.x - 90, o.y + 30);
  }
  const px = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) }; };
  cv.addEventListener('pointermove', e => { aim = px(e); }); cv.addEventListener('pointerdown', e => { aim = px(e); shoot(); });
  window.__bb = { get g() { return g; }, get shot() { return shot; }, aimAt(x, y) { aim = { x, y }; }, shoot, get cur() { return cur; }, set cur(v) { cur = v; }, get over() { return over; } };
  ui.onNew(newGame); newGame();
};
