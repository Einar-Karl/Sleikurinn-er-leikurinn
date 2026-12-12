// Motion: win celebration in every game, pop / slide animations, sound toggle, reduced-motion respect
export default async function ({ test, page, load, ok, eq, BASE }) {
  const IDS = ['mahjong', 'shisen', 'gostop', 'omok', 'baduk', 'nonogram', 'sevens', 'oldmaid', 'daifugo', 'yut', 'klondike', 'spider', 'freecell', 'hearts', 'spades', 'blackjack', 'crazy8', 'gofish', 'holdem', 'gin', '2048', 'minesweeper', 'snake', 'sudoku', 'tetris', 'connect4', 'tictactoe', 'memory', 'breakout', 'reversi', 'checkers', 'mancala', 'pegsolitaire', 'pyramid', 'tripeaks', 'sliding', 'hanoi', 'lightsout', 'simon', 'dots', 'battleship', 'bubbles', 'match3', 'stack', 'chess', 'morris', 'hex'];
  const mpage = async (opts, init) => { const p = await page(opts); await p.addInitScript(() => { window.__motion = 1; }); if (init) await p.addInitScript(init); return p; };
  const winLights = p => p.evaluate(() => { const L = window.__lo, a = Array(25).fill(0); L.press(a, 6); L.g = a; L.tap(6); });

  await test('motion: every one of the 47 games celebrates a win (trophy + ring + confetti + glow) and shakes on a loss', async () => {
    const bad = [];
    for (const id of IDS) {
      const p = await mpage(); await load(p, id);
      await p.evaluate(() => window.__ui.win('Win', '<p>x</p>'));
      const r = await p.evaluate(() => ({ cel: !!document.querySelector('#celebrate .cel-emoji'), ring: !!document.querySelector('#celebrate .cel-ring'), cv: !!document.querySelector('#confetti'), glow: document.querySelector('#game').classList.contains('won'), modal: !!document.querySelector('.modal-back') }));
      if (!(r.cel && r.ring && r.cv && r.glow && r.modal)) bad.push(id + ' ' + JSON.stringify(r));
      await p.keyboard.press('Escape'); await p.waitForTimeout(1600);   // past the 1.5 s debounce
      await p.evaluate(() => window.__ui.lose('Lose', '<p>x</p>'));
      if (!(await p.evaluate(() => document.querySelector('#game').classList.contains('shake')))) bad.push(id + ' no shake');
      if (p.errors.length) bad.push(id + ' errors ' + p.errors[0]);
      await p.context().close();
    }
    eq(bad, []);
  });

  await test('motion: win shows the celebration first, then the dialog after ~1 s; pressing New game in between cancels the dialog', async () => {
    let p = await page({}, false); await load(p, 'lightsout'); await winLights(p); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!document.querySelector('#celebrate')), 'celebration visible'); eq(await p.$('.modal-back'), null, 'dialog not yet');
    await p.waitForSelector('.modal-back', { timeout: 3000 }); ok((await p.textContent('.modal')).includes('Lights out')); eq(p.errors, []); await p.context().close();
    p = await page({}, false); await load(p, 'lightsout'); await winLights(p); await p.waitForTimeout(250); await p.click('#newBtn'); await p.waitForTimeout(1500);
    eq(await p.$('.modal-back'), null, 'stale dialog must not appear after New game'); await p.context().close();
  });

  await test('motion: changed cells pop in, sliding tiles and Hanoi discs glide, cards fade out when removed; nothing animates when motion is off', async () => {
    let p = await mpage(); await load(p, 'tictactoe'); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#game button:not([disabled])').click()); await p.waitForTimeout(60);
    ok((await p.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.getKeyframes().some(k => /scale/.test(k.transform || ''))).length)) > 0, 'tic-tac-toe mark pops'); eq(p.errors, []); await p.context().close();
    p = await mpage(); await load(p, 'lightsout'); await p.waitForTimeout(400); await p.evaluate(() => window.__lo.tap(12)); await p.waitForTimeout(50);
    ok((await p.evaluate(() => document.getAnimations().length)) > 0, 'lights out cells pop'); await p.context().close();
    p = await mpage(); await load(p, 'sliding'); await p.waitForTimeout(400);
    await p.evaluate(() => { window.__sl.b = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0, 15]; window.__sl.tap(15); }); await p.waitForTimeout(40);
    ok((await p.evaluate(() => document.getAnimations().some(a => a.effect.getKeyframes().some(k => /translate/.test(k.transform || ''))))), 'tile glides'); await p.context().close();
    p = await mpage(); await load(p, 'hanoi'); await p.waitForTimeout(400); await p.evaluate(() => { window.__hn.tap(0); window.__hn.tap(2); }); await p.waitForTimeout(40);
    ok((await p.evaluate(() => document.getAnimations().some(a => a.effect.getKeyframes().some(k => /translate/.test(k.transform || ''))))), 'disc glides'); await p.context().close();
    p = await mpage(); await load(p, 'pyramid'); await p.waitForTimeout(300);
    await p.evaluate(() => { const S = window.__py.S; S.pyr = { 20: { id: 51, r: 6, s: 0 }, 21: { id: 52, r: 7, s: 1 }, 22: { id: 53, r: 3, s: 0 } }; window.__py.pick(51); window.__py.pick(52); });
    await p.waitForTimeout(60); ok(await p.evaluate(() => [...document.querySelectorAll('.card')].some(c => c.style.opacity === '0')), 'removed cards fade out'); await p.waitForTimeout(400);
    eq(await p.evaluate(() => document.querySelectorAll('.card').length > 0), true); await p.context().close();
    p = await page(); await load(p, 'tictactoe'); await p.evaluate(() => document.querySelector('#game button:not([disabled])').click()); await p.waitForTimeout(60);
    eq(await p.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.getKeyframes().some(k => /scale\(\.55\)/.test(k.transform || ''))).length), 0, 'fast test mode keeps motion off'); await p.context().close();
  });

  await test('motion: sound button toggles and remembers; prefers-reduced-motion keeps the trophy but drops confetti, shaking and glowing', async () => {
    let p = await mpage({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await load(p, 'lightsout');
    eq(await p.textContent('#soundBtn'), '🔊'); await p.click('#soundBtn'); eq(await p.textContent('#soundBtn'), '🔇'); eq(await p.evaluate(() => JSON.parse(localStorage.getItem('sel.sound'))), false);
    await p.reload(); await p.waitForSelector('#soundBtn'); eq(await p.textContent('#soundBtn'), '🔇'); eq(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1), true, 'header fits a phone'); await p.context().close();
    p = await mpage(); await p.emulateMedia({ reducedMotion: 'reduce' }); await load(p, 'lightsout'); await winLights(p); await p.waitForTimeout(200);
    const r = await p.evaluate(() => ({ cel: !!document.querySelector('#celebrate'), cv: !!document.querySelector('#confetti'), won: document.querySelector('#game').classList.contains('won') }));
    eq(r, { cel: true, cv: false, won: false }); eq(p.errors, []); await p.context().close();
  });

  await test('motion: sound labels and home-page entrance work in every language without errors or sideways scroll', async () => {
    for (const l of ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko']) {
      const p = await mpage({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await p.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l);
      await p.goto(BASE + 'index.html'); await p.waitForSelector('#soundBtn'); await p.waitForTimeout(600); ok((await p.getAttribute('#soundBtn', 'title')).length > 0, l + ' label');
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, l + ' overflow ' + ov); eq(p.errors, []); await p.context().close();
    }
  });
}
