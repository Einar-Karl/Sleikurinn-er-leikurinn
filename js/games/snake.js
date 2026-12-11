/* Snake */
Game.start = function (ui) {
  const { el, store, rand } = SEL;
  ui.rules(`<p><b>Goal:</b> eat as many apples as you can without hitting a wall (in Solid mode) or your own tail.</p>
  <ul><li>Steer with the <b>arrow keys</b> / <b>WASD</b>, <b>swipe</b>, or the on-screen buttons.</li>
  <li>Press <b>Space</b> to pause. Each apple makes the snake longer and a little faster.</li>
  <li><b>Wrap</b> mode lets you pass through the edges and appear on the opposite side.</li></ul>`);
  ui.option('speed', 'Speed', [['150', 'Slow'], ['110', 'Normal'], ['75', 'Fast']], '110');
  ui.option('walls', 'Walls', [['solid', 'Solid'], ['wrap', 'Wrap']], 'solid');
  const N = 20;
  const wrap = el('div', { class: 'board-wrap' }); const cv = el('canvas'); wrap.append(cv);
  const pad = el('div', { class: 'dpad touch-only' }, el('span'), el('button', { 'aria-label': 'Up', text: '▲', 'data-d': '0,-1' }), el('span'), el('button', { 'aria-label': 'Left', text: '◀', 'data-d': '-1,0' }), el('button', { 'aria-label': 'Down', text: '▼', 'data-d': '0,1' }), el('button', { 'aria-label': 'Right', text: '▶', 'data-d': '1,0' }));
  wrap.append(pad); ui.root.append(wrap);
  const ctx = cv.getContext('2d'); let cs = 20;
  let snake, dir, queue, apple, score, state, timer, best = store.get('snake.best', 0), speed, tick;
  function size() { const w = Math.min(480, Math.max(260, (ui.root.clientWidth || 360))); cs = Math.floor(w / N); cv.width = cv.height = cs * N; cv.style.width = cv.width + 'px'; draw(); }
  function newGame() {
    clearInterval(timer); speed = +ui.opt('speed') || 110; snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]; dir = { x: 1, y: 0 }; queue = []; score = 0; state = 'ready'; ui.live = false;
    placeApple(); ui.status('Press an arrow key, swipe, or tap a direction to start.'); show(); size();
  }
  function show() { ui.showScore([['Score', score], ['Best', best]]); }
  function placeApple() { do { apple = { x: rand(N), y: rand(N) }; } while (snake.some(s => s.x === apple.x && s.y === apple.y)); }
  function start() { if (state === 'ready') { state = 'run'; ui.markLive(); ui.status('Go!'); schedule(); } }
  function schedule() { clearInterval(timer); timer = setInterval(step, Math.max(45, speed - Math.floor(score / 50) * 4)); }
  function turn(dx, dy) {
    if (state === 'over') return; const last = queue.length ? queue[queue.length - 1] : dir;
    if ((last.x === -dx && last.y === -dy) || (last.x === dx && last.y === dy)) { start(); return; }
    if (queue.length < 3) queue.push({ x: dx, y: dy }); start();
  }
  function step() {
    if (state !== 'run') return;
    if (queue.length) dir = queue.shift();
    let nx = snake[0].x + dir.x, ny = snake[0].y + dir.y;
    if (ui.opt('walls') === 'wrap') { nx = (nx + N) % N; ny = (ny + N) % N; }
    else if (nx < 0 || ny < 0 || nx >= N || ny >= N) return die();
    const eat = nx === apple.x && ny === apple.y;
    const body = eat ? snake : snake.slice(0, -1);
    if (body.some(s => s.x === nx && s.y === ny)) return die();
    snake.unshift({ x: nx, y: ny });
    if (eat) { score += 10; if (snake.length >= N * N) { draw(); return die(true); } placeApple(); schedule(); } else snake.pop();
    if (score > best) { best = score; store.set('snake.best', best); }
    show(); draw();
  }
  function die(full) {
    state = 'over'; clearInterval(timer); draw(); ui.record(false, { metric: score, label: 'Best score' }); show();
    ui.status(full ? 'You filled the board!' : 'Game over — score ' + score);
    setTimeout(() => ui.lose(full ? 'Perfect game! 🐍' : 'Game over', `<p>You scored <b>${score}</b>${score >= best && score > 0 ? ' — a new best!' : ''}.</p>`), 250);
  }
  function draw() {
    if (!snake) return;
    const w = cs * N; ctx.clearRect(0, 0, w, w);
    const dark = document.documentElement.dataset.theme === 'dark';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { ctx.fillStyle = (x + y) % 2 ? (dark ? '#1f2a1f' : '#cfe8b8') : (dark ? '#243324' : '#c3e0a8'); ctx.fillRect(x * cs, y * cs, cs, cs); }
    ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc((apple.x + .5) * cs, (apple.y + .55) * cs, cs * .38, 0, 7); ctx.fill();
    ctx.fillStyle = '#43a047'; ctx.fillRect((apple.x + .45) * cs, apple.y * cs + 1, cs * .12, cs * .22);
    snake.forEach((s, i) => { ctx.fillStyle = i === 0 ? '#1b5e20' : (i % 2 ? '#2e7d32' : '#388e3c'); const r = i === 0 ? cs * .3 : cs * .22; roundRect(s.x * cs + 1, s.y * cs + 1, cs - 2, cs - 2, r); });
    const h = snake[0]; ctx.fillStyle = '#fff'; const ex = dir.x, ey = dir.y;
    [[-1, -1], [1, -1]].forEach(([a, b]) => { const px = (h.x + .5) * cs + (ey ? a * cs * .2 : ex * cs * .15), py = (h.y + .5) * cs + (ex ? a * cs * .2 : ey * cs * .15); ctx.beginPath(); ctx.arc(px, py, cs * .1, 0, 7); ctx.fill(); });
    if (state === 'ready' || state === 'pause') { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, w, w); ctx.fillStyle = '#fff'; ctx.font = `bold ${cs}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(state === 'pause' ? 'Paused' : 'Ready?', w / 2, w / 2); }
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill(); }
  const K = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };
  document.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('select,input')) return;
    if (e.key in K) { e.preventDefault(); turn(...K[e.key]); }
    else if (e.key === ' ' || e.key === 'p') { e.preventDefault(); if (state === 'run') { state = 'pause'; clearInterval(timer); draw(); } else if (state === 'pause') { state = 'run'; schedule(); } else if (state === 'ready') start(); }
  });
  pad.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); turn(...b.dataset.d.split(',').map(Number)); } });
  let sx, sy;
  cv.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  cv.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return; if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0); else turn(0, dy > 0 ? 1 : -1); });
  cv.style.touchAction = 'none';
  new ResizeObserver(size).observe(ui.root);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  ui.onNew(newGame); newGame();
};
