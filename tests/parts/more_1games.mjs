// Checkers, Mancala, Peg Solitaire — rules engines, AI games, UI; plus online rooms for Checkers and Mancala
export default async function ({ test, page, load, ok, eq, modalOpen, BASE, browser }) {
  const attach = p => { p.errors = []; p.on('pageerror', e => p.errors.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') p.errors.push('console: ' + m.text()); }); return p; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  await test('checkers: opening moves, forced capture, multi-jump, promotion ends the jump, no-move loss', async () => {
    const p = await page(); await load(p, 'checkers');
    const r = await p.evaluate(() => {
      const C = window.__ck, E = () => Array.from({ length: 8 }, () => Array(8).fill(0)); const out = {};
      out.open1 = C.movesFor(C.b, 1).length; out.open2 = C.movesFor(C.b, 2).length; out.openJumps = C.movesFor(C.b, 1).some(m => m.caps.length);
      // forced capture: red man at (5,2), white at (4,3), (3,4) empty; another red man could step but must not
      let b = E(); b[5][2] = 1; b[4][3] = 2; b[7][0] = 1; out.forced = C.movesFor(b, 1).map(m => m.path.map(x => x.join(',')).join('>'));
      // multi-jump: red at (7,0); whites at (6,1),(4,3),(2,5) with landing squares empty
      b = E(); b[7][0] = 1; b[6][1] = 2; b[4][3] = 2; b[2][5] = 2; const mj = C.movesFor(b, 1); out.multi = mj.map(m => m.path.length + ':' + m.caps.length + ':' + m.end.join(','));
      const after = C.applyM(b, mj[0]); out.afterWhites = after.flat().filter(v => v === 2).length;
      // promotion ends jump: red man jumps into row 0 and cannot continue even if a further jump exists for a king
      b = E(); b[2][1] = 1; b[1][2] = 2; b[1][4] = 2; b[2][3] = 0; const pm = C.movesFor(b, 1); out.promo = pm.map(m => m.caps.length + ':' + m.end.join(',')); out.promoKing = C.applyM(b, pm[0])[0][3] === 3;
      // king moves backwards; man does not
      b = E(); b[4][3] = 3; out.kingMoves = C.movesFor(b, 1).length; b = E(); b[4][3] = 1; out.manMoves = C.movesFor(b, 1).length;
      // a side with no pieces / no moves has no legal moves
      b = E(); b[0][1] = 1; out.none = C.movesFor(b, 2).length; return out;
    });
    eq([r.open1, r.open2, r.openJumps], [7, 7, false]); eq(r.forced, ['5,2>3,4']);
    ok(r.multi.length >= 1 && r.multi[0].startsWith('4:3'), 'full 3-jump found: ' + r.multi); eq(r.afterWhites, 0); ok(r.promo.every(x => x.startsWith('1:')), 'promotion stops at one capture ' + r.promo); eq(r.promoKing, true);
    eq([r.kingMoves, r.manMoves], [4, 2]); eq(r.none, 0); eq(p.errors, []); await p.context().close();
  });
  await test('checkers: full games vs AI (random human) terminate; piece counts only fall; UI selects and moves', async () => {
    for (const lvl of ['2', '4']) {
      const p = await page(); await load(p, 'checkers'); await p.selectOption('#opts select', lvl); await p.waitForTimeout(100);
      let prev = 24, n = 0;
      for (let i = 0; i < 1500 && !(await modalOpen(p)); i++) {
        const st = await p.evaluate(() => { const C = window.__ck; if (C.turn !== 1) return null; const ms = C.movesFor(C.b, 1); if (!ms.length) return null; const m = ms[Math.floor(Math.random() * ms.length)]; return { f: m.path[0], t: m.end, total: C.b.flat().filter(Boolean).length }; });
        if (st) { ok(st.total <= prev, 'pieces never increase'); prev = st.total; n++; await p.evaluate(({ f, t }) => { const btn = i => document.querySelectorAll('.ck button')[i]; btn(f[0] * 8 + f[1]).click(); btn(t[0] * 8 + t[1]).click(); }, st); }
        await p.waitForTimeout(8);
      }
      ok(await modalOpen(p), 'game level ' + lvl + ' ended after ' + n + ' human moves'); eq(p.errors, []); await p.context().close();
    }
  });
  await test('mancala: sowing, extra turn, capture, end-of-game sweep, 48 seeds conserved, full games', async () => {
    const p = await page(); await load(p, 'mancala');
    const r = await p.evaluate(() => {
      const M = window.__mc, out = {}; const start = [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];
      let x = M.sow(start, 1, 2); out.extra = x.extra; out.s1 = x.s.slice(0, 7).join(',');   // pit 2 → ends in store 6
      x = M.sow(start, 1, 0); out.noExtra = x.extra; out.skipStore2 = M.sow([0, 0, 0, 0, 0, 9, 0, 1, 1, 1, 1, 1, 1, 0], 1, 5).s[13];
      // capture: last seed in empty own pit with seeds opposite
      let s = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0]; x = M.sow(s, 1, 0); out.cap = x.cap; out.storeAfterCap = x.s[6];
      // opponent store skipped for player 1 / player 2
      s = [0, 0, 0, 0, 0, 14, 0, 1, 1, 1, 1, 1, 1, 0]; x = M.sow(s, 1, 5); out.p1skip13 = x.s[13]; s = [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 14, 0]; x = M.sow(s, 2, 12); out.p2skip6 = x.s[6];
      out.fin = M.finish([0, 0, 0, 0, 0, 0, 20, 1, 1, 1, 1, 1, 1, 22]).join(',');
      // random playouts conserve 48
      let bad = 0; for (let g = 0; g < 200; g++) { let st = start.slice(), p_ = 1, n = 0; while (n++ < 300) { const mv = M.legal(st, p_); if (!mv.length || M.legal(st, 3 - p_).length === 0 && false) break; const i = mv[Math.floor(Math.random() * mv.length)]; const r = M.sow(st, p_, i); st = r.s; if (st.reduce((a, b) => a + b, 0) !== 48) bad++; if (M.legal(st, 1).length === 0 || M.legal(st, 2).length === 0) break; p_ = r.extra ? p_ : 3 - p_; } }
      out.bad = bad; return out;
    });
    eq(r.extra, true); eq(r.s1, '4,4,0,5,5,5,1'); eq(r.noExtra, false); eq(r.skipStore2, 0); eq(r.cap, 6); eq(r.storeAfterCap, 6); eq(r.p1skip13, 0); eq(r.p2skip6, 0);
    eq(r.fin, '0,0,0,0,0,0,20,0,0,0,0,0,0,28'); eq(r.bad, 0);
    for (const lvl of ['3', '6']) {
      const q = await page(); await load(q, 'mancala'); await q.selectOption('#opts select', lvl); await q.waitForTimeout(100);
      for (let i = 0; i < 300 && !(await modalOpen(q)); i++) { const ok_ = await q.evaluate(() => { const ps = [...document.querySelectorAll('.mc .row:last-child .pit.ok')]; if (!ps.length) return false; ps[Math.floor(Math.random() * ps.length)].click(); return true; }); await q.waitForTimeout(ok_ ? 12 : 25); }
      ok(await modalOpen(q), 'mancala level ' + lvl + ' ended'); const tot = await q.evaluate(() => window.__mc.s.reduce((a, b) => a + b, 0)); eq(tot, 48); eq(q.errors, []); await q.context().close();
    }
    eq(p.errors, []); await p.context().close();
  });
  await test('peg solitaire: 33/37 holes, 4 first moves, jump removes the middle peg, undo, stuck → lose, solved → win', async () => {
    const p = await page(); await load(p, 'pegsolitaire');
    const r = await p.evaluate(() => { const P = window.__peg; let n = 0, first = 0; for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (P.g[r][c] !== -1) n++; for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (P.g[r][c] === 1) first += P.dests(r, c).length; return { holes: n, pegs: P.pegs(), first }; });
    eq(r, { holes: 33, pegs: 32, first: 4 });
    // play: tap (1,3) then (3,3) → jumps over (2,3)
    const btn = (r, c) => `.peg button >> nth=${r * 7 + c}`; await p.click(btn(1, 3)); await p.click(btn(3, 3));
    eq(await p.evaluate(() => [window.__peg.g[1][3], window.__peg.g[2][3], window.__peg.g[3][3], window.__peg.pegs()]), [0, 0, 1, 31]);
    await p.click('#undoBtn'); eq(await p.evaluate(() => window.__peg.pegs()), 32);
    // random playouts end stuck with pegs conserved (-1 each jump)
    const sim = await p.evaluate(() => { const P = window.__peg; let bad = 0, minLeft = 99; for (let g = 0; g < 300; g++) { document.querySelector('#newBtn').click(); let n = 32, k = 0; while (k++ < 40) { const all = []; for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (P.g[r][c] === 1) P.dests(r, c).forEach(d => all.push([[r, c], d])); if (!all.length) break; const [f, t] = all[Math.floor(Math.random() * all.length)]; const mr = (f[0] + t[0]) / 2, mc = (f[1] + t[1]) / 2; P.g[f[0]][f[1]] = 0; P.g[mr][mc] = 0; P.g[t[0]][t[1]] = 1; n--; if (P.pegs() !== n) bad++; } minLeft = Math.min(minLeft, P.pegs()); } return { bad, minLeft }; });
    eq(sim.bad, 0);
    // known winning finish: leave two pegs one jump from solved
    await p.evaluate(() => { const P = window.__peg; document.querySelector('#newBtn').click(); for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (P.g[r][c] === 1) P.g[r][c] = 0; P.g[1][3] = 1; P.g[2][3] = 1; P.g[3][3] = 0; });
    await p.click(btn(1, 3)); await p.click(btn(3, 3)); await p.waitForSelector('.modal-back', { timeout: 3000 }); ok((await p.textContent('.modal h2')).includes('Perfect'), 'perfect win in the centre');
    await p.keyboard.press('Escape'); await p.click('#newBtn'); await p.evaluate(() => { const P = window.__peg; for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (P.g[r][c] === 1) P.g[r][c] = 0; P.g[0][2] = 1; P.g[6][4] = 1; });
    await p.click(btn(0, 2)); await p.evaluate(() => window.__peg.check()); await p.waitForSelector('.modal-back', { timeout: 3000 }); ok((await p.textContent('.modal h2')).includes('No more'), 'stuck = game over');
    await p.keyboard.press('Escape'); await p.selectOption('#opts select', '37'); await p.waitForTimeout(100);
    eq(await p.evaluate(() => { let n = 0; for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (window.__peg.g[r][c] !== -1) n++; return [n, window.__peg.pegs()]; }), [37, 36]);
    eq(p.errors, []); await p.context().close();
  });

  // ---------- online ----------
  async function pair(id) {
    const h = attach(await (await browser.newContext({ viewport: { width: 1000, height: 900 } })).newPage()); const g = attach(await h.context().newPage());
    await h.goto(BASE + 'play.html?g=' + id); await h.waitForSelector('#opts select'); await h.selectOption('#opts select', 'online'); await h.waitForSelector('#netCreate'); await h.click('#netCreate'); await h.waitForSelector('#netCode');
    const code = await h.textContent('#netCode'); await g.goto(BASE + 'play.html?g=' + id + '&room=' + code); await g.waitForSelector('.netrow.ok', { timeout: 10000 }); await h.waitForSelector('.netrow.ok', { timeout: 10000 }); return { h, g };
  }
  await test('online checkers: board flips for the guest, moves + forced capture sync, wrong-turn clicks ignored', async () => {
    const { h, g } = await pair('checkers');
    const sq = (p, r, c, flip) => `.ck button >> nth=${flip ? (7 - r) * 8 + (7 - c) : r * 8 + c}`;
    // guest (white, flipped) cannot start
    await g.click(sq(g, 2, 1, true)); await g.click(sq(g, 3, 0, true)); await sleep(200); eq(await h.evaluate(() => window.__ck.b[3][0]), 0, 'guest first move ignored');
    // host red moves (5,0)→(4,1); guest sees it
    await h.click(sq(h, 5, 0)); await h.click(sq(h, 4, 1)); await sleep(500); eq(await g.evaluate(() => window.__ck.b[4][1]), 1, 'guest board updated');
    // guest white (2,3)→(3,2) then host must capture (4,1)x(3,2)→(2,3)
    await g.click(sq(g, 2, 3, true)); await g.click(sq(g, 3, 2, true)); await sleep(500);
    eq(await h.evaluate(() => window.__ck.movesFor(window.__ck.b, 1).every(m => m.caps.length > 0)), true, 'capture is compulsory');
    await h.click(sq(h, 4, 1)); await h.click(sq(h, 2, 3)); await sleep(600);
    eq(await g.evaluate(() => [window.__ck.b[3][2], window.__ck.b[2][3], window.__ck.b[4][1]]), [0, 1, 0], 'capture mirrored');
    eq(h.errors.concat(g.errors), []); await h.context().close();
  });
  await test('online mancala: moves sync, extra turn keeps the turn, result mirrored, board rotates for the guest', async () => {
    const { h, g } = await pair('mancala');
    await sleep(200); await g.click('.mc .row:last-child .pit >> nth=0'); await sleep(150); eq(await g.evaluate(() => window.__mc.s[7]), 4, 'guest cannot start');
    await h.click('.mc .row:last-child .pit >> nth=2'); await sleep(700); // pit 2 → ends in store: host goes again
    eq(await g.evaluate(() => [window.__mc.s[6], window.__mc.turn]), [1, 1], 'extra turn on both screens'); eq(await g.evaluate(() => document.querySelectorAll('.mc .row:last-child .pit.ok').length), 0, 'guest still waits');
    await h.click('.mc .row:last-child .pit >> nth=5'); await sleep(700); eq(await g.evaluate(() => window.__mc.turn), 2); ok((await g.textContent('#st')).includes('Your turn'));
    eq(await g.evaluate(() => window.__mc.s.join(',')), await h.evaluate(() => window.__mc.s.join(',')), 'identical positions');
    await g.evaluate(() => { const M = window.__mc; M.s = [0, 0, 0, 0, 0, 0, 22, 0, 0, 0, 0, 0, 1, 25]; }); await h.evaluate(() => { window.__mc.s = [0, 0, 0, 0, 0, 0, 22, 0, 0, 0, 0, 0, 1, 25]; });
    await g.click('.mc .row:last-child .pit >> nth=5'); await h.waitForSelector('.modal-back', { timeout: 4000 }); await g.waitForSelector('.modal-back', { timeout: 4000 });
    ok((await g.textContent('.modal h2')).includes('win')); ok((await h.textContent('.modal')).includes('opponent'));
    eq(h.errors.concat(g.errors), []); await h.context().close();
  });
}
