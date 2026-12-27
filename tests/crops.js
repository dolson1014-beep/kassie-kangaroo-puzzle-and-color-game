const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1100, height: 560 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/garden/'); await p.waitForTimeout(800);
  const n = await p.evaluate(() => {
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#F3E3C3;display:grid;grid-template-columns:repeat(8,130px);gap:6px;padding:6px';
    const add = (vb, inner, w, h) => { const im = new Image(); im.width = w; im.height = h; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${inner}</svg>`); d.appendChild(im); };
    for (const id of ['watermelon', 'radish', 'lavender', 'pumpkin']) {
      add('-50 -50 100 100', PRODUCE[id](1), 130, 130); add('-50 -50 100 100', PRODUCE[id](0), 130, 130);
      for (const st of [1, 2, 3]) add('-64 -132 128 140', plantArt(id, st), 130, 142);
      const pk = packetSVG(CROP[id]); const im = new Image(); im.width = 100; im.height = 125; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pk); d.appendChild(im);
      add('-50 -50 100 100', '', 10, 10); add('-50 -50 100 100', '', 10, 10);
    }
    document.body.appendChild(d); return CROPS.length + '/' + ALL_ITEMS.length;
  });
  await p.waitForTimeout(500); await p.screenshot({ path: __dirname + '/ph/crops.png' }); console.log(n, JSON.stringify(errs)); await b.close();
})();
