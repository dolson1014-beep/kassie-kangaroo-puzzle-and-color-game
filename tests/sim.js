// Shared harness: Chromium made to behave like Safari 12 on an iPad (iOS 12.5.8) for the /legacy/ build.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://127.0.0.1:8766';
const OUTD = __dirname + '/lg/'; fs.mkdirSync(OUTD, { recursive: true });
const UA = 'Mozilla/5.0 (iPad; CPU OS 12_5_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1.2 Mobile/15E148 Safari/604.1';

function ios12() {
  const del = (o, k) => { try { delete o[k]; } catch (e) {} try { if (k in o) Object.defineProperty(o, k, { value: undefined, configurable: true, writable: true }); } catch (e) {} };
  // no Pointer Events at all: drop the constructor and swallow every real pointer event the browser makes
  del(window, 'PointerEvent');
  const block = e => { if (e.isTrusted) e.stopImmediatePropagation(); };
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerover', 'pointerout', 'pointerenter', 'pointerleave', 'gotpointercapture', 'lostpointercapture', 'pointerrawupdate'].forEach(t => window.addEventListener(t, block, true));
  ['setPointerCapture', 'releasePointerCapture', 'hasPointerCapture'].forEach(k => del(Element.prototype, k));
  // no Web Animations
  del(Element.prototype, 'animate'); del(Element.prototype, 'getAnimations'); del(Document.prototype, 'getAnimations'); del(Document.prototype, 'timeline');
  ['Animation', 'KeyframeEffect', 'AnimationEffect', 'DocumentTimeline', 'AnimationTimeline', 'CSSAnimation', 'CSSTransition', 'ScrollTimeline', 'ViewTimeline'].forEach(k => del(window, k));
  // prefixed Web Audio only
  window.webkitAudioContext = window.AudioContext; del(window, 'AudioContext');
  window.webkitOfflineAudioContext = window.OfflineAudioContext; del(window, 'OfflineAudioContext');
  ['StereoPannerNode', 'ConstantSourceNode', 'AudioWorkletNode', 'AudioWorklet'].forEach(k => del(window, k));
  del(BaseAudioContext.prototype, 'createStereoPanner'); del(BaseAudioContext.prototype, 'createConstantSource');
  // old MediaQueryList (addListener only)
  Object.defineProperty(MediaQueryList.prototype, 'addEventListener', { value: undefined, writable: true, configurable: true });
  Object.defineProperty(MediaQueryList.prototype, 'removeEventListener', { value: undefined, writable: true, configurable: true });
  // APIs Safari 12 does not have
  ['canShare', 'clipboard', 'wakeLock', 'userActivation', 'virtualKeyboard', 'mediaSession'].forEach(k => del(Navigator.prototype, k));
  del(Screen.prototype, 'orientation'); del(window, 'visualViewport'); del(window, 'ResizeObserver'); del(window, 'structuredClone'); del(window, 'requestIdleCallback');
  del(Element.prototype, 'requestFullscreen'); del(Document.prototype, 'exitFullscreen'); del(Document.prototype, 'fullscreenElement');
  ['at', 'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'toSpliced', 'with', 'group', 'groupBy'].forEach(k => del(Array.prototype, k));
  ['at', 'replaceAll', 'matchAll', 'isWellFormed', 'toWellFormed'].forEach(k => del(String.prototype, k));
  del(Object, 'hasOwn'); del(Object, 'groupBy'); del(Promise, 'allSettled'); del(Promise, 'any'); del(Promise, 'withResolvers');
  ['WeakRef', 'FinalizationRegistry', 'AggregateError', 'BigInt'].forEach(k => del(window, k));
  del(Element.prototype, 'replaceChildren'); del(Blob.prototype, 'text'); del(Blob.prototype, 'arrayBuffer'); del(Blob.prototype, 'stream');
  del(CanvasRenderingContext2D.prototype, 'roundRect'); del(CanvasRenderingContext2D.prototype, 'createConicGradient'); del(CanvasRenderingContext2D.prototype, 'reset');
  del(AbortSignal, 'timeout'); del(AbortSignal, 'any');
  const ET = window.EventTarget; window.EventTarget = function () { throw new TypeError('Illegal constructor'); }; window.EventTarget.prototype = ET.prototype;
  const sup = CSS.supports.bind(CSS);
  CSS.supports = function (a, b) {
    const s = b === undefined ? String(a) : a + ':' + b;
    if (/aspect-ratio|clamp\(|(^|[^-])inset|focus-visible|:has\(|:is\(|:where\(|^\s*(scale|translate|rotate)\s*:|overscroll|touch-action:\s*(none|pan|pinch)|[0-9.](dvh|svh|lvh|dvw|svw|lvw)|container|selector\(|@layer|color-mix|lab\(|lch\(|oklch|accent-color|text-decoration-thickness/.test(s)) return false;
    return sup(a, b);
  };
  // test hooks for the compatibility layer (force the shims that the browser would otherwise skip)
  window.KLEGACY_TEST = {
    pointer: true, flexGap: true, scrollIntoView: true, animate: false,
    readGap(el) {
      if (!document.getElementById('kgk-sim')) { const s = document.createElement('style'); s.id = 'kgk-sim'; s.textContent = '[data-kgk]{row-gap:0!important;column-gap:0!important}'; (document.head || document.documentElement).appendChild(s); }
      el.removeAttribute('data-kgk'); const cs = getComputedStyle(el); const r = { r: cs.rowGap, c: cs.columnGap }; el.setAttribute('data-kgk', ''); return r;
    },
  };
  // findings collected for the test
  window.__sim = {
    nativeGaps() { // flex containers still relying on a real flex gap (iOS 12 would show no gap there)
      const out = [];
      for (const el of document.querySelectorAll('body *')) {
        if (el.hasAttribute('data-kgk') || el.closest('svg')) continue;
        const cs = getComputedStyle(el); if (!/flex/.test(cs.display)) continue;
        const g = [cs.rowGap, cs.columnGap].filter(v => v && v !== 'normal' && parseFloat(v) > 0);
        if (!g.length || el.children.length < 2 || !el.getClientRects().length) continue;
        out.push((el.id ? '#' + el.id : el.tagName.toLowerCase()) + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '') + ' gap ' + g.join('/'));
      }
      return [...new Set(out)].slice(0, 20);
    },
    log() { try { return JSON.parse(localStorage.getItem('kassie_legacy_log') || '[]').map(x => x.p + ' ' + x.m); } catch (e) { return ['log unreadable']; } },
  };
}

// Safari 12 ignores these CSS features, so take them away from Chromium too (only inside /legacy/)
const rewrite = html => html
  .replace(/@supports not \(aspect-ratio: ?1\/1\)/g, '@supports (display:block)')
  .replace(/(?<![-\w])aspect-ratio:/g, '--no-ar:')
  .replace(/(?<![-\w])touch-action:\s*(?!auto\b|manipulation\b)/g, '--ta:')
  .replace(/(?<![-\w])overscroll-behavior(-[xy])?:/g, '--ob:');

async function open(b, vp, opts = {}) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: opts.dpr || 2, isMobile: true, hasTouch: true, userAgent: UA, acceptDownloads: true });
  if (!opts.modern) {
    await ctx.addInitScript(ios12);
    await ctx.route(/\/legacy\/(?:[a-z]+\/)?(?:index\.html|check\.html)?(?:\?[^#]*)?$/, async route => {
      const r = await route.fetch(); let body = rewrite(await r.text()); if (opts.patch) body = opts.patch(route.request().url(), body);
      await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } });
    });
  }
  if (opts.init) await ctx.addInitScript(opts.init);
  const p = await ctx.newPage();
  const errs = [];
  const where = () => (p.url().split('8766')[1] || p.url());
  p.on('pageerror', e => errs.push(where() + ' PAGEERROR ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(where() + ' console.' + m.type() + ' ' + m.text().slice(0, 240)); });
  const cdp = await ctx.newCDPSession(p);
  const tp = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const t = {
    p, ctx, errs, cdp,
    wait: ms => p.waitForTimeout(ms),
    shot: async n => { await p.screenshot({ path: OUTD + n + '.png' }); },
    async tap(x, y) { await tp('touchStart', [{ x, y, id: 1 }]); await p.waitForTimeout(60); await tp('touchEnd', []); await p.waitForTimeout(90); },
    async box(sel, i = 0) { const bb = await p.locator(sel).nth(i).boundingBox(); if (!bb) throw new Error('not visible: ' + sel); return { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2, w: bb.width, h: bb.height }; },
    async tapSel(sel, i = 0) { const c = await t.box(sel, i); await t.tap(c.x, c.y); },
    async press(x, y, ms) { await tp('touchStart', [{ x, y, id: 1 }]); await p.waitForTimeout(ms); await tp('touchEnd', []); await p.waitForTimeout(90); },
    async drag(a, b2, o = {}) {
      const n = o.steps || 14; await tp('touchStart', [{ x: a.x, y: a.y, id: 1 }]); await p.waitForTimeout(o.hold || 40);
      for (let k = 1; k <= n; k++) { await tp('touchMove', [{ x: a.x + (b2.x - a.x) * k / n, y: a.y + (b2.y - a.y) * k / n, id: 1 }]); await p.waitForTimeout(o.dt || 16); }
      if (!o.keep) { await tp('touchEnd', []); await p.waitForTimeout(o.after || 120); }
    },
    end: () => tp('touchEnd', []),
    vis: sel => p.isVisible(sel).catch(() => false),
    async diag(tag) {
      const d = await p.evaluate(() => ({ active: window.KLegacy ? Object.keys(KLegacy.active).filter(k => KLegacy.active[k]) : 'NO KLegacy', gaps: window.__sim ? __sim.nativeGaps() : [], log: window.__sim ? __sim.log() : [] })).catch(e => ({ err: e.message }));
      return { tag, ...d };
    },
  };
  return t;
}
module.exports = { chromium, BASE, OUTD, UA, open, rewrite };
