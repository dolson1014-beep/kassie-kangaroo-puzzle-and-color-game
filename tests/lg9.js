// Freed-canvas safety: next puzzle from the win screen, rotate mid-puzzle, keep dragging.
const { chromium, BASE, open } = require('./sim');
(async () => {
  const b = await chromium.launch();
  const hook = (u, h) => /\/legacy\/colors\//.test(u) ? h.replace('    relayout,\n    get state() {', '    relayout,\n    peek: () => pieces.map(p => ({ x: p.x, y: p.y, placed: p.placed, home: home(p), cw: p.cv && p.cv.width })), \n    get state() {') : h;
  const t = await open(b, { width: 1024, height: 768 }, { patch: hook }); const p = t.p; const R = {};
  await p.goto(BASE + '/legacy/colors/#party'); await t.wait(1500); if (await t.vis('#pcOk')) await t.tapSel('#pcOk'); await t.wait(800);
  const solve = async (n) => { const st = await p.evaluate(() => { const r = document.querySelector('#stage').getBoundingClientRect(); return { x: r.left, y: r.top }; }); let pcs = await p.evaluate(() => Puzzle.peek()); for (let i = 0; i < (n || pcs.length); i++) { pcs = await p.evaluate(() => Puzzle.peek()); const pc = pcs.find(q => !q.placed); if (!pc) break; await t.drag({ x: st.x + pc.x, y: st.y + pc.y }, { x: st.x + pc.home.x, y: st.y + pc.home.y }, { after: 450 }); } };
  await t.tapSel('.stk', 0); await t.wait(3200); await solve(); await t.wait(2600);
  R.win1 = await p.evaluate(() => Puzzle.state); R.next = await t.vis('#bNext');
  if (R.next) { await t.tapSel('#bNext'); await t.wait(3400); }
  R.afterNext = await p.evaluate(() => ({ s: Puzzle.state, n: Puzzle.peek().length, w: Puzzle.peek().map(q => q.cw).join(',') }));
  await solve(1); R.placedBeforeRotate = await p.evaluate(() => Puzzle.peek().filter(q => q.placed).length);
  await p.setViewportSize({ width: 768, height: 1024 }); await t.wait(1800); await t.shot('rot-port');
  R.afterRotate = await p.evaluate(() => ({ s: Puzzle.state, w: Puzzle.peek().map(q => q.cw).join(',') }));
  await solve(1); R.placedAfterRotate = await p.evaluate(() => Puzzle.peek().filter(q => q.placed).length);
  await p.setViewportSize({ width: 1024, height: 768 }); await t.wait(1800);
  await solve(); await t.wait(2600); R.win2 = await p.evaluate(() => Puzzle.state); await t.shot('rot-win');
  R.errs = t.errs.filter(e => !/nominal range/.test(e)); R.log = (await t.diag('x')).log;
  console.log(JSON.stringify(R)); await b.close();
})();
