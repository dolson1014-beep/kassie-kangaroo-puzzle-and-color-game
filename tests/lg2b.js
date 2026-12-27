// Balloon pop check after a win (touch), Colors legacy build.
const { chromium, BASE, open } = require('./sim');
(async () => {
  const b = await chromium.launch();
  const hook = (u, h) => /\/legacy\/colors\//.test(u) ? h.replace('    relayout,\n    get state() {', '    relayout,\n    peek: () => pieces.map(p => ({ x: p.x, y: p.y, placed: p.placed, home: home(p) })), balloons: () => balloons.map(b => ({ x: b.dx, y: b.y, vy: b.vy, r: b.r })), pop: () => { let n = 0; const o = Sound.pop; Sound.pop = () => { n++; o(); }; return () => n; },\n    get state() {') : h;
  const t = await open(b, { width: 1024, height: 768 }, { patch: hook }); const p = t.p;
  await p.goto(BASE + '/legacy/colors/#party'); await t.wait(1500); if (await t.vis('#pcOk')) await t.tapSel('#pcOk'); await t.wait(800);
  await t.tapSel('.stk', 0); await t.wait(3200);
  const st = await p.evaluate(() => { const r = document.querySelector('#stage').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  for (let i = 0; i < 4; i++) { const pc = (await p.evaluate(() => Puzzle.peek()))[i]; await t.drag({ x: st.x + pc.x, y: st.y + pc.y }, { x: st.x + pc.home.x, y: st.y + pc.home.y }, { after: 450 }); }
  const s0 = await p.evaluate(() => Puzzle.state); await t.wait(1200);
  console.log('after drags', s0, await p.evaluate(() => Puzzle.state), JSON.stringify(await p.evaluate(() => Puzzle.balloons())));
  await p.evaluate(() => { window.__pops = Puzzle.pop(); });
  let popped = 0, tries = 0; const t0 = Date.now();
  while (Date.now() - t0 < 9000 && tries < 3) {
    const bl = (await p.evaluate(() => Puzzle.balloons())).filter(q => q.x > 0 && q.y > 150 && q.y < 520);
    if (!bl.length) { await t.wait(200); continue; }
    const q = bl[0]; tries++; console.log('tap', Math.round(q.x), Math.round(q.y), await p.evaluate(() => Puzzle.state));
    await t.tap(st.x + q.x, st.y + q.y + q.vy * 0.06); await t.wait(300);
  }
  popped = await p.evaluate(() => window.__pops());
  console.log(JSON.stringify({ state: await p.evaluate(() => Puzzle.state), popped, errs: t.errs.filter(e => !/nominal range/.test(e)) }));
  await b.close();
})();
