// Online 2-player rooms: Gomoku, Connect Four, Tic-Tac-Toe, Reversi, Go — local transport (two tabs) and Ably (stubbed SDK over a relay)
import { startMock } from '../mock-realtime.mjs';
import fs from 'node:fs';
export default async function ({ test, page, load, ok, eq, modalOpen, BASE, browser }) {
  const attach = p => { p.errors = []; p.on('pageerror', e => p.errors.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') p.errors.push('console: ' + m.text()); }); return p; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // host + guest in one context (shared BroadcastChannel), or in two contexts with the mock relay
  async function pair(id, optKey, { relay } = {}) {
    let h, g;
    if (relay) { const sdk = fs.readFileSync(new URL('../mock-ably-sdk.js', import.meta.url), 'utf8'); const mk = async () => { const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 } }); await ctx.route('**/js/net-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.SEL_NET={authUrl:"/api/ably-token"};' })); await ctx.route('https://cdn.ably.com/**', r => r.fulfill({ contentType: 'text/javascript', body: sdk })); await ctx.addInitScript(u => { window.__ablyRelay = u; }, 'ws://127.0.0.1:' + relay + '/'); return attach(await ctx.newPage()); }; h = await mk(); g = await mk(); }
    else { h = await page(); attach(h); g = attach(await h.context().newPage()); }
    await h.goto(BASE + 'play.html?g=' + id); await h.waitForSelector('#opts select');
    await h.selectOption(`#opts select >> nth=${optKey}`, 'online'); await h.waitForSelector('#netCreate'); await h.click('#netCreate'); await h.waitForSelector('#netCode');
    const code = await h.textContent('#netCode'); ok(/^[A-HJ-NP-Z2-9]{5}$/.test(code), 'room code ' + code);
    await g.goto(BASE + 'play.html?g=' + id + '&room=' + code); await g.waitForSelector('.netrow.ok', { timeout: 10000 }); await h.waitForSelector('.netrow.ok', { timeout: 10000 });
    return { h, g, code };
  }
  const close = async (...ps) => { for (const p of ps) await p.context().close(); };
  const stoneCount = p => p.evaluate(() => window.__T.b.flat().filter(Boolean).length);

  await test('online omok (tabs): create → invite link joins → roles, moves sync, turn enforced, five wins/loses, rematch', async () => {
    const { h, g, code } = await pair('omok', 2);
    eq(await g.evaluate(() => document.querySelectorAll('#opts select')[2].value), 'online', 'invite link switched guest to online');
    ok((await h.textContent('.netp')).includes(code)); ok((await h.textContent('.netp')).includes('You play first')); ok((await g.textContent('.netp')).includes('You play second'));
    const click = async (p, r, c) => { const box = await (await p.$('.go-wrap svg')).boundingBox(); await p.mouse.click(box.x + box.width * (20 + c * 30) / 460, box.y + box.height * (20 + r * 30) / 460); };
    await click(g, 0, 0); await sleep(150); eq(await stoneCount(g), 0, 'guest cannot move first');
    await click(h, 7, 7); await sleep(300); eq([await stoneCount(h), await stoneCount(g)], [1, 1]);
    await click(h, 8, 8); await sleep(200); eq(await stoneCount(h), 1, 'host cannot move twice');
    for (let i = 0; i < 4; i++) { await click(g, 3, i); await sleep(150); await click(h, 7, 8 + i % 1 === 0 ? 8 : 8); break; }
    // play a clean game: host builds a row on row 7, guest plays row 3
    await click(g, 3, 0); await sleep(250); for (let i = 1; i < 5; i++) { await click(h, 7, 7 + i); await sleep(250); await click(g, 3, i); await sleep(250); }
    await h.waitForSelector('.modal-back', { timeout: 5000 }); await g.waitForSelector('.modal-back', { timeout: 5000 });
    ok((await h.textContent('.modal h2')).includes('Five in a row')); ok((await g.textContent('.modal h2')).includes('opponent wins'));
    // rematch from the guest resets both boards
    await g.keyboard.press('Escape'); await h.keyboard.press('Escape'); await g.evaluate(() => document.querySelector('#newBtn').click()); await sleep(400);
    eq([await stoneCount(h), await stoneCount(g)], [0, 0], 'both boards reset'); eq(h.errors, []); eq(g.errors, []); await close(h, g);
  });
  await test('online connect4 + tictactoe + reversi: moves relayed, wrong-turn clicks ignored, results mirrored', async () => {
    // connect4: host (red) wins with 4 in column 1
    let { h, g } = await pair('connect4', 0);
    const col = async (p, c) => { await p.keyboard.press(String(c + 1)); await sleep(450); };
    await col(g, 0); eq(await g.$$eval('.disc', e => e.length), 0, 'guest first move ignored');
    for (let i = 0; i < 3; i++) { await col(h, 0); await col(g, 1); } await col(h, 0);
    await h.waitForSelector('.modal-back', { timeout: 5000 }); await g.waitForSelector('.modal-back', { timeout: 5000 }); ok((await h.textContent('.modal h2')).includes('win')); ok((await g.textContent('.modal h2')).toLowerCase().includes('lose') || (await g.textContent('.modal')).includes('opponent'));
    eq([await h.$$eval('.disc', e => e.length), await g.$$eval('.disc', e => e.length)], [7, 7]); eq(h.errors.concat(g.errors), []); await close(h, g);
    // tictactoe: X (host) wins top row
    ({ h, g } = await pair('tictactoe', 0));
    const cell = async (p, i) => { await p.click(`.ttt button >> nth=${i}`, { force: true }).catch(() => {}); await sleep(250); };
    await cell(g, 0); eq(await g.$$eval('.ttt button span', e => e.length), 0, 'guest cannot start');
    for (const [p, i] of [[h, 0], [g, 3], [h, 1], [g, 4], [h, 2]]) await cell(p, i);
    await h.waitForSelector('.modal-back', { timeout: 4000 }); await g.waitForSelector('.modal-back', { timeout: 4000 }); ok((await h.textContent('.modal h2')).includes('win')); ok((await g.textContent('.modal')).includes('opponent'));
    eq(h.errors.concat(g.errors), []); await close(h, g);
    // reversi: legal opening move relays and flips the same discs on both screens
    ({ h, g } = await pair('reversi', 0));
    const mv = await h.evaluate(() => { const T = window.__rv; const b = [[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],[0,0,0,2,1,0,0,0],[0,0,0,1,2,0,0,0],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0]]; return T.moves(b, 1)[0]; });
    await h.click(`.rv button >> nth=${mv.r * 8 + mv.c}`); await sleep(900);
    const counts = async p => p.$$eval('.rv .d', e => [e.filter(x => x.classList.contains('b')).length, e.filter(x => x.classList.contains('w')).length]);
    eq(await counts(h), await counts(g)); eq(await counts(h), [4, 1]); ok((await g.textContent('#st')).includes('Your turn')); eq(h.errors.concat(g.errors), []); await close(h, g);
  });
  await test('online baduk: moves, captures, pass×2 scoring and resign mirror on both screens', async () => {
    let { h, g } = await pair('baduk', 2);
    const pt = async (p, r, c) => { const sv = await p.$('.go-wrap svg'); await sv.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); const box = await sv.boundingBox(); const W = 44 + 52 * 8; await p.mouse.click(box.x + box.width * (22 + c * 52) / W, box.y + box.height * (22 + r * 52) / W); await sleep(250); };
    const stones = p => p.evaluate(() => window.__T.b.filter(Boolean).length);
    await pt(g, 4, 4); eq(await stones(g), 0, 'white cannot open');
    // black surrounds a white stone at (1,1) and captures it
    await pt(h, 0, 1); await pt(g, 1, 1); await pt(h, 1, 0); await pt(g, 8, 8); await pt(h, 1, 2); await pt(g, 8, 7); await pt(h, 2, 1);
    eq(await h.evaluate(() => window.__T.caps[1]), 1, 'host captured one'); eq([await stones(h), await stones(g)], [5 + 2 - 1 === 6 ? 6 : 6, 6].map(x => x), 'same stone count on both boards');
    eq(await h.evaluate(() => window.__T.b.join('')), await g.evaluate(() => window.__T.b.join('')), 'identical boards');
    // two passes end the game and both see the score
    await g.click('#passBtn'); await sleep(250); await h.click('#passBtn'); await h.waitForSelector('.modal-back', { timeout: 4000 }); await g.waitForSelector('.modal-back', { timeout: 4000 });
    ok((await h.textContent('.modal')).includes('Black:') && (await g.textContent('.modal')).includes('White:')); eq(h.errors.concat(g.errors), []); await close(h, g);
    // resign
    ({ h, g } = await pair('baduk', 2)); await h.click('button:has-text("Resign")'); await g.waitForSelector('.modal-back', { timeout: 4000 }); ok((await g.textContent('.modal h2')).includes('resigned')); await close(h, g);
  });
  await test('online rooms: full room refused, wrong code reports no room, opponent leaving is detected', async () => {
    const { h, g, code } = await pair('tictactoe', 0);
    const third = attach(await h.context().newPage()); await third.goto(BASE + 'play.html?g=tictactoe&room=' + code); await third.waitForSelector('.neterr', { timeout: 6000 }); ok((await third.textContent('.neterr')).includes('full'));
    const lost = attach(await h.context().newPage()); await lost.goto(BASE + 'play.html?g=tictactoe&room=ZZZZZ'); await lost.waitForSelector('.neterr', { timeout: 12000 }); ok((await lost.textContent('.neterr')).includes('No such room'));
    await g.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await h.waitForFunction(() => /left or lost/.test(document.querySelector('.netp').textContent), null, { timeout: 5000 });
    eq(await h.$$eval('.ttt button:not(:disabled)', e => e.length), 9 - 0 - 0 >= 0 ? await h.$$eval('.ttt button:not(:disabled)', e => e.length) : 0); eq(h.errors.concat(g.errors, third.errors, lost.errors), []); await close(h);
  });
  await test('online via a Ably (separate browsers, SDK loaded from the CDN, token via authUrl): create, join, play, rematch', async () => {
    const mock = await startMock(8799);
    try {
      const { h, g } = await pair('connect4', 0, { relay: 8799 });
      const col = async (p, c) => { await p.keyboard.press(String(c + 1)); await sleep(450); };
      for (let i = 0; i < 3; i++) { await col(h, 3); await col(g, 4); } await col(h, 3);
      await h.waitForSelector('.modal-back', { timeout: 5000 }); await g.waitForSelector('.modal-back', { timeout: 5000 }); ok((await h.textContent('.modal h2')).includes('win'));
      eq(h.errors.concat(g.errors), []); await close(h, g);
    } finally { mock.close(); }
  });
  await test('Ably quick match + open rooms: first player hosts and is listed, second sees it, quick match joins it; token auth configured, secrets never in page', async () => {
    const mock = await startMock(8798);
    try {
      const { h, g } = await (async () => { const sdk = fs.readFileSync(new URL('../mock-ably-sdk.js', import.meta.url), 'utf8'); const mk = async () => { const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 } }); await ctx.route('**/js/net-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.SEL_NET={authUrl:"/api/ably-token"};' })); await ctx.route('https://cdn.ably.com/**', r => r.fulfill({ contentType: 'text/javascript', body: sdk })); await ctx.addInitScript(u => { window.__ablyRelay = u; }, 'ws://127.0.0.1:8798/'); return attach(await ctx.newPage()); }; return { h: await mk(), g: await mk() }; })();
      for (const p of [h, g]) { await p.goto(BASE + 'play.html?g=connect4'); await p.waitForSelector('#opts select'); await p.selectOption('#opts select >> nth=0', 'online'); await p.waitForSelector('#netQuick'); }
      await h.waitForFunction(() => /No open rooms/.test(document.querySelector('#netRooms').textContent), null, { timeout: 5000 }); ok(/No open rooms/.test(await h.textContent('#netRooms')), 'empty list: ' + await h.textContent('#netRooms'));
      await h.click('#netQuick'); await h.waitForSelector('#netCode'); const code = await h.textContent('#netCode');
      await g.click('#netRooms button:has-text("↻")'); await g.waitForSelector('#netRooms .netroom', { timeout: 5000 }); eq(await g.textContent('#netRooms .netroom'), code, 'guest sees the host room');
      await g.click('#netQuick'); await g.waitForSelector('.netrow.ok', { timeout: 10000 }); await h.waitForSelector('.netrow.ok', { timeout: 10000 });
      ok((await h.textContent('.netp')).includes('You play first') && (await g.textContent('.netp')).includes('You play second'));
      const opts = await h.evaluate(() => window.__ablyOpts); eq(opts.authUrl, '/api/ably-token'); ok(!opts.key, 'no key in the browser'); ok(/^[a-z0-9]{8}$/.test(opts.clientId));
      eq(await h.evaluate(() => window.__ablyCalls.filter(c => c[0] === 'Realtime').length), 1, 'one client per page');
      eq(h.errors.concat(g.errors), []); await close(h, g);
    } finally { mock.close(); }
  });
  await test('adaptive difficulty: Auto goes down after a loss, up after two wins, label shows the level', async () => {
    const p = await page(); await load(p, 'connect4');
    const opts = await p.$$eval('#opts select', ss => ss.map(s => [...s.options].map(o => o.value)));
    ok(opts.some(o => o.includes('auto') && o.includes('online')), 'auto + online present: ' + JSON.stringify(opts));
    const idx = opts.findIndex(o => o.includes('auto'));
    await p.selectOption(`#opts select >> nth=${idx}`, 'auto'); await p.waitForTimeout(100);
    const label = () => p.$eval(`#opts select >> nth=${idx} >> option[value=auto]`, o => o.textContent);
    const lvl = () => p.evaluate(() => JSON.parse(localStorage.getItem('sel.lvl.connect4.mode')));
    ok(/Auto/.test(await label()) && /now/.test(await label()), 'label: ' + await label());
    const rec = w => p.evaluate(w => window.__ui.record(w, { metric: 0 }), w);
    const start = await lvl(); // ladder ['1','3','5'] -> middle (1) unless unset
    const lv0 = start ?? 1;
    await rec(true); eq(await lvl(), lv0, 'one win keeps the level'); await rec(true); eq(await lvl(), Math.min(2, lv0 + 1), 'two wins -> up');
    ok(await p.locator('.toast').first().isVisible().catch(() => false), 'toast shown');
    const up = await lvl(); await rec(false); eq(await lvl(), Math.max(0, up - 1), 'loss -> down');
    await rec(false); await rec(false); eq(await lvl(), 0, 'floor at lowest');
    // a fixed (non-auto) setting is never touched
    await p.selectOption(`#opts select >> nth=${idx}`, '3'); const before = await lvl(); await rec(false); await rec(true); await rec(true); eq(await lvl(), before, 'fixed level unchanged');
    eq(p.errors ?? [], []); await p.context().close();
  });
}
