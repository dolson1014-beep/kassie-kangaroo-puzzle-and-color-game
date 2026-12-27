// New Collect worlds: open each, grow it to level 3, tap every decoration, spawn a critter and a friend.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8765', OUT = __dirname + '/ph/cw-';
const VPS = { L: [1024, 768, [0, 0, 0, 0]], P: [393, 852, [59, 0, 34, 0]], H: [852, 393, [0, 59, 21, 59]] };
(async () => {
  const b = await chromium.launch(); const R = {};
  for (const [vk, [w, h, ins]] of Object.entries(VPS)) for (const world of (process.argv[2] || 'dino,toys,sky').split(',')) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: vk !== 'L', hasTouch: true });
    await ctx.route('**/collect/**', async r => { const res = await r.fetch(); let t = await res.text(); t = t.replace('const QA=false;', 'const QA=true;window.__S=()=>S;window.__WD=()=>WD;window.__tap=(x,y)=>tapAt(x,y);window.__lv=n=>{S.level=n;for(let l=1;l<=n;l++)S.levelStart[l]=T-5;WD.onLevel&&WD.onLevel(n)};'); r.fulfill({ response: res, body: t, headers: { ...res.headers(), 'content-type': 'text/html' } }); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: ins[0], right: ins[1], bottom: ins[2], left: ins[3] } });
    await p.goto(BASE + '/collect/#party'); await p.waitForTimeout(1000);
    if (await p.isVisible('#pcOk')) await p.click('#pcOk');
    if (world === 'dino') await p.screenshot({ path: OUT + vk + '-menu.png' });
    await p.click(`.wbtn[data-world="${world}"]`); await p.waitForTimeout(2200);
    await p.screenshot({ path: OUT + vk + '-' + world + '-0.png' });
    await p.evaluate(() => __lv(3)); await p.waitForTimeout(1500);
    const decs = await p.evaluate(() => __S().decor.map(d => ({ k: d.k, x: d.x, y: d.y })));
    for (const d of decs) await p.evaluate(d => __tap(d.x, d.y), d);
    await p.evaluate(() => { const H = innerHeight; __tap(innerWidth * .4, H * .9); __tap(innerWidth * .55, H * .92); for (let i = 0; i < 3; i++) __tap(innerWidth * .5, H * .15); });
    await p.waitForTimeout(900); await p.screenshot({ path: OUT + vk + '-' + world + '-1.png' });
    await p.waitForTimeout(1500); await p.screenshot({ path: OUT + vk + '-' + world + '-2.png' });
    R[vk + '-' + world] = { decor: [...new Set(decs.map(d => d.k))].join(','), critters: await p.evaluate(() => __S().critters.length), friends: await p.evaluate(() => __S().friends.length), errs };
    await ctx.close();
  }
  console.log(JSON.stringify(R, null, 0)); await b.close();
})();
