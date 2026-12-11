// Gameplay tests: the ten simple games
export default async function ({ test, page, load, ok, eq, clickBtn, modalOpen }) {
  const sum = a => a.reduce((x, y) => x + y, 0);
  const waitModal = (p, ms = 20000) => p.waitForSelector('.modal-back', { timeout: ms });
  const closeModal = async p => { await p.keyboard.press('Escape'); await p.waitForTimeout(50); };

  await test('2048: every effective move adds exactly one 2/4 tile; merges conserve the sum; undo restores', async () => {
    const p = await page({}, false); await load(p, '2048');
    const tiles = () => p.$$eval('.t48', e => e.map(x => +x.textContent));
    let prev = sum(await tiles()); eq((await tiles()).length, 2); let moved = 0;
    const keys = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'];
    for (let i = 0; i < 70; i++) {
      await p.keyboard.press(keys[Math.floor(Math.random() * 4)]); await p.waitForTimeout(175);
      const t = await tiles(); const s = sum(t); const d = s - prev;
      ok(d === 0 || d === 2 || d === 4, `sum change ${d} at move ${i}`); if (d) moved++; prev = s;
      ok(t.length <= 16 && t.every(v => v >= 2 && (v & (v - 1)) === 0), 'tile values are powers of two');
      const sc = +(await p.textContent('#rt b')); ok(sc >= 0);
    }
    ok(moved > 20, 'moved ' + moved);
    // undo
    const before = sum(await tiles()); let c = 0; for (const k of ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp']) { await p.keyboard.press(k); await p.waitForTimeout(175); if (sum(await tiles()) !== before) { c++; break; } }
    if (c) { await p.click('#undoBtn'); await p.waitForTimeout(120); eq(sum(await tiles()), before, 'undo restores the board'); }
    eq(p.errors, []); await p.context().close();
  });
  await test('2048: swipe gestures move tiles', async () => {
    const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }, false); await load(p, '2048');
    const pos0 = await p.$$eval('.t48', e => e.map(x => x.style.left + x.style.top).join());
    const box = await (await p.$('.g48')).boundingBox();
    for (const [dx, dy] of [[-120, 0], [0, 120], [120, 0], [0, -120]]) {
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(220);
    }
    ok((await p.$$eval('.t48', e => e.length)) > 2, 'tiles spawned after swipes'); eq(p.errors, []); await p.context().close();
  });

  await test('sudoku: generated puzzles have a unique solution (3 levels, fast)', async () => {
    const p = await page(); await load(p, 'sudoku');
    const r = await p.evaluate(() => { const out = []; for (const [lv, n] of [['easy', 40], ['medium', 32], ['hard', 26]]) for (let i = 0; i < 3; i++) { const t0 = performance.now(); const g = window.__sudoku.generate(n); const dt = performance.now() - t0; const u = window.__sudoku.solve(g.puz, 2, false); const clues = g.puz.filter(Boolean).length; const same = u.sol.every((v, k) => v === g.full[k]); out.push({ lv, unique: u.count === 1, same, clues, dt }); } return out; });
    for (const x of r) { ok(x.unique && x.same, 'unique ' + JSON.stringify(x)); ok(x.dt < 5000, 'slow ' + x.dt); }
    ok(r.filter(x => x.lv === 'easy').every(x => x.clues <= 42), 'easy clue count'); ok(r.filter(x => x.lv === 'hard').every(x => x.clues <= 32 && x.clues >= 17), 'hard clue count ' + JSON.stringify(r.filter(x => x.lv === 'hard').map(x => x.clues)));
    eq(p.errors, []); await p.context().close();
  });
  await test('sudoku: solve through the UI, conflicts highlight, notes, undo, hint', async () => {
    const p = await page(); await load(p, 'sudoku'); await p.waitForFunction(() => document.querySelectorAll('.sd button.g').length > 20);
    const grid = await p.$$eval('.sd button', e => e.map(b => (b.classList.contains('g') ? +b.textContent : 0)));
    const sol = await p.evaluate(g => window.__sudoku.solve(g, 1, false).sol, grid);
    const empties = grid.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
    // conflict: put a digit that already exists in the row of the first empty cell
    const i0 = empties[0], row = Math.floor(i0 / 9); const dup = grid.slice(row * 9, row * 9 + 9).find(v => v) ;
    await p.click(`.sd button >> nth=${i0}`); await p.keyboard.press(String(dup)); ok(await p.$(`.sd button.bad`), 'conflict highlighted');
    await p.keyboard.press('Backspace'); eq(await p.$$('.sd button.bad').then(a => a.length), 0, 'cleared conflict');
    // notes toggle then pencil two notes, then undo
    await p.keyboard.press('n'); await p.keyboard.press('1'); await p.keyboard.press('2'); ok((await p.$$eval('.sd .nt i', e => e.filter(x => x.textContent).length)) === 2, 'two pencil marks');
    await p.click('#undoBtn'); await p.click('#undoBtn'); eq(await p.$$eval('.sd .nt i', e => e.filter(x => x.textContent).length), 0, 'notes undone'); await p.keyboard.press('n');
    // hint on first empty
    await p.click('button:has-text("Hint")'); eq(await p.$eval(`.sd button >> nth=${i0}`, b => +b.textContent), sol[i0], 'hint filled right digit');
    for (const i of empties.slice(1)) { await p.click(`.sd button >> nth=${i}`); await p.keyboard.press(String(sol[i])); }
    await waitModal(p); ok((await p.textContent('.modal h2')).includes('Solved')); eq(p.errors, []); await p.context().close();
  });

  await test('minesweeper: safe first click, flags, chording, win, loss, levels', async () => {
    const p = await page(); await load(p, 'minesweeper');
    await p.click('.ms b >> nth=40'); const info = await p.evaluate(() => { const c = window.__T.cells; const nb = []; for (let d of [-10, -9, -8, -1, 0, 1, 8, 9, 10]) if (c[40 + d]) nb.push(c[40 + d].mine); return { mines: c.filter(x => x.mine).length, nbMines: nb.some(Boolean), open: c[40].open }; });
    eq(info.mines, 10); ok(!info.nbMines, 'first click and its neighbours are mine free'); ok(info.open);
    // chord: find an opened numbered cell and flag its mines
    const chord = await p.evaluate(() => {
      const T = window.__T, c = T.cells, R = T.R, C = T.C; const nbs = i => { const r = (i / C) | 0, k = i % C, o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const rr = r + a, cc = k + b; if (rr >= 0 && rr < R && cc >= 0 && cc < C) o.push(rr * C + cc); } return o; };
      for (let i = 0; i < c.length; i++) if (c[i].open && c[i].n > 0 && nbs(i).some(j => !c[j].open && !c[j].mine)) { nbs(i).forEach(j => { if (c[j].mine) T.flag(j); }); T.reveal(i); return nbs(i).every(j => c[j].open || c[j].mine); }
      return null;
    });
    ok(chord !== false, 'chording opened all safe neighbours');
    // win by opening everything safe
    await p.evaluate(() => { const T = window.__T; T.cells.forEach((c, i) => { if (!c.mine && !c.open) T.reveal(i); }); });
    await waitModal(p, 4000); ok((await p.textContent('.modal h2')).includes('Cleared')); const s = await p.evaluate(() => JSON.parse(localStorage.getItem('sel.stats.minesweeper'))); eq(s.won, 1); await closeModal(p);
    ok(await p.evaluate(() => localStorage.getItem('sel.ms.best.b')) !== null, 'best time stored');
    // loss
    await p.click('#newBtn'); await p.click('.ms b >> nth=0'); await p.evaluate(() => { const T = window.__T; const i = T.cells.findIndex(c => c.mine); T.reveal(i); }); ok(await p.evaluate(() => window.__T.over));
    // long-press flag (touch/mouse hold)
    await p.click('#newBtn'); const b = await (await p.$('.ms b >> nth=5')).boundingBox(); await p.mouse.move(b.x + 5, b.y + 5); await p.mouse.down(); await p.waitForTimeout(600); await p.mouse.up();
    eq(await p.evaluate(() => window.__T.cells[5].flag), true, 'long press flags'); ok((await p.textContent('#rt')).includes('9'), 'mine counter decreased');
    // levels
    await p.selectOption('#opts select', 'e'); await p.waitForTimeout(200); eq(await p.$$eval('.ms b', e => e.length), 480); await p.click('.ms b >> nth=200');
    eq(await p.evaluate(() => window.__T.cells.filter(c => c.mine).length), 99); eq(p.errors, []); await p.context().close();
  });

  await test('snake: wall hit ends the game, wrap mode survives, reverse input ignored, pause', async () => {
    const p = await page({}, false); await load(p, 'snake'); await p.selectOption('#opts select >> nth=0', '75'); await p.waitForTimeout(200);
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(100); // reverse of initial heading (right) is ignored but starts the game
    await p.keyboard.press(' '); await p.waitForTimeout(150); await p.keyboard.press(' ');
    await waitModal(p, 6000); ok((await p.textContent('.modal h2')).includes('Game over')); await closeModal(p);
    await p.selectOption('#opts select >> nth=1', 'wrap'); await p.waitForTimeout(300);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(2600); ok(!(await modalOpen(p)), 'wrap mode: still alive after crossing the edge');
    await p.keyboard.press('ArrowUp'); await p.waitForTimeout(300); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(1200);
    const sn = await p.evaluate(() => JSON.parse(localStorage.getItem('sel.stats.snake'))); ok(sn.played >= 1); eq(p.errors, []); await p.context().close();
  });

  await test('tetris: line clear scoring, hold, game over, rotation near walls', async () => {
    const p = await page({}, false); await load(p, 'tetris');
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(50); await p.keyboard.up('ArrowLeft');
    eq(await p.evaluate(() => window.__T.state), 'run');
    await p.evaluate(() => { const T = window.__T; for (let x = 0; x < 10; x++) if (x < 3 || x > 6) T.board[19][x] = 'J'; T.cur = { t: 'I', r: 0, x: 3, y: 18 }; });
    await p.keyboard.press(' '); await p.waitForTimeout(100);
    eq(await p.evaluate(() => [window.__T.lines, window.__T.score]), [1, 100], 'single line clear scores 100 at level 1');
    eq(await p.evaluate(() => window.__T.board[19].filter(Boolean).length), 0, 'row removed');
    // hold swaps the piece once per drop
    const t0 = await p.evaluate(() => window.__T.cur.t); await p.keyboard.press('c'); const t1 = await p.evaluate(() => window.__T.cur.t); await p.keyboard.press('c'); const t2 = await p.evaluate(() => window.__T.cur.t); eq(t2, t1, 'second hold in the same drop is ignored');
    // rotate all around against walls: pieces must stay inside the board and never overlap
    for (const side of ['ArrowLeft', 'ArrowRight']) { await p.keyboard.down(side); await p.waitForTimeout(700); await p.keyboard.up(side); for (let i = 0; i < 8; i++) await p.keyboard.press('ArrowUp'); const ok2 = await p.evaluate(() => { const T = window.__T; return !T.collide(T.cur); }); ok(ok2, 'piece valid after rotating at ' + side); }
    for (let i = 0; i < 40; i++) { await p.keyboard.press(' '); if (await modalOpen(p)) break; await p.waitForTimeout(15); }
    await waitModal(p, 4000); ok((await p.textContent('.modal h2')).includes('Game over')); eq(p.errors, []); await p.context().close();
  });

  await test('connect4: 2-player win; AI blocks a bottom-row threat; games vs AI finish', async () => {
    const p = await page({}, false); await load(p, 'connect4'); await p.selectOption('#opts select', '2p'); await p.waitForTimeout(200);
    for (const c of [0, 0, 1, 1, 2, 2, 3]) { await p.keyboard.press(String(c + 1)); await p.waitForTimeout(380); }
    await waitModal(p, 3000); ok((await p.textContent('.modal h2')).includes('Red wins')); await closeModal(p);
    await p.selectOption('#opts select', '5'); await p.waitForTimeout(300);
    for (const c of [0, 1, 2, 3]) { await p.keyboard.press(String(c + 1)); await p.waitForTimeout(1300); ok(!(await modalOpen(p)) || !(await p.textContent('.modal h2')).includes('win!'), 'AI must block'); if (await modalOpen(p)) break; }
    // unit checks on the board evaluator
    const u = await p.evaluate(() => { const b = Array.from({ length: 6 }, () => Array(7).fill(0)); [[5, 0], [4, 1], [3, 2], [2, 3]].forEach(([r, c]) => { b[r][c] = 1; }); const diag = !!window.__c4.winLine(b, 1); const b2 = Array.from({ length: 6 }, () => Array(7).fill(0)); [[5, 2], [5, 3], [5, 4], [5, 5]].forEach(([r, c]) => { b2[r][c] = 2; }); return [diag, !!window.__c4.winLine(b2, 2), !!window.__c4.winLine(b2, 1)]; });
    eq(u, [true, true, false]); eq(p.errors, []); await p.context().close();
    for (const lvl of ['1', '3']) {
      const q = await page({}, false); await load(q, 'connect4'); await q.selectOption('#opts select', lvl); await q.waitForTimeout(200);
      for (let i = 0; i < 60 && !(await modalOpen(q)); i++) { await q.keyboard.press(String(1 + Math.floor(Math.random() * 7))); await q.waitForTimeout(i < 8 ? 700 : 450); }
      ok(await modalOpen(q), 'game vs AI level ' + lvl + ' ended'); eq(q.errors, []); await q.context().close();
    }
  });

  await test('tictactoe: hard AI never loses, 2-player win, easy mode plays', async () => {
    const p = await page({}, false); await load(p, 'tictactoe');
    for (let g = 0; g < 14; g++) {
      for (let k = 0; k < 9 && !(await modalOpen(p)); k++) { const free = await p.$$('.ttt button:not(:disabled)'); if (!free.length) break; await free[Math.floor(Math.random() * free.length)].click().catch(() => {}); await p.waitForTimeout(520); }
      await waitModal(p, 3000); await clickBtn(p, '.modal button', 'Play again').catch(() => {}); await p.evaluate(() => { const b = [...document.querySelectorAll('.modal button')].find(x => x.textContent.includes('Play again')); if (b) b.click(); }); await p.waitForTimeout(200);
      if (g === 0) await p.waitForTimeout(0);
    }
    const s = await p.evaluate(() => JSON.parse(localStorage.getItem('sel.ttt.sess'))); eq(s.w, 0, 'the unbeatable AI never lost: ' + JSON.stringify(s)); ok(s.w + s.l + s.d >= 10);
    await p.selectOption('#opts select', '2p'); await p.waitForTimeout(250);
    const first = await p.textContent('#st'); const order = first.startsWith('X') ? [0, 3, 1, 4, 2] : [3, 0, 4, 1, 5];
    for (const i of order) { await p.click(`.ttt button >> nth=${i}`); await p.waitForTimeout(40); }
    await waitModal(p, 2000); ok(/wins/.test(await p.textContent('.modal h2'))); eq(p.errors, []); await p.context().close();
  });

  await test('memory: matching pairs stay, mismatches flip back, completing records a best', async () => {
    const p = await page({}, false); await load(p, 'memory');
    const faces = await p.$$eval('.mm button', b => b.map(x => x.dataset.f)); eq(faces.length, 16); eq(new Set(faces).size, 8);
    const a = faces.findIndex(f => f !== faces[0]); await p.click('.mm button >> nth=0'); await p.click(`.mm button >> nth=${a}`); await p.waitForTimeout(1200);
    eq(await p.$$eval('.mm button.f', e => e.length), 0, 'mismatch flipped back');
    const seen = new Map(); for (let i = 0; i < 16; i++) { if (!seen.has(faces[i])) seen.set(faces[i], []); seen.get(faces[i]).push(i); }
    for (const [, [i, j]] of seen) { await p.click(`.mm button >> nth=${i}`); await p.click(`.mm button >> nth=${j}`); await p.waitForTimeout(420); }
    await waitModal(p, 3000); ok((await p.textContent('.modal h2')).includes('found'));
    eq(await p.evaluate(() => localStorage.getItem('sel.mm.best.4x4')), '9', 'best = 1 wasted + 8 perfect moves');
    await closeModal(p); for (const [v, n] of [['4x5', 20], ['6x6', 36]]) { await p.selectOption('#opts select', v); await p.waitForTimeout(250); eq(await p.$$eval('.mm button', e => e.length), n); }
    eq(p.errors, []); await p.context().close();
  });

  await test('breakout: launches, bricks break, paddle follows pointer, no errors', async () => {
    const p = await page({}, false); await load(p, 'breakout');
    const box = await (await p.$('canvas')).boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height - 30); await p.keyboard.press(' ');
    const t0 = Date.now(); let x = 0;
    while (Date.now() - t0 < 9000) { x = (x + 37) % box.width; await p.mouse.move(box.x + x, box.y + box.height - 30); await p.waitForTimeout(25); }
    const info = await p.textContent('#rt'); ok(/Score/.test(info));
    const nonBlank = await p.evaluate(() => { const c = document.querySelector('canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] > 60) n++; return n; }); ok(nonBlank > 50, 'canvas drawn');
    eq(p.errors, []); await p.context().close();
  });

  await test('reversi: opening moves, flips, passes handled, full games finish', async () => {
    const p = await page({}, false); await load(p, 'reversi');
    const r = await p.evaluate(() => { const b = Array.from({ length: 8 }, () => Array(8).fill(0)); b[3][3] = 2; b[3][4] = 1; b[4][3] = 1; b[4][4] = 2; const ms = window.__rv.moves(b, 1).map(m => m.r + ',' + m.c).sort(); return { ms, flips: window.__rv.flips(b, 1, 2, 3).length, none: window.__rv.flips(b, 1, 0, 0).length }; });
    eq(r.ms, ['2,3', '3,2', '4,5', '5,4']); eq(r.flips, 1); eq(r.none, 0);
    for (const lvl of ['1', '3', '5']) {
      const q = await page({}, false); await load(q, 'reversi'); await q.selectOption('#opts select', lvl); await q.waitForTimeout(200);
      for (let i = 0; i < 70 && !(await modalOpen(q)); i++) { const hints = await q.$$('.rv button .h'); if (hints.length) await hints[Math.floor(Math.random() * hints.length)].evaluate(h => h.parentElement.click()); await q.waitForTimeout(lvl === '5' ? 1200 : 1000); }
      ok(await modalOpen(q), 'game level ' + lvl + ' ended'); const sc = await q.$$eval('#rt b', e => e.map(x => +x.textContent)); ok(sc[0] + sc[1] <= 64 && sc[0] + sc[1] >= 5, 'discs ' + sc); eq(q.errors, []); await q.context().close();
    }
    await p.context().close();
  });
}
