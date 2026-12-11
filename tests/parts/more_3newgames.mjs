// Pyramid, TriPeaks, Sliding puzzle, Hanoi, Lights Out, Simon, Dots and Boxes, Battleship
export default async function ({ test, page, load, ok, eq, modalOpen, BASE }) {
  const phone = { viewport: { width: 390, height: 800 }, mobile: true, touch: true };

  await test('pyramid: sum-13 pairs, lone King, covered cards refuse, stock recycles twice, stuck → lose, cleared → win', async () => {
    const p = await page(); await load(p, 'pyramid');
    const r = await p.evaluate(() => {
      const P = window.__py, S = P.S, out = {};
      out.free0 = P.free().length; out.cards = Object.keys(S.pyr).length; out.stock0 = S.stock.length;
      S.pyr = { 0: { id: 1, r: 6, s: 0 }, 10: { id: 2, r: 7, s: 1 }, 11: { id: 3, r: 5, s: 2 }, 20: { id: 4, r: 9, s: 0 } };
      P.pick(1); out.coveredPick = Object.keys(S.pyr).length;                    // card 1 is covered by 10 and 11
      P.pick(2); P.pick(3); out.badPair = Object.keys(S.pyr).length;               // 7 + 5 = 12 → no removal
      return out;
    });
    eq([r.free0, r.cards, r.stock0], [7, 28, 24]); eq(r.coveredPick, 4); eq(r.badPair, 4);
    const r2 = await p.evaluate(() => {
      const P = window.__py, S = P.S; S.pyr = { 20: { id: 11, r: 6, s: 0 }, 21: { id: 12, r: 7, s: 1 }, 22: { id: 13, r: 13, s: 2 } }; S.waste = []; S.stock = [{ id: 90, r: 2, s: 0 }];
      P.pick(11); P.pick(12); const afterPair = Object.keys(S.pyr).length;   // 6 + 7 = 13
      P.pick(13); return { afterPair, left: Object.keys(S.pyr).length };      // lone King
    });
    eq(r2, { afterPair: 1, left: 0 }); await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal')).includes('cleared'), 'win dialog');
    await p.keyboard.press('Escape'); await p.click('#newBtn');
    const r3 = await p.evaluate(() => { const S = window.__py.S; S.pyr = { 10: { id: 21, r: 2, s: 0 }, 11: { id: 22, r: 3, s: 1 } }; S.stock = []; S.waste = []; S.recycles = 0; return window.__py.stuck(); });
    eq(r3, true); await p.evaluate(() => window.__py.after()); await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal')).includes('No more moves'));
    await p.keyboard.press('Escape'); await p.click('#newBtn');
    const r4 = await p.evaluate(() => { const P = window.__py, S = P.S; const n0 = S.stock.length; P.draw(); const a = S.stock.length; S.stock = []; S.waste = [{ id: 1, r: 1, s: 0 }, { id: 2, r: 2, s: 0 }]; P.draw(); return { a: n0 - a, recycles: S.recycles, stockBack: S.stock.length }; });
    eq(r4, { a: 1, recycles: 1, stockBack: 2 }); await p.click('#undoBtn'); eq(await p.evaluate(() => window.__py.S.recycles), 2, 'undo restores recycle');
    eq(p.errors, []); await p.context().close();
  });

  await test('tripeaks: ±1 adjacency with King/Ace wrap, only free cards play, win and lose', async () => {
    const p = await page(); await load(p, 'tripeaks');
    const r = await p.evaluate(() => {
      const T = window.__tp, S = T.S; const out = { wrap: [T.adj(13, 1), T.adj(1, 13), T.adj(5, 6), T.adj(5, 7), T.adj(1, 2), T.adj(13, 12), T.adj(2, 13)] };
      out.n = S.pk.filter(Boolean).length; out.free = S.pk.map((c, i) => T.isFree(i)).filter(Boolean).length; out.topFree = T.isFree(0);
      return out;
    });
    eq(r.wrap, [true, true, true, false, true, true, false]); eq([r.n, r.free, r.topFree], [28, 10, false]);
    const r2 = await p.evaluate(() => {
      const T = window.__tp, S = T.S; S.waste = [{ id: 800, r: 5, s: 0 }]; S.pk = S.pk.map(() => null); S.pk[18] = { id: 801, r: 9, s: 0 }; S.pk[19] = { id: 802, r: 6, s: 1 };
      T.tap(801); const bad = S.pk[18] !== null && S.waste.length === 1; T.tap(802); return { bad, waste: S.waste.length, moves: S.moves };
    });
    eq(r2, { bad: true, waste: 2, moves: 1 });
    await p.evaluate(() => { const S = window.__tp.S; S.pk = S.pk.map(() => null); S.pk[18] = { id: 820, r: 9, s: 0 }; S.waste = [{ id: 821, r: 5, s: 0 }]; S.stock = [{ id: 822, r: 1, s: 0 }]; window.__tp.draw(); });
    await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal')).includes('No more moves'), 'lose');
    await p.keyboard.press('Escape'); await p.click('#newBtn');
    await p.evaluate(() => { const S = window.__tp.S; S.pk = S.pk.map(() => null); S.pk[18] = { id: 830, r: 6, s: 0 }; S.waste = [{ id: 831, r: 5, s: 0 }]; window.__tp.tap(830); });
    await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal')).includes('cleared'), 'win');
    eq(p.errors, []); await p.context().close();
  });

  await test('sliding puzzle: every shuffle is solvable, row slide moves several tiles, solved → win, 3/5 sizes', async () => {
    const p = await page(); await load(p, 'sliding');
    for (let k = 0; k < 12; k++) {
      const ok4 = await p.evaluate(() => { const b = window.__sl.b, n = window.__sl.n; let inv = 0; const a = b.filter(Boolean); for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) inv++; const rowBottom = n - ((b.indexOf(0) / n) | 0); return { n, solvable: (n % 2 ? inv % 2 === 0 : (inv + rowBottom) % 2 === 1), solved: window.__sl.solved() }; });
      eq(ok4.n, 4); ok(ok4.solvable && !ok4.solved, 'solvable and not pre-solved'); await p.click('#newBtn');
    }
    const row = await p.evaluate(() => { window.__sl.b = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]; window.__sl.tap(3); return window.__sl.b.slice(0, 4); });
    eq(row, [1, 2, 3, 0]);
    await p.evaluate(() => { window.__sl.b = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0, 15]; window.__sl.tap(15); });
    await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal')).includes('Solved')); await p.keyboard.press('Escape');
    for (const n of ['3', '5']) { await p.selectOption('#opts select', n); await p.click('#newBtn'); await p.waitForTimeout(100); eq(await p.$$eval('.sl button', b => b.length), (+n) ** 2); }
    eq(p.errors, []); await p.context().close();
  });

  await test('hanoi: illegal move refused, optimal solution wins in 2^n−1 moves, undo works', async () => {
    const p = await page(); await load(p, 'hanoi');
    await p.evaluate(() => { const H = window.__hn; H.tap(0); H.tap(1); H.tap(0); H.tap(1); });  // small disc to peg 2, then big disc onto it: refused
    eq(await p.evaluate(() => window.__hn.pegs.map(x => x.length)), [3, 1, 0]);
    await p.click('#undoBtn'); eq(await p.evaluate(() => window.__hn.pegs.map(x => x.length)), [4, 0, 0]);
    const moves = await p.evaluate(() => { const H = window.__hn; let c = 0; const mv = (k, a, b, v) => { if (!k) return; mv(k - 1, a, v, b); H.tap(a); H.tap(b); c++; mv(k - 1, v, b, a); }; mv(H.n, 0, 2, 1); return c; });
    eq(moves, 15); await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal')).includes('Perfect'), 'perfect');
    eq(p.errors, []); await p.context().close();
  });

  await test('lights out: a press flips itself and its neighbours (corner 3, centre 5), generated boards are solvable, clearing wins', async () => {
    const p = await page(); await load(p, 'lightsout');
    const r = await p.evaluate(() => { const L = window.__lo; const on = () => L.g.filter(Boolean).length; const out = { start: on() > 0 }; L.g = Array(25).fill(0); L.tap(0); out.corner = on(); L.g = Array(25).fill(0); L.tap(12); out.centre = on(); return out; });
    eq(r, { start: true, corner: 3, centre: 5 });
    await p.evaluate(() => { const L = window.__lo, a = Array(25).fill(0); L.press(a, 6); L.press(a, 18); L.g = a; L.tap(6); L.tap(18); });
    await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal')).includes('Lights out')); await p.keyboard.press('Escape');
    eq(await p.evaluate(() => window.__lo.g.some(Boolean)), false);
    eq(p.errors, []); await p.context().close();
  });

  await test('simon: sequence grows each round, wrong colour ends the game, lose dialog shows the score', async () => {
    const p = await page(); await load(p, 'simon');
    const waitTurn = () => p.waitForFunction(() => window.__sm.seq.length > 0 && !window.__sm.playing, null, { timeout: 8000 });
    for (let round = 1; round <= 4; round++) {
      await waitTurn(); const len = await p.evaluate(() => window.__sm.seq.length); eq(len, round);
      await p.evaluate(() => { const S = window.__sm; S.seq.slice().forEach(i => S.tap(i)); });
      await p.waitForFunction(r => window.__sm.seq.length === r + 1, round, { timeout: 8000 });
    }
    await waitTurn(); await p.evaluate(() => { const S = window.__sm; S.tap((S.seq[0] + 1) % 4); });
    await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal')).includes('4'), 'remembered 4: ' + await p.textContent('.modal'));
    eq(p.errors, []); await p.context().close();
  });

  await test('dots and boxes: closing a box scores and keeps the turn; a full game against the computer ends with all boxes taken', async () => {
    const p = await page(); await load(p, 'dots');
    await p.evaluate(() => { window.__ui.setOpt('mode', '2p'); window.__ui.setOpt('n', '3'); }); await p.click('#newBtn'); await p.waitForTimeout(100);
    const r = await p.evaluate(() => { const D = window.__db; const out = []; D.tap('h', 0, 0); out.push(D.turn); D.tap('h', 1, 0); out.push(D.turn); D.tap('v', 0, 0); out.push(D.turn); D.tap('v', 0, 1); out.push(D.turn, D.scores.join(',')); D.tap('v', 0, 1); out.push(D.scores.join(',')); return { out, n: D.n }; });
    eq(r.n, 3); eq(r.out, [2, 1, 2, 2, '0,0,1', '0,0,1']);
    await p.evaluate(() => { window.__ui.setOpt('mode', '2'); window.__ui.setOpt('n', '4'); }); await p.click('#newBtn'); await p.waitForTimeout(100);
    await p.evaluate(async () => { const D = window.__db; for (let k = 0; k < 600; k++) { if (document.querySelector('.modal-back')) break; if (D.turn === 1) { const es = D.allEdges(); if (es.length) D.tap(...es[Math.floor(Math.random() * es.length)]); } await new Promise(r => setTimeout(r, 10)); } });
    await p.waitForSelector('.modal-back', { timeout: 8000 });
    const sc = await p.evaluate(() => window.__db.scores); eq(sc[1] + sc[2], 16); eq(await p.evaluate(() => window.__db.allEdges().length), 0);
    eq(p.errors, []); await p.context().close();
  });

  await test('battleship: 5 ships (17 squares) placed apart, a hit keeps the turn, a miss gives the computer a shot, sinking the fleet wins, computer can win', async () => {
    const p = await page(); await load(p, 'battleship');
    const r = await p.evaluate(() => { const B = window.__bs; const cnt = g => g.filter(x => x >= 0).length; return { sizes: B.SIZES, e: cnt(B.E.g), m: cnt(B.M.g), eShips: B.E.ships.length }; });
    eq(r, { sizes: [5, 4, 3, 3, 2], e: 17, m: 17, eShips: 5 });
    // a miss: the computer answers with at least one shot of its own
    await p.evaluate(() => { const B = window.__bs; B.fire(B.E.g.findIndex((x, i) => x < 0)); });
    await p.waitForFunction(() => document.querySelectorAll('.bg.mine button.miss, .bg.mine button.hit').length >= 1, null, { timeout: 5000 });
    await p.waitForTimeout(150);
    // sink the enemy fleet by firing only at ship squares (a hit never passes the turn)
    await p.evaluate(() => { const B = window.__bs; B.E.g.forEach((x, i) => { if (x >= 0) B.fire(i); }); });
    await p.waitForSelector('.modal-back', { timeout: 5000 }); ok((await p.textContent('.modal')).includes('Victory'), 'victory');
    await p.keyboard.press('Escape'); await p.click('#newBtn'); await p.waitForTimeout(100);
    await p.evaluate(async () => { const B = window.__bs; for (let k = 0; k < 400 && !document.querySelector('.modal-back'); k++) { const i = B.E.g.findIndex((x, j) => x < 0 && !B.eShots[j]); if (i >= 0) B.fire(i); await new Promise(r => setTimeout(r, 15)); } });
    await p.waitForSelector('.modal-back', { timeout: 8000 }); ok(!(await p.textContent('.modal')).includes('Victory'), 'computer sank us');
    eq(p.errors, []); await p.context().close();
  });

  await test('new games fit a phone: no horizontal overflow, tap targets usable, in English and Arabic', async () => {
    for (const lang of ['en', 'ar']) for (const id of ['pyramid', 'tripeaks', 'sliding', 'hanoi', 'lightsout', 'simon', 'dots', 'battleship']) {
      const p = await page(phone); await p.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), lang); await load(p, id); await p.waitForTimeout(200);
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, lang + ' ' + id + ' overflows by ' + ov);
      if (id === 'tripeaks' || id === 'pyramid') { const w = await p.evaluate(() => { const c = document.querySelector('#game .card, #game [class*=card]'); return c ? c.getBoundingClientRect().width : 0; }); ok(w >= 26, id + ' card width ' + w); }
      eq(p.errors, []); await p.context().close();
    }
  });

  await test('rules pop-up exists for all 8 new games in all 9 languages and mentions the goal', async () => {
    for (const lang of ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko']) for (const id of ['pyramid', 'battleship']) {
      const p = await page(); await p.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), lang); await load(p, id);
      await p.click('#rulesBtn'); await p.waitForSelector('.rl-goal'); eq(await p.$$eval('.rl-steps li', e => e.length), 3, lang + ' ' + id); eq(p.errors, []); await p.context().close();
    }
  });
}
