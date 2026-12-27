const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1200, height: 600 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/colors/'); await p.waitForTimeout(800);
  const n = await p.evaluate(() => {
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;display:grid;grid-template-columns:repeat(3,400px)';
    for (const i of [12, 13, 14]) for (const la of [false, true]) { const im = document.createElement('img'); im.width = 400; im.height = 300; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(renderScene(i, null, la).svg); d.appendChild(im); }
    document.body.appendChild(d); return SCENES.length;
  });
  await p.waitForTimeout(500); await p.screenshot({ path: __dirname + '/ph/scenes.png' }); console.log(n, JSON.stringify(errs)); await b.close();
})();
