// Market walk-through at iPhone sizes: menu, recipe card, shopping, kitchen, finished meal.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8765', OUT = __dirname + '/ph/' + (process.env.TAG || 'm') + '-';
const CFG = { sp: [[393, 659], [0, 0, 0, 0]], hp: [[393, 852], [59, 0, 34, 0]], se: [[375, 553], [0, 0, 0, 0]], hl: [[852, 393], [0, 59, 21, 59]], sl: [[852, 340], [0, 59, 0, 59]], ip: [[768, 1024], [24, 0, 20, 0]], il: [[1024, 768], [24, 0, 20, 0]] };
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const k of (process.argv[2] || 'sp,hp,hl').split(',')) {
    const [vp, ins] = CFG[k];
    const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { window.__QA = true; });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: ins[0], right: ins[1], bottom: ins[2], left: ins[3] } });
    await p.goto(BASE + '/market/#party'); await p.waitForTimeout(1200);
    if (await p.isVisible('#pcOk')) await p.click('#pcOk');
    const shot = n => p.screenshot({ path: OUT + k + '-' + n + '.png' });
    await shot('0menu');
    await p.evaluate(() => document.getElementById('btnGo').click()); await p.waitForTimeout(1900); await shot('1card');
    await p.evaluate(() => __km.skipCard()); await p.waitForTimeout(1400); await shot('2shop');
    // carry one item by touch to check the hit areas in this layout
    const pos = await p.evaluate(() => { const k = __km.S.need[0]; const c = __km.cellsOf(k)[0]; __km.scrollTo(c.x - innerWidth * .5); return k; });
    await p.waitForTimeout(1200);
    const fromTo = await p.evaluate(k => { const c = __km.cellsOf(k)[0], g = __km.cartGeo(); return { f: { x: __km.cellX(c), y: c.y }, t: { x: (g.bx0 + g.bx1) / 2, y: (g.by0 + g.by1) / 2 } }; }, pos);
    await p.mouse.move(fromTo.f.x, fromTo.f.y); await p.mouse.down(); for (let i = 1; i <= 15; i++) { await p.mouse.move(fromTo.f.x + (fromTo.t.x - fromTo.f.x) * i / 15, fromTo.f.y + (fromTo.t.y - fromTo.f.y) * i / 15); await p.waitForTimeout(16); }
    await shot('3carry'); await p.mouse.up(); await p.waitForTimeout(1500);
    out[k] = { carried: pos, cart: await p.evaluate(() => __km.S.cart.slice()), rows: await p.evaluate(() => __km.L.rows), itemR: await p.evaluate(() => Math.round(__km.L.itemR)), port: await p.evaluate(() => __km.L.port) };
    await shot('4got');
    await p.evaluate(() => { for (const k of __km.S.need) if (!__km.S.got.has(k)) __km.addToCart(k, innerWidth / 2, 200); }); await p.waitForTimeout(4500); await shot('5kitchen');
    await p.waitForTimeout(9000); await shot('6done');
    out[k].phase = await p.evaluate(() => __km.S.phase + '/' + __km.S.scene); out[k].errs = errs;
    await ctx.close();
  }
  console.log(JSON.stringify(out)); await b.close();
})();
