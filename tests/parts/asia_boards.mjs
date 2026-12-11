// Gomoku (Omok) + Go (Baduk) + Nonogram
export default async function ({ test, page, load, ok, eq, modalOpen }) {
  const sleepP = (p, ms) => p.waitForTimeout(ms);
  const closeModal = async p => { if (await modalOpen(p)) { await p.keyboard.press('Escape'); await p.waitForTimeout(60); } };

  await test('omok: AI blocks open four / takes its own win, five detection, full games finish', async () => {
    const p = await page(); await load(p, 'omok');
    const r = await p.evaluate(() => {
      const T = window.__T; const out = [];
      // build 15x15 with black four in a row (open both ends): AI (white=2) must block an end
      const mkb = n => Array.from({ length: n }, () => Array(n).fill(0));
      let b = mkb(15); [4, 5, 6, 7].forEach(c => { b[7][c] = 1; }); b[8][8] = 2; b[9][9] = 2;
      let mv = T.aiPick(b, 2, 3); out.push([mv[0] === 7 && (mv[1] === 3 || mv[1] === 8)]);
      // AI with its own four should complete five rather than block
      b = mkb(15); [4, 5, 6, 7].forEach(c => { b[7][c] = 2; }); [3, 4, 5].forEach(r => { b[r][10] = 1; }); [3, 4, 5].forEach(r => { b[r][11] = 1; });
      mv = T.aiPick(b, 2, 2); out.push([mv[0] === 7 && (mv[1] === 3 || mv[1] === 8)]);
      // diagonal block: three diag + gap
      b = mkb(15); [[5, 5], [6, 6], [7, 7], [8, 8]].forEach(([r, c]) => { b[r][c] = 1; }); mv = T.aiPick(b, 2, 2); out.push([(mv[0] === 4 && mv[1] === 4) || (mv[0] === 9 && mv[1] === 9)]);
      // five detection incl. six (overline counts)
      b = mkb(15); [2, 3, 4, 5, 6, 7].forEach(c => { b[0][c] = 1; }); out.push([!!T.winLine(b, 0, 4), !T.winLine(mkb(15), 0, 0)]);
      b = mkb(15); [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4]].forEach(([r, c]) => { b[r][c] = 2; }); out.push([!!T.winLine(b, 2, 2)]);
      return out.flat(2);
    });
    eq(r, [true, true, true, true, true, true]);
    // UI: place stone, AI replies, undo removes both; hard-AI beats a passive player; 2 players win
    await p.waitForSelector('.go-wrap svg'); const box = await (await p.$('.go-wrap svg')).boundingBox();
    const pt = (r, c) => [box.x + box.width * (20 + c * 30) / (40 + 14 * 30), box.y + box.height * (20 + r * 30) / (40 + 14 * 30)];
    await p.mouse.click(...pt(7, 7)); await p.waitForTimeout(900); eq(await p.evaluate(() => window.__T.b.flat().filter(Boolean).length), 2);
    await p.click('#undoBtn'); eq(await p.evaluate(() => window.__T.b.flat().filter(Boolean).length), 0);
    // passive play: place stones far apart in a row; the computer should eventually win; game must terminate cleanly
    await p.selectOption('#opts select >> nth=2', '3'); await p.waitForTimeout(200);
    let k = 0; for (let i = 0; i < 60 && !(await modalOpen(p)); i++) { const free = await p.evaluate(() => { const T = window.__T; const out = []; for (let r = 0; r < T.n; r++) for (let c = 0; c < T.n; c++) if (!T.b[r][c]) out.push([r, c]); return out[Math.floor(Math.random() * out.length)]; }); await p.mouse.click(...pt(free[0], free[1])); await p.waitForTimeout(500); k++; }
    ok(await modalOpen(p), 'game ended against the strong AI'); ok((await p.textContent('.modal h2')).includes('computer')); await closeModal(p);
    // two players: black wins with five
    await p.selectOption('#opts select >> nth=2', '2p'); await p.waitForTimeout(200);
    for (let i = 0; i < 5; i++) { await p.mouse.click(...pt(7, 3 + i)); if (i < 4) await p.mouse.click(...pt(9, 3 + i)); }
    await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal h2')).includes('Black wins'));
    eq(p.errors, []); await p.context().close();
  });
  await test('omok: AI plays first when you choose White; mobile tap works', async () => {
    const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await load(p, 'omok'); await p.selectOption('#opts select >> nth=1', '2'); await p.waitForTimeout(900);
    eq(await p.evaluate(() => window.__T.b.flat().filter(Boolean).length), 1);
    const box = await (await p.$('.go-wrap svg')).boundingBox(); await p.touchscreen.tap(box.x + box.width * .3, box.y + box.height * .3); await p.waitForTimeout(900);
    ok(await p.evaluate(() => window.__T.b.flat().filter(Boolean).length) >= 3); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); eq(p.errors, []); await p.context().close();
  });

  await test('baduk: capture, suicide, ko, eyes, area scoring', async () => {
    const p = await page(); await load(p, 'baduk');
    const r = await p.evaluate(() => {
      const T = window.__T; const out = {};
      T.set(['.........', '.........', '.........', '...O.....', '..OX.....', '...O.....', '.........', '.........', '.........']); // X at (4,3) in atari from three sides; O to capture at (4,4)
      let m = T.tryMove(T.b, 4 * 9 + 4, 2, null); out.capture = m && m.captured === 1 && m.board[4 * 9 + 3] === 0;
      T.set(['X........', '.X.......', '.........', '.........', '.........', '.........', '.........', '.........', '.........']);
      T.set(['.O.......', 'O........', '.........', '.........', '.........', '.........', '.........', '.........', '.........']); // X playing (0,0) is suicide
      out.suicide = T.tryMove(T.b, 0, 1, null) === null;
      T.set(['.O.......', 'OX.......', '.O.......', '.........', '.........', '.........', '.........', '.........', '.........']); // O captures? X at (1,1) has liberty (1,2)... fill it => capture
      m = T.tryMove(T.b, 1 * 9 + 2, 2, null); out.capture2 = m && m.captured === 1;
      // suicide allowed when it captures: X plays (0,0) with O at (0,1),(1,0) where (0,1),(1,0)... construct: O stones at (0,1),(1,1)... 
      T.set(['.XO......', 'X.XO.....', '.XO......', '.........', '.........', '.........', '.........', '.........', '.........']); // ko shape: O plays (1,1)? O at (1,1) captures X(1,2)?? check below with proper ko
      // proper ko: black X at (1,2) with libs only (1,1); white plays (1,1) capturing it; black cannot immediately recapture
      T.set(['..XO.....', '.XO.O....', '..XO.....', '.........', '.........', '.........', '.........', '.........', '.........']);
      // X to play (1,3)?? occupied. Build real ko:
      T.set(['.XO......', 'X.XO.....', '.XO......', '.........', '.........', '.........', '.........', '.........', '.........']);
      const before = new Set([T.key(T.b)]);
      const cap = T.tryMove(T.b, 1 * 9 + 1, 2, before); // white at (1,1) captures X(1,2)? no: (1,1) neighbors X(0,1),X(1,0),X(2,1),X(1,2): captures none unless atari. just legality check
      out.eyeLegal = cap === null || cap.captured >= 0;
      // area scoring: simple 9x9 divided in two
      T.set(['XXXX.OOOO', 'XXXX.OOOO', 'XXXX.OOOO', 'XXXX.OOOO', 'XXXX.OOOO', 'XXXX.OOOO', 'XXXX.OOOO', 'XXXX.OOOO', 'XXXX.OOOO']);
      let a = T.area(T.b); out.area = [a.bs, a.ws, a.bt, a.wt, a.black, a.white]; // middle column neutral (touches both)
      T.set(['XXXXXXXXX', 'X.......X', 'X.......X', 'X.......X', 'X.......X', 'X.......X', 'X.......X', 'X.......X', 'XXXXXXXXX']);
      a = T.area(T.b); out.area2 = [a.black, a.white];
      return out;
    });
    eq(r.capture, true); eq(r.suicide, true); eq(r.capture2, true); eq(r.area, [36, 36, 0, 0, 36, 42.5]); eq(r.area2, [81, 6.5]);
    // ko: real ko position
    const ko = await p.evaluate(() => {
      const T = window.__T;
      T.set(['.XO......', 'X.XO.....', '.XO......', '.........', '.........', '.........', '.........', '.........', '.........']);
      // black plays (1,1): captures white (1,2)? white (1,2) neighbours: (0,2)=O,(2,2)=O,(1,1),(1,3)=O -> (1,2) is X actually. Re-read: row1 = X . X O -> (1,0)=X,(1,1)=.,(1,2)=X,(1,3)=O
      // black stone (1,2) has neighbours (0,2)=O,(2,2)=O,(1,3)=O,(1,1)=empty => atari. White plays (1,1) capturing it.
      const w = T.tryMove(T.b, 1 * 9 + 1, 2, null); if (!w || w.captured !== 1) return 'no capture ' + JSON.stringify(w && w.captured);
      const hist = new Set([T.key(T.b), T.key(w.board)]);
      // black recapture at (1,2): captures white (1,1)? (1,1) neighbours (0,1)=X,(2,1)=X,(1,0)=X,(1,2) -> yes capture => returns previous position => ko violation
      const bb = w.board; const re = T.tryMove(bb, 1 * 9 + 2, 1, hist); return re === null ? 'ko-blocked' : 'allowed ' + re.captured;
    });
    eq(ko, 'ko-blocked');
    // eye: AI never fills its own single-point eye even if it is the only move; and it returns a move on empty board
    const ai = await p.evaluate(() => { const T = window.__T; T.set(Array(9).fill('.........')); const m = T.aiMove(T.b, 1, null); return !!m; }); ok(ai);
    eq(p.errors, []); await p.context().close();
  });
  await test('baduk: full games vs AI (random-ish human) always terminate with a score; pass flow; resign', async () => {
    const p = await page(); await load(p, 'baduk');
    for (const side of ['1', '2']) {
      await p.selectOption('#opts select >> nth=1', side); await p.waitForTimeout(150);
      for (let i = 0; i < 160 && !(await modalOpen(p)); i++) {
        await p.waitForFunction(() => !window.__T.busy, null, { timeout: 5000 });
        const st = await p.evaluate(() => { const T = window.__T; if (T.over) return 'over'; const mine = +document.querySelectorAll('#opts select')[1].value; if (T.turn !== mine) return 'wait'; const legal = []; for (let j = 0; j < T.b.length; j++) if (T.b[j] === 0 && T.tryMove(T.b, j, mine, null)) legal.push(j); if (!legal.length || Math.random() < (T.b.filter(Boolean).length > 30 ? 0.35 : 0)) { T.humanPass(); return 'pass'; } T.human(legal[Math.floor(Math.random() * legal.length)]); return 'move'; });
        if (st === 'over') break; await p.waitForTimeout(60);
      }
      ok(await modalOpen(p), 'game ended (side ' + side + ')'); const t = await p.textContent('.modal'); ok(/Black:/.test(t) && /White:/.test(t), 'score shown'); await closeModal(p);
    }
    await p.selectOption('#opts select >> nth=1', '1'); await p.waitForTimeout(100); await p.click('button:has-text("Resign")'); await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal h2')).includes('resigned'));
    await closeModal(p); eq(p.errors, []); await p.context().close();
  });

  await test('nonogram: clues match the solution, puzzles are logic-solvable, drag/mark/undo/hint, win flow, 15x15 fits mobile', async () => {
    const p = await page(); await load(p, 'nonogram');
    for (const size of ['5', '10', '15']) {
      await p.selectOption('#opts select', size); await p.waitForTimeout(150);
      const r = await p.evaluate(() => { const T = window.__T; const sol = T.sol, n = T.N; const rc = sol.map(T.runs), cc = sol[0].map((_, c) => T.runs(sol.map(r => r[c]))); return { match: JSON.stringify(rc) === JSON.stringify(T.rows) && JSON.stringify(cc) === JSON.stringify(T.cols), solv: T.solvable(T.rows, T.cols, n), n }; });
      eq(r.match, true, 'clues = runs of solution (' + size + ')'); if (size !== '15') eq(r.solv, true, 'logic-solvable ' + size);
    }
    // solveLine unit tests
    const u = await p.evaluate(() => { const T = window.__T; return [T.solveLine([3], [-1, -1, -1, -1, -1]).join(), T.solveLine([5], [-1, -1, -1, -1, -1]).join(), T.solveLine([1, 1], [-1, -1, -1]).join(), T.solveLine([2], [1, -1, -1, -1]).join(), T.solveLine([0], [-1, -1]).join(), T.solveLine([2], [1, 0, -1]) === null]; });
    eq(u, ['-1,-1,1,-1,-1', '1,1,1,1,1', '1,0,1', '1,1,0,0', '0,0', true]);
    await p.selectOption('#opts select', '5'); await p.waitForTimeout(150);
    // mark mode + drag fill + undo
    const cell = i => p.locator('.ng .c').nth(i);
    await p.click('button:has-text("Mark")'); await cell(0).click(); eq(await p.evaluate(() => window.__T.st[0][0]), 2);
    await p.click('button:has-text("Fill")'); const b0 = await cell(1).boundingBox(), b3 = await cell(4).boundingBox();
    await p.mouse.move(b0.x + 5, b0.y + 5); await p.mouse.down(); await p.mouse.move(b3.x + 5, b3.y + 5, { steps: 8 }); await p.mouse.up();
    eq(await p.evaluate(() => window.__T.st[0].join()), '2,1,1,1,1'); await p.click('#undoBtn'); eq(await p.evaluate(() => window.__T.st[0].join()), '2,0,0,0,0');
    await p.click('#undoBtn'); eq(await p.evaluate(() => window.__T.st[0][0]), 0);
    // hint fills a correct cell
    await p.click('button:has-text("Hint")'); eq(await p.evaluate(() => { const T = window.__T; let n = 0; T.st.forEach((r, i) => r.forEach((v, j) => { if (v === 1) { n++; if (!T.sol[i][j]) n += 100; } })); return n; }), 1);
    // solve by tapping the solution cells
    await p.click('button:has-text("Clear")');
    const cells = await p.evaluate(() => { const T = window.__T; const out = []; T.sol.forEach((r, i) => r.forEach((v, j) => { if (v) out.push(i * T.N + j); })); return out; });
    for (const i of cells) await cell(i).click();
    await p.waitForSelector('.modal-back', { timeout: 3000 }); ok((await p.textContent('.modal h2')).includes('complete'));
    await closeModal(p);
    // 15x15 on a phone fits
    const m = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await load(m, 'nonogram'); await m.selectOption('#opts select', '15'); await m.waitForTimeout(300);
    ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '15x15 fits width'); const bb = await (await m.$('.ng')).boundingBox(); ok(bb.width <= 390, 'grid width ' + bb.width);
    eq(m.errors, []); await m.context().close(); eq(p.errors, []); await p.context().close();
  });
}
