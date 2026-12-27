const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const out = {};
  const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { window.__QA = true; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/market/'); await p.waitForTimeout(1000);
  if (await p.isVisible('#pcOk')) await p.click('#pcOk', { timeout: 2000 }).catch(() => {});
  for (const id of ['peachsmoothie', 'pumpkinmuffins', 'snackplate', 'cherryoatmeal']) {
    await p.evaluate(id => __km.startGame(id), id); await p.waitForTimeout(1500);
    await p.evaluate(() => __km.skipCard()); await p.waitForTimeout(800);
    const need = await p.evaluate(() => __km.S.need.slice());
    await p.evaluate(() => { for (const k of __km.S.need) if (!__km.S.got.has(k)) __km.addToCart(k, innerWidth / 2, 200); }); await p.waitForTimeout(26000);
    out[id] = { need, phase: await p.evaluate(() => __km.S.phase + '/' + __km.S.scene), made: await p.evaluate(id => __km.S.made[id] || 0, id) };
    await p.screenshot({ path: __dirname + '/ph/mk2-' + id + '.png' });
  }
  out.errs = errs; console.log(JSON.stringify(out)); await b.close();
})();
