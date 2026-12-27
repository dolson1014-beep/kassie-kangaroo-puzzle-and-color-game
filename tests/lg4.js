// Stage 4: Kassie at the Market on a simulated iOS 12 iPad: start, read the list, drag an item into the cart.
const { chromium, BASE, open } = require('./sim');
(async () => {
  const b = await chromium.launch();
  const t = await open(b, { width: 1024, height: 768 }, { init: () => { window.__QA = true; } }); const p = t.p; const R = {};
  await p.goto(BASE + '/legacy/market/#party'); await t.wait(1800);
  if (await t.vis('#pcOk')) { await t.tapSel('#pcOk'); await t.wait(700); }
  await t.shot('m-0menu');
  await t.tapSel('#btnGo'); await t.wait(2500); await t.shot('m-1intro');
  R.keys = await p.evaluate(() => Object.keys(__km.S).join(','));
  R.phase0 = await p.evaluate(() => __km.S.phase);
  // tap through the intro card
  for (let k = 0; k < 6 && (await p.evaluate(() => __km.S.phase)) === 'intro'; k++) { await t.tap(512, 420); await t.wait(900); }
  R.phase1 = await p.evaluate(() => __km.S.phase); await t.shot('m-2shop');
  // pick the first needed item, scroll the aisle to it, then carry it to the cart by finger
  for (let n = 0; n < 2; n++) {
    const k = await p.evaluate(n => __km.S.need[n], n);
    const c0 = await p.evaluate(k => { const c = __km.cellsOf(k)[0]; return { x: c.x, y: c.y }; }, k);
    await p.evaluate(x => __km.scrollTo(x - 400), c0.x); await t.wait(1400);
    const pos = await p.evaluate(k => { const H = document.getElementById('game').getBoundingClientRect().height; const c = __km.cellsOf(k).find(c => __km.cellX(c) > 60 && __km.cellX(c) < innerWidth - 60) || __km.cellsOf(k)[0]; const g = __km.cartGeo(); const OY = Math.round((innerHeight - H) / 2); return { from: { x: __km.cellX(c), y: c.y + OY }, to: { x: (g.bx0 + g.bx1) / 2, y: (g.by0 + g.by1) / 2 + OY } }; }, k);
    const before = await p.evaluate(() => __km.S.cart.length);
    await t.drag(pos.from, pos.to, { steps: 18, dt: 20, hold: 60, keep: true }); if (n === 0) await t.shot('m-3carry'); await t.end(); await t.wait(1500);
    R['item' + n] = { k, from: pos.from, to: pos.to, cartBefore: before, cartAfter: await p.evaluate(() => __km.S.cart.length), got: await p.evaluate(() => JSON.stringify(__km.S.got)) };
  }
  // a quick sideways swipe on the shelves scrolls the aisle
  const mx0 = await p.evaluate(() => __km.S.mx); await t.drag({ x: 800, y: 300 }, { x: 400, y: 305 }, { steps: 8, dt: 12, after: 900 }); R.swipe = { mx0, mx1: await p.evaluate(() => __km.S.mx) };
  await t.shot('m-4after');
  R.diag = await t.diag('market'); R.errs = t.errs;
  console.log(JSON.stringify(R, null, 1));
  await b.close();
})();
