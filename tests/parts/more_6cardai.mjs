// Easy / Medium / Hard computer players in Hearts, Spades, Crazy Eights, Daifugo, Sevens
export default async function ({ test, page, load, ok, eq }) {
  for (const id of ['hearts', 'spades', 'crazy8', 'daifugo', 'sevens']) {
    await test(`card AI ${id}: Difficulty (Easy/Medium/Hard/Auto) is offered, and a computer that blunders every time still plays only legal moves without errors`, async () => {
      const p = await page(); await load(p, id);
      eq(await p.$$eval('#opts label:last-child select option', o => o.map(x => x.value)), ['easy', 'medium', 'hard', 'auto']);
      eq(await p.$eval('#opts label:last-child select', s => s.value), 'medium');
      await p.evaluate(() => { Math.random = () => 0; });                 // every "oops" check fires
      await p.selectOption('#opts label:last-child select', 'easy'); await p.waitForTimeout(2500);
      const bad = p.errors.filter(e => !/favicon/.test(e)); eq(bad, []);
      await p.evaluate(() => { Math.random = () => 0.999; });             // never blunders
      await p.selectOption('#opts label:last-child select', 'hard'); await p.waitForTimeout(1500); eq(p.errors, []);
      await p.context().close();
    });
  }
}
