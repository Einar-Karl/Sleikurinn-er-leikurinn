// End-to-end tests. Usage: node tests/e2e.mjs [filter]   (serve the repo on :8123 first)
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const BASE = process.env.BASE || 'http://localhost:8123/';
const filter = process.argv[2];
const IDS = ['klondike','spider','freecell','hearts','spades','blackjack','crazy8','gofish','holdem','gin','2048','minesweeper','snake','sudoku','tetris','connect4','tictactoe','memory','breakout','reversi','mahjong','shisen','gostop','omok','baduk','nonogram','sevens','oldmaid','daifugo','yut','checkers','mancala','pegsolitaire','pyramid','tripeaks','sliding','hanoi','lightsout','simon','dots','battleship'];
const browser = await chromium.launch();
let pass = 0, fail = 0; const failures = [];
async function page(opts = {}, fast = true) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1000, height: 900 }, hasTouch: !!opts.touch, isMobile: !!opts.mobile, locale: opts.locale || 'en-US' });
  const p = await ctx.newPage(); p.errors = [];
  p.on('pageerror', e => p.errors.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') p.errors.push('console: ' + m.text()); });
  if (fast) await p.addInitScript(() => { window.__fast = 1; });
  return p;
}
async function test(name, fn) {
  if (filter && !name.toLowerCase().includes(filter.toLowerCase())) return;
  const t0 = Date.now();
  try { await fn(); pass++; console.log('  ✓', name, `(${Date.now() - t0}ms)`); }
  catch (e) { fail++; failures.push(name); console.log('  ✗', name, '\n     ', (e.stack || e.message || String(e)).split('\n').slice(0, 4).join('\n      ')); }
}
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || 'not equal') + ': got ' + JSON.stringify(a) + ' expected ' + JSON.stringify(b)); };
const clickBtn = (p, sel, txt) => p.evaluate(([s, t]) => { const b = [...document.querySelectorAll(s)].find(x => x.textContent.trim().startsWith(t) && !x.disabled); if (b) { b.click(); return true; } return false; }, [sel, txt]);
const load = async (p, id) => { await p.goto(BASE + 'play.html?g=' + id); await p.waitForFunction(() => window.Game && window.Game.start && document.querySelector('#game').children.length > 0, null, { timeout: 8000 }); await p.waitForTimeout(150); };
const modalOpen = p => p.$('.modal-back').then(x => !!x);

