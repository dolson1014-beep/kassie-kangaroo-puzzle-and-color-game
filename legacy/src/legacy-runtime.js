/* The Kassie Kangaroo Hoppin' Party: compatibility layer for older iPads (Safari 12 / iOS 12).
   Loaded first, before any game code. Every piece checks for the real feature and steps aside
   when the browser already has it. Plain ES5 on purpose. */
(function () {
  'use strict';
  var W = window, D = document;
  var CFG = W.KLEGACY_CFG || {};
  var TEST = W.KLEGACY_TEST || {};
  var K = W.KLegacy = { version: 1, active: {}, cfg: CFG };
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var now = function () { return Date.now(); };

  /* ---------- 1. A small error log, readable on legacy/check.html ---------- */
  var LOGKEY = 'kassie_legacy_log';
  function logErr(msg) {
    try {
      var a = JSON.parse(localStorage.getItem(LOGKEY) || '[]');
      a.push({ t: now(), p: location.pathname, m: String(msg).slice(0, 300) });
      while (a.length > 15) a.shift();
      localStorage.setItem(LOGKEY, JSON.stringify(a));
    } catch (e) {}
  }
  K.log = logErr;
  W.addEventListener('error', function (e) {
    if (!e || !e.message) return;
    logErr(e.message + ' @ ' + String(e.filename || '').split('/').slice(-2).join('/') + ':' + (e.lineno || 0) + ':' + (e.colno || 0));
  });
  W.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    logErr('promise: ' + (r && (r.message || r.name) || r));
  });

  /* ---------- 2. Small language and DOM polyfills ---------- */
  function def(obj, name, fn) {
    if (obj && !obj[name]) {
      try { Object.defineProperty(obj, name, { value: fn, writable: true, configurable: true }); } catch (e) { obj[name] = fn; }
    }
  }
  def(Array.prototype, 'at', function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; });
  def(String.prototype, 'at', function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this.charAt(i) || undefined; });
  def(String.prototype, 'replaceAll', function (a, b) {
    if (a instanceof RegExp) return this.replace(a, b);
    return this.split(String(a)).join(typeof b === 'function' ? b(a) : b);
  });
  def(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  def(Object, 'fromEntries', function (it) {
    var o = {};
    Array.from(it).forEach(function (e) { o[e[0]] = e[1]; });
    return o;
  });
  if (W.Promise) {
    def(Promise, 'allSettled', function (ps) {
      return Promise.all(Array.from(ps).map(function (p) {
        return Promise.resolve(p).then(function (v) { return { status: 'fulfilled', value: v }; }, function (r) { return { status: 'rejected', reason: r }; });
      }));
    });
  }
  def(W, 'queueMicrotask', function (f) { Promise.resolve().then(f); });
  if (W.Element) {
    def(Element.prototype, 'replaceChildren', function () {
      while (this.lastChild) this.removeChild(this.lastChild);
      this.append.apply(this, arguments);
    });
    def(Element.prototype, 'toggleAttribute', function (n, force) {
      var on = force === undefined ? !this.hasAttribute(n) : !!force;
      if (on) this.setAttribute(n, ''); else this.removeAttribute(n);
      return on;
    });
  }
  // MediaQueryList.addEventListener('change') arrived in Safari 14
  try {
    var mqp = W.matchMedia && Object.getPrototypeOf(W.matchMedia('all'));
    if (mqp && !mqp.addEventListener && mqp.addListener) {
      mqp.addEventListener = function (t, fn) { if (t === 'change') this.addListener(fn); };
      mqp.removeEventListener = function (t, fn) { if (t === 'change') this.removeListener(fn); };
    }
  } catch (e) {}

  // scrollIntoView({block, inline}): old Safari reads the options object as "true" and also scrolls
  // overflow:hidden ancestors and the page itself, which shoves a full-screen game sideways.
  (function () {
    var EP = W.Element && Element.prototype;
    if (!EP || !EP.scrollIntoView) return;
    var reads = false;
    try { D.createElement('div').scrollIntoView({ get block() { reads = true; return 'nearest'; } }); } catch (e) {}
    if (reads && !TEST.scrollIntoView) return;
    K.active.scrollIntoView = true;
    var native = EP.scrollIntoView;
    function delta(a, b, lo, hi, mode) {
      if (mode === 'start') return a - lo;
      if (mode === 'end') return b - hi;
      if (mode === 'center') return (a + b) / 2 - (lo + hi) / 2;
      if (a >= lo && b <= hi) return 0;
      if (a < lo) return (b - a > hi - lo) ? b - hi : a - lo;
      return (b - a > hi - lo) ? a - lo : b - hi;
    }
    EP.scrollIntoView = function (arg) {
      if (arg === undefined || arg === null || typeof arg !== 'object') return native.call(this, arg === undefined ? true : !!arg);
      var block = arg.block || 'start', inline = arg.inline || 'nearest';
      var el = this, p = el.parentElement;
      while (p && p !== D.body && p !== D.documentElement) {
        var cs = W.getComputedStyle(p);
        var sx = /(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1;
        var sy = /(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1;
        if (sx || sy) {
          var r = el.getBoundingClientRect(), pr = p.getBoundingClientRect();
          var top = pr.top + p.clientTop, left = pr.left + p.clientLeft;
          if (sy) p.scrollTop += delta(r.top, r.bottom, top, top + p.clientHeight, block);
          if (sx) p.scrollLeft += delta(r.left, r.right, left, left + p.clientWidth, inline);
        }
        p = p.parentElement;
      }
    };
  })();

  /* ---------- 3. Canvas sharpness: an A7 iPad redraws 1.5x canvases far more smoothly than 2x ---------- */
  try {
    var rdpr = W.devicePixelRatio || 1, cap = CFG.dprCap || 1.5;
    K.realDPR = rdpr;
    if (rdpr > cap) Object.defineProperty(W, 'devicePixelRatio', { get: function () { return cap; }, configurable: true });
  } catch (e) {}

  /* ---------- 4. Web Audio: unprefixed name, promise decode, unlock on tap, play through the silent switch ---------- */
  (function () {
    var Native = W.AudioContext || W.webkitAudioContext;
    if (!Native) return;
    var prefixed = !W.AudioContext;
    var list = K.audioContexts = [];
    function make(opts) { return opts === undefined ? new Native() : new Native(opts); }
    function Wrapped(opts) {
      var c = make(opts);
      // iOS can hand out a context running at the wrong sample rate (crackly, pitch-shifted sound) after
      // other audio played at 48 kHz. Playing one silent frame and starting over fixes it.
      if (prefixed && IOS && c.sampleRate !== 44100) {
        try {
          var b = c.createBuffer(1, 1, 44100), s = c.createBufferSource();
          s.buffer = b; s.connect(c.destination); s.start(0); s.disconnect();
          if (c.close) c.close();
          c = make(opts);
        } catch (e) {}
      }
      list.push(c);
      if (c.state === 'running') c.__kOk = 1;
      return c;
    }
    Wrapped.prototype = Native.prototype;
    if (prefixed) {
      K.active.audioPrefix = true;
      var dec = Native.prototype.decodeAudioData;
      Native.prototype.decodeAudioData = function (buf, ok, bad) {
        var self = this;
        var p = new Promise(function (res, rej) {
          dec.call(self, buf, function (b) {
            if (ok) { try { ok(b); } catch (e) { setTimeout(function () { throw e; }, 0); } }
            res(b);
          }, function (er) {
            if (bad) { try { bad(er); } catch (e) {} }
            rej(er || new Error('Could not decode audio'));
          });
        });
        if (ok || bad) p.catch(function () {});
        return p;
      };
    }
    try { W.AudioContext = Wrapped; } catch (e) {}
    if (W.webkitAudioContext) { try { W.webkitAudioContext = Wrapped; } catch (e) {} }

    var sil = null;
    function silentWav() {
      var n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), i;
      var w = function (o, t) { for (var j = 0; j < t.length; j++) b[o + j] = t.charCodeAt(j); };
      w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
      v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true);
      v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
      for (i = 44; i < b.length; i++) b[i] = 128;
      var t = '';
      for (i = 0; i < b.length; i++) t += String.fromCharCode(b[i]);
      return 'data:audio/wav;base64,' + btoa(t);
    }
    // Playing a silent looping <audio> puts iOS into "media playback", so the game is heard even with
    // the side switch on mute (the same trick video sites rely on).
    function unmute() {
      if (CFG.unmute === false || !IOS || D.visibilityState === 'hidden') return;
      try {
        if (!sil) {
          sil = D.createElement('audio');
          sil.setAttribute('x-webkit-airplay', 'deny'); sil.setAttribute('playsinline', '');
          sil.preload = 'auto'; sil.loop = true; sil.src = silentWav();
          K.active.unmute = true;
        }
        if (sil.paused) { var pr = sil.play(); if (pr && pr.catch) pr.catch(function () {}); }
      } catch (e) {}
    }
    function unlock() {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        try {
          if (c.state !== 'running' && c.state !== 'closed' && c.resume) { var p = c.resume(); if (p && p.catch) p.catch(function () {}); }
        } catch (e) {}
        if (!c.__kOk) {
          try { var s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); c.__kOk = 1; } catch (e) {}
        }
      }
      unmute();
    }
    K.unlockAudio = unlock;
    ['touchend', 'click', 'keydown'].forEach(function (t) { D.addEventListener(t, unlock, true); });
    D.addEventListener('visibilitychange', function () {
      if (!sil) return;
      if (D.visibilityState === 'hidden') { try { sil.pause(); } catch (e) {} } else unmute();
    });
  })();

  /* ---------- 5. Pointer Events from touch (Safari before 13 has only touch and mouse events) ---------- */
  (function () {
    if (W.PointerEvent && !TEST.pointer) return;
    K.active.pointer = true;
    var SLOP = 8;
    var tracks = {};       // touch.identifier -> track
    var byPid = {};        // pointerId -> track
    var captures = {};     // pointerId -> element with explicit capture
    var nextPid = 2, active = 0, lastTouch = 0, guard = null;
    var canCtor = true;
    try { new MouseEvent('x', {}); } catch (e) { canCtor = false; }
    function connected(el) { return !!el && (el.isConnected !== undefined ? el.isConnected : D.documentElement.contains(el)); }
    function elOf(n) { while (n && n.nodeType !== 1) n = n.parentNode; return n; }
    var NOBUBBLE = { pointerenter: 1, pointerleave: 1 };
    var NOCANCEL = { pointerenter: 1, pointerleave: 1, pointercancel: 1, gotpointercapture: 1, lostpointercapture: 1 };
    function fire(target, type, pt, o) {
      if (!target || !target.dispatchEvent) return true;
      var bubbles = !NOBUBBLE[type], cancelable = !NOCANCEL[type], e;
      var init = { bubbles: bubbles, cancelable: cancelable, composed: true, view: W, detail: 0,
        screenX: pt.sx, screenY: pt.sy, clientX: pt.x, clientY: pt.y,
        button: o.button, buttons: o.buttons, relatedTarget: null };
      if (canCtor) e = new MouseEvent(type, init);
      else {
        e = D.createEvent('MouseEvents');
        e.initMouseEvent(type, bubbles, cancelable, W, 0, pt.sx, pt.sy, pt.x, pt.y, false, false, false, false, o.button, null);
      }
      var props = { pointerId: o.id, pointerType: o.type, isPrimary: !!o.primary, width: 1, height: 1,
        pressure: o.buttons ? 0.5 : 0, tangentialPressure: 0, tiltX: 0, tiltY: 0, twist: 0, altitudeAngle: Math.PI / 2, azimuthAngle: 0 };
      if (!canCtor) props.buttons = o.buttons;
      for (var k in props) { try { Object.defineProperty(e, k, { value: props[k], enumerable: true }); } catch (er) {} }
      try {
        Object.defineProperty(e, 'getCoalescedEvents', { value: function () { return [e]; } });
        Object.defineProperty(e, 'getPredictedEvents', { value: function () { return []; } });
      } catch (er) {}
      return target.dispatchEvent(e);
    }
    K.firePointer = fire;
    function base(tr, extra) {
      var o = { id: tr.pid, type: tr.type, primary: tr.primary, button: -1, buttons: 1 };
      for (var k in extra) o[k] = extra[k];
      return o;
    }
    function targetFor(tr) {
      var c = captures[tr.pid];
      if (c) {
        if (connected(c)) return c;
        delete captures[tr.pid];
        fire(D, 'lostpointercapture', tr.pt, base(tr, {}));
      }
      if (tr.implicit && connected(tr.target)) return tr.target;
      return D.elementFromPoint(tr.pt.x, tr.pt.y) || D.documentElement;
    }
    function finish(tr) {
      delete byPid[tr.pid];
      var c = captures[tr.pid];
      if (c) {
        delete captures[tr.pid];
        if (connected(c)) fire(c, 'lostpointercapture', tr.pt, base(tr, { button: -1, buttons: 0 }));
      }
    }
    function leave(target, tr) {
      fire(target, 'pointerout', tr.pt, base(tr, { button: -1, buttons: 0 }));
      fire(target, 'pointerleave', tr.pt, base(tr, { button: -1, buttons: 0 }));
    }

    var EP = Element.prototype;
    EP.setPointerCapture = function (pid) {
      var tr = byPid[pid];
      if (!tr) { var er = new Error('No active pointer with id ' + pid); er.name = 'NotFoundError'; throw er; }
      var prev = captures[pid];
      if (prev === this) return;
      captures[pid] = this;
      if (prev && connected(prev)) fire(prev, 'lostpointercapture', tr.pt, base(tr, {}));
      fire(this, 'gotpointercapture', tr.pt, base(tr, {}));
    };
    EP.releasePointerCapture = function (pid) {
      var tr = byPid[pid];
      if (tr && tr.target === this) tr.implicit = false;
      if (captures[pid] !== this) return;
      delete captures[pid];
      if (tr) { tr.implicit = false; fire(this, 'lostpointercapture', tr.pt, base(tr, {})); }
    };
    EP.hasPointerCapture = function (pid) {
      var tr = byPid[pid];
      return captures[pid] === this || (!!tr && tr.implicit && !captures[pid] && tr.target === this);
    };

    /* touch-action, which Safari 12 ignores except for "manipulation". The build lists every touch-action
       rule from the page's CSS; here we work out what a finger may pan, and block the page from scrolling
       or bouncing everywhere else, the way a newer browser would. */
    var TA = (CFG.ta || []).map(function (r) { return { sel: r[0], v: r[1], spec: r[2], ord: r[3], mq: r[4] ? W.matchMedia(r[4]) : null }; });
    function specified(el) {
      var best = null;
      for (var i = 0; i < TA.length; i++) {
        var r = TA[i];
        if (r.mq && !r.mq.matches) continue;
        var ok = false;
        try { ok = el.matches(r.sel); } catch (e) {}
        if (ok && (!best || r.spec > best.spec || (r.spec === best.spec && r.ord > best.ord))) best = r;
      }
      return best ? best.v : 'auto';
    }
    function pans(v) {
      v = String(v || 'auto').trim();
      if (v === 'auto' || v === 'manipulation' || v === 'initial' || v === 'unset' || v === 'revert') return { x: 1, y: 1 };
      if (v === 'none') return { x: 0, y: 0 };
      return { x: /pan-(x|left|right)/.test(v) ? 1 : 0, y: /pan-(y|up|down)/.test(v) ? 1 : 0 };
    }
    function analyze(target) {
      var ax = 1, ay = 1, el = target;
      while (el && el.nodeType === 1 && el !== D.documentElement) {
        var v = specified(el), e2 = el;
        while (v === 'inherit' && e2.parentElement) { e2 = e2.parentElement; v = specified(e2); }
        var a = pans(v);
        ax = ax && a.x; ay = ay && a.y;
        if (!ax && !ay) return { x: 0, y: 0 };
        if (el !== D.body) {
          var cs = W.getComputedStyle(el);
          var sx = /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
          var sy = /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1;
          if (sx || sy) return { x: ax && sx ? 1 : 0, y: ay && sy ? 1 : 0, el: el };
        }
        el = el.parentElement;
      }
      var se = D.scrollingElement || D.documentElement;
      return { x: ax && se.scrollWidth > W.innerWidth + 1 ? 1 : 0, y: ay && se.scrollHeight > W.innerHeight + 1 ? 1 : 0 };
    }
    K.touchInfo = analyze;
    function exempt(el) { return !!(el && el.closest && el.closest('[data-klegacy-native]')); }
    function ptOf(t) { return { x: t.clientX, y: t.clientY, sx: t.screenX, sy: t.screenY }; }

    function onMove(ev) {
      if (ev.__kDone) return;
      ev.__kDone = true;
      if (ev.touches && ev.touches.length > 1) { if (ev.cancelable) ev.preventDefault(); }
      var block = false;
      for (var i = 0; i < ev.changedTouches.length; i++) {
        var t = ev.changedTouches[i], tr = tracks[t.identifier];
        if (!tr || tr.mode === 'scroll') continue;
        tr.pt = ptOf(t);
        var dx = t.clientX - tr.x0, dy = t.clientY - tr.y0;
        if (tr.mode === 'wait') {
          if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) { fire(targetFor(tr), 'pointermove', tr.pt, base(tr, {})); continue; }
          var horiz = Math.abs(dx) > Math.abs(dy);
          if ((horiz && tr.info.x) || (!horiz && tr.info.y)) {
            // a newer browser would start scrolling here and cancel the pointer
            tr.mode = 'scroll';
            var tg = targetFor(tr);
            fire(tg, 'pointercancel', tr.pt, base(tr, { button: -1, buttons: 0 }));
            finish(tr); leave(tg, tr);
            continue;
          }
          tr.mode = 'drag';
        }
        block = true;
        fire(targetFor(tr), 'pointermove', tr.pt, base(tr, {}));
      }
      if (block && ev.cancelable) ev.preventDefault();
    }
    function onEnd(ev) {
      if (ev.__kDone) return;
      ev.__kDone = true;
      lastTouch = now();
      for (var i = 0; i < ev.changedTouches.length; i++) {
        var t = ev.changedTouches[i], tr = tracks[t.identifier];
        if (!tr) continue;
        delete tracks[t.identifier];
        active = Math.max(0, active - 1);
        if (tr.mode === 'scroll') continue;
        tr.pt = ptOf(t);
        var tg = targetFor(tr), cancel = ev.type === 'touchcancel';
        fire(tg, cancel ? 'pointercancel' : 'pointerup', tr.pt, base(tr, { button: cancel ? -1 : 0, buttons: 0 }));
        finish(tr); leave(tg, tr);
        if (!cancel && tr.primary) guard = { down: tr.target, t: now() };
      }
    }
    function attach(el) {
      if (el.__kTouch) return;
      el.__kTouch = true;
      el.addEventListener('touchmove', onMove, { passive: false });
      el.addEventListener('touchend', onEnd, false);
      el.addEventListener('touchcancel', onEnd, false);
    }
    D.addEventListener('touchstart', function (ev) {
      lastTouch = now();
      for (var i = 0; i < ev.changedTouches.length; i++) {
        var t = ev.changedTouches[i], target = elOf(t.target);
        if (!target || tracks[t.identifier] || exempt(target)) continue;
        var tr = { pid: nextPid++, type: 'touch', target: target, implicit: true, x0: t.clientX, y0: t.clientY, pt: ptOf(t), primary: active === 0, mode: 'wait' };
        active++;
        tr.info = analyze(target);
        if (!tr.info.x && !tr.info.y) tr.mode = 'drag';
        tracks[t.identifier] = tr; byPid[tr.pid] = tr;
        attach(target);
        fire(target, 'pointerover', tr.pt, base(tr, { button: -1, buttons: 0 }));
        fire(target, 'pointerenter', tr.pt, base(tr, { button: -1, buttons: 0 }));
        fire(target, 'pointerdown', tr.pt, base(tr, { button: 0, buttons: 1 }));
      }
    }, { capture: true, passive: true });
    // Two fingers never zoom the page, and a stray drag never scrolls or bounces it.
    D.addEventListener('touchmove', function (ev) {
      if (ev.touches && ev.touches.length > 1 && ev.cancelable) ev.preventDefault();
    }, { capture: true, passive: false });
    ['gesturestart', 'gesturechange'].forEach(function (t) {
      D.addEventListener(t, function (e) { if (!exempt(e.target)) e.preventDefault(); }, { passive: false });
    });

    // A tap that hid the element it started on must not "click through" to whatever was underneath.
    D.addEventListener('click', function (e) {
      var g = guard;
      if (!g || now() - g.t > 900) return;
      guard = null;
      var d = g.down, t = e.target;
      if (!d || !connected(d) || !t || exempt(t)) return;
      if (d === t || d.contains(t) || (t.contains && t.contains(d))) return;
      e.preventDefault(); e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    }, true);

    // Mouse (an older Mac, or a test harness). Mouse events that iOS sends after a tap are skipped.
    var mtr = null;
    function fromTouch() { return now() - lastTouch < 1000; }
    function mpt(e) { return { x: e.clientX, y: e.clientY, sx: e.screenX, sy: e.screenY }; }
    D.addEventListener('mousedown', function (e) {
      if (fromTouch()) return;
      var target = elOf(e.target);
      mtr = { pid: 1, type: 'mouse', target: target, implicit: false, pt: mpt(e), primary: true };
      byPid[1] = mtr;
      fire(target, 'pointerdown', mtr.pt, base(mtr, { button: e.button, buttons: e.buttons || 1 }));
    }, true);
    D.addEventListener('mousemove', function (e) {
      if (fromTouch()) return;
      var tr = mtr || { pid: 1, type: 'mouse', primary: true, implicit: false };
      tr.pt = mpt(e);
      var tg = captures[1] && connected(captures[1]) ? captures[1] : elOf(e.target);
      fire(tg, 'pointermove', tr.pt, base(tr, { button: -1, buttons: mtr ? (e.buttons || 1) : 0 }));
    }, true);
    D.addEventListener('mouseup', function (e) {
      if (fromTouch() || !mtr) return;
      var tr = mtr; mtr = null;
      tr.pt = mpt(e);
      var tg = captures[1] && connected(captures[1]) ? captures[1] : elOf(e.target);
      fire(tg, 'pointerup', tr.pt, base(tr, { button: e.button, buttons: 0 }));
      finish(tr);
    }, true);
  })();

  /* ---------- 6. Web Animations: fill in "partial" keyframes, which the polyfill refuses ---------- */
  function patchAnimate() {
    var EP = W.Element && Element.prototype;
    if (!EP || !EP.animate || EP.animate.__kWrapped) return;
    if (!EP.animate.toString().match(/\[native code\]/) || TEST.animate) {
      var orig = EP.animate;
      var wrapped = function (kf, opts) {
        var el = this;
        try { if (Array.isArray(kf) && kf.length > 1) kf = fill(el, kf); } catch (e) {}
        try { return orig.call(el, kf, opts); } catch (e) { logErr('animate: ' + (e && e.message)); return fake(opts); }
      };
      wrapped.__kWrapped = true;
      EP.animate = wrapped;
      K.active.animate = true;
    }
  }
  function fill(el, kf) {
    var props = {}, i, k, cs = null, first = kf[0], last = kf[kf.length - 1], nf = null, nl = null;
    for (i = 0; i < kf.length; i++) for (k in kf[i]) if (k !== 'offset' && k !== 'easing' && k !== 'composite') props[k] = 1;
    function copy(o) { var c = {}; for (var x in o) c[x] = o[x]; return c; }
    function val(k) { cs = cs || W.getComputedStyle(el); var v = cs[k]; return v === undefined || v === '' ? (k === 'transform' ? 'none' : (k === 'opacity' ? '1' : '')) : v; }
    for (k in props) {
      if (!(k in first)) { nf = nf || copy(first); nf[k] = val(k); }
      if (!(k in last)) { nl = nl || copy(last); nl[k] = val(k); }
    }
    if (!nf && !nl) return kf;
    kf = kf.slice();
    if (nf) kf[0] = nf;
    if (nl) kf[kf.length - 1] = nl;
    return kf;
  }
  // if an animation still fails, finish it "instantly" so code waiting on onfinish (removing sparkles etc.) still runs
  function fake(opts) {
    var d = typeof opts === 'number' ? opts : (opts && +opts.duration) || 0, resolve = null, over = false;
    var a = { onfinish: null, oncancel: null, playState: 'running',
      cancel: function () { if (over) return; over = true; clearTimeout(tm); a.playState = 'idle'; },
      finish: function () { clearTimeout(tm); done(); },
      play: function () {}, pause: function () {}, reverse: function () {} };
    a.finished = new Promise(function (res) { resolve = res; });
    function done() {
      if (over) return;
      over = true; a.playState = 'finished';
      if (a.onfinish) { try { a.onfinish({ target: a, type: 'finish' }); } catch (e) {} }
      if (resolve) resolve(a);
    }
    var tm = setTimeout(function () { done(); }, d);
    return a;
  }
  K.patchAnimate = patchAnimate;

  /* ---------- 7. Flex gap (Safari 14.1+). Grids already have gap in Safari 12; flex rows and columns get margins. ---------- */
  var gapStarted = false;
  function startGap() {
    if (gapStarted) return;
    gapStarted = true;
    var sels = CFG.gaps || [];
    if (!sels.length || !D.body) return;
    var f = D.createElement('div');
    f.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';
    f.appendChild(D.createElement('div')); f.appendChild(D.createElement('div'));
    D.body.appendChild(f);
    var native = f.scrollHeight === 1;
    D.body.removeChild(f);
    if (native && !TEST.flexGap) return;
    K.active.flexGap = true;
    var applied = [], mo = null, timer = 0, last = 0;
    var SEL = sels.join(',');
    function px(v, basis, c) {
      v = String(v || '').trim();
      if (!v || v === 'normal') return 0;
      if (/^-?[\d.]+(px)?$/.test(v)) return parseFloat(v) || 0;
      if (/^-?[\d.]+%$/.test(v)) return (parseFloat(v) || 0) * basis / 100;
      // an unresolved max()/min()/calc(): let the browser size a probe with it
      var pr = D.createElement('div');
      pr.style.cssText = 'position:absolute;visibility:hidden;height:0;padding:0;border:0';
      pr.style.width = v;
      c.appendChild(pr);
      var n = pr.getBoundingClientRect().width;
      c.removeChild(pr);
      return n || 0;
    }
    function readGap(el, cs) { return TEST.readGap ? TEST.readGap(el) : { r: cs.rowGap, c: cs.columnGap }; }
    function restore() {
      for (var i = applied.length - 1; i >= 0; i--) { var a = applied[i]; a.el.style[a.p] = a.o; }
      applied = [];
    }
    function add(el, p, v, cs) {
      if (!v) return;
      var cur = parseFloat((cs || W.getComputedStyle(el))[p]) || 0;
      applied.push({ el: el, p: p, o: el.style[p] });
      el.style[p] = (cur + v) + 'px';
    }
    function run() {
      timer = 0; last = now();
      if (mo) mo.disconnect();
      restore();
      var list;
      try { list = D.querySelectorAll(SEL); } catch (e) { list = []; }
      var jobs = [];
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (!c.offsetParent && W.getComputedStyle(c).position !== 'fixed') continue;
        var cs = W.getComputedStyle(c);
        if (cs.display !== 'flex' && cs.display !== 'inline-flex') continue;
        var g = readGap(c, cs), w = c.clientWidth, h = c.clientHeight;
        var rg = px(g.r, h, c), cg = px(g.c, w, c);
        if (!rg && !cg) continue;
        var dir = cs.flexDirection, row = dir.indexOf('row') === 0, rev = /reverse/.test(dir);
        var items = [];
        for (var n = c.firstChild; n; n = n.nextSibling) {
          if (n.nodeType === 3) { if (/\S/.test(n.nodeValue)) items.push({ text: true }); continue; }
          if (n.nodeType !== 1) continue;
          var ics = W.getComputedStyle(n);
          if (ics.display === 'none' || ics.position === 'absolute' || ics.position === 'fixed') continue;
          items.push({ n: n, cs: ics });
        }
        if (items.length < 2) continue;
        jobs.push({ c: c, items: items, main: row ? cg : rg, cross: row ? rg : cg, row: row, wrap: cs.flexWrap !== 'nowrap',
          sp: row ? (rev ? 'marginRight' : 'marginLeft') : (rev ? 'marginBottom' : 'marginTop'),
          ep: row ? (rev ? 'marginLeft' : 'marginRight') : (rev ? 'marginTop' : 'marginBottom'),
          cp: row ? 'marginTop' : 'marginLeft' });
      }
      jobs.forEach(function (j) {
        var its = j.items;
        for (var i = 1; i < its.length; i++) {
          if (!its[i].text) add(its[i].n, j.sp, j.main, its[i].cs);
          else if (!its[i - 1].text) add(its[i - 1].n, j.ep, j.main, its[i - 1].cs);
        }
      });
      // wrapping containers: no gap at the start of a line, and a gap between lines
      jobs.forEach(function (j) {
        if (!j.wrap) return;
        var els = j.items.filter(function (x) { return !x.text; });
        var lineOf = [];
        for (var i = 0; i < els.length; i++) {
          var r = els[i].n.getBoundingClientRect(), p = i ? els[i - 1].n.getBoundingClientRect() : null;
          var nl = p && (j.row ? r.top >= p.bottom - 1 : r.left >= p.right - 1);
          lineOf.push(i === 0 ? 0 : lineOf[i - 1] + (nl ? 1 : 0));
        }
        for (var k = 1; k < els.length; k++) {
          if (lineOf[k] !== lineOf[k - 1]) {
            var el = els[k].n;
            for (var a = applied.length - 1; a >= 0; a--) if (applied[a].el === el && applied[a].p === j.sp) { el.style[j.sp] = applied[a].o; applied.splice(a, 1); }
          }
          if (lineOf[k] > 0) add(els[k].n, j.cp, j.cross, els[k].cs);
        }
      });
      if (mo) mo.observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    }
    function soon() {
      if (timer) return;
      var wait = Math.max(0, 120 - (now() - last));
      timer = setTimeout(function () { (W.requestAnimationFrame || setTimeout)(run); }, wait);
    }
    K.gapRun = run;
    if (W.MutationObserver) {
      mo = new MutationObserver(function (recs) {
        for (var i = 0; i < recs.length; i++) {
          var t = recs[i].target;
          if (t && t.namespaceURI === 'http://www.w3.org/2000/svg') continue;
          soon(); return;
        }
      });
    }
    W.addEventListener('resize', soon);
    W.addEventListener('orientationchange', soon);
    W.addEventListener('load', soon);
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(soon);
    setInterval(soon, 1500);
    run();
  }

  /* ---------- 8. Saving a picture on iOS 12: show it big and let a grown-up press-and-hold to save ---------- */
  K.saveImage = function (blob, name) {
    var r = new FileReader();
    r.onload = function () { setTimeout(function () { showSave(r.result, name); }, 650); };
    r.onerror = function () { logErr('save: could not read the picture'); };
    r.readAsDataURL(blob);
  };
  function showSave(url, name) {
    var old = D.getElementById('klegacy-save');
    if (old) old.parentNode.removeChild(old);
    var o = D.createElement('div');
    o.id = 'klegacy-save';
    o.setAttribute('data-klegacy-native', '');
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-label', 'Save your picture');
    o.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;display:-webkit-box;display:-webkit-flex;display:flex;' +
      '-webkit-flex-direction:column;flex-direction:column;-webkit-align-items:center;align-items:center;-webkit-justify-content:center;justify-content:center;' +
      'padding:20px;background:rgba(4,26,36,.86);font-family:Nunito,"Avenir Next",system-ui,sans-serif;color:#fff;text-align:center;' +
      '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent';
    var im = D.createElement('img');
    im.src = url; im.alt = name || 'Your picture';
    im.style.cssText = 'display:block;max-width:92vw;max-width:min(92vw,760px);max-height:62vh;width:auto;height:auto;border-radius:18px;background:#fff;' +
      'box-shadow:0 0 0 6px #fff,0 18px 40px rgba(0,0,0,.45);-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto;pointer-events:auto';
    var p = D.createElement('p');
    p.style.cssText = 'margin:22px 0 14px;max-width:520px;font-weight:800;font-size:19px;line-height:1.35';
    p.innerHTML = 'Grown-ups: press and hold the picture,<br>then tap <b style="color:#FFC93C">Save Image</b>.';
    var b = D.createElement('button');
    b.type = 'button'; b.textContent = 'Done';
    b.style.cssText = 'min-width:150px;height:56px;padding:0 28px;border:0;border-radius:999px;background:#FFC93C;color:#0A3442;' +
      'font:800 21px/1 "Baloo 2",Nunito,system-ui,sans-serif;box-shadow:0 5px 0 #D69A12;cursor:pointer;-webkit-appearance:none';
    b.addEventListener('click', function () { if (o.parentNode) o.parentNode.removeChild(o); });
    // keep the page's own touch handlers (which block scrolling and long-press) away from this sheet
    ['touchstart', 'touchmove', 'touchend'].forEach(function (t) { o.addEventListener(t, function (e) { e.stopPropagation(); }, false); });
    o.appendChild(im); o.appendChild(p); o.appendChild(b);
    D.body.appendChild(o);
  }

  /* ---------- 8b. Hand back drawing memory: iOS caps all canvases together at a quarter of the RAM
     (about 256 MB on a 1 GB iPad), and old ones only count down once garbage collection gets to them.
     Shrinking a finished off-screen canvas frees its memory at once. ---------- */
  K.freeCanvas = function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c && c.nodeName === 'CANVAS' && !c.parentNode) { try { c.width = 0; c.height = 0; } catch (e) {} }
    }
  };

  /* ---------- 9. Run what needs the parsed page (also called early, from just before the game scripts) ---------- */
  function early() {
    try { startGap(); } catch (e) { logErr('gap: ' + e.message); }
  }
  K.early = early;
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', function () { early(); patchAnimate(); });
  else { early(); patchAnimate(); }
  // the animation polyfill loads right after this file, so patch once it is there
  K.afterPolyfills = function () { patchAnimate(); };
})();
