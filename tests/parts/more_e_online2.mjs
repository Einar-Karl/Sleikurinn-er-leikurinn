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

  await test('online chess: board flips for black, moves relay, wrong-turn taps ignored, fool\'s mate ends it on both screens', async () => {
    const { ctx, h, g } = await pair('chess');
    eq(await h.evaluate(() => window.__ch.me), 'w'); eq(await g.evaluate(() => window.__ch.me), 'b');
    ok(await g.evaluate(() => document.querySelector('.ch').classList.contains('flip')), 'black sees the board turned');
    const mv = async (p, f, t) => { await p.evaluate(([f, t]) => { window.__ch.click(f); window.__ch.click(t); }, [f, t]); await sleep(250); };
    await mv(g, 12, 28); eq(await h.evaluate(() => window.__ch.S.b[28]), null, 'black cannot move first');
    await mv(h, 53, 45); eq(await g.evaluate(() => window.__ch.S.b[45] && window.__ch.S.b[45].t), 'P', 'f3 reached black');
    await mv(h, 54, 38); eq(await g.evaluate(() => window.__ch.S.b[38]), null, 'white cannot move twice');
    await mv(g, 12, 28); await mv(h, 54, 38); await mv(g, 3, 39);
    await h.waitForSelector('.modal-back', { timeout: 4000 }); await g.waitForSelector('.modal-back', { timeout: 4000 });
    ok((await g.textContent('.modal h2')).includes('Checkmate'), 'black wins'); ok((await h.textContent('.modal')).includes('opponent'), 'white told the opponent won');
    eq(await h.textContent('#netScore'), '0 – 1'); eq(h.errors.concat(g.errors), []); await ctx.close();
  });

  await test('online ludo: 3 people + 1 computer seat in one room; every board stays identical move for move', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 } });
    const ps = []; for (let i = 0; i < 3; i++) { const p = attach(await ctx.newPage()); await p.addInitScript(() => { window.__fast = 1; }); ps.push(p); }
    const [h, g1, g2] = ps;
    await h.goto(BASE + 'play.html?g=ludo'); await h.waitForSelector('#opts select'); await h.selectOption('#opts select >> nth=1', 'online'); await h.click('#netCreate'); await h.waitForSelector('#netCode');
    const code = await h.textContent('#netCode');
    for (const p of [g1, g2]) { await p.goto(BASE + 'play.html?g=ludo&room=' + code); await p.waitForSelector('.netseats', { timeout: 8000 }); }
    await h.waitForFunction(() => !document.querySelector('#netStart').disabled, null, { timeout: 5000 });
    ok((await h.textContent('.netp')).includes('3 of 4'), 'host sees 3 of 4 players: ' + await h.textContent('.netp'));
    await h.click('#netStart'); for (const p of ps) await p.waitForSelector('.netplay', { timeout: 6000 });
    eq(await Promise.all(ps.map(p => p.evaluate(() => window.__ld.me))), [0, 1, 2], 'seats → red, green, yellow');
    eq((await h.evaluate(() => window.__ld.humanCols())).sort(), [0, 1, 2]);
    // everybody plays: roll when it is your turn, move the first piece that can move
    const play = p => p.evaluate(() => { const L = window.__ld; if (L.over || L.busy || L.turn !== L.me) return; if (L.die == null) L.roll(); else { const k = L.movable(L.me, L.die); if (k.length) L.move(k[0]); } });
    let same = 0, ended = false;
    for (let i = 0; i < 900 && !ended; i++) {
      for (const p of ps) await play(p); await sleep(15);
      if (i % 40 === 39) { const st = await Promise.all(ps.map(p => p.evaluate(() => [window.__ld.step, JSON.stringify(window.__ld.P), window.__ld.over]))); if (st.every(x => x[0] === st[0][0])) { eq(st.map(x => x[1]), [st[0][1], st[0][1], st[0][1]], 'identical boards at step ' + st[0][0]); same++; } ended = st.some(x => x[2]); }
    }
    ok(same >= 3, 'compared the boards at least 3 times (' + same + ')');
    ok(await h.evaluate(() => window.__ld.step) > 60, 'the game moved on: ' + await h.evaluate(() => window.__ld.step) + ' events');
    eq(ps.flatMap(p => p.errors), []); await ctx.close();
  });

  await test('online snakes & ladders: two players race to 100; both screens show the same squares and the same winner', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 } });
    const h = attach(await ctx.newPage()), g = attach(await ctx.newPage()); for (const p of [h, g]) await p.addInitScript(() => { window.__fast = 1; });
    await h.goto(BASE + 'play.html?g=snakes'); await h.waitForSelector('#opts select'); await h.selectOption('#opts select >> nth=2', 'online'); await h.click('#netCreate'); await h.waitForSelector('#netCode');
    await g.goto(BASE + 'play.html?g=snakes&room=' + await h.textContent('#netCode')); await g.waitForSelector('.netplay'); await h.waitForSelector('.netplay');
    eq([await h.evaluate(() => window.__sn.me), await g.evaluate(() => window.__sn.me)], [0, 1]);
    await g.evaluate(() => window.__sn.roll()); await sleep(100); eq(await h.evaluate(() => window.__sn.step), 0, 'guest cannot roll out of turn');
    let over = false;
    for (let i = 0; i < 1500 && !over; i++) { for (const p of [h, g]) await p.evaluate(() => { const S = window.__sn; if (!S.over && !S.busy && S.turn === S.me) S.roll(); }); await sleep(10); if (i % 25 === 0) over = await h.evaluate(() => window.__sn.over); }
    await g.waitForFunction(() => window.__sn.over, null, { timeout: 5000 }); await sleep(200);
    eq(await h.evaluate(() => JSON.stringify(window.__sn.pos)), await g.evaluate(() => JSON.stringify(window.__sn.pos)), 'same squares');
    const hw = (await h.textContent('.modal h2')).includes('You win'), gw = (await g.textContent('.modal h2')).includes('You win'); ok(hw !== gw, 'exactly one winner');
    eq(h.errors.concat(g.errors), []); await ctx.close();
  });

  await test('online xiangqi + shogi: second player sees the board turned, 10 moves each way stay identical, out-of-turn taps ignored', async () => {
    for (const [id, H, mine, theirs] of [['xiangqi', '__xq', 'r', 'b'], ['shogi', '__sg', 'b', 'w']]) {
      const { ctx, h, g } = await pair(id);
      eq([await h.evaluate(H => window[H].me, H), await g.evaluate(H => window[H].me, H)], [mine, theirs], id + ' sides');
      ok(await g.evaluate(() => !!document.querySelector('svg.flip, .sg-b.flip')), id + ' board turned for the second player');
      // one move: pick a legal move with a single way to play it and tap from-square, then to-square
      const go = (p, sd) => p.evaluate(([H, sd]) => { const G = window[H], st = H === '__xq' ? G.B : G.S, L = G.legal(st, sd).filter(m => !m.d);
        const ms = H === '__xq' ? L.map(m => ({ f: m[0], t: m[1] })) : L.filter(m => L.filter(x => x.f === m.f && x.t === m.t).length === 1);
        const m = ms[Math.floor(Math.random() * ms.length)]; G.tap(m.f); G.tap(m.t); return [m.f, m.t]; }, [H, sd]);
      const board = p => p.evaluate(H => JSON.stringify(H === '__xq' ? window[H].B : window[H].S), H);
      const before = await board(h); await go(g, theirs).catch(() => null); await sleep(150); eq(await board(h), before, id + ': second player cannot open');
      for (let i = 0; i < 10; i++) { await go(h, mine); await sleep(180); await go(g, theirs); await sleep(180); if (await h.evaluate(H => window[H].over, H)) break; }
      eq(await board(h), await board(g), id + ': identical after 20 moves');
      eq(h.errors.concat(g.errors), []); await ctx.close();
    }
  });

  await test('online backgammon: each player sees themselves as white; dice and moves mirror; a full game ends with one winner', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 } });
    const h = attach(await ctx.newPage()), g = attach(await ctx.newPage()); for (const p of [h, g]) await p.addInitScript(() => { window.__fast = 1; });
    await h.goto(BASE + 'play.html?g=backgammon'); await h.waitForSelector('#opts select'); await h.selectOption('#opts select >> nth=0', 'online'); await h.click('#netCreate'); await h.waitForSelector('#netCode');
    await g.goto(BASE + 'play.html?g=backgammon&room=' + await h.textContent('#netCode')); await g.waitForSelector('.netplay'); await h.waitForSelector('.netplay');
    eq([await h.evaluate(() => window.__bg.turn), await g.evaluate(() => window.__bg.turn)], [0, 1], 'host rolls first');
    const play = p => p.evaluate(() => { const B = window.__bg; if (B.over || B.busy || B.turn !== 0) return; if (!B.dice) return B.roll(); const L = B.legal(); if (L.length) { B.tap(L[0].m[0]); B.tap(L[0].m[1]); } });
    const mirror = async () => { const a = await h.evaluate(() => JSON.stringify(window.__bg.S)), b = await g.evaluate(() => JSON.stringify(window.__bg.flip(window.__bg.S))); return [a, b]; };
    let checks = 0;
    for (let i = 0; i < 4000; i++) {
      await play(h); await play(g); await sleep(5);
      if (i % 15 === 14) { const busy = await Promise.all([h, g].map(p => p.evaluate(() => window.__bg.busy || !!window.__bg.dice))); if (!busy[0] && !busy[1]) { const [a, b] = await mirror(); eq(a, b, 'mirror at step ' + i); checks++; } if (await h.evaluate(() => window.__bg.over) || await g.evaluate(() => window.__bg.over)) break; }
    }
    await h.waitForSelector('.modal-back', { timeout: 8000 }); await g.waitForSelector('.modal-back', { timeout: 8000 });
    ok(checks >= 2, 'mirror checked ' + checks + ' times');
    const hw = /win/.test(await h.textContent('.modal h2')) && !/opponent/i.test(await h.textContent('.modal h2')), gw = /win/.test(await g.textContent('.modal h2')) && !/opponent/i.test(await g.textContent('.modal h2'));
    ok(hw !== gw, 'one winner: ' + await h.textContent('.modal h2') + ' / ' + await g.textContent('.modal h2'));
    eq(h.errors.concat(g.errors), []); await ctx.close();
  });

  await test('online chinese checkers: 2 people + the computer in a 3-seat room; the boards stay identical', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 } });
    const h = attach(await ctx.newPage()), g = attach(await ctx.newPage()); for (const p of [h, g]) await p.addInitScript(() => { window.__fast = 1; localStorage.setItem('sel.opt.chinesecheckers', JSON.stringify({ n: '3', lv: 'online' })); });
    await h.goto(BASE + 'play.html?g=chinesecheckers'); await h.waitForSelector('#netCreate'); await h.click('#netCreate'); await h.waitForSelector('#netCode');
    await g.goto(BASE + 'play.html?g=chinesecheckers&room=' + await h.textContent('#netCode')); await g.waitForSelector('.netseats');
    await h.waitForFunction(() => !document.querySelector('#netStart').disabled); await h.click('#netStart'); await h.waitForSelector('.netplay'); await g.waitForSelector('.netplay');
    eq([await h.evaluate(() => window.__cc.me), await g.evaluate(() => window.__cc.me)], [0, 1]);
    const play = p => p.evaluate(() => { const C = window.__cc; if (C.over || C.busy || C.turn !== C.me) return; C.auto(); });
    for (let i = 0; i < 400; i++) { await play(h); await play(g); await sleep(10); if (i % 50 === 49 && await h.evaluate(() => window.__cc.over)) break; }
    await sleep(300); const st = await Promise.all([h, g].map(p => p.evaluate(() => [window.__cc.step, JSON.stringify(window.__cc.occ)])));
    ok(st[0][0] > 30, 'moves played: ' + st[0][0]); if (st[0][0] === st[1][0]) eq(st[0][1], st[1][1], 'identical boards');
    eq(h.errors.concat(g.errors), []); await ctx.close();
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