// ---------------- site ----------------
await test('home grid: all 47 games linkable, filter chips (kind, Korea·Japan, who, quick), search, favourites', async () => {
  const p = await page(); await p.goto(BASE + 'index.html'); await p.waitForSelector('.gtile');
  const hrefs = await p.$$eval('#gridAll .gtile', t => t.map(a => a.getAttribute('href'))); eq(hrefs.length, 47); eq(new Set(hrefs).size, 47, 'unique hrefs');
  const n = () => p.$$eval('#gridAll .gtile', t => t.length).catch(() => 0);
  const chip = t => p.click(`.h-chips .hchip:text-is("${t}")`);
  await chip('♠ Cards'); eq(await n(), 16, 'cards incl. Sevens, Old Maid, Daifugō, Go-Stop');
  await p.click('.h-chips .hchip:has-text("Korea")'); eq(await n(), 10, 'Korea & Japan');
  await p.click('.h-chips .hchip:has-text("Alone")'); eq(await n(), 3, 'Korea & Japan alone: mahjong, shisen, nonogram');
  await p.click('.h-clear'); eq(await n(), 47, 'clear resets');
  await p.fill('#hq', 'othello'); eq(await p.$$eval('#gridAll .gtile', t => t.map(a => a.getAttribute('href'))), ['play.html?g=reversi'], 'alias search');
  await p.fill('#hq', 'zzzz'); ok(await p.$('.h-empty'), 'empty message'); await p.fill('#hq', '');
  await p.click('.gcell:has(a[href="play.html?g=hex"]) .gfav'); ok((await p.$$eval('.ggrid.mine .gtile', t => t.map(a => a.getAttribute('href')))).includes('play.html?g=hex'), 'favourite shows in Your games');
  await p.reload(); await p.waitForSelector('.ggrid.mine'); eq(await p.evaluate(() => JSON.parse(localStorage.getItem('sel.favs'))), ['hex']);
  eq(p.errors, []); await p.context().close();
});
await test('home layouts: switch Grid ⇄ Browse is remembered; shelves, category tabs (bottom bar on phones), ?layout= and old #anchors work', async () => {
  const p = await page(); await p.goto(BASE + 'index.html'); await p.waitForSelector('.gtile');
  await p.click('.h-sw:has-text("Browse")'); await p.waitForSelector('.shelf'); eq(await p.$('.gtile'), null, 'grid gone');
  ok(await p.$$eval('.shelf', s => s.length) >= 8, 'shelves'); eq(await p.$$eval('#shelf-asia .rcard', c => c.length), 10);
  await p.reload(); await p.waitForSelector('.shelf'); eq(await p.evaluate(() => JSON.parse(localStorage.getItem('sel.homeLayout'))), 'rows');
  await p.click('#shelf-cards .h-more'); await p.waitForSelector('.rgrid'); eq(await p.$$eval('.rgrid .rcard', c => c.length), 16);
  await p.click('.seg .hchip:has-text("Alone")'); eq(await p.$$eval('.rgrid .rcard', c => c.length), 6, 'solo card games');
  await p.click('.rtabs.top .rtab:has-text("Arcade")'); eq(await p.$$eval('.rgrid .rcard', c => c.length), 5);
  await p.goto(BASE + 'index.html?layout=grid#strategy'); await p.waitForSelector('.gtile'); eq(await p.$$eval('#gridAll .gtile', t => t.length), 13, '#strategy anchor filters (10 + Gomoku, Go, Yut)');
  await p.context().close();
  const q = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await q.goto(BASE + 'index.html?layout=rows'); await q.waitForSelector('.shelf');
  ok(await q.isVisible('.rtabs.bottom'), 'bottom tab bar on phone'); ok(!(await q.isVisible('.rtabs.top')), 'top tabs hidden on phone');
  await q.click('.rtabs.bottom .rtab:has-text("Puzzles")'); eq(await q.$$eval('.rgrid .rcard', c => c.length), 13);
  const ov = await q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, 'overflow ' + ov); eq(q.errors, []); await q.context().close();
});
await test('home: theme toggle persists', async () => {
  const p = await page(); await p.goto(BASE + 'index.html'); const before = await p.evaluate(() => document.documentElement.dataset.theme);
  await p.click('#themeBtn'); const after = await p.evaluate(() => document.documentElement.dataset.theme); ok(before !== after);
  await p.reload(); eq(await p.evaluate(() => document.documentElement.dataset.theme), after); await p.context().close();
});
await test('play: unknown game shows message', async () => {
  const p = await page(); await p.goto(BASE + 'play.html?g=nope'); await p.waitForSelector('.notice'); await p.context().close();
});
for (const id of IDS) {
  await test(`load ${id}: desktop + mobile, rules + stats modals, no errors`, async () => {
    for (const mob of [false, true]) {
      const p = await page(mob ? { viewport: { width: 390, height: 800 }, mobile: true, touch: true } : {});
      await load(p, id);
      eq(await p.$eval('#gameTitle', e => e.textContent.length > 3), true);
      await p.click('#rulesBtn'); ok(await modalOpen(p), 'rules modal'); await p.keyboard.press('Escape'); await p.waitForTimeout(50);
      await p.click('#statsBtn'); ok(await modalOpen(p), 'stats modal'); await p.keyboard.press('Escape');
      // horizontal overflow check (minesweeper expert scrolls on purpose)
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      ok(ov <= 1, 'page overflows horizontally by ' + ov + 'px (' + (mob ? 'mobile' : 'desktop') + ')');
      await p.waitForTimeout(300);
      eq(p.errors, []); await p.context().close();
    }
  });
}
const H = { test, page, load, ok, eq, clickBtn, modalOpen, BASE, browser };
import fs from 'node:fs';
const parts = ['solitaire', 'seats', 'simple', ...fs.readdirSync(new URL('./parts/', import.meta.url)).filter(f => /^(asia|more)_.*\.mjs$/.test(f)).map(f => f.replace('.mjs', '')).sort()];
for (const f of parts) { try { await (await import('./parts/' + f + '.mjs')).default(H); } catch (e) { if (e.code === 'ERR_MODULE_NOT_FOUND') console.log('(missing part ' + f + ')'); else throw e; } }
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`); if (fail) { console.log('Failed:', failures.join('; ')); process.exit(1); }
