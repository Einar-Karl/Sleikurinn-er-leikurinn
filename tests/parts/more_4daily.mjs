// Daily challenge (same seeded deal for everyone) and Easy / Medium / Hard difficulty
export default async function ({ test, page, load, ok, eq, modalOpen, BASE }) {
  const DAILY = ['klondike', 'spider', 'freecell', 'pyramid', 'tripeaks', '2048', 'minesweeper', 'sudoku', 'nonogram', 'sliding', 'lightsout', 'memory', 'mahjong', 'shisen', 'snake', 'tetris'];
  const dpage = async (id, day, opts = {}) => {
    const p = await page(opts);
    await p.addInitScript(d => { window.__today = d; }, day);
    await p.goto(BASE + 'play.html?g=' + id + '&daily=1');
    await p.waitForFunction(() => window.Game && window.Game.start && document.querySelector('#game').children.length > 0, null, { timeout: 8000 });
    await p.waitForTimeout(250);
    return p;
  };
  const sig = p => p.evaluate(() => document.querySelector('#game').innerHTML.replace(/\d+:\d\d/g, '') + '|' + Math.random().toFixed(9));

  await test('daily: every daily game deals the same board on the same day, a different one on another day, and a random one in normal mode', async () => {
    const bad = [];
    for (const id of DAILY) {
      const a = await dpage(id, '2026-03-05'), b = await dpage(id, '2026-03-05'), c = await dpage(id, '2026-03-06');
      const [sa, sb, sc] = [await sig(a), await sig(b), await sig(c)];
      if (sa !== sb) bad.push(id + ': same day differs');
      if (sa === sc) bad.push(id + ': other day identical');
      // New game in daily mode restarts the same deal
      await a.click('#newBtn'); await a.waitForTimeout(150); if ((await sig(a)) !== sa) bad.push(id + ': new game differs');
      eq(a.errors.concat(b.errors, c.errors), []);
      await a.context().close(); await b.context().close(); await c.context().close();
    }
    eq(bad, []);
    const n1 = await page(), n2 = await page(); await load(n1, 'klondike'); await load(n2, 'klondike');
    ok((await sig(n1)) !== (await sig(n2)), 'normal mode stays random'); await n1.context().close(); await n2.context().close();
  });

  await test('daily: banner, locked options, toggle button, no daily button on non-daily games', async () => {
    const p = await dpage('sudoku', '2026-03-05');
    ok((await p.textContent('#dailyBanner')).includes('2026-03-05'));
    eq(await p.$$eval('#opts select', s => s.map(x => x.disabled)), [true]); eq(await p.$eval('#opts select', s => s.value), 'medium');
    eq(await p.getAttribute('#dailyBtn', 'href'), 'play.html?g=sudoku'); await p.context().close();
    const q = await page(); await load(q, 'sudoku'); eq(await q.getAttribute('#dailyBtn', 'href'), 'play.html?g=sudoku&daily=1'); eq(await q.$('#dailyBanner'), null);
    eq(await q.$$eval('#opts select', s => s.some(x => x.disabled)), false); await q.context().close();
    const r = await page(); await load(r, 'checkers'); eq(await r.$('#dailyBtn'), null, 'checkers has no daily'); await r.context().close();
  });

  await test('daily: finishing it records today, builds a streak, shows the streak in the win dialog, and the home page reflects it', async () => {
    const p = await dpage('lightsout', '2026-03-05');
    await p.evaluate(() => { localStorage.setItem('sel.daily', JSON.stringify({ days: { '2026-03-03': ['sudoku'], '2026-03-04': ['klondike'] } })); });
    eq(await p.evaluate(() => SEL.daily.streak()), 2); eq(await p.evaluate(() => SEL.daily.done('lightsout')), false);
    await p.evaluate(() => { const L = window.__lo, a = Array(25).fill(0); L.press(a, 6); L.g = a; L.tap(6); });
    await p.waitForSelector('.modal-back'); const t = await p.textContent('.modal'); ok(t.includes('Daily challenge complete') && t.includes('3'), t);
    eq(await p.evaluate(() => [SEL.daily.done('lightsout'), SEL.daily.streak()]), [true, 3]); await p.keyboard.press('Escape');
    await p.addInitScript(() => { window.__today = '2026-03-05'; }); await p.goto(BASE + 'index.html'); await p.waitForSelector('#dailyBox .tile');
    ok((await p.textContent('.daily-status')).includes('3'), await p.textContent('.daily-status')); ok((await p.$$eval('.daily-chips .chip', c => c.map(x => x.textContent))).some(x => x.includes('✓')) || (await p.$$eval('#dailyBox .tile.done', t => t.length)) === 1, 'finished game is ticked (chip or featured tile)');
    eq(await p.$$eval('.daily-chips .chip', c => c.length), 15); ok((await p.getAttribute('#dailyBox .tile', 'href')).endsWith('&daily=1'));
    eq(p.errors, []); await p.context().close();
    // a gap resets the streak
    const q = await dpage('lightsout', '2026-03-10'); await q.evaluate(() => localStorage.setItem('sel.daily', JSON.stringify({ days: { '2026-03-05': ['sudoku'], '2026-03-08': ['x'] } }))); eq(await q.evaluate(() => SEL.daily.streak()), 0); await q.context().close();
  });

  await test('daily: home section fits a phone and is translated (es / ja / ar)', async () => {
    for (const [lang, word] of [['es', 'Reto diario'], ['ja', '今日のチャレンジ'], ['ar', 'تحدي اليوم']]) {
      const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await p.addInitScript(l => localStorage.setItem('sel.lang', JSON.stringify(l)), lang);
      await p.goto(BASE + 'index.html'); await p.waitForSelector('#dailyBox .tile'); ok((await p.textContent('#daily h2')).includes(word), lang);
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, lang + ' overflow ' + ov); eq(p.errors, []); await p.context().close();
    }
  });

  await test('difficulty: Tetris, Breakout, Battleship, Pyramid have Easy/Medium/Hard/Auto and each level changes the game', async () => {
    for (const id of ['tetris', 'breakout', 'battleship', 'pyramid']) {
      const p = await page(); await load(p, id); eq(await p.$$eval('#opts select option', o => o.map(x => x.value)), ['easy', 'medium', 'hard', 'auto'], id); await p.context().close();
    }
    let p = await page(); await load(p, 'tetris'); const lv = async () => p.evaluate(() => [...document.querySelectorAll('#rt span')].find(s => s.textContent.startsWith('Level')).textContent);
    ok((await lv()).includes('1'), await lv()); await p.selectOption('#opts select', 'hard'); await p.waitForTimeout(150); ok((await lv()).includes('7'), 'hard starts at level 7: ' + await lv()); eq(p.errors, []); await p.context().close();
    p = await page(); await load(p, 'pyramid'); eq(await p.evaluate(() => window.__py.S.recycles), 2);
    for (const [v, n] of [['easy', 3], ['hard', 1]]) { await p.selectOption('#opts select', v); await p.waitForTimeout(100); eq(await p.evaluate(() => window.__py.S.recycles), n, v); } eq(p.errors, []); await p.context().close();
    p = await page(); await load(p, 'battleship');
    for (const v of ['easy', 'medium', 'hard']) {
      await p.selectOption('#opts select', v); await p.waitForTimeout(100);
      await p.evaluate(() => { const B = window.__bs; B.fire(B.E.g.findIndex((x, i) => x < 0 && !B.eShots[i])); });
      await p.waitForFunction(() => document.querySelectorAll('.bg.mine button.miss, .bg.mine button.hit').length >= 1, null, { timeout: 5000 });
    }
    eq(p.errors, []); await p.context().close();
    p = await page(); await load(p, 'breakout'); await p.selectOption('#opts select', 'hard'); await p.waitForTimeout(100); eq(p.errors, []); await p.context().close();
  });

  await test('difficulty: labels are translated in option lists (ja / de / ar) and size options carry easy/medium/hard', async () => {
    for (const [lang, easy] of [['ja', '易しい'], ['de', 'Leicht'], ['ar', 'سهل'], ['hi', 'आसान'], ['es', 'Fácil']]) {
      const p = await page(); await p.addInitScript(l => localStorage.setItem('sel.lang', JSON.stringify(l)), lang); await load(p, 'lightsout');
      const t = await p.$$eval('#opts select option', o => o.map(x => x.textContent)); ok(t[0] === easy, lang + ' ' + t); eq(p.errors, []); await p.context().close();
    }
    const p = await page(); await load(p, 'sliding'); eq(await p.$$eval('#opts select option', o => o.slice(0, 3).map(x => x.textContent)), ['3 × 3 (easy)', '4 × 4 (medium)', '5 × 5 (hard)']); await p.context().close();
    const q = await page(); await q.addInitScript(l => localStorage.setItem('sel.lang', JSON.stringify(l)), 'fr'); await load(q, 'sliding'); eq(await q.$$eval('#opts select option', o => o.slice(0, 3).map(x => x.textContent)), ['3 × 3 (facile)', '4 × 4 (moyen)', '5 × 5 (difficile)']); await q.context().close();
    const c = await page(); await c.addInitScript(l => localStorage.setItem('sel.lang', JSON.stringify(l)), 'de'); await load(c, 'checkers'); ok((await c.$$eval('#opts select option', o => o.map(x => x.textContent))).some(x => x.includes('leicht')), 'checkers computer levels translated'); await c.context().close();
  });
}
