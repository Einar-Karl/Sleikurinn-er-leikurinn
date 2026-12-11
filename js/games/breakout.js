/* Breakout */
Game.start = function (ui) {
  const { el, store, rand, clamp } = SEL;
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.rules(`<p><b>Goal:</b> bounce the ball off your paddle to smash every brick without letting the ball fall.</p>
  <ul><li>Move the paddle with the <b>mouse</b>, <b>finger</b> or <b>← →</b> keys. Click / tap / <b>Space</b> launches the ball.</li>
  <li>Where the ball hits the paddle decides its angle — hit with the edge for a sharper bounce.</li>
  <li>Some bricks drop power-ups: <b>W</b> wide paddle, <b>M</b> multi-ball, <b>+</b> extra life.</li>
  <li>You have 3 lives. Clear the bricks to move on to a faster level.</li></ul>`);
  const W = 480, H = 620;
  const wrap = el('div', { class: 'board-wrap' }); const cv = el('canvas', { width: W, height: H }); wrap.append(cv); ui.root.append(wrap);
  cv.style.cssText = 'width:min(100%,480px);border-radius:12px;box-shadow:var(--shadow);touch-action:none;cursor:none';
  const ctx = cv.getContext('2d');
  const ROWC = ['#ff5252', '#ff9800', '#ffd740', '#69f0ae', '#40c4ff', '#7c4dff', '#ec407a', '#26a69a'];
  let paddle, balls, bricks, drops, score, lives, level, state, last, raf, acc, best = store.get('breakout.best', 0), wideT, baseSpeed, keys = {}, particles;

  function layout() {
    const rows = Math.min(8, 4 + level), cols = 10, mx = 20, bw = (W - 2 * mx) / cols, bh = 22; bricks = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (level % 3 === 2 && (c + r) % 5 === 0) continue; if (level % 3 === 0 && r % 2 && c % 3 === 1) continue;
      bricks.push({ x: mx + c * bw, y: 70 + r * (bh + 4), w: bw - 4, h: bh, c: ROWC[r % 8], pts: (rows - r) * 10 });
    }
  }
  function resetBall() { balls = [{ x: paddle.x, y: paddle.y - 10, vx: 0, vy: 0, stuck: true, r: 7 }]; }
  function newGame() {
    cancelAnimationFrame(raf); score = 0; lives = 3; level = 1; state = 'ready'; drops = []; particles = []; wideT = 0; acc = 0; baseSpeed = { easy: 4.3, medium: 5.2, hard: 6.4 }[ui.opt('lv')] || 5.2; ui.live = false;
    paddle = { x: W / 2, y: H - 36, w: 84, h: 12 }; layout(); resetBall(); show();
    ui.status('Move to aim, click / tap / Space to launch.'); last = performance.now(); raf = requestAnimationFrame(loop);
  }
  const show = () => ui.showScore([['Score', score], ['Lives', '❤'.repeat(Math.max(0, lives))], ['Level', level], ['Best', best]]);
  function launch() { if (state === 'ready') { state = 'run'; ui.markLive(); } const b = balls.find(b => b.stuck); if (b && state === 'run') { const s = speed(); const a = (Math.random() * .6 - .3); b.vx = s * Math.sin(a); b.vy = -s * Math.cos(a); b.stuck = false; } }
  const speed = () => baseSpeed + (level - 1) * .45;
  function step() {
    const pw = paddle.w * (wideT > 0 ? 1.6 : 1);
    if (keys.ArrowLeft) paddle.x -= 8; if (keys.ArrowRight) paddle.x += 8; paddle.x = clamp(paddle.x, pw / 2, W - pw / 2);
    if (wideT > 0) wideT--;
    for (const b of balls) {
      if (b.stuck) { b.x = paddle.x; b.y = paddle.y - 10; continue; }
      b.x += b.vx; b.y += b.vy;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); } if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); } if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
      if (b.vy > 0 && b.y + b.r >= paddle.y && b.y - b.r <= paddle.y + paddle.h && Math.abs(b.x - paddle.x) <= pw / 2 + b.r) {
        const hit = clamp((b.x - paddle.x) / (pw / 2), -1, 1), a = hit * 1.05, s = Math.min(speed() * 1.0 + 0.0, 11);
        b.vx = s * Math.sin(a); b.vy = -s * Math.cos(a); b.y = paddle.y - b.r;
      }
      for (let i = 0; i < bricks.length; i++) {
        const k = bricks[i], cx = clamp(b.x, k.x, k.x + k.w), cy = clamp(b.y, k.y, k.y + k.h), dx = b.x - cx, dy = b.y - cy;
        if (dx * dx + dy * dy <= b.r * b.r) {
          const ox = b.r + k.w / 2 - Math.abs(b.x - (k.x + k.w / 2)), oy = b.r + k.h / 2 - Math.abs(b.y - (k.y + k.h / 2));
          if (ox < oy) b.vx = -b.vx; else b.vy = -b.vy;
          bricks.splice(i, 1); score += k.pts; if (score > best) { best = score; store.set('breakout.best', best); }
          for (let q = 0; q < 6; q++) particles.push({ x: k.x + k.w / 2, y: k.y + k.h / 2, vx: (Math.random() - .5) * 4, vy: (Math.random() - .5) * 4, life: 24, c: k.c });
          if (Math.random() < .13) drops.push({ x: k.x + k.w / 2, y: k.y, t: ['W', 'M', 'W', 'M', '+'][rand(5)] });
          show(); break;
        }
      }
    }
    balls = balls.filter(b => b.y - b.r <= H);
    if (!balls.length) { lives--; show(); if (lives <= 0) return over(); state = 'ready'; resetBall(); ui.status('Ball lost! Launch when ready.'); }
    drops.forEach(d => { d.y += 2.6; });
    drops = drops.filter(d => { if (d.y > paddle.y - 8 && d.y < paddle.y + 20 && Math.abs(d.x - paddle.x) < pw / 2 + 10) { power(d.t); return false; } return d.y < H + 20; });
    particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life--; }); particles = particles.filter(p => p.life > 0);
    if (!bricks.length && state === 'run') { level++; ui.toast('Level ' + level + '!'); layout(); drops = []; state = 'ready'; resetBall(); show(); }
  }
  function power(t) {
    if (t === 'W') wideT = 60 * 14; else if (t === '+') { lives = Math.min(5, lives + 1); show(); }
    else if (t === 'M') { const src = balls.find(b => !b.stuck) || balls[0]; if (!src.stuck) { const s = Math.hypot(src.vx, src.vy); [-.5, .5].forEach(o => { const a = Math.atan2(src.vy, src.vx) + o; balls.push({ x: src.x, y: src.y, vx: s * Math.cos(a), vy: s * Math.sin(a), stuck: false, r: 7 }); }); } }
  }
  function over() { state = 'over'; ui.record(false, { metric: score, label: 'Best score' }); ui.status('Game over — score ' + score); setTimeout(() => ui.lose('Game over', `<p>Score <b>${score}</b> · reached level ${level}${score >= best && score > 0 ? '<br>🏆 New best!' : ''}</p>`), 300); }
  function loop(ts) {
    acc += Math.min(60, ts - last); last = ts;
    while (acc >= 16.67) { acc -= 16.67; if (state === 'run' || state === 'ready') step(); }
    draw(); raf = requestAnimationFrame(loop);
  }
  function draw() {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#171a3a'); g.addColorStop(1, '#0b0c1e'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    bricks.forEach(k => { ctx.fillStyle = k.c; ctx.beginPath(); ctx.roundRect(k.x, k.y, k.w, k.h, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(k.x + 2, k.y + 2, k.w - 4, 4); });
    particles.forEach(p => { ctx.globalAlpha = p.life / 24; ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 4, 4); }); ctx.globalAlpha = 1;
    const pw = paddle.w * (wideT > 0 ? 1.6 : 1); ctx.fillStyle = wideT > 0 ? '#69f0ae' : '#e8eaf6'; ctx.beginPath(); ctx.roundRect(paddle.x - pw / 2, paddle.y, pw, paddle.h, 6); ctx.fill();
    balls.forEach(b => { ctx.fillStyle = '#fff'; ctx.shadowColor = '#7c4dff'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; });
    drops.forEach(d => { ctx.fillStyle = d.t === '+' ? '#ff5252' : d.t === 'W' ? '#69f0ae' : '#40c4ff'; ctx.beginPath(); ctx.roundRect(d.x - 12, d.y - 9, 24, 18, 6); ctx.fill(); ctx.fillStyle = '#111'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(d.t, d.x, d.y + 5); });
    if (state === 'ready') { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = '600 18px system-ui'; ctx.textAlign = 'center'; ctx.fillText(level === 1 && score === 0 ? 'Click, tap or press Space to launch' : 'Ready — click to launch', W / 2, H / 2 + 80); }
  }
  const px = e => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left) * (W / r.width); };
  cv.addEventListener('pointermove', e => { paddle.x = px(e); }); cv.addEventListener('pointerdown', e => { paddle.x = px(e); launch(); });
  document.addEventListener('keydown', e => { if (e.target.closest && e.target.closest('select,input')) return; if (e.key === ' ') { e.preventDefault(); launch(); } if (e.key.startsWith('Arrow')) { e.preventDefault(); keys[e.key] = true; } });
  document.addEventListener('keyup', e => { keys[e.key] = false; });
  ui.onNew(newGame); newGame();
};
