// Stage 3: Kassie in the Garden on a simulated iOS 12 iPad: plant by dragging a seed packet, water with the can.
const { chromium, BASE, open } = require('./sim');
(async () => {
  const b = await chromium.launch();
  const vp = process.argv[2] === 'port' ? { width: 768, height: 1024 } : { width: 1024, height: 768 }; const nm = 'g' + (process.argv[2] || 'land');
  const t = await open(b, vp); const p = t.p; const R = {};
  await p.goto(BASE + '/legacy/garden/?qa#party'); await t.wait(1500);
  if (await t.vis('#pcOk')) await t.tapSel('#pcOk'); await t.wait(800);
  await t.tapSel('#btnGo'); await t.wait(2500); await t.shot(nm + '-1garden');
  R.plots0 = await p.evaluate(() => __kg.S().plots.map(q => q.c || null));
  R.packets = await p.locator('#seeds .pkt').count();
  // find where a finger must end so the packet lands on plot i
  const target = async i => p.evaluate(i => {
    const pk = document.querySelector('#seeds .pkt'); const gh = pk.getBoundingClientRect().width * 1.3 * 1.25, off = gh * .45;
    const lp = __kg.L.plots[i];
    for (let dy = -60; dy <= 80; dy += 4) for (let dx = -30; dx <= 30; dx += 10) { const x = lp.cx + dx, y = lp.by + dy + off; const h = __kg.hitAt(x, y - off); if (h && h.kind === 'plot' && h.i === i) return { x, y }; }
    return null;
  }, i);
  const pk0 = await t.box('#seeds .pkt', 0);
  const free = (await p.evaluate(() => __kg.S().plots.map(q => q.c || null))).indexOf(null); R.free = free; const tgt = await target(free); R.target = tgt;
  if (tgt) {
    await t.drag({ x: pk0.x, y: pk0.y }, tgt, { steps: 18, dt: 18, keep: true }); await t.shot(nm + '-2dragging'); await t.end(); await t.wait(1800);
  }
  R.plotsAfterDrag = await p.evaluate(() => __kg.S().plots.map(q => q.c || null));
  // a sideways swipe on the packet tray should not plant (it scrolls or does nothing)
  const pk1 = await t.box('#seeds .pkt', 1); await t.drag({ x: pk1.x + 30, y: pk1.y }, { x: pk1.x - 120, y: pk1.y + 4 }, { after: 600 });
  R.plotsAfterSwipe = await p.evaluate(() => __kg.S().plots.map(q => q.c || null));
  // tap a packet: plants in the nearest free plot
  await t.tapSel('#seeds .pkt', 1); await t.wait(1800);
  R.plotsAfterTap = await p.evaluate(() => __kg.S().plots.map(q => q.c || null));
  // water the plot we just planted: the spout pours to the right of the finger, so aim the spout, not the finger
  const wi = R.free;
  const aim = await p.evaluate(i => {
    const w = Math.min(170, Math.max(96, KH * 1.05)), sc = w / CANVB[2], a = 38 * Math.PI / 180, sx = 101 * sc, sy = -31 * sc;
    const lp = __kg.L.plots[i];
    for (let fy = lp.by - KH * 1.6; fy < lp.by; fy += 6) for (let fx = lp.cx - 140; fx < lp.cx + 40; fx += 6) {
      const spx = fx + sx * Math.cos(a) - sy * Math.sin(a), spy = fy + sx * Math.sin(a) + sy * Math.cos(a);
      if (Math.abs(spx - lp.cx) > 8) continue;
      for (let yy = spy; yy < spy + KH * 1.5; yy += 10) { const h = __kg.hitAt(spx, yy); if (h && (h.kind === 'plot' || h.kind === 'tree')) { if (h.kind === 'plot' && h.i === i) return { x: fx, y: fy }; break; } }
    }
    return null;
  }, wi);
  R.aim = aim;
  const can = await t.box('#bCan');
  R.wetBefore = await p.evaluate(i => __kg.PL[i].wet, wi);
  if (aim) { await t.drag({ x: can.x, y: can.y }, aim, { steps: 16, dt: 20, keep: true }); await t.wait(1500); await t.shot(nm + '-3water'); await t.end(); await t.wait(1200); }
  R.wetAfter = await p.evaluate(i => __kg.PL[i].wet, wi); R.plotWatered = await p.evaluate(i => JSON.stringify(__kg.S().plots[i]), wi);
  const lp = await p.evaluate(i => { const q = __kg.L.plots[i]; return { x: q.cx, y: q.by - 30 }; }, wi);
  // tap the planted plot (and anywhere on the ground)
  await t.tap(lp.x, lp.y + 20); await t.wait(600); await t.tap(vp.width * .5, vp.height * .35); await t.wait(800);
  await t.shot(nm + '-4after');
  R.balloon = await t.vis('#kparty');
  await t.tapSel('#bHome').catch(e => R.homeErr = e.message); await t.wait(1200); R.menu = await t.vis('#menu'); R.balloonOnMenu = await t.vis('#kparty');
  R.diag = await t.diag('garden'); R.errs = t.errs;
  for (const k of Object.keys(R)) if (Array.isArray(R[k]) && typeof R[k][0] !== "object") R[k] = R[k].join(","); console.log(JSON.stringify(R, null, 1));
  await b.close();
})();
