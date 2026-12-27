// Canvas memory upper bound (if nothing were garbage collected) during a Colors session.
const { chromium, BASE, open } = require('./sim');
(async () => {
  const b = await chromium.launch();
  const track = () => { const all = window.__cvs = []; const ce = Document.prototype.createElement; Document.prototype.createElement = function (n, o) { const e = ce.call(this, n, o); if (String(n).toLowerCase() === 'canvas') all.push(e); return e; };
    window.__mem = () => { let px = 0, live = 0; for (const c of window.__cvs) { px += c.width * c.height; if (c.width * c.height) live++; } for (const c of document.querySelectorAll('canvas')) if (!window.__cvs.includes(c)) px += c.width * c.height; return { MB: Math.round(px * 4 / 1048576), made: window.__cvs.length, live }; }; };
  const page = process.argv[2] || 'colors';
  const t = await open(b, { width: 1024, height: 768 }, { init: track }); const p = t.p; const R = [];
  await p.goto(BASE + '/legacy/' + page + '/#party'); await t.wait(1500); if (await t.vis('#pcOk')) await t.tapSel('#pcOk'); await t.wait(800);
  R.push(['menu', await p.evaluate(() => __mem())]);
  if (page === 'colors') {
    for (let i = 0; i < 6; i++) { await t.tapSel('.stk', i); await t.wait(2600); R.push(['puzzle' + i, await p.evaluate(() => __mem())]); await t.tapSel('#bHome'); await t.wait(1200); }
    await t.tapSel('.stk', 6); await t.wait(2600);
    for (const vp of [{ width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }]) { await p.setViewportSize(vp); await t.wait(1500); }
    R.push(['after 4 rotations', await p.evaluate(() => __mem())]);
  }
  if (page === 'garden' || page === 'market') {
    if (page === 'market') await p.evaluate(() => {}); 
    await t.tapSel('#btnGo'); await t.wait(3000); R.push(['play', await p.evaluate(() => __mem())]);
    if (page === 'market') { for (let k = 0; k < 6; k++) { await t.tap(512, 420); await t.wait(500); } await t.drag({ x: 800, y: 300 }, { x: 200, y: 300 }, { steps: 10 }); await t.wait(1500); await t.drag({ x: 800, y: 300 }, { x: 200, y: 300 }, { steps: 10 }); await t.wait(1500); R.push(['shopped', await p.evaluate(() => __mem())]); }
    for (const vp of [{ width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }]) { await p.setViewportSize(vp); await t.wait(1800); }
    R.push(['after 4 rotations', await p.evaluate(() => __mem())]);
  }
  console.log(page, JSON.stringify(R)); await b.close();
})();
