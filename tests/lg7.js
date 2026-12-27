// Stage 7: scrolling where the layout needs it (portrait hub), on simulated iOS 12 and on a modern browser for comparison.
const { chromium, BASE, open } = require('./sim');
(async () => {
  const b = await chromium.launch(); const R = {};
  for (const mode of ['legacy', 'modern']) {
    const t = await open(b, { width: 768, height: 1024 }, mode === 'modern' ? { modern: true } : {}); const p = t.p;
    await p.goto(BASE + (mode === 'legacy' ? '/legacy/' : '/')); await t.wait(3200);
    const sc = () => p.evaluate(() => { const out = []; for (const el of [document.scrollingElement, ...document.querySelectorAll('body *')]) { if (!el) continue; if (el.scrollTop > 0) out.push((el.id || el.tagName) + ':' + Math.round(el.scrollTop)); } return out.join(' ') || 'none'; });
    const card3 = async () => { const bb = await p.locator('.card').nth(3).boundingBox(); return bb && Math.round(bb.y + bb.height); };
    R[mode] = { before: await sc(), card4Bottom: await card3() };
    await t.drag({ x: 380, y: 900 }, { x: 384, y: 400 }, { steps: 12, dt: 16, after: 1200 });
    R[mode].after = await sc(); R[mode].card4BottomAfter = await card3();
    await t.shot('scroll-' + mode);
    // can we now open the garden card by tapping it?
    try { await t.tapSel('.card', 3); await p.waitForURL('**/garden/**', { timeout: 6000 }); R[mode].opened = p.url().split('8766')[1]; } catch (e) { R[mode].opened = 'no'; }
    R[mode].errs = t.errs; await t.ctx.close();
  }
  console.log(JSON.stringify(R, null, 1)); await b.close();
})();
