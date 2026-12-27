// iPhone audit: every page at iPhone sizes, in Safari and as a Home Screen app, both orientations, with notch/home-bar insets.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8765';
const OUT = __dirname + '/ph/' + (process.env.TAG || 'a') + '-';
const CFG = {
  sp: { vp: [393, 659], ins: [0, 0, 0, 0] },            // Safari, portrait (toolbars showing)
  sl: { vp: [852, 340], ins: [0, 59, 0, 59] },          // Safari, landscape
  hp: { vp: [393, 852], ins: [59, 0, 34, 0] },          // Home Screen app, portrait (Dynamic Island + home bar)
  hl: { vp: [852, 393], ins: [0, 59, 21, 59] },         // Home Screen app, landscape
  se: { vp: [375, 553], ins: [0, 0, 0, 0] },            // iPhone SE Safari portrait
  mx: { vp: [430, 932], ins: [59, 0, 34, 0] },          // Pro Max Home Screen portrait
};
const which = (process.argv[2] || 'sp,sl,hp,hl').split(',');
const only = process.argv[3] ? process.argv[3].split(',') : null;
(async () => {
  const b = await chromium.launch();
  const report = {};
  for (const k of which) {
    const c = CFG[k];
    const ctx = await b.newContext({ viewport: { width: c.vp[0], height: c.vp[1] }, isMobile: true, hasTouch: true, deviceScaleFactor: 1,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' });
    await ctx.addInitScript(() => { try { sessionStorage.setItem('kassie_party_seen', '1'); } catch (e) {} });
    const go = async (path, fn, name) => {
      if (only && !only.includes(name)) return;
      const p = await ctx.newPage(); const errs = [];
      p.on('pageerror', e => errs.push(e.message));
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: c.ins[0], right: c.ins[1], bottom: c.ins[2], left: c.ins[3] } });
      await p.goto(BASE + path); await p.waitForTimeout(1400);
      for (const s of ['#pcOk']) if (await p.isVisible(s).catch(() => false)) { await p.click(s, { timeout: 2000 }).catch(() => {}); await p.waitForTimeout(500); }
      const shot = async n => { await p.screenshot({ path: OUT + k + '-' + name + '-' + n + '.png' }); };
      const over = async () => p.evaluate(() => {
        const d = document.documentElement, W = innerWidth, H = innerHeight, bad = [];
        if (d.scrollWidth > W + 1) bad.push('hscroll ' + d.scrollWidth);
        if (d.scrollHeight > H + 1 && getComputedStyle(document.body).overflow !== 'hidden') bad.push('vscroll ' + d.scrollHeight);
        for (const e of document.querySelectorAll('button,[role=button],canvas,.card,.stk,.wbtn')) {
          const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') continue;
          if (e.closest('[hidden]') || e.offsetParent === null && getComputedStyle(e).position !== 'fixed') continue;
          if (r.right > W + 2 || r.bottom > H + 2 || r.left < -2 || r.top < -2) bad.push((e.id || e.className || e.tagName) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
        }
        return { root: getComputedStyle(d).paddingTop + '/' + getComputedStyle(d).paddingBottom, bad: bad.slice(0, 8) };
      });
      try { await fn(p, shot, over, report, k + '-' + name); } catch (e) { errs.push('TEST ' + e.message.split('\n')[0]); }
      report[k + '-' + name + '-errs'] = errs;
      await p.close();
    };
    await go('/', async (p, shot, over, R, n) => { await shot('0'); R[n] = await over(); await p.evaluate(() => document.getElementById('hub').scrollTo(0, 9999)); await p.waitForTimeout(300); await shot('1'); }, 'hub');
    await go('/collect/#party', async (p, shot, over, R, n) => { await shot('0'); R[n] = await over(); await p.locator('.wbtn').first().click(); await p.waitForTimeout(2500); await shot('1'); R[n + 'P'] = await over(); }, 'collect');
    await go('/market/#party', async (p, shot, over, R, n) => { await shot('0'); R[n] = await over(); await p.evaluate(() => document.getElementById('btnGo').click()); await p.waitForTimeout(2600); await shot('1'); await p.mouse.click(c.vp[0] / 2, c.vp[1] / 2); await p.waitForTimeout(1500); await p.mouse.click(c.vp[0] / 2, c.vp[1] / 2); await p.waitForTimeout(1500); await shot('2'); R[n + 'P'] = await over(); }, 'market');
    await go('/colors/#party', async (p, shot, over, R, n) => { await shot('0'); R[n] = await over(); await p.locator('.stk').first().click(); await p.waitForTimeout(2200); await shot('1'); R[n + 'P'] = await over(); await p.evaluate(() => openPaint(0)); await p.waitForTimeout(1200); await shot('2'); R[n + 'Q'] = await over(); }, 'colors');
    await go('/garden/?qa#party', async (p, shot, over, R, n) => { await shot('0'); R[n] = await over(); await p.evaluate(() => document.getElementById('btnGo').click()); await p.waitForTimeout(2600); await shot('1'); R[n + 'P'] = await over(); }, 'garden');
    await ctx.close();
  }
  console.log(JSON.stringify(report, null, 0).replace(/\],"/g, '],\n"'));
  await b.close();
})();
