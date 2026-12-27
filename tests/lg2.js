// Stage 2: Kassie Colors in depth on a simulated iOS 12 iPad (touch only).
const { chromium, BASE, open } = require('./sim');
const W2N = (w) => { const T = { twenty: 2, thirty: 3, forty: 4, fifty: 5, sixty: 6, seventy: 7, eighty: 8, ninety: 9 }, O = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 }; const [a, b] = w.trim().toLowerCase().split('-'); return String(T[a] * 10 + O[b]); };
(async () => {
  const b = await chromium.launch();
  const vp = process.argv[2] === 'port' ? { width: 768, height: 1024 } : { width: 1024, height: 768 }; const nm = 'c' + (process.argv[2] || 'land');
  const hook = (u, h) => /\/legacy\/colors\//.test(u) ? h.replace('    relayout,\n    get state() {', '    relayout,\n    peek: () => pieces.map(p => ({ x: p.x, y: p.y, placed: p.placed, home: home(p) })), balloons: () => balloons.map(b => ({ x: b.dx, y: b.y })),\n    get state() {') : h;
  const t = await open(b, vp, { patch: hook }); const p = t.p; const R = {};
  const answer = async () => { const w = await p.textContent('#pgWord'); for (const d of W2N(w)) await t.tapSel(`#pgate button[data-k="${d}"]`); };
  await p.goto(BASE + '/legacy/colors/#party'); await t.wait(1500);
  if (await t.vis('#pcOk')) await t.tapSel('#pcOk'); await t.wait(900);
  await t.tapSel('.stk', 0); await t.wait(3200); await t.shot(nm + '-1puzzle');
  const st = await p.evaluate(() => { const r = document.querySelector('#stage').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const A = q => ({ x: st.x + q.x, y: st.y + q.y });
  let pcs = await p.evaluate(() => Puzzle.peek()); R.pieces = pcs.length;
  // a miss first: piece should go back to the tray
  await t.drag(A(pcs[0]), A({ x: pcs[0].home.x + 260, y: pcs[0].home.y + 40 }), { after: 500 });
  for (let i = 0; i < pcs.length; i++) {
    pcs = await p.evaluate(() => Puzzle.peek()); const pc = pcs[i];
    await t.drag(A(pc), A(pc.home), { after: 450 });
    if (i === 1) await t.shot(nm + '-2half');
  }
  await t.wait(2600); await t.shot(nm + '-3win');
  R.state = await p.evaluate(() => Puzzle.state);
  const bl = await p.evaluate(() => Puzzle.balloons()); R.balloons = bl.length;
  if (bl[0]) { await t.tap(st.x + bl[0].x, st.y + bl[0].y); await t.wait(200); R.balloonsAfterPop = (await p.evaluate(() => Puzzle.balloons())).length; }
  // paint
  await t.tapSel('#bPaint'); await t.wait(700);
  const art = await p.locator('#art').boundingBox();
  const at = (fx, fy) => ({ x: art.x + 8 + (art.width - 16) * fx, y: art.y + 8 + (art.height - 16) * fy });
  await t.tapSel('.swatch', 6); let q = at(0.05, 0.05); await t.tap(q.x, q.y); await t.wait(150);
  R.afterTap = await p.evaluate(() => Object.keys(Paint.colors).length);
  await t.tapSel('.swatch', 11); await t.drag(at(0.02, 0.97), at(0.98, 0.9), { steps: 22, dt: 14, after: 400 });
  await t.shot(nm + '-4paint');
  R.afterSwipe = await p.evaluate(() => Object.keys(Paint.colors).length);
  await t.tapSel('#bUndo'); await t.wait(250); R.afterUndo = await p.evaluate(() => Object.keys(Paint.colors).length);
  // camera: quick tap = tip only, hold = grown-up question, then the save sheet
  const cam = await t.box('#bCam');
  await t.tap(cam.x, cam.y); await t.wait(400); R.gateAfterTap = await t.vis('#pgate');
  await t.press(cam.x, cam.y, 1300); await t.wait(250); R.gateAfterHold = await t.vis('#pgate');
  if (R.gateAfterHold) {
    await t.shot(nm + '-5gate'); await answer(); await t.wait(1400);
    R.saveSheet = await p.evaluate(() => { const o = document.getElementById('klegacy-save'); if (!o) return null; const im = o.querySelector('img'); return { shown: getComputedStyle(o).display !== 'none', src: im && im.src.slice(0, 22), w: im && im.naturalWidth, h: im && im.naturalHeight, text: o.innerText.slice(0, 120) }; });
    await t.shot(nm + '-6save');
    const done = await p.$('#klegacy-save button'); if (done) { await t.tapSel('#klegacy-save button'); await t.wait(400); }
    R.saveSheetGone = !(await p.$('#klegacy-save')) || !(await t.vis('#klegacy-save'));
  }
  // grown-up lock -> settings
  const g = await t.box('#gate'); await t.press(g.x, g.y, 3300); await t.wait(300);
  if (await t.vis('#pgate')) { await answer(); await t.wait(500); }
  R.panel = await t.vis('#panel'); await t.shot(nm + '-7panel');
  if (R.panel) { await t.tapSel('#btnMenu'); await t.wait(900); }
  R.menuBack = await t.vis('#menu') || await t.vis('#start');
  // "Let's just color!"
  if (await t.vis('#btnColor')) { await t.tapSel('#btnColor'); await t.wait(1500); R.justColor = await p.evaluate(() => ({ mode: window.Paint && Paint.mode, art: !!document.querySelector('#art') && getComputedStyle(document.querySelector('#art')).display !== 'none' })); await t.shot(nm + '-8justcolor'); }
  R.diag = await t.diag('colors'); R.errs = t.errs;
  console.log(JSON.stringify(R, null, 1));
  await b.close();
})();
