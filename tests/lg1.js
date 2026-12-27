// Stage 1: redirect, hub -> every game -> back, diagnostics page.
const { chromium, BASE, open } = require('./sim');
(async () => {
  const b = await chromium.launch();
  const R = {};
  // A) redirect: modern browser stays, old browser (no aspect-ratio support) is sent to /legacy/
  {
    const m = await open(b, { width: 1024, height: 768 }, { modern: true });
    await m.p.goto(BASE + '/'); await m.wait(400); const a = m.p.url();
    await m.p.goto(BASE + '/garden/?qa#party'); await m.wait(400); const a2 = m.p.url();
    R.modern = { hub: a, garden: a2, errs: m.errs.filter(e => !/favicon/.test(e)) }; await m.ctx.close();
    const o = await open(b, { width: 1024, height: 768 }, { modern: true, init: () => { const s = CSS.supports.bind(CSS); CSS.supports = (x, y) => /aspect-ratio/.test(x + (y || '')) ? false : s(x, y); } });
    await o.p.goto(BASE + '/'); await o.p.waitForURL('**/legacy/**', { timeout: 5000 }).catch(() => {}); const c = o.p.url();
    await o.p.goto(BASE + '/garden/?qa#party'); await o.p.waitForURL('**/legacy/garden/**', { timeout: 5000 }).catch(() => {}); const c2 = o.p.url();
    await o.p.goto(BASE + '/colors/'); await o.p.waitForURL('**/legacy/colors/**', { timeout: 5000 }).catch(() => {}); const c3 = o.p.url();
    R.oldBrowser = { hub: c, garden: c2, colors: c3 }; await o.ctx.close();
  }
  // B) the hub and every game on a simulated iOS 12 iPad, landscape then portrait
  for (const [nm, vp] of [['land', { width: 1024, height: 768 }], ['port', { width: 768, height: 1024 }]]) {
    const t = await open(b, vp);
    const res = [];
    await t.p.goto(BASE + '/legacy/'); await t.wait(900); await t.shot(nm + '-hub0');
    await t.wait(2600); await t.shot(nm + '-hub1');
    res.push(await t.diag('hub'));
    const games = ['collect', 'market', 'colors', 'garden'];
    for (let i = 0; i < games.length; i++) {
      const g = games[i]; const r = { g };
      try {
        await t.tapSel('.card', i);
        await t.p.waitForURL(`**/legacy/${g}/**`, { timeout: 8000 }); r.url = t.p.url().split('8766')[1];
        await t.wait(2000);
        if (await t.vis('#pcOk')) { await t.tapSel('#pcOk'); r.parentCard = true; await t.wait(900); }
        r.balloon = await t.vis('#kparty');
        await t.shot(`${nm}-${g}`);
        Object.assign(r, await t.diag(g));
        if (r.balloon) { await t.tapSel('#kparty'); await t.p.waitForURL(BASE + '/legacy/', { timeout: 6000 }); r.back = true; await t.wait(1500); }
        else { await t.p.goto(BASE + '/legacy/'); await t.wait(1500); }
      } catch (e) { r.fail = e.message.split('\n')[0]; await t.shot(`${nm}-${g}-FAIL`); await t.p.goto(BASE + '/legacy/'); await t.wait(1500); }
      res.push(r);
    }
    R[nm] = { res, errs: t.errs };
    await t.ctx.close();
  }
  // C) the grown-up check page
  {
    const t = await open(b, { width: 1024, height: 768 });
    await t.p.goto(BASE + '/legacy/check.html'); await t.wait(600);
    await t.tapSel('#anim'); await t.wait(900);
    const pad = await t.box('#pad'); await t.drag({ x: pad.x - 100, y: pad.y }, { x: pad.x + 120, y: pad.y + 30 });
    await t.tapSel('#beep'); await t.wait(300);
    R.check = { facts: await t.p.locator('#facts').innerText(), anim: await t.p.locator('#anim').innerText(), pad: await t.p.locator('#padOut').innerText(), beep: await t.p.locator('#beep').innerText(), log: await t.p.locator('#log').innerText(), errs: t.errs };
    await t.shot('check');
    await t.ctx.close();
  }
  console.log(JSON.stringify(R, null, 1));
  await b.close();
})();
