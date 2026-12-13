/* Carrom — flick the striker, pocket your coins before the computer pockets theirs; the queen must be covered */
Game.start = function (ui) {
  const { el, msg: T, lab } = SEL;
  ui.rules('');
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium', { ladder: ['easy', 'medium', 'hard'] });
  ui.css(`.cr{position:relative;margin:0 auto;touch-action:none;user-select:none;-webkit-user-select:none}
  .cr canvas{display:block;width:100%;height:auto;border-radius:10px;touch-action:none}
  .cr-row{display:flex;align-items:center;gap:10px;justify-content:center;margin:8px auto;max-width:520px}
  .cr-row input{flex:1;min-width:0;height:34px}
  .cr-hint{text-align:center;font-size:.92em;opacity:.85;margin:4px 0}`);
  // board units: 0..100 square playing area
  const B = 100, R = 1.6, RS = 2.2, PR = 3.2, BASE_Y = 82, BASE_X0 = 22, BASE_X1 = 78, FR = .97;
  const wrap = el('div', { class: 'cr' }), cv = document.createElement('canvas'); wrap.append(cv);
  const row = el('div', { class: 'cr-row', dir: 'ltr' }), slider = el('input', { type: 'range', min: String(BASE_X0), max: String(BASE_X1), step: '0.5', value: '50', 'aria-label': T('Move the striker') });
  row.append(el('span', { text: '◀' }), slider, el('span', { text: '▶' }));
  const hint = el('div', { class: 'cr-hint', text: T('Slide to place the striker, then pull back from it and let go to shoot.') });
  ui.root.append(wrap, row, hint);
  const ctx = cv.getContext('2d');
  const POCKETS = [[PR, PR], [B - PR, PR], [PR, B - PR], [B - PR, B - PR]];
  let g = 0, coins = [], striker = null, turn = 0, moving = false, aim = null, score = [0, 0], queenPending = -1, shot = null, over = false, shots = 0;
  // coin: {x,y,vx,vy,r,m,kind:'w'|'b'|'q'|'s',in:false}
  function rack() {
    coins = []; const cx = 50, cy = 50, d = R * 2.02;
    coins.push({ x: cx, y: cy, kind: 'q' });
    const ring1 = [], ring2 = [];
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ring1.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); }
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + (k % 2 ? 0 : 0), rr = k % 2 ? d * 1.732 : d * 2; ring2.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    ring1.forEach(([x, y], k) => coins.push({ x, y, kind: k % 2 ? 'b' : 'w' }));
    ring2.forEach(([x, y], k) => coins.push({ x, y, kind: [0, 3, 4, 7, 8, 11].includes(k) ? 'w' : 'b' }));
    coins.forEach(c => Object.assign(c, { vx: 0, vy: 0, r: R, m: 1, in: false }));
  }
  const placeStriker = (p, x) => { striker = { x, y: p === 0 ? BASE_Y : B - BASE_Y, vx: 0, vy: 0, r: RS, m: 2.2, kind: 's', in: false }; };
  const bodies = () => coins.concat(striker ? [striker] : []).filter(b => !b.in);
  const mine = p => p === 0 ? 'w' : 'b';
  // ---- physics ----
  function step(list, dt, onPocket) {
    for (const b of list) { if (b.in) continue; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < b.r) { b.x = b.r; b.vx = -b.vx * .8; } if (b.x > B - b.r) { b.x = B - b.r; b.vx = -b.vx * .8; }
      if (b.y < b.r) { b.y = b.r; b.vy = -b.vy * .8; } if (b.y > B - b.r) { b.y = B - b.r; b.vy = -b.vy * .8; }
      for (const [px, py] of POCKETS) if (Math.hypot(b.x - px, b.y - py) < PR) { b.in = true; b.vx = b.vy = 0; onPocket && onPocket(b); break; } }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], c = list[j]; if (a.in || c.in) continue; const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy), min = a.r + c.r;
      if (d > 0 && d < min) { const nx = dx / d, ny = dy / d, ov = (min - d) / 2; a.x -= nx * ov; a.y -= ny * ov; c.x += nx * ov; c.y += ny * ov;
        const rv = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny; if (rv < 0) { const jimp = -(1 + .92) * rv / (1 / a.m + 1 / c.m); a.vx -= jimp * nx / a.m; a.vy -= jimp * ny / a.m; c.vx += jimp * nx / c.m; c.vy += jimp * ny / c.m; } } }
    let any = false; for (const b of list) { if (b.in) continue; b.vx *= Math.pow(FR, dt * 60); b.vy *= Math.pow(FR, dt * 60); const sp = Math.hypot(b.vx, b.vy); if (sp < 1.2) { b.vx = b.vy = 0; } else any = true; } return any;
  }
  const clone = l => l.map(b => Object.assign({}, b));
  function simulate(list, maxT = 9) { const pocketed = []; const L = list; let t = 0; while (t < maxT) { let any = false; for (let s = 0; s < 4; s++) any = step(L, 1 / 240, b => pocketed.push(b)) || any; t += 1 / 60; if (!any) break; } return pocketed; }
  // ---- drawing ----
  let S = 360;
  function size() { const w = Math.min(ui.root.clientWidth || 360, 520); S = w; const dpr = 2; cv.width = cv.height = Math.round(w * dpr); cv.style.width = cv.style.height = w + 'px'; wrap.style.width = w + 'px'; draw(); }
  function draw() {
    const k = cv.width / B; ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#5b3719'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.setTransform(k, 0, 0, k, 0, 0);
    const gr = ctx.createRadialGradient(50, 50, 5, 50, 50, 75); gr.addColorStop(0, '#f6dcae'); gr.addColorStop(1, '#e2b97a'); ctx.fillStyle = gr; ctx.fillRect(.6, .6, B - 1.2, B - 1.2);
    ctx.strokeStyle = '#7a3e1a'; ctx.lineWidth = .35;
    ctx.beginPath(); ctx.arc(50, 50, 12, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(50, 50, 2.6, 0, 7); ctx.stroke();
    [[BASE_Y, 1], [B - BASE_Y, -1]].forEach(([y]) => { ctx.beginPath(); ctx.moveTo(BASE_X0, y - RS); ctx.lineTo(BASE_X1, y - RS); ctx.moveTo(BASE_X0, y + RS); ctx.lineTo(BASE_X1, y + RS); ctx.stroke(); ctx.fillStyle = '#c0392b'; [BASE_X0, BASE_X1].forEach(x => { ctx.beginPath(); ctx.arc(x, y, RS, 0, 7); ctx.fill(); }); });
    [[BASE_Y], [B - BASE_Y]].forEach(([x]) => { ctx.beginPath(); ctx.moveTo(x - RS, BASE_X0); ctx.lineTo(x - RS, BASE_X1); ctx.moveTo(x + RS, BASE_X0); ctx.lineTo(x + RS, BASE_X1); ctx.stroke(); });
    ctx.fillStyle = '#2b1a0e'; POCKETS.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, PR, 0, 7); ctx.fill(); });
    for (const b of bodies()) {
      ctx.beginPath(); ctx.arc(b.x + .25, b.y + .35, b.r, 0, 7); ctx.fillStyle = '#0004'; ctx.fill();
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fillStyle = b.kind === 'w' ? '#fbf3e0' : b.kind === 'b' ? '#2a2a2a' : b.kind === 'q' ? '#d32f2f' : '#3f8fd6'; ctx.fill();
      ctx.lineWidth = .25; ctx.strokeStyle = b.kind === 'b' ? '#777' : '#0006'; ctx.stroke(); ctx.beginPath(); ctx.arc(b.x, b.y, b.r * .55, 0, 7); ctx.stroke();
    }
    if (aim && striker && !moving) {
      const { dx, dy } = aim, p = Math.min(1, Math.hypot(dx, dy) / 25); ctx.setLineDash([1.2, 1]); ctx.strokeStyle = '#1565c0'; ctx.lineWidth = .4;
      ctx.beginPath(); ctx.moveTo(striker.x, striker.y); ctx.lineTo(striker.x - dx * 2.2, striker.y - dy * 2.2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = `hsl(${120 - p * 120},80%,45%)`; ctx.fillRect(4, 96, 30 * p, 2.2); ctx.strokeStyle = '#0006'; ctx.strokeRect(4, 96, 30, 2.2);
    }
  }
  // ---- turns ----
  const status = () => {
    const left = k => coins.filter(c => c.kind === k && !c.in).length;
    ui.showScore([['You', score[0]], ['Computer', score[1]], ['⚪', left('w')], ['⚫', left('b')]]);
    ui.status(over ? '' : turn === 0 ? T('Your turn — you play the white coins') : T('Computer is aiming…'));
  };
  function shoot(angle, power) { // power 0..1
    if (moving || !striker || over) return; const sp = 40 + power * 210; striker.vx = Math.cos(angle) * sp; striker.vy = Math.sin(angle) * sp; aim = null; moving = true; shots++; ui.markLive();
    shot = { pocketed: [] }; const my = g;
    if (window.__fast) { shot.pocketed = simulate(bodies()); moving = false; draw(); return afterShot(); }
    let last = performance.now();
    const loop = now => { if (my !== g) return; const dt = Math.min(.05, (now - last) / 1000); last = now; let any = false; const n = Math.ceil(dt * 240); for (let s = 0; s < n; s++) any = step(bodies(), dt / n, b => shot.pocketed.push(b)) || any; draw(); if (any) requestAnimationFrame(loop); else { moving = false; afterShot(); } };
    requestAnimationFrame(loop);
  }
  function returnCoin(kind) { const c = coins.find(x => x.kind === kind && x.in) || null; if (!c) return false; c.in = false; c.vx = c.vy = 0; c.x = 50; c.y = 50; nudgeFree(c); return true; }
  function nudgeFree(c) { for (let t = 0; t < 60; t++) { if (!bodies().some(b => b !== c && Math.hypot(b.x - c.x, b.y - c.y) < b.r + c.r)) return; const a = t * 2.4, r = 1 + t * .4; c.x = 50 + Math.cos(a) * r; c.y = 50 + Math.sin(a) * r; } }
  async function afterShot() {
    const p = turn, own = mine(p), opp = mine(1 - p), got = shot.pocketed;
    const foul = got.some(b => b.kind === 's'), ownN = got.filter(b => b.kind === own).length, oppN = got.filter(b => b.kind === opp).length, q = got.some(b => b.kind === 'q');
    let again = false;
    score[1 - p] += oppN; score[p] += ownN;
    if (foul) { if (q) returnCoin('q'); if (score[p] > 0 || ownN) { if (returnCoin(own)) score[p] = Math.max(0, score[p] - 1); } ui.toast(T('Foul — the striker went in. One of your coins comes back.'), 1800); if (queenPending === p) { returnCoin('q'); queenPending = -1; } }
    else {
      if (queenPending === p) { if (ownN) { score[p] += 3; ui.toast(T('Queen covered! +3'), 1500); } else { returnCoin('q'); ui.toast(T('Queen not covered — it goes back to the centre'), 1600); } queenPending = -1; }
      if (q) { if (ownN) { score[p] += 3; ui.toast(T('Queen covered! +3'), 1500); } else queenPending = p; }
      again = ownN > 0 || q;
    }
    const left = k => coins.filter(c => c.kind === k && !c.in).length;
    if ((left('w') === 0 || left('b') === 0) && queenPending < 0) {
      if (coins.find(c => c.kind === 'q' && !c.in)) { // the queen is still on the board: whoever cleared their colour last takes it
        const who = left('w') === 0 ? 0 : 1; score[who] += 3; coins.find(c => c.kind === 'q').in = true;
      }
      return finish();
    }
    if (!again) turn = 1 - turn; striker = null; setup();
  }
  function finish() {
    over = true; striker = null; draw(); status();
    const won = score[0] > score[1], html = `<p>${lab('You')} <b>${score[0]}</b> · ${lab('Computer')} <b>${score[1]}</b></p>`;
    ui.record(won, { metric: score[0], label: 'Best score' }); if (won) ui.win('You win! 🎉', html); else if (score[0] === score[1]) ui.lose('It’s a draw', html); else ui.lose('The computer wins', html);
  }
  function freeX(p, x) { const y = p === 0 ? BASE_Y : B - BASE_Y; const ok = xx => !coins.some(c => !c.in && Math.hypot(c.x - xx, c.y - y) < c.r + RS + .2); if (ok(x)) return x; for (let d = .5; d < 40; d += .5) { if (x + d <= BASE_X1 && ok(x + d)) return x + d; if (x - d >= BASE_X0 && ok(x - d)) return x - d; } return x; }
  function setup() {
    status(); if (over) return;
    if (turn === 0) { placeStriker(0, freeX(0, +slider.value)); slider.disabled = false; draw(); }
    else { slider.disabled = true; placeStriker(1, 50); draw(); const my = g; setTimeout(() => { if (my === g) aiShoot(); }, window.__fast ? 0 : 650); }
  }
  // ---- computer: try aimed shots in a silent simulation, keep the best ----
  function aiShoot() {
    const own = 'b', lv = ui.opt('lv'), tries = { easy: 18, medium: 45, hard: 90 }[lv] || 45, noise = { easy: .09, medium: .035, hard: .012 }[lv] || .035;
    let best = null; const targets = coins.filter(c => !c.in && (c.kind === own || c.kind === 'q'));
    for (let t = 0; t < tries; t++) {
      const x = freeX(1, BASE_X0 + Math.random() * (BASE_X1 - BASE_X0)), y = B - BASE_Y; let ang, pw;
      const tg = targets[Math.floor(Math.random() * targets.length)];
      if (tg && Math.random() < .85) { const [px, py] = POCKETS[Math.floor(Math.random() * 4)], d = Math.hypot(px - tg.x, py - tg.y), gx = tg.x - (px - tg.x) / d * (R + RS), gy = tg.y - (py - tg.y) / d * (R + RS); ang = Math.atan2(gy - y, gx - x); pw = Math.min(1, .25 + (Math.hypot(gx - x, gy - y) + d) / 160 + Math.random() * .2); }
      else { ang = Math.PI / 2 + (Math.random() - .5) * 2.4; pw = .4 + Math.random() * .6; }
      const sim = clone(coins.filter(c => !c.in)), st = { x, y, vx: 0, vy: 0, r: RS, m: 2.2, kind: 's', in: false }; const sp = 40 + pw * 210; st.vx = Math.cos(ang) * sp; st.vy = Math.sin(ang) * sp; sim.push(st);
      const got = simulate(sim, 6), val = got.reduce((a, b) => a + (b.kind === own ? 3 : b.kind === 'q' ? 2 : b.kind === 's' ? -6 : -2.5), 0);
      if (!best || val > best.val || (val === best.val && Math.random() < .3)) best = { val, x, ang, pw };
    }
    placeStriker(1, best.x); draw(); const my = g;
    setTimeout(() => { if (my === g) shoot(best.ang + (Math.random() - .5) * noise * 2, Math.max(.05, Math.min(1, best.pw + (Math.random() - .5) * noise * 3))); }, window.__fast ? 0 : 500);
  }
  // ---- your input ----
  const toBoard = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * B, (e.clientY - r.top) / r.height * B]; };
  let dragId = null;
  cv.addEventListener('pointerdown', e => { if (turn !== 0 || moving || over || !striker) return; e.preventDefault(); dragId = e.pointerId; cv.setPointerCapture(dragId); const [x, y] = toBoard(e); aim = { sx: x, sy: y, dx: 0, dy: 0 }; draw(); });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== dragId || !aim) return; const [x, y] = toBoard(e); aim.dx = x - striker.x; aim.dy = y - striker.y; draw(); });
  const release = e => { if (e.pointerId !== dragId || !aim) return; dragId = null; const { dx, dy } = aim, len = Math.hypot(dx, dy); if (len < 3) { aim = null; draw(); return; } shoot(Math.atan2(-dy, -dx), Math.min(1, len / 25)); };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', e => { if (e.pointerId === dragId) { dragId = null; aim = null; draw(); } });
  slider.addEventListener('input', () => { if (turn !== 0 || moving || over) return; placeStriker(0, freeX(0, +slider.value)); draw(); });
  function newGame() { g++; over = false; moving = false; aim = null; score = [0, 0]; queenPending = -1; shots = 0; turn = 0; ui.live = false; rack(); slider.value = '50'; setup(); }
  new ResizeObserver(() => size()).observe(ui.root);
  window.__cr = { get coins() { return coins; }, get striker() { return striker; }, get turn() { return turn; }, get score() { return score; }, get over() { return over; }, get moving() { return moving; }, shoot, simulate, step, clone, place: x => { slider.value = String(x); slider.dispatchEvent(new Event('input')); }, sink: kind => { const c = coins.find(x => x.kind === kind && !x.in); if (c) c.in = true; return c; } };
  ui.onNew(newGame); size(); newGame();
};
