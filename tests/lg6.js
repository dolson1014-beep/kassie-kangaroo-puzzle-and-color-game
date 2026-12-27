// Stage 6: offline support of /legacy/ (its own service worker), served from localhost so the worker registers.
const { chromium, open } = require('./sim');
const B = 'http://localhost:8766';
(async () => {
  const b = await chromium.launch();
  const t = await open(b, { width: 1024, height: 768 }); const p = t.p; const R = {};
  await p.goto(B + '/legacy/'); await t.wait(1500);
  R.sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return { scope: r.scope, active: !!r.active }; });
  await t.wait(2500);
  R.caches = await p.evaluate(async () => { const ks = await caches.keys(); const o = {}; for (const k of ks) { const c = await caches.open(k); o[k] = (await c.keys()).map(r => new URL(r.url).pathname); } return o; });
  for (const u of ['/legacy/colors/#party', '/legacy/garden/#party']) { await p.goto(B + u); await t.wait(1200); }
  await t.ctx.setOffline(true); p.on('requestfailed', r => (R.failed = R.failed || []).push(r.url().slice(0, 90) + ' ' + (r.failure() && r.failure().errorText)));
  const res = {};
  for (const u of ['/legacy/', '/legacy/collect/#party', '/legacy/market/#party', '/legacy/colors/#party', '/legacy/garden/#party', '/legacy/check.html']) {
    try { const r = await p.goto(B + u, { timeout: 8000 }); await t.wait(1200); res[u] = { status: r && r.status(), fromSW: r && r.fromServiceWorker(), title: await p.title(), kl: await p.evaluate(() => !!window.KLegacy) }; }
    catch (e) { res[u] = 'FAIL ' + e.message.split('\n')[0]; }
  }
  R.offline = res; R.errs = t.errs.filter(e => !/ERR_INTERNET_DISCONNECTED|fonts\.g/.test(e));
  console.log(JSON.stringify(R, null, 1));
  await b.close();
})();
