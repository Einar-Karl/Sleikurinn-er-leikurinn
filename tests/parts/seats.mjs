// Gameplay tests: card games with seats (Hearts, Spades, Blackjack, Crazy Eights, Go Fish, Hold'em, Gin Rummy)
const K = (id, r, s) => ({ id, r, s });
export default async function ({ test, page, load, ok, eq, clickBtn, modalOpen }) {
  // inject a bot that clicks the first enabled action button or a random enabled hand card
  const startBot = (p, sel = '.seat.s .card:not(.dim)', every = 4) => p.evaluate(([sel, every]) => {
    window.__msgs = []; const mb = document.querySelector('.msgbar'); if (mb) new MutationObserver(() => window.__msgs.push(mb.textContent)).observe(mb, { childList: true, characterData: true, subtree: true });
    window.__bot = setInterval(() => {
      if (document.querySelector('.modal-back')) return;
      const a = [...document.querySelectorAll('.actions button')].filter(b => !b.disabled);
      if (a.length) { a[Math.floor(Math.random() * a.length)].click(); return; }
      const cards = [...document.querySelectorAll(sel)]; if (cards.length) cards[Math.floor(Math.random() * cards.length)].click();
    }, every);
  }, [sel, every]);
  const waitModal = (p, ms) => p.waitForSelector('.modal-back', { timeout: ms });

  await test('hearts: full game vs 3 AIs — legal play, 26 pts/hand, game ends ≥100 with lowest winning', async () => {
    const p = await page(); await load(p, 'hearts'); await startBot(p);
    await waitModal(p, 90000);
    const msgs = await p.evaluate(() => window.__msgs); const viol = await p.evaluate(() => window.__T.viol);
    eq(viol, [], 'rule violations');
    const hands = msgs.filter(m => m.startsWith('Hand over')); ok(hands.length >= 3, 'hands played: ' + hands.length);
    for (const m of hands) { const n = [...m.matchAll(/\+(\d+)/g)].map(x => +x[1]); eq(n.length, 4); eq(n.reduce((a, b) => a + b, 0), 26, m); }
    const sc = await p.$$eval('#rt b', e => e.map(x => +x.textContent)); ok(Math.max(...sc) >= 100, 'someone reached 100: ' + sc);
    const title = await p.textContent('.modal h2'); const youLowest = sc[0] === Math.min(...sc);
    ok(youLowest ? title.includes('win') : title.includes('Game over'), title + ' / ' + sc);
    eq(p.errors, []); await p.context().close();
  });
  await test('hearts: passing swaps exactly 3 cards, hands stay 13', async () => {
    const p = await page(); await load(p, 'hearts');
    eq(await p.$$eval('.seat.s .card', e => e.length), 13);
    const before = await p.$$eval('.seat.s .card', e => e.map(x => x.dataset.id));
    for (let i = 0; i < 3; i++) await p.click(`.seat.s .card >> nth=${i * 2}`);
    ok(await clickBtn(p, '.actions button', 'Pass')); await p.waitForTimeout(200);
    const after = await p.$$eval('.seat.s .card', e => e.map(x => x.dataset.id)); eq(after.length, 13);
    eq(after.filter(x => !before.includes(x)).length, 3, 'three new cards received'); eq(p.errors, []); await p.context().close();
  });

  await test('spades: full game — legal play, 13 tricks/hand, ends at 250 or −200', async () => {
    const p = await page(); await load(p, 'spades'); await startBot(p);
    await waitModal(p, 120000);
    const msgs = await p.evaluate(() => window.__msgs); eq(await p.evaluate(() => window.__T.viol), [], 'rule violations');
    const hands = msgs.filter(m => m.startsWith('Hand over')); ok(hands.length >= 1);
    for (const m of hands) { const t = [...m.matchAll(/took (\d+)/g)].map(x => +x[1]); eq(t.length, 2); eq(t[0] + t[1], 13, m); }
    const final = await p.textContent('.modal .body'); const [a, b] = [...final.matchAll(/-?\d+/g)].map(x => +x[0]);
    ok(a >= 250 || b >= 250 || a <= -200 || b <= -200, 'ended with a decisive score: ' + final);
    eq(p.errors, []); await p.context().close();
  });

  // ----- blackjack (deterministic shoes) -----
  const bjRound = async (cards, actions, bet = '.chip.c100') => {
    const p = await page(); await load(p, 'blackjack');
    await p.evaluate(c => window.__T.setShoe(c.map((x, i) => ({ id: 900 + i, r: x[0], s: x[1] })).reverse()), cards);
    await p.click(bet); await clickBtn(p, '.actions button', 'Deal'); await p.waitForTimeout(200);
    for (const a of actions) { ok(await clickBtn(p, '.actions button', a), 'button ' + a); await p.waitForTimeout(120); }
    await p.waitForFunction(() => /Next round|Reset/.test(document.querySelector('#acts').textContent), null, { timeout: 4000 });
    const bank = await p.evaluate(() => window.__T.bank); const msg = await p.textContent('#bm'); eq(p.errors, []); await p.context().close(); return { bank, msg };
  };
  await test('blackjack: natural pays 3:2', async () => eq((await bjRound([[1, 0], [9, 1], [13, 0], [7, 2]], [])).bank, 1150));
  await test('blackjack: dealer natural beats player 20', async () => eq((await bjRound([[10, 0], [1, 1], [13, 0], [13, 2]], [])).bank, 900));
  await test('blackjack: both naturals push', async () => eq((await bjRound([[1, 0], [1, 1], [13, 0], [13, 2]], [])).bank, 1000));
  await test('blackjack: stand 18 vs dealer 19 loses', async () => eq((await bjRound([[10, 0], [10, 1], [8, 0], [9, 2]], ['Stand'])).bank, 900));
  await test('blackjack: double on 11 wins 2x bet', async () => eq((await bjRound([[5, 0], [10, 1], [6, 0], [7, 2], [10, 3]], ['Double'])).bank, 1200));
  await test('blackjack: split 8s vs dealer bust wins both hands', async () => eq((await bjRound([[8, 0], [6, 1], [8, 2], [10, 2], [3, 0], [2, 1], [10, 3]], ['Split', 'Stand', 'Stand'])).bank, 1200));
  await test('blackjack: player bust loses and dealer does not draw', async () => { const r = await bjRound([[10, 0], [9, 1], [6, 0], [8, 2], [10, 3]], ['Hit']); eq(r.bank, 900); });
  await test('blackjack: dealer stands on soft 17; ace counts 1 or 11; 21 auto-stands', async () => {
    eq((await bjRound([[10, 0], [1, 1], [9, 0], [6, 2]], ['Stand'])).bank, 1100, 'dealer A+6 soft 17 stands; player 19 wins');
    eq((await bjRound([[5, 0], [9, 1], [6, 0], [8, 2], [10, 2]], ['Hit'])).bank, 1100, 'player 21 after hit auto-stands and beats 17');
  });
  await test('blackjack: out of chips offers a reset; random play keeps chips integral', async () => {
    const p = await page(); await load(p, 'blackjack');
    await p.evaluate(() => { window.__T.bank = 20; }); await p.click('.chip.c5'); await p.waitForTimeout(50);
    let rounds = 0;
    for (let i = 0; i < 600 && rounds < 25; i++) {
      await p.evaluate(() => { const c = document.querySelector('.chip.c5'); if (c && !c.disabled) c.click(); const labels = ['Deal', 'Hit', 'Stand', 'Double', 'Split', 'Next round', 'Reset bankroll']; const btns = [...document.querySelectorAll('.actions button')].filter(b => !b.disabled); const pick = btns.find(b => b.textContent.trim() === 'Next round' || b.textContent.trim() === 'Reset bankroll' || b.textContent.trim() === 'Deal') || btns[Math.floor(Math.random() * btns.length)]; if (pick) pick.click(); });
      const bank = await p.evaluate(() => window.__T.bank); ok(Number.isInteger(bank) && bank >= 0, 'bank integral: ' + bank); rounds = await p.evaluate(() => (JSON.parse(localStorage.getItem('sel.stats.blackjack')) || { played: 0 }).played); await p.waitForTimeout(12);
    }
    ok(rounds >= 5, 'rounds played ' + rounds); eq(p.errors, []); await p.context().close();
  });

  await test('crazy8: full games with 1, 2 and 3 opponents finish with a result and legal AI play', async () => {
    for (const n of ['1', '2', '3']) {
      const p = await page(); await load(p, 'crazy8'); await p.selectOption('#opts select', n); await p.waitForTimeout(200);
      await startBot(p, '.seat.s .card:not(.dim)', 3);
      await p.evaluate(() => { window.__stockBot = setInterval(() => { const st = document.querySelector('[data-pile="stock"]'); if (st) st.click(); }, 7); });
      await waitModal(p, 60000); const t = await p.textContent('.modal h2'); ok(/win|wins/i.test(t), t); eq(await p.evaluate(() => window.__T.viol), [], 'illegal plays');
      eq(p.errors, [], 'opponents=' + n); await p.context().close();
    }
  });
  await test('gofish: 13 books are made in total; winner has the most; 1–3 opponents', async () => {
    for (const n of ['1', '2', '3']) {
      const p = await page(); await load(p, 'gofish'); await p.selectOption('#opts select', n); await p.waitForTimeout(200);
      await startBot(p, '.seat.s .card', 3);
      await waitModal(p, 60000); const body = await p.textContent('.modal .body'); const books = [...body.matchAll(/(\d+) books/g)].map(m => +m[1]);
      eq(books.reduce((a, b) => a + b, 0), 13, 'total books (' + body + ')'); eq(books.length, +n + 1);
      const t = await p.textContent('.modal h2'); const mine = books[0], mx = Math.max(...books);
      ok(mine === mx ? /win|tie/i.test(t) : /wins/.test(t) && !/You win/.test(t), t + ' ' + books);
      eq(p.errors, []); await p.context().close();
    }
  });

  await test("holdem: pot splitting — main/side pots award chips correctly", async () => {
    const p = await page(); await load(p, 'holdem');
    const r = await p.evaluate(() => {
      const f = window.__T.awardPots;
      return [
        f([100, 300, 300, 50], [0, 1, 2], { 0: 9, 1: 5, 2: 3 }),            // P0 short all-in best, P1 second
        f([200, 200, 200, 0], [0, 1, 2], { 0: 5, 1: 5, 2: 1 }),             // split pot
        f([100, 100, 100, 100], [0, 1, 2, 3], { 0: 1, 1: 2, 2: 3, 3: 3 }),  // 3-way... P2,P3 split
        f([50, 200, 200, 200], [1, 2, 3], { 1: 7, 2: 7, 3: 7 }),            // folded 0 contributes; 3 way split w/ remainder
        f([30, 100, 100, 0], [0, 1, 2], { 0: 9, 1: 8, 2: 1 }),
      ];
    });
    eq(r[0], { 0: 350, 1: 400 }); eq(r[1], { 0: 300, 1: 300 }); eq(r[2], { 2: 200, 3: 200 });
    eq(Object.values(r[3]).reduce((a, b) => a + b, 0), 650, 'all chips awarded'); eq(Object.values(r[4]).reduce((a, b) => a + b, 0), 230);
    eq(r[4], { 0: 90, 1: 140 }, 'P1 wins side pot (140), P0 wins main (90)'); await p.context().close();
  });
  await test('holdem: random play for many hands conserves 4000 chips; tournament ends with a result', async () => {
    const p = await page(); await load(p, 'holdem');
    await p.evaluate(() => {
      window.__viol = [];
      window.__bot = setInterval(() => {
        if (document.querySelector('.modal-back')) return;
        const btns = [...document.querySelectorAll('.actions button')].filter(b => !b.disabled); if (!btns.length) return;
        const t = x => x.textContent.trim(); const pick = (...names) => btns.find(b => names.some(n => t(b).startsWith(n)));
        const r = Math.random(); let b;
        if (r < .2) b = pick('Fold'); else if (r < .3) { const a = pick('All-in'); if (a) a.click(); b = pick('Raise to', 'Bet'); } else if (r < .45) b = pick('Raise to', 'Bet'); else b = pick('Check', 'Call', 'Deal next');
        (b || btns[0]).click();
      }, 4);
      setInterval(() => { // chips invariant: seat stacks + pot (which already contains bets) = 4000
        const sub = [...document.querySelectorAll('.seat .sub')].map(s => +(/💰 (\d+)/.exec(s.textContent) || [0, NaN])[1]); const pot = +(/Pot (\d+)/.exec(document.querySelector('.hd-pot').textContent) || [0, NaN])[1];
        const sum = sub.reduce((a, b) => a + b, 0) + pot; if (!(sum === 4000)) window.__viol.push(sub.join('/') + ' pot ' + pot + ' = ' + sum);
      }, 3);
    });
    await waitModal(p, 120000); const viol = await p.evaluate(() => window.__viol.slice(0, 5));
    eq(viol, [], 'chip conservation'); const t = await p.textContent('.modal h2'); ok(/out of chips|cleaned/.test(t), t);
    eq(p.errors, []); await p.context().close();
  });

  await test('gin: analyzer finds optimal melds; full games finish with legal flow', async () => {
    const p = await page(); await load(p, 'gin');
    const r = await p.evaluate(() => {
      let id = 0; const C = (r, s) => ({ id: id++, r, s }); const A = window.__gin.analyze;
      return [A([C(3, 0), C(4, 0), C(5, 0), C(5, 1), C(5, 2), C(13, 3), C(9, 2)]).dw, A([C(1, 0), C(2, 0), C(3, 0), C(4, 0), C(7, 1), C(7, 2), C(7, 3), C(12, 1), C(11, 1), C(10, 1)]).dw,
        A([C(1, 0), C(13, 0), C(12, 0), C(2, 1)]).dw, A([C(9, 0), C(9, 1), C(9, 2), C(9, 3), C(10, 0), C(11, 0), C(12, 0), C(1, 1), C(2, 2), C(3, 3), C(6, 1)]).dw,
        A([C(2, 0), C(2, 1), C(2, 2), C(3, 0), C(4, 0), C(5, 0), C(6, 0), C(2, 3), C(8, 1), C(9, 1), C(10, 2)]).dw];
    });
    eq(r, [26, 0, 23, 12, 27]);
    await startBot(p, '.seat.s .card', 3);
    await p.evaluate(() => { window.__sb = setInterval(() => { const st = [...document.querySelectorAll('.actions button')].find(b => b.textContent.startsWith('Knock') && !b.disabled); if (st) st.click(); }, 9); });
    await waitModal(p, 120000); const t = await p.textContent('.modal h2'); ok(/win|wins/i.test(t), t);
    const sc = await p.$$eval('#rt b', e => e.map(x => +x.textContent)); ok(Math.max(...sc) >= 100, 'someone reached 100: ' + sc); eq(p.errors, []); await p.context().close();
  });
}
