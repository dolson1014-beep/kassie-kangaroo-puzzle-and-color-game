const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const c = await ctx.newCDPSession(p);
  try { await c.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } }); console.log('ok'); } catch (e) { console.log('no', e.message); }
  await p.setContent('<meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><div id=d style="padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom)"></div>');
  console.log(await p.evaluate(() => getComputedStyle(d).paddingTop + ' ' + getComputedStyle(d).paddingBottom), b.version());
  await b.close();
})();
