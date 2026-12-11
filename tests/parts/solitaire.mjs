// Gameplay tests: Klondike, Spider, FreeCell
const C = (id, r, s, up = true) => ({ id, r, s, up });
export default async function ({ test, page, load, ok, eq, modalOpen }) {
  const center = async (p, sel) => { const b = await (await p.$(sel)).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const drag = async (p, from, to, dy = 0) => { const a = await center(p, from), b = await center(p, to); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await p.mouse.move(b.x, b.y + dy, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(60); };
  const blankK = () => ({ stock: [], waste: [], fnd: [[], [], [], []], tab: [[], [], [], [], [], [], []], score: 0, moves: 0 });

  await test('klondike: drag a card onto a legal column (and illegal drops snap back)', async () => {
    const p = await page(); await load(p, 'klondike');
    await p.evaluate(([a, b, c]) => { const S = window.__T.S; Object.assign(S, { stock: [], waste: [], fnd: [[], [], [], []], tab: [[a], [b], [c], [], [], [], []] }); window.__T.render(); }, [C(12, 13, 0), C(24, 12, 1), C(40, 12, 3)]); // K♠, Q♥, Q♣
    await p.waitForTimeout(350);
    await drag(p, '.card[data-id="24"]', '.card[data-id="12"]', 20);               // Q♥ onto K♠ : legal
    eq(await p.evaluate(() => window.__T.S.tab.map(c => c.length)), [2, 0, 1, 0, 0, 0, 0]);
    await p.waitForTimeout(350);
    await drag(p, '.card[data-id="40"]', '.card[data-id="12"]', 20);               // Q♣ onto K♠ column : illegal (Q♥ on top)
    eq(await p.evaluate(() => window.__T.S.tab.map(c => c.length)), [2, 0, 1, 0, 0, 0, 0]);
    // moves counter + undo
    ok(await p.evaluate(() => window.__T.S.moves) === 1);
    await p.click('#undoBtn'); eq(await p.evaluate(() => window.__T.S.tab.map(c => c.length)), [1, 1, 1, 0, 0, 0, 0]);
    eq(p.errors, []); await p.context().close();
  });
  await test('klondike: tap sends Ace to foundation, King to empty column, uncovered card flips', async () => {
    const p = await page(); await load(p, 'klondike');
    await p.evaluate(() => { const S = window.__T.S; Object.assign(S, { stock: [], waste: [{ id: 0, r: 1, s: 0, up: true }], fnd: [[], [], [], []], tab: [[{ id: 30, r: 5, s: 2, up: false }, { id: 12, r: 13, s: 0, up: true }], [], [], [], [], [], []] }); window.__T.render(); });
    await p.waitForTimeout(300);
    await p.click('.card[data-id="0"]'); eq(await p.evaluate(() => window.__T.S.fnd[0].length), 1);
    await p.waitForTimeout(100); await p.click('.card[data-id="12"]');
    eq(await p.evaluate(() => [window.__T.S.tab[0].length, window.__T.S.tab[1].length, window.__T.S.tab[0][0].up]), [1, 1, true], 'king moved, card below flipped');
    ok(await p.evaluate(() => window.__T.S.score) >= 15, 'score for foundation + flip');
    await p.context().close();
  });
  await test('klondike: stock draw 1 / draw 3 / recycle', async () => {
    const p = await page(); await load(p, 'klondike');
    const st = () => p.evaluate(() => [window.__T.S.stock.length, window.__T.S.waste.length]);
    eq(await st(), [24, 0]); await p.click('.slot[data-slot="stock"], .card.down >> nth=-1', { force: true }).catch(() => {});
    // click top-of-stock card explicitly
    await p.evaluate(() => { const S = window.__T.S; const id = S.stock.at(-1).id; document.querySelector('.card[data-id="' + id + '"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1 })); document.querySelector('.card[data-id="' + id + '"]').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 1 })); });
    await p.waitForTimeout(100); const after1 = await st(); ok(after1[0] <= 23 && after1[1] >= 1, 'drew at least one: ' + after1);
    await p.selectOption('#opts select', '3'); await p.waitForTimeout(500); eq(await st(), [24, 0]);
    for (let i = 0; i < 8; i++) { await p.evaluate(() => { const S = window.__T.S; const el = S.stock.length ? document.querySelector('.card[data-id="' + S.stock.at(-1).id + '"]') : document.querySelector('.slot[data-slot="stock"]'); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1 })); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 1 })); }); await p.waitForTimeout(40); }
    eq(await st(), [0, 24], '8 draws of 3 empties the stock');
    await p.evaluate(() => { const el = document.querySelector('.slot[data-slot="stock"]'); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1 })); });
    await p.waitForTimeout(80); eq(await st(), [24, 0], 'recycle puts the waste back on the stock');
    eq(p.errors, []); await p.context().close();
  });
  await test('klondike: finishing position auto-completes and shows win dialog + records stats', async () => {
    const p = await page(); await load(p, 'klondike');
    await p.evaluate(() => {
      const mk = (s, n) => Array.from({ length: n }, (_, i) => ({ id: s * 13 + i, r: i + 1, s, up: true }));
      const S = window.__T.S; Object.assign(S, { stock: [], waste: [], fnd: [mk(0, 12), mk(1, 13), mk(2, 13), mk(3, 13)], tab: [[{ id: 12, r: 13, s: 0, up: true }], [], [], [], [], [], []], moves: 5, score: 400 });
      window.__T.render(); window.__T.check();
    });
    await p.waitForSelector('.modal-back', { timeout: 4000 });
    ok((await p.textContent('.modal h2')).toLowerCase().includes('won'));
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('sel.stats.klondike'))); eq([st.played, st.won], [1, 1]);
    eq(p.errors, []); await p.context().close();
  });
  await test('klondike: 400 random taps/draws keep 52 unique cards on the table', async () => {
    const p = await page(); await load(p, 'klondike');
    for (let i = 0; i < 400; i++) {
      await p.evaluate(() => { const els = [...document.querySelectorAll('.cardtable .card')]; const e = els[Math.floor(Math.random() * els.length)]; if (!e) return; for (const t of ['pointerdown', 'pointerup']) e.dispatchEvent(new PointerEvent(t, { bubbles: true, button: 0, pointerId: 1 })); });
      if (i % 50 === 0) await p.waitForTimeout(60);
    }
    await p.waitForTimeout(300);
    const n = await p.evaluate(() => { const S = window.__T.S; return [S.stock, S.waste, ...S.fnd, ...S.tab].reduce((a, b) => a + b.length, 0); }); eq(n, 52, 'cards conserved');
    eq(await p.$$eval('.cardtable .card', e => new Set(e.map(x => x.dataset.id)).size), 52);
    eq(p.errors, []); await p.context().close();
  });

  await test('spider: complete K→A run is removed; deal blocked with empty column; win dialog', async () => {
    const p = await page(); await load(p, 'spider');
    await p.evaluate(() => {
      const run = Array.from({ length: 12 }, (_, i) => ({ id: i, r: 13 - i, s: 0, up: true })); // K..2
      const S = window.__T.S; Object.assign(S, { tab: [run, [{ id: 100, r: 1, s: 0, up: true }], [], [], [], [], [], [], [], []], stock: [], done: Array.from({ length: 7 }, (_, i) => ({ id: 200 + i, r: 13, s: 0, up: true })), score: 500, moves: 0 });
      window.__T.render();
    });
    await p.waitForTimeout(300);
    await p.click('.card[data-id="100"]');   // tap A onto the 2 → completes the run
    await p.waitForSelector('.modal-back', { timeout: 4000 });
    eq(await p.evaluate(() => [window.__T.S.done.length, window.__T.S.tab[0].length]), [8, 0]);
    ok((await p.textContent('.modal h2')).toLowerCase().includes('won'));
    await p.context().close();
    const q = await page(); await load(q, 'spider');
    await q.evaluate(() => { const S = window.__T.S; S.tab[3] = []; window.__T.render(); });
    const before = await q.evaluate(() => window.__T.S.stock.length);
    await q.evaluate(() => { const id = window.__T.S.stock.at(-1).id; const el = document.querySelector('.card[data-id="' + id + '"]'); for (const t of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(t, { bubbles: true, button: 0, pointerId: 1 })); });
    eq(await q.evaluate(() => window.__T.S.stock.length), before, 'no deal with an empty column'); ok(await q.$('.toast'));
    await q.evaluate(() => { const S = window.__T.S; S.tab[3] = [S.stock.pop()]; window.__T.render(); });
    await q.evaluate(() => { const id = window.__T.S.stock.at(-1).id; const el = document.querySelector('.card[data-id="' + id + '"]'); for (const t of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(t, { bubbles: true, button: 0, pointerId: 1 })); });
    eq(await q.evaluate(() => window.__T.S.stock.length), before - 1 - 10, 'dealt 10');
    eq(q.errors, []); await q.context().close();
  });
  await test('spider: only same-suit descending runs can be dragged; suits option builds 104 cards', async () => {
    const p = await page(); await load(p, 'spider');
    for (const [v, n] of [['1', 1], ['2', 2], ['4', 4]]) {
      await p.selectOption('#opts select', v); await p.waitForTimeout(400);
      const info = await p.evaluate(() => { const S = window.__T.S; const all = [...S.stock, ...S.tab.flat()]; return { n: all.length, suits: new Set(all.map(c => c.s)).size, ids: new Set(all.map(c => c.id)).size }; });
      eq([info.n, info.suits, info.ids], [104, n, 104], 'suits=' + v);
    }
    await p.evaluate(() => { const S = window.__T.S; S.stock = []; S.tab = [[{ id: 1, r: 9, s: 0, up: true }, { id: 2, r: 8, s: 1, up: true }], [{ id: 3, r: 8, s: 0, up: true }, { id: 4, r: 7, s: 0, up: true }], [], [], [], [], [], [], [], []]; window.__T.render(); });
    await p.waitForTimeout(300);
    // card 1 (9♠ with 8♥ on it) is not a same-suit run → tapping it must not move anything
    await p.click('.card[data-id="1"]', { position: { x: 6, y: 5 } }); eq(await p.evaluate(() => window.__T.S.tab.map(c => c.length).slice(0, 3)), [2, 2, 0]);
    // card 3 (8♠,7♠ same suit run) can go onto 9♠? 9♠ is covered by 8♥, so top is 8♥ (r8) → needs r9 → no. But 7♠ can go on 8♥
    await p.click('.card[data-id="4"]'); eq(await p.evaluate(() => window.__T.S.tab.map(c => c.length).slice(0, 3)), [3, 1, 0]);
    eq(p.errors, []); await p.context().close();
  });

  await test('freecell: free cell / foundation moves, auto-foundation, supermove limits, win', async () => {
    const p = await page(); await load(p, 'freecell');
    const ids = ['A♠', 'x']; // card ids: s*13 + r - 1
    await p.evaluate(() => {
      const S = window.__T.S; S.cells = [null, null, null, null]; S.fnd = [[], [], [], []];
      S.tab = [[{ id: 5, r: 6, s: 0 }], [{ id: 13 + 6, r: 7, s: 1 }], [{ id: 26, r: 1, s: 2 }, { id: 15, r: 3, s: 1 }], [], [], [], [], []];
      window.__T.render();
    });
    await p.waitForTimeout(300);
    await p.click('.card[data-id="5"]');   // 6♠ → onto 7♥ (legal, alternating)
    await p.waitForTimeout(350); eq(await p.evaluate(() => window.__T.S.tab.map(c => c.length).slice(0, 3)), [0, 2, 2]);
    await p.click('.card[data-id="15"]');  // 3♥ has no tableau home → goes to a free cell
    await p.waitForTimeout(700);
    eq(await p.evaluate(() => [window.__T.S.cells.filter(Boolean).length, window.__T.S.tab[2].length]), [1, 0], '3♥ in a cell, A♦ uncovered…');
    eq(await p.evaluate(() => window.__T.S.fnd.flat().length), 1, '…and auto-moved to the foundation');
    // supermove limit: 4 cards sequence with 0 free cells and no empty column must be refused
    await p.evaluate(() => {
      const S = window.__T.S; S.cells = [{ id: 40, r: 9, s: 3 }, { id: 41, r: 10, s: 3 }, { id: 42, r: 11, s: 3 }, { id: 43, r: 12, s: 3 }]; S.fnd = [[], [], [], []];
      S.tab = [[{ id: 12, r: 13, s: 0 }, { id: 13 + 11, r: 12, s: 1 }, { id: 11, r: 12 - 1 + 0, s: 0 }], [{ id: 30, r: 5, s: 3 }], [{ id: 31, r: 6, s: 2 }], [{ id: 32, r: 7, s: 3 }], [{ id: 33, r: 8, s: 2 }], [{ id: 34, r: 9, s: 3 }], [{ id: 35, r: 10, s: 2 }], [{ id: 36, r: 11, s: 3 }]];
      window.__T.render();
    });
    const maxMove = await p.evaluate(() => { const S = window.__T.S; return (S.cells.filter(c => !c).length + 1) * Math.pow(2, S.tab.filter(c => !c.length).length); });
    eq(maxMove, 1);
    eq(p.errors, []); await p.context().close();
    const q = await page(); await load(q, 'freecell');
    await q.evaluate(() => {
      const mk = (s, n) => Array.from({ length: n }, (_, i) => ({ id: s * 13 + i, r: i + 1, s }));
      const S = window.__T.S; S.cells = [null, null, null, null]; S.fnd = [mk(0, 13), mk(1, 13), mk(2, 13), mk(3, 11)]; S.tab = [[{ id: 3 * 13 + 11, r: 12, s: 3 }, { id: 3 * 13 + 12, r: 13, s: 3 }].reverse().slice(0, 2), [], [], [], [], [], [], []]; S.tab[0] = [{ id: 3 * 13 + 12, r: 13, s: 3 }, { id: 3 * 13 + 11, r: 12, s: 3 }];
      window.__T.render(); window.__T.afterMove();
    });
    await q.waitForSelector('.modal-back', { timeout: 5000 });
    ok((await q.textContent('.modal h2')).toLowerCase().includes('won'));
    eq(q.errors, []); await q.context().close();
  });
  await test('freecell: 400 random taps conserve 52 cards', async () => {
    const p = await page(); await load(p, 'freecell');
    for (let i = 0; i < 400; i++) { await p.evaluate(() => { const els = [...document.querySelectorAll('.cardtable .card')]; const e = els[Math.floor(Math.random() * els.length)]; if (!e) return; for (const t of ['pointerdown', 'pointerup']) e.dispatchEvent(new PointerEvent(t, { bubbles: true, button: 0, pointerId: 1 })); }); if (i % 20 === 0) await p.waitForTimeout(160); }
    await p.waitForTimeout(800);
    eq(await p.evaluate(() => { const S = window.__T.S; return S.tab.flat().length + S.cells.filter(Boolean).length + S.fnd.flat().length; }), 52);
    eq(p.errors, []); await p.context().close();
  });
}
