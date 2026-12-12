/* Stack Tower */
Game.start = function (ui) {
  const { el, store } = SEL; ui.rules('');
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  const W = 400, H = 560, BH = 26; const wrap = el('div', { class: 'board-wrap' }); const cv = el('canvas', { width: W, height: H }); wrap.append(cv); ui.root.append(wrap);
  cv.style.cssText = 'width:min(100%,400px);border-radius:12px;box-shadow:var(--shadow);touch-action:manipulation;cursor:pointer'; const ctx = cv.getContext('2d');
  let tower, cur, dir, speed, score, over, raf, best = store.get('stack.best', 0), perfect, fall;
  function newGame() { cancelAnimationFrame(raf); tower = [{ x: 100, w: 200, h: 0 }]; score = 0; over = false; perfect = 0; fall = []; speed = { easy: 2.2, medium: 3, hard: 4 }[ui.opt('lv')] || 3; ui.live = false; spawn(); show(); ui.status('Tap, click or press Space to drop the block. Line it up!'); loop(); }
  const show = () => ui.showScore([['Height', score], ['Best', best]]);
  function spawn() { const t = tower[tower.length - 1]; cur = { x: 0, w: t.w }; dir = 1; }
  function drop() {
    if (over) return; ui.markLive(); const t = tower[tower.length - 1], lo = Math.max(cur.x, t.x), hi = Math.min(cur.x + cur.w, t.x + t.w), ov = hi - lo;
    if (ov <= 0) { fall.push({ x: cur.x, w: cur.w, y: 0, vy: 0 }); return end(); }
    if (Math.abs(cur.x - t.x) < 4) { perfect++; cur.x = t.x; cur.w = t.w; if (perfect >= 3) { cur.w = Math.min(200, cur.w + 10); ui.toast('Perfect ×' + perfect + '! Block grows'); } } else { perfect = 0; if (cur.x < t.x) fall.push({ x: cur.x, w: t.x - cur.x, y: 0, vy: 0 }); else fall.push({ x: hi, w: cur.x + cur.w - hi, y: 0, vy: 0 }); cur.x = lo; cur.w = ov; }
    tower.push({ x: cur.x, w: cur.w, h: tower.length }); score++; if (score > best) { best = score; store.set('stack.best', best); } show(); speed += .08; spawn();
  }
  function end() { over = true; ui.record(false, { metric: score, label: 'Highest tower' }); ui.status('Tower fell at height ' + score); setTimeout(() => ui.lose('Game over', `<p>Your tower is <b>${score}</b> blocks high${score >= best && score > 0 ? ' — a new best!' : ''}</p>`), 500); }
  function loop() {
    if (!over) { cur.x += dir * speed; if (cur.x + cur.w > W) { cur.x = W - cur.w; dir = -1; } if (cur.x < 0) { cur.x = 0; dir = 1; } }
    fall.forEach(f => { f.vy += .6; f.y += f.vy; }); fall = fall.filter(f => f.y < H); draw(); raf = requestAnimationFrame(loop);
  }
  function draw() {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `hsl(${(score * 8) % 360} 60% 22%)`); g.addColorStop(1, '#0b0c1e'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const base = H - 40, shift = Math.max(0, (tower.length - 12) * BH), col = i => `hsl(${(i * 14 + 200) % 360} 70% 55%)`;
    tower.forEach((b, i) => { if (!i) { ctx.fillStyle = '#cfd8dc'; ctx.fillRect(b.x, base, b.w, BH); return; } ctx.fillStyle = col(i); ctx.fillRect(b.x, base - i * BH + shift, b.w, BH - 2); });
    fall.forEach(f => { ctx.fillStyle = col(tower.length); ctx.fillRect(f.x, base - tower.length * BH + shift + f.y, f.w, BH - 2); });
    if (!over) { ctx.fillStyle = col(tower.length); ctx.fillRect(cur.x, base - tower.length * BH + shift, cur.w, BH - 2); }
    ctx.fillStyle = '#fff'; ctx.font = '700 40px system-ui'; ctx.textAlign = 'center'; ctx.fillText(score, W / 2, 56);
  }
  cv.addEventListener('pointerdown', drop); document.addEventListener('keydown', e => { if (e.target.closest && e.target.closest('select,input')) return; if (e.key === ' ') { e.preventDefault(); drop(); } });
  window.__st = { drop, get cur() { return cur; }, get tower() { return tower; }, get score() { return score; }, get over() { return over; }, place(x) { cur.x = x; } };
  ui.onNew(newGame); newGame();
};
