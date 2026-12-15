// Online rooms v2: names + avatars, translated quick chat, room score, alternating first player, lost-message resend,
// rejoin after a reload, phone layout. Local transport (two tabs in one browser context share a BroadcastChannel).
import { startMock } from '../mock-realtime.mjs';
import fs from 'node:fs';
export default async function ({ test, ok, eq, BASE, browser }) {
  const attach = p => { p.errors = []; p.on('pageerror', e => p.errors.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/AudioContext/.test(m.text())) p.errors.push('console: ' + m.text()); }); return p; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // relay: separate browsers (own storage, own language) talking through the mock Ably relay on that port
  async function pair(id, { hostInit, guestInit, viewport, relay } = {}) {
    const vp = viewport || { width: 1000, height: 900 }; let ctx, h, g;
    if (relay) {
      const sdk = fs.readFileSync(new URL('../mock-ably-sdk.js', import.meta.url), 'utf8');
      const mk = async () => { const c = await browser.newContext({ viewport: vp }); await c.route('**/js/net-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.SEL_NET={authUrl:"/api/ably-token"};' })); await c.route('https://cdn.ably.com/**', r => r.fulfill({ contentType: 'text/javascript', body: sdk })); await c.addInitScript(u => { window.__ablyRelay = u; }, 'ws://127.0.0.1:' + relay + '/'); return c; };
      const c1 = await mk(), c2 = await mk(); h = attach(await c1.newPage()); g = attach(await c2.newPage()); ctx = { close: async () => { await c1.close(); await c2.close(); } };
    } else { ctx = await browser.newContext({ viewport: vp }); h = attach(await ctx.newPage()); g = attach(await ctx.newPage()); }
    if (hostInit) await h.addInitScript(hostInit); if (guestInit) await g.addInitScript(guestInit);
    await h.goto(BASE + 'play.html?g=' + id); await h.waitForSelector('#opts select');
    await h.selectOption('#opts select >> nth=0', 'online'); await h.waitForSelector('#netCreate'); await h.click('#netCreate'); await h.waitForSelector('#netCode');
    const code = await h.textContent('#netCode');
    await g.goto(BASE + 'play.html?g=' + id + '&room=' + code); await g.waitForSelector('.netplay', { timeout: 10000 }); await h.waitForSelector('.netplay', { timeout: 10000 });
    return { ctx, h, g, code };
  }
  const cell = async (p, i) => { await p.click(`.ttt button >> nth=${i}`, { force: true }).catch(() => {}); await sleep(250); };
  const marks = p => p.$$eval('.ttt button span', e => e.length);

  await test('online v2: names + avatars travel, chat arrives translated, room score counts wins, first player alternates', async () => {
    const mock = await startMock(8797);
    try {
    const { ctx, h, g } = await pair('tictactoe', { relay: 8797,
      hostInit: () => localStorage.setItem('sel.profile', JSON.stringify({ n: 'Rosa', a: '🐼' })),
      guestInit: () => { localStorage.setItem('sel.profile', JSON.stringify({ n: 'Kenji', a: '🦊' })); localStorage.setItem('sel.lang', JSON.stringify('ja')); },
    });
    ok((await h.textContent('.netplay')).includes('🦊 Kenji'), 'host sees the guest: ' + await h.textContent('.netplay'));
    ok((await g.textContent('.netplay')).includes('🐼 Rosa'), 'guest sees the host');
    // chat: the host picks "Nice move!" and the Japanese guest reads it in Japanese
    await h.click('#netChat'); await h.click('.netphb >> nth=2'); await g.waitForSelector('.netbub', { timeout: 4000 });
    ok((await g.textContent('.netbub')).includes('うまい'), 'translated bubble: ' + await g.textContent('.netbub'));
    ok((await g.textContent('.netbub')).includes('Rosa'));
    await sleep(1300); await h.click('#netChat'); await h.click('.netemob >> nth=0'); await sleep(1300); await h.click('#netChat'); await h.click('.netemob >> nth=5'); await sleep(400);
    ok((await g.$$eval('.netbub', e => e.map(x => x.textContent).join('|'))).includes('🎉'), 'emoji arrives');
    // host (X) wins the top row → score 1–0 on both screens (from each side's view)
    for (const [p, i] of [[h, 0], [g, 3], [h, 1], [g, 4], [h, 2]]) await cell(p, i);
    await h.waitForSelector('.modal-back', { timeout: 4000 }); await g.waitForSelector('.modal-back', { timeout: 4000 });
    eq(await h.textContent('#netScore'), '1 – 0'); eq(await g.textContent('#netScore'), '0 – 1');
    // rematch: now the guest plays first, and the host must wait
    await h.keyboard.press('Escape'); await g.keyboard.press('Escape'); await h.evaluate(() => document.querySelector('#newBtn').click()); await sleep(500);
    eq([await marks(h), await marks(g)], [0, 0], 'both boards cleared');
    ok((await g.textContent('.netp')).includes('先'), 'guest told they go first (ja): ' + await g.textContent('.netp'));
    ok((await h.textContent('.netp')).includes('You play second'), 'host now second');
    await cell(h, 4); eq(await marks(h), 0, 'host cannot start the rematch');
    await cell(g, 4); eq([await marks(h), await marks(g)], [1, 1], 'guest opens the rematch');
    eq(h.errors.concat(g.errors), []); await ctx.close();
    } finally { mock.close(); }
  });

  await test('online v2: a lost move is re-sent automatically; a player who reloads rejoins the same room', async () => {
    const { ctx, h, g, code } = await pair('tictactoe');
    await h.evaluate(() => { window.__ol._room._drop = 1; }); // the next move "gets lost" on the way
    await cell(h, 0); eq(await marks(h), 1); eq(await marks(g), 0, 'guest missed it at first');
    await g.waitForFunction(() => document.querySelectorAll('.ttt button span').length === 1, null, { timeout: 8000 });
    await cell(g, 4); eq([await marks(h), await marks(g)], [2, 2], 'game continues in step');
    // guest reloads the tab: same seat, both sides start a fresh game
    await g.reload(); await g.waitForSelector('.netplay', { timeout: 10000 }); await sleep(600);
    ok((await g.textContent('.netp')).includes(code), 'same room after reload');
    await h.waitForFunction(() => document.querySelectorAll('.ttt button span').length === 0, null, { timeout: 6000 });
    eq(await marks(g), 0); ok(await h.isVisible('.netplay'), 'host still connected');
    const first = (await h.textContent('.netp')).includes('You play first') ? h : g, second = first === h ? g : h;
    await cell(first, 8); eq([await marks(h), await marks(g)], [1, 1], 'play resumes after the reload'); void second;
    eq(h.errors.concat(g.errors), []); await ctx.close();
  });

  await test('online v2 quick match: two players pressing at the same moment still meet; "play the computer" leaves the queue', async () => {
    const mock = await startMock(8796);
    try {
      const sdk = fs.readFileSync(new URL('../mock-ably-sdk.js', import.meta.url), 'utf8');
      const mk = async () => { const c = await browser.newContext({ viewport: { width: 1000, height: 900 } }); await c.route('**/js/net-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.SEL_NET={authUrl:"/api/ably-token"};' })); await c.route('https://cdn.ably.com/**', r => r.fulfill({ contentType: 'text/javascript', body: sdk })); await c.addInitScript(u => { window.__ablyRelay = u; }, 'ws://127.0.0.1:8796/'); const p = attach(await c.newPage()); await p.goto(BASE + 'play.html?g=connect4'); await p.waitForSelector('#opts select'); await p.selectOption('#opts select >> nth=0', 'online'); await p.waitForSelector('#netQuick'); return p; };
      const a = await mk(), b = await mk(); await sleep(400);
      await Promise.all([a.click('#netQuick'), b.click('#netQuick')]);
      await a.waitForSelector('.netplay', { timeout: 15000 }); await b.waitForSelector('.netplay', { timeout: 15000 });
      const ra = await a.evaluate(() => window.__ol.role), rb = await b.evaluate(() => window.__ol.role); eq([ra, rb].sort(), [1, 2], 'one plays first, one second');
      // a third player finds nobody: the waiting screen offers the computer instead
      const c = await mk(); await c.click('#netQuick'); await c.waitForSelector('#netBot', { timeout: 6000 }); ok((await c.textContent('.netp')).includes('Looking for a player'));
      await c.click('#netBot'); await sleep(300); ok(!(await c.$('.netp')), 'online panel gone'); ok((await c.evaluate(() => document.querySelector('#opts select').value)) !== 'online', 'switched to a computer level');
      eq(a.errors.concat(b.errors, c.errors), []); for (const p of [a, b, c]) await p.context().close();
    } finally { mock.close(); }
  });

  await test('online v2 phone: lobby with profile + invite buttons fits 390 px; playing bar is compact', async () => {
    const { ctx, h, g } = await pair('connect4', { viewport: { width: 390, height: 844 } });
    for (const p of [h, g]) { eq(await p.evaluate(() => document.documentElement.scrollWidth), 390); ok(await p.evaluate(() => document.querySelector('.netp').getBoundingClientRect().height) < 110, 'compact bar'); }
    const p = await ctx.newPage(); attach(p); await p.goto(BASE + 'play.html?g=connect4'); await p.waitForSelector('#netCreate');
    ok(await p.isVisible('#netEdit'), 'profile chip'); await p.click('#netEdit'); await p.fill('#netName', 'Ana María'); await p.click('.netavb >> nth=7'); await p.click('#netSave');
    ok((await p.textContent('.netme')).includes('🌸') && (await p.textContent('.netme')).includes('Ana María'), 'profile saved');
    await p.click('#netCreate'); await p.waitForSelector('#netCode');
    ok(await p.isVisible('a.netwa') && await p.isVisible('a.netline') && await p.isVisible('#netCopy'), 'WhatsApp, LINE, copy');
    ok(/wa\.me\/\?text=.*room%3D/.test(await p.getAttribute('a.netwa', 'href')), 'WhatsApp link carries the invite');
    eq(await p.evaluate(() => document.documentElement.scrollWidth), 390);
    eq(h.errors.concat(g.errors, p.errors), []); await ctx.close();
  });
}
