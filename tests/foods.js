const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1000, height: 700 } });
  await ctx.addInitScript(() => { window.__QA = true; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/market/'); await p.waitForTimeout(800);
  await p.evaluate(() => {
    const keys = ['peach','cherries','mango','greenbeans','pumpkin','butter','honey','crackers','apple','orange'];
    const meals = ['peachsmoothie','pumpkinmuffins','snackplate','chickenbeans','cherryoatmeal','berrysmoothie','pancakes','soup'];
    const c = document.createElement('canvas'); c.width = 1000; c.height = 700; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#FFF6E6'; document.body.appendChild(c);
    const g = c.getContext('2d'); __km.setCtx(g); g.fillStyle = '#FFF6E6'; g.fillRect(0, 0, 1000, 700);
    keys.forEach((k, i) => { g.save(); g.translate(60 + i * 96, 80); __km.ING[k].d(38); g.restore(); __km.itemFace(k, 60 + i * 96, 80, 38); g.fillStyle = '#333'; g.font = '12px sans-serif'; g.fillText(k, 30 + i * 96, 140); });
    keys.forEach((k, i) => { g.save(); g.translate(60 + i * 96, 200); __km.ING[k].d(18); g.restore(); });
    meals.forEach((m, i) => { const x = 80 + (i % 4) * 230, y = 360 + Math.floor(i / 4) * 200; g.save(); g.translate(x, y); __km.drawMeal(m, 80); g.restore(); g.fillStyle = '#333'; g.fillText(m, x - 40, y + 100); });
  });
  await p.screenshot({ path: __dirname + '/ph/foods.png' }); console.log(JSON.stringify(errs)); await b.close();
})();
