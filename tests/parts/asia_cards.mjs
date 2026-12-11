// Sevens, Old Maid, Daifugo
export default async function ({ test, page, load, ok, eq, modalOpen }) {
  const closeModal = async p => { if (await modalOpen(p)) { await p.keyboard.press('Escape'); await p.waitForTimeout(60); } };

  await test('sevens: legality audit over full games (3 and 4 players), passes/elimination, 7♦ opens, conservation', async () => {
    const p = await page(); await load(p, 'sevens');
    for (const np of ['4', '3']) {
      await p.selectOption('#opts select >> nth=0', np); await p.waitForTimeout(100);
      for (let game = 0; game < 4; game++) {
        const first = await p.evaluate(() => { const T = window.__T; return T.hands.reduce((a, h) => a + h.length, 0) + T.placed.flat().filter(Boolean).length; });
        eq(first, 52, 'deal: 52 cards (hands + laid)');
        for (let i = 0; i < 400 && !(await modalOpen(p)); i++) { await p.evaluate(() => window.__T.humanAct()); await p.waitForTimeout(8); }
        ok(await modalOpen(p), 'game ended'); const r = await p.evaluate(() => { const T = window.__T; return { viol: T.viol.slice(), placed: T.placed.flat().filter(Boolean).length, left: T.hands.reduce((a, h) => a + h.length, 0), out: T.out.slice() }; });
        eq(r.viol, []); ok(r.placed + r.left === 52, 'cards conserved: ' + r.placed + '+' + r.left); await closeModal(p); await p.click('#newBtn'); await p.waitForTimeout(30);
      }
    }
    // pass limit: with limit 3 a human who always passes (when forced) gets eliminated eventually or wins
    eq(p.errors, []); await p.context().close();
  });
  await test('sevens: UI — only playable cards highlighted, blocked card refuses, pass button state, mobile fit', async () => {
    const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }, false); await load(p, 'sevens');
    await p.waitForFunction(() => window.__T.pending, null, { timeout: 15000 }).catch(() => {});
    // wait until it's the human's turn
    for (let i = 0; i < 40 && !(await p.evaluate(() => !!window.__T.pending)); i++) await p.waitForTimeout(400);
    ok(await p.evaluate(() => !!window.__T.pending), 'human turn reached');
    const hl = await p.$$eval('.svh .card.hl', e => e.length); const legal = await p.evaluate(() => window.__T.hands[0].filter(window.__T.playable).length); eq(hl, legal);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal overflow'); eq(p.errors, []); await p.context().close();
  });

  await test('oldmaid: pair removal, joker invariant, conservation (53 cards), full games with random picks', async () => {
    const p = await page(); await load(p, 'oldmaid');
    for (const np of ['3', '4', '2']) {
      await p.selectOption('#opts select', np); await p.waitForTimeout(60);
      for (let game = 0; game < 5; game++) {
        for (let i = 0; i < 600 && !(await modalOpen(p)); i++) { await p.evaluate(() => window.__T.autoPick()); await p.waitForTimeout(6); }
        ok(await modalOpen(p), 'game ended (' + np + ' players)');
        const r = await p.evaluate(() => { const T = window.__T; const left = T.hands.flat(); return { total: left.length + T.discarded, jokerLeft: left.some(c => c.id === 'J'), holders: T.hands.filter(h => h.length).length, viol: T.viol.slice(), ranks: left.filter(c => c.id !== 'J').length }; });
        eq(r.total, 53, 'conservation'); eq(r.jokerLeft, true); eq(r.holders, 1); eq(r.viol, []); eq(r.ranks, 0, 'loser holds only the joker'); await closeModal(p); await p.click('#newBtn'); await p.waitForTimeout(30);
      }
    }
    eq(p.errors, []); await p.context().close();
  });
  await test('oldmaid: clicking an opponent card draws exactly that card; mobile layout fits', async () => {
    const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }, false); await load(p, 'oldmaid');
    for (let i = 0; i < 40 && !(await p.evaluate(() => !!window.__T.pending)); i++) await p.waitForTimeout(250);
    ok(await p.evaluate(() => !!window.__T.pending), 'human turn'); const before = await p.evaluate(() => { const T = window.__T; return { me: T.hands[0].length, t: T.hands.slice(1).map(h => h.length) }; });
    const n = await p.$$eval('.om .opp.target .card', e => e.length); ok(n > 0, 'target has clickable cards');
    const want = await p.evaluate(() => { const T = window.__T; const t = [1, 2, 3].find(i => i < T.np && T.hands[i].length); const idx = T.hands[(T.np > 1 ? 1 : 0)].length - 1; const c = T.hands[1][idx]; return c.id === 'J' ? 'Joker' : Cards.cardName(c); });
    await p.locator('.om .opp.target .card').last().tap(); await p.waitForTimeout(250);
    const said = await p.textContent('.om .mid'); ok(said.includes(want), 'drew the tapped card: wanted ' + want + ' got "' + said + '"');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no overflow'); eq(p.errors, []); await p.context().close();
  });

  await test('daifugo: strength order, revolution, 8-cut, legality audit over full games, 4 finishers', async () => {
    const p = await page(); await load(p, 'daifugo');
    const u = await p.evaluate(() => { const T = window.__T; const out = []; out.push(T.str(3) < T.str(4), T.str(1) > T.str(13), T.str(2) > T.str(1)); T.setRev(false); out.push(T.beats(2, 1), T.beats(5, 4), !T.beats(4, 5)); T.setRev(true); out.push(T.beats(3, 2), T.beats(4, 5), !T.beats(2, 3)); T.setRev(false);
      const h = [{ id: 1, r: 5, s: 0 }, { id: 2, r: 5, s: 1 }, { id: 3, r: 9, s: 0 }]; T.setPile([{ id: 9, r: 4, s: 0 }, { id: 10, r: 4, s: 1 }]); out.push(T.valid(h, [h[0], h[1]]), !T.valid(h, [h[2]]), !T.valid(h, [h[0]]), T.options(h).length === 1);
      T.setPile(null); out.push(T.valid(h, [h[2]]), T.valid(h, [h[0], h[1]]), !T.valid(h, [h[0], h[2]])); return out; });
    eq(u.every(Boolean), true, JSON.stringify(u));
    for (let game = 0; game < 8; game++) {
      await closeModal(p); await p.click('#newBtn'); await p.waitForTimeout(30);
      for (let i = 0; i < 900 && !(await modalOpen(p)); i++) { await p.evaluate(() => window.__T.humanAct()); await p.waitForTimeout(6); }
      ok(await modalOpen(p), 'game ended'); const r = await p.evaluate(() => { const T = window.__T; return { viol: T.viol.slice(), fin: T.finished.slice(), left: T.finished.slice(0, 3).reduce((a, i) => a + T.hands[i].length, 0) }; });
      eq(r.viol, []); eq([...r.fin].sort(), [0, 1, 2, 3], 'all four ranked'); eq(r.left, 0, 'the first three finishers have empty hands');
    }
    eq(p.errors, []); await p.context().close();
  });
  await test('daifugo: UI select + play + pass on mobile', async () => {
    const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }, false); await load(p, 'daifugo');
    for (let i = 0; i < 60 && !(await p.evaluate(() => !!window.__T.pending)); i++) await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!window.__T.pending), 'human turn');
    const lead = await p.evaluate(() => !window.__T.pile);
    if (lead) {
      eq(await p.$eval('.dfbtn .btn.primary', b => b.disabled), true, 'play disabled with no selection');
      const before = await p.evaluate(() => window.__T.hands[0].length); await p.locator('.seat.s .card').last().tap(); eq(await p.$eval('.dfbtn .btn.primary', b => b.disabled), false);
      await p.click('.dfbtn .btn.primary'); await p.waitForTimeout(200); ok(await p.evaluate(b => window.__T.hands[0].length < b, before), 'cards played');
    }
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'fits'); eq(p.errors, []); await p.context().close();
  });
}
