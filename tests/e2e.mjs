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
await test('home: lists 10 Asia + 10 card + 10 simple + 3 more games, all linkable', async () => {
  const p = await page(); await p.goto(BASE + 'index.html'); await p.waitForSelector('.tile');
  eq(await p.$$eval('#gridCards .tile', t => t.length), 10); eq(await p.$$eval('#gridSimple .tile', t => t.length), 10); eq(await p.$$eval('#gridAsia .tile', t => t.length), 10); eq(await p.$$eval('#gridMore .tile', t => t.length), 11);
  const hrefs = await p.$$eval('.cat:not(.daily) .tile', t => t.map(a => a.getAttribute('href'))); eq(hrefs.length, 41);
  eq(new Set(hrefs).size, 41, 'unique hrefs'); eq(p.errors, []); await p.context().close();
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
