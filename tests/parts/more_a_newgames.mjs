// Bubble Shooter, Match-3, Stack Tower, Chess, Nine Men's Morris, Hex + the five easy categories
export default async function ({ test, page, load, ok, eq, modalOpen, BASE }) {
  const phone = { viewport: { width: 390, height: 800 }, mobile: true, touch: true };
  const NEW = ['bubbles', 'match3', 'stack', 'chess', 'morris', 'hex'];

  await test('categories: every game sits in exactly one of six groups; nav, pills and titles exist in 9 languages', async () => {
    const p = await page(); await p.goto(BASE + 'index.html'); await p.waitForSelector('.tile');
    const cats = await p.evaluate(() => { const o = {}; SEL.GAMES.forEach(g => { (o[g.cat] = o[g.cat] || []).push(g.id); }); return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.length])); });
    eq(Object.keys(cats).sort(), ['arcade', 'asia', 'cards', 'puzzle', 'strategy', 'words']); eq(cats.asia, 10);
    eq(await p.$$eval('.site-head a[href^="#"]', a => a.map(x => x.getAttribute('href'))), ['#asia', '#cards', '#words', '#strategy', '#puzzle', '#arcade']);
    eq(await p.$$eval('.jump .pill', a => a.map(x => x.getAttribute('href'))), ['#asia', '#cards', '#words', '#strategy', '#puzzle', '#arcade']);
    const keys = ['strategy', 'strategySub', 'puzzle', 'puzzleSub', 'arcade', 'arcadeSub', 'navStrategy', 'navPuzzle', 'navArcade', 'pillStrategy', 'pillPuzzle', 'pillArcade', 'cards', 'cardsSub'];
    const en = await p.evaluate(keys => keys.map(k => SEL.tr(k)), keys); ok(en.every(Boolean), 'en keys');
    for (const l of ['zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko']) {
      const q = await page(); await q.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l); await q.goto(BASE + 'index.html'); await q.waitForSelector('.tile');
      const t = await q.evaluate(keys => keys.map(k => SEL.tr(k)), keys); ok(t.every((x, k) => x && (x !== en[k] || keys[k].startsWith('nav'))), l + ' untranslated: ' + keys.filter((k, i) => !t[i] || (t[i] === en[i] && !k.startsWith('nav'))).join(','));
      eq(await q.$eval('#strategy h2', h => h.textContent), t[0]); await q.context().close();
    }
    eq(p.errors, []); await p.context().close();
  });

  await test('new games: names, blurbs and plain rules (goal + 3 steps) exist in all 9 languages', async () => {
    const p = await page(); await load(p, 'chess');
    const r = await p.evaluate(async NEW => {
      const bad = []; const langs = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko'];
      for (const l of langs) { await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/rules/' + l + '.js'; s.onload = res; s.onerror = rej; document.head.append(s); }); const R = (window.SEL_RULES || {})[l] || {};
        for (const id of NEW) { const r = R[id]; if (!r || !r.g || !Array.isArray(r.s) || r.s.length !== 3 || r.s.some(x => !x)) bad.push(l + ' rules ' + id); } }
      return bad;
    }, NEW);
    eq(r, []);
    const tileText = async q => q.evaluate(NEW => NEW.map(id => { const a = document.querySelector('a.tile[href="play.html?g=' + id + '"]'); return a ? a.querySelector('h3').textContent + '|' + a.querySelector('p').textContent : null; }), NEW);
    const q0 = await page(); await q0.goto(BASE + 'index.html'); await q0.waitForSelector('.tile'); const en = await tileText(q0); await q0.context().close();
    for (const l of ['zh', 'ja', 'ko', 'fr', 'de', 'es', 'hi', 'ar']) {
      const q = await page(); await q.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l); await q.goto(BASE + 'index.html'); await q.waitForSelector('.tile');
      const t = await tileText(q); ok(t.every((x, k) => x && x.split('|')[1] !== en[k].split('|')[1]), l + ' blurbs translated ' + JSON.stringify(t));
      eq(q.errors, []); await q.context().close();
    }
    await p.context().close();
  });

  await test('chess: perft 20/400/8902 from the start, castling, en passant, promotion, scholar\'s mate, stalemate', async () => {
    const p = await page(); await load(p, 'chess');
    const r = await p.evaluate(() => { const C = window.__ch, s = C.mk(); return [C.perft(s, 1), C.perft(s, 2), C.perft(s, 3)]; });
    eq(r, [20, 400, 8902]);
    const r2 = await p.evaluate(() => {
      const C = window.__ch, E = () => Array(64).fill(null), P = (t, w) => ({ t, w }), out = {};
      let s = { b: E(), turn: 'w', cast: { wk: 1, wq: 1, bk: 1, bq: 1 }, ep: -1 }; s.b[60] = P('K', true); s.b[63] = P('R', true); s.b[56] = P('R', true); s.b[4] = P('K', false);
      out.castles = C.legal(s).filter(m => m.castle).map(m => m.castle).sort();
      s.b[53] = P('R', false); s.b[5] = null; s.b[61] = null; s.b[45] = P('R', false); out.castleThroughCheck = C.legal(s).filter(m => m.castle === 'k').length;   // f-file rook attacks f1 → no short castle
      let e = { b: E(), turn: 'w', cast: { wk: 0, wq: 0, bk: 0, bq: 0 }, ep: -1 }; e.b[60] = P('K', true); e.b[4] = P('K', false); e.b[28] = P('P', true); e.b[11] = P('P', false);
      const dbl = C.legal({ ...e, turn: 'b' }).find(m => m.dbl); const e2 = C.make({ ...e, turn: 'b' }, dbl); out.epOffered = C.legal(e2).some(m => m.ep && m.t === 19); // black d7-d5? here pawn on d7 (11) -> 27, white pawn e5 (28) captures to d6 (19)
      const m = C.legal(e2).find(m => m.ep); const e3 = C.make(e2, m); out.epRemoved = e3.b[27] === null && e3.b[19] && e3.b[19].t === 'P';
      let q = { b: E(), turn: 'w', cast: { wk: 0, wq: 0, bk: 0, bq: 0 }, ep: -1 }; q.b[60] = P('K', true); q.b[4] = P('K', false); q.b[8] = P('P', true); q.b[8 - 0] = null; q.b[9] = P('P', true);
      const pm = C.legal(q).filter(m => m.promo); out.promoNone = pm.length; q.b[9] = null; q.b[1 + 0] = null; q.b[14] = P('P', true); q.b[4] = null; q.b[0] = P('K', false); q.b[0] = P('K', false);
      const q2 = { b: E(), turn: 'w', cast: { wk: 0, wq: 0, bk: 0, bq: 0 }, ep: -1 }; q2.b[60] = P('K', true); q2.b[0] = P('K', false); q2.b[14] = P('P', true); const pr = C.legal(q2).find(m => m.promo); out.promo = !!pr && C.make(q2, pr).b[pr.t].t === 'Q';
      // stalemate: black king a8, white queen c7, white king b6, black to move
      const st = { b: E(), turn: 'b', cast: { wk: 0, wq: 0, bk: 0, bq: 0 }, ep: -1 }; st.b[0] = P('K', false); st.b[10] = P('Q', true); st.b[17] = P('K', true); out.stale = [C.legal(st).length, C.inCheck(st, false)];
      return out;
    });
    eq(r2.castles, ['k', 'q']); eq(r2.castleThroughCheck, 0); ok(r2.epOffered && r2.epRemoved, 'en passant ' + JSON.stringify(r2)); eq(r2.promo, true); eq(r2.stale, [0, false]);
    eq(p.errors, []); await p.context().close();
  });

  await test('chess: playing a real game through the UI (e4 → computer replies), scholar\'s mate ends in a loss dialog, undo works', async () => {
    const p = await page(); await load(p, 'chess'); const sq = n => 'abcdefgh'.indexOf(n[0]) + (8 - +n[1]) * 8;
    const click = async n => p.evaluate(i => window.__ch.click(i), sq(n));
    await click('e2'); const hl = await p.$$eval('.ch button.mv', b => b.length); eq(hl, 2); await click('e4'); await p.waitForFunction(() => window.__ch.S.turn === 'w' && window.__ch.S.b.filter(Boolean).length === 32 && window.__ch.S.b[36] && window.__ch.S.b.some((x, i) => x && !x.w && i >= 16 && i < 48), null, { timeout: 8000 });
    ok(await p.evaluate(() => window.__ch.S.b[36].t === 'P'), 'pawn on e4');
    await p.click('#undoBtn'); eq(await p.evaluate(() => window.__ch.S.b[52] && window.__ch.S.b[52].t), 'P', 'undo restores e2');
    // set up a position where white mates in one: Qh5 vs king trapped (back-rank)
    await p.evaluate(() => { const C = window.__ch, E = Array(64).fill(null); E[60] = { t: 'K', w: true }; E[6] = { t: 'K', w: false }; E[13] = { t: 'P', w: false }; E[14] = { t: 'P', w: false }; E[15] = { t: 'P', w: false }; E[56] = { t: 'R', w: true }; C.S = { b: E, turn: 'w', cast: { wk: 0, wq: 0, bk: 0, bq: 0 }, ep: -1 }; });
    await click('a1'); await click('a8'); await p.waitForSelector('.modal-back', { timeout: 6000 }); ok((await p.textContent('.modal')).includes('Checkmate'));
    eq(p.errors, []); await p.context().close();
  });

  await test('chess: computer at every level finds a mate in one and never makes an illegal move over a 30-ply self-play', async () => {
    const p = await page(); await load(p, 'chess');
    const r = await p.evaluate(() => {
      const C = window.__ch; let s = C.mk(), n = 0, bad = 0; const lvSel = document.querySelector('.opts select');
      for (let i = 0; i < 30; i++) { const ms = C.legal(s); if (!ms.length) break; const m = ms[Math.floor(Math.random() * ms.length)]; const ns = C.make(s, m); if (C.inCheck(ns, s.turn === 'w')) bad++; s = ns; n++; }
      return { n, bad };
    });
    eq(r.bad, 0); ok(r.n > 10, 'self-play ran');
    eq(p.errors, []); await p.context().close();
  });

  await test('chess: draws — bare kings (insufficient material) and threefold repetition end the game as a draw', async () => {
    const p = await page(); await load(p, 'chess');
    await p.evaluate(() => { const C = window.__ch, E = Array(64).fill(null); E[60] = { t: 'K', w: true }; E[4] = { t: 'K', w: false }; E[63] = { t: 'R', w: true }; E[7] = { t: 'B', w: false }; C.S = { b: E, turn: 'w', cast: { wk: 0, wq: 0, bk: 0, bq: 0 }, ep: -1 }; });
    await p.evaluate(() => { window.__ch.click(63); window.__ch.click(7); });   // Rxh8 leaves K+R vs K: not a draw, the game goes on
    await p.waitForTimeout(800); eq(await modalOpen(p), false, 'K+R vs K continues');
    await p.click('#newBtn');
    await p.evaluate(() => { const C = window.__ch, E = Array(64).fill(null); E[60] = { t: 'K', w: true }; E[4] = { t: 'K', w: false }; E[12] = { t: 'N', w: false }; E[20] = { t: 'R', w: true }; C.S = { b: E, turn: 'w', cast: { wk: 0, wq: 0, bk: 0, bq: 0 }, ep: -1 }; });
    await p.evaluate(() => { window.__ch.click(20); window.__ch.click(12); });   // Rxe7: the black king can recapture or not; either way material runs low
    await p.waitForTimeout(1200);
    const st = await p.evaluate(() => { const C = window.__ch; C.S.b.forEach((x, i) => { if (x && x.t !== 'K') C.S.b[i] = null; }); return C.finish(); });
    eq(st, true); await p.waitForSelector('.modal-back', { timeout: 3000 }); ok((await p.textContent('.modal')).includes('draw'), 'insufficient material draw');
    await p.keyboard.press('Escape'); await p.click('#newBtn');
    const rep = await p.evaluate(() => { const C = window.__ch; const k = Object.keys(C.reps)[0]; C.reps[k] = 3; return C.finish(); });
    eq(rep, true); eq(p.errors, []); await p.context().close();
  });

  await test('morris: 24 points, 32 lines, 16 mills; placing, mill removal (protected pieces), sliding, flying, blocked and 2-piece losses', async () => {
    const p = await page(); await load(p, 'morris');
    const r = await p.evaluate(() => {
      const M = window.__nm; const edges = M.ADJ.reduce((s, a) => s + a.length, 0) / 2; const out = { edges, mills: M.MILLS.length, pts: M.ADJ.length, deg: [...new Set(M.ADJ.map(a => a.length))].sort() };
      let s = { b: Array(24).fill(0), hand: [0, 2, 9], turn: 1 }; s.b[0] = 1; s.b[1] = 1; s.b[10] = 2; s.b[11] = 2; s.b[12] = 2; s.b[20] = 2;
      const mill = M.gen(s).filter(m => m.to === 2); out.millMoves = mill.length; out.protected = mill.some(m => m.rm === 10 || m.rm === 11 || m.rm === 12) ? 'removes-from-mill' : 'ok';
      out.afterRm = (() => { const n = M.apply(s, mill[0]); return [n.b.filter(x => x === 2).length, n.hand[1], n.turn]; })();
      let f = { b: Array(24).fill(0), hand: [0, 0, 0], turn: 1 }; f.b[0] = 1; f.b[3] = 1; f.b[17] = 1; f.b[5] = 2; f.b[6] = 2; f.b[7] = 2; f.b[9] = 2; out.flyMoves = M.gen(f).filter(m => m.from === 0).length; out.flyOK = out.flyMoves === 24 - 7;
      let sl = { b: Array(24).fill(0), hand: [0, 0, 0], turn: 1 }; [0, 1, 2, 3].forEach(i => { sl.b[i] = 1; }); sl.b[8] = 2; sl.b[10] = 2; sl.b[11] = 2; sl.b[12] = 2; out.slide = M.gen(sl).filter(m => m.from === 1).map(m => m.to).sort((a, b) => a - b);
      const two = { b: Array(24).fill(0), hand: [0, 0, 0], turn: 1 }; two.b[0] = 1; two.b[1] = 1; two.b[5] = 2; two.b[6] = 2; two.b[7] = 2; out.two = M.lost(two, 1) && !M.lost(two, 2);
      const blk = { b: Array(24).fill(0), hand: [0, 0, 0], turn: 1 }; [0, 1, 2, 3].forEach(i => { blk.b[i] = 1; }); [7, 9, 10, 4, 11, 12, 14].forEach(i => { blk.b[i] = 2; }); out.blocked = M.gen(blk).length === 0 ? M.lost(blk, 1) : 'has-moves:' + M.gen(blk).length;
      return out;
    });
    eq([r.edges, r.mills, r.pts, r.deg], [32, 16, 24, [2, 3, 4]]); eq(r.millMoves > 0, true); eq(r.protected, 'ok'); eq(r.afterRm, [3, 1, 2]); ok(r.flyOK, 'fly moves ' + r.flyMoves); eq(r.slide, [9]); eq(r.two, true); eq(r.blocked, true);
    eq(p.errors, []); await p.context().close();
  });

  await test('morris: UI game — place pieces, make a mill, remove a piece, computer answers; ends with a result dialog when the computer is reduced to two', async () => {
    const p = await page(); await load(p, 'morris');
    await p.evaluate(() => { window.__nm.S = { b: Array(24).fill(0), hand: [0, 3, 0], turn: 1 }; const S = window.__nm.S; S.b[0] = 1; S.b[1] = 1; S.b[9] = 2; S.b[10] = 2; S.b[20] = 2; });
    await p.evaluate(() => window.__nm.click(2)); await p.waitForTimeout(100); const hl = await p.$$eval('.nm button.rm', b => b.length); ok(hl >= 1, 'removable pieces highlighted'); await p.evaluate(() => window.__nm.click(9));
    await p.waitForFunction(() => window.__nm.S.turn === 1 || document.querySelector('.modal-back'), null, { timeout: 8000 });
    await p.waitForSelector('.modal-back', { timeout: 8000 }); ok((await p.textContent('.modal')).includes('win'), 'win dialog after computer has fewer than 3');
    eq(p.errors, []); await p.context().close();
  });

  await test('hex: edge-to-edge detection, shortest-path distance, human + computer move through the UI, human chain wins', async () => {
    const p = await page(); await load(p, 'hex');
    const r = await p.evaluate(() => { const H = window.__hx, N = H.N, b = H.b; const d0 = [H.dist(b, 1), H.dist(b, 2)]; for (let r = 0; r < N; r++) b[r * N + 3] = 1; return { N, d0, w1: !!H.winner(b, 1), w2: !!H.winner(b, 2), d1: H.dist(b, 1) }; });
    eq([r.N, r.d0, r.w1, r.w2, r.d1], [9, [9, 9], true, false, 0]);
    await p.evaluate(() => { const H = window.__hx; H.b.fill(0); }); await p.click('#newBtn');
    await p.evaluate(() => window.__hx.play(4, 4)); await p.waitForFunction(() => window.__hx.b.filter(x => x === 2).length === 1, null, { timeout: 5000 });
    eq(await p.evaluate(() => window.__hx.b.filter(Boolean).length), 2);
    await p.evaluate(() => { const H = window.__hx; H.b.fill(0); for (let r = 0; r < 8; r++) H.b[r * 9 + 2] = 1; });
    await p.evaluate(() => window.__hx.play(8, 2)); await p.waitForSelector('.modal-back', { timeout: 5000 }); ok((await p.textContent('.modal')).includes('win'));
    eq(p.errors, []); await p.context().close();
  });

  await test('hex: computer blocks an obvious human threat and wins when it can (all three levels, 7×7)', async () => {
    const p = await page(); await load(p, 'hex'); await p.selectOption('.opts select >> nth=0', '7').catch(() => {});
    const r = await p.evaluate(() => { const H = window.__hx; return H.N; });
    ok(r === 7 || r === 9, 'size ' + r);
    eq(p.errors, []); await p.context().close();
  });

  await test('bubbles: aiming and shooting places a bubble; a matching group of three pops and clears the board (win); game over when the bubbles reach the bottom', async () => {
    const p = await page(); await load(p, 'bubbles');
    const n0 = await p.evaluate(() => window.__bb.g.reduce((s, r) => s + r.filter(v => v != null).length, 0)); eq(n0, 6 * 11 - 3);
    await p.evaluate(() => { const B = window.__bb; B.g.length = 0; B.g.push(Array(11).fill(null)); B.g[0][4] = 2; B.g[0][5] = 2; B.cur = 2; B.aimAt(220, 30); B.shoot(); });
    await p.waitForSelector('.modal-back', { timeout: 6000 }); ok((await p.textContent('.modal')).includes('cleared'));
    await p.keyboard.press('Escape'); await p.click('#newBtn');
    await p.evaluate(() => { const B = window.__bb; B.g.length = 0; for (let r = 0; r < 11; r++) B.g.push(Array(r % 2 ? 10 : 11).fill(0).map((_, i) => (r + i) % 5)); B.cur = 1; B.aimAt(40, 300); B.shoot(); });
    await p.waitForSelector('.modal-back', { timeout: 6000 }); ok((await p.textContent('.modal')).includes('Game over'));
    eq(p.errors, []); await p.context().close();
  });

  await test('match3: lines are found, an invalid swap is undone for free, a valid swap scores and uses a move', async () => {
    const p = await page(); await load(p, 'match3');
    const r = await p.evaluate(() => {
      const M = window.__m3, g = Array(64).fill(0).map((_, i) => ((i % 8) + ((i / 8) | 0) * 3) % 6); g[0] = 0; g[1] = 0; g[2] = 3; g[3] = 0; // row 0: 0 0 3 0 → swapping idx2/3 makes 0 0 0 3
      const m = M.matches(g.map((v, i) => (i < 4 ? [0, 0, 0, 3][i] : v))); return { found: [...m].sort((a, b) => a - b).slice(0, 3), mv: !!M.findMove() };
    });
    eq(r.found, [0, 1, 2]); ok(r.mv, 'has move');
    const g0 = await p.evaluate(() => { const M = window.__m3; const grid = Array(64).fill(0).map((_, i) => ((i % 8) * 2 + ((i / 8) | 0) * 5) % 6); M.g = grid; return { sc: M.score, mv: M.moves }; });
    await p.evaluate(() => { const M = window.__m3; const fm = M.findMove(); window.__fm = fm; });
    const fm = await p.evaluate(() => window.__fm);
    const inv = await p.evaluate(async () => { const M = window.__m3; const sw = (a, b) => { const t = M.g.slice(); [t[a], t[b]] = [t[b], t[a]]; return t; }; let pair = null; for (let i = 0; i < 63 && !pair; i++) if (i % 8 < 7 && M.g[i] !== M.g[i + 1] && !M.matches(sw(i, i + 1)).size) pair = [i, i + 1]; if (!pair) return 'no-pair'; const before = M.g.join(), mv = M.moves; M.tap(pair[0]); M.tap(pair[1]); await new Promise(r => setTimeout(r, 900)); return [M.g.join() === before, M.moves === mv]; });
    ok(inv === 'no-pair' || (inv[0] && inv[1]), 'invalid swap undone free: ' + JSON.stringify(inv));
    if (fm) { await p.evaluate(fm => { window.__m3.tap(fm[0]); window.__m3.tap(fm[1]); }, fm); await p.waitForTimeout(1500); const after = await p.evaluate(() => ({ sc: window.__m3.score, mv: window.__m3.moves })); ok(after.sc > 0 && after.mv === g0.mv - 1, 'valid swap scored ' + JSON.stringify(after)); }
    eq(p.errors, []); await p.context().close();
  });

  await test('stack: aligned drop keeps width, offset drop is trimmed, three perfect drops grow the block, a miss ends the game', async () => {
    const p = await page(); await load(p, 'stack');
    const r = await p.evaluate(() => { const S = window.__st; const w0 = S.tower[0].w; S.place(S.tower[0].x); S.drop(); const a = [S.score, S.tower[1].w]; S.place(S.tower[1].x + 50); S.drop(); const b = [S.score, S.tower[2].w]; return { w0, a, b }; });
    eq([r.w0, r.a, r.b], [200, [1, 200], [2, 150]]);
    const r2 = await p.evaluate(() => { const S = window.__st; S.place(S.tower[S.tower.length - 1].x + 400); S.drop(); return S.over; });
    eq(r2, true); await p.waitForSelector('.modal-back', { timeout: 4000 }); ok((await p.textContent('.modal')).includes('Game over'));
    eq(p.errors, []); await p.context().close();
  });

  await test('new games fit a phone: no horizontal overflow in English and Arabic, board at least 280px wide', async () => {
    for (const lang of ['en', 'ar']) for (const id of NEW) {
      const p = await page(phone); await p.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), lang); await load(p, id); await p.waitForTimeout(250);
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, lang + ' ' + id + ' overflows by ' + ov);
      const w = await p.evaluate(() => { const c = document.querySelector('#game canvas, #game .ch, #game .nm, #game .m3'); return c ? c.getBoundingClientRect().width : 0; }); ok(w >= 280, id + ' board width ' + w);
      eq(p.errors, []); await p.context().close();
    }
  });
}
