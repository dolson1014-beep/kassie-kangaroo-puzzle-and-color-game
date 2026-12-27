// Stage 5: Kassie Collects on a simulated iOS 12 iPad: pick a world, tap and swipe to collect.
const { chromium, BASE, open } = require('./sim');
(async () => {
  const b = await chromium.launch();
  const hook = (u, h) => /\/legacy\/collect\//.test(u) ? h.replace('const QA = false;', 'const QA = true;') : h;
  const t = await open(b, { width: 1024, height: 768 }, { patch: hook }); const p = t.p; const R = {};
  await p.goto(BASE + '/legacy/collect/#party'); await t.wait(1800);
  if (await t.vis('#pcOk')) { await t.tapSel('#pcOk'); await t.wait(700); }
  R.worlds = await p.locator('.wbtn').count();
  await t.shot('k-0menu');
  await t.tapSel('.wbtn', 0); await t.wait(2600); await t.shot('k-1play');
  R.keys = await p.evaluate(() => Object.keys(__taparoo.S).join(','));
  const snap = () => p.evaluate(() => { const S = __taparoo.S; const o = {}; for (const k of Object.keys(S)) { const v = S[k]; if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') o[k] = v; } o.items = (S.items || []).length; return o; });
  R.s0 = await snap();
  // tap items where they are
  let taps = 0;
  for (let k = 0; k < 8; k++) {
    const it = await p.evaluate(() => (__taparoo.S.items || []).filter(f => f.x > 40 && f.x < innerWidth - 40 && !f.got && !f.caught).slice(0, 1).map(f => ({ x: f.x, y: f.y != null ? f.y : f.baseY })));
    if (!it.length) { await t.wait(400); continue; }
    await t.tap(it[0].x, it[0].y); taps++; await t.wait(450);
  }
  R.taps = taps; R.s1 = await snap();
  // a long swipe across the sea
  await t.drag({ x: 120, y: 330 }, { x: 900, y: 420 }, { steps: 30, dt: 16, after: 800 });
  R.s2 = await snap(); await t.shot('k-2after');
  R.diag = await t.diag('collect'); R.errs = t.errs;
  console.log(JSON.stringify(R, null, 1));
  await b.close();
})();
