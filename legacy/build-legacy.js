#!/usr/bin/env node
/* Builds <site>/legacy/: copies of the Hoppin' Party pages that run on Safari 12 (iOS 12, e.g. the 2013 iPad Air),
   and adds a tiny redirect to the modern pages so an old iPad lands there automatically.
   Usage: node build-legacy.js <netlify-site-dir> */
'use strict';
const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');
const postcss = require('postcss');
const autoprefixer = require('autoprefixer');
const postcssClamp = require('postcss-clamp');
const valueParser = require('postcss-value-parser');
const acorn = require('acorn');

const SITE = path.resolve(process.argv[2] || '');
if (!fs.existsSync(path.join(SITE, 'index.html'))) { console.error('usage: node build-legacy.js <netlify-site-dir>'); process.exit(1); }
const HERE = __dirname;
const OUT = path.join(SITE, 'legacy');
const VERSION = 'legacy-v2';

const PAGES = [
  { id: 'hub', src: 'index.html', depth: 0, anim: true },
  { id: 'collect', src: 'collect/index.html', depth: 1, anim: false },
  { id: 'market', src: 'market/index.html', depth: 1, anim: false, unmute: false }, // Market brings its own silent-audio loop
  { id: 'colors', src: 'colors/index.html', depth: 1, anim: true },
  { id: 'garden', src: 'garden/index.html', depth: 1, anim: true },
];

/* Page-specific edits: [description, find, replace]. Each find must occur exactly once. */
const PATCHES = {
  hub: [
    ['legacy manifest', '<link rel="manifest" href="/manifest.webmanifest">', '<link rel="manifest" href="manifest.webmanifest">'],
    ['favicon path', 'href="/icons/favicon-32.png"', 'href="../icons/favicon-32.png"'],
    ['touch icon path', 'href="/icons/apple-touch-icon.png"', 'href="../icons/apple-touch-icon.png"'],
  ],
  collect: [
    // give the world-button pictures a real size so their height follows their width without aspect-ratio
    ['world art size', /<span class="art"><svg viewBox="0 0 100 100"/g, '<span class="art"><svg viewBox="0 0 100 100" width="100" height="100"', 'many'],
  ],
  market: [
    // the menu Kassie canvas: start at her 1.55:1 shape so height:auto keeps it without aspect-ratio
    ['menu canvas shape', '<canvas id="menuRoo" aria-hidden="true"></canvas>', '<canvas id="menuRoo" aria-hidden="true" width="310" height="200"></canvas>'],
  ],
  colors: [
    // iOS 12 has no file sharing and ignores download links: show the picture for press-and-hold saving
    ['save on iOS 12', "const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;",
      "if (window.KLegacy && KLegacy.saveImage) { KLegacy.saveImage(blob, name); cheer(); return; }\n    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;"],
    // a little lighter on a 1 GB iPad; still a large, sharp picture
    ['picture size', 'Paint.mode === \'color\').svg, 1600, 1200)', 'Paint.mode === \'color\').svg, 1280, 960)'],
    // iOS caps all canvases together at ~256 MB on a 1 GB iPad: hand back each finished canvas right away.
    // Old puzzle art is freed in the same synchronous step that replaces it, so nothing ever draws a freed canvas.
    ['free old puzzle art on rebuild', '    if (tok !== token) return false;\n    img = c;',
      '    if (tok !== token) { if (window.KLegacy) KLegacy.freeCanvas([c]); return false; }\n' +
      '    if (window.KLegacy) KLegacy.freeCanvas([img, ghost, placedCv].concat(pieces.map(p => p.cv)));\n    img = c;'],
    ['free old puzzle art on a new puzzle', '    pieces = [];\n    for (let r = 0; r < gr; r++)',
      '    if (window.KLegacy) KLegacy.freeCanvas([img, ghost, placedCv].concat(pieces.map(p => p.cv)));\n    pieces = [];\n    for (let r = 0; r < gr; r++)'],
    // the picture for saving is drawn when a grown-up saves it, not after every paint stroke (smooth painting on an A7)
    ['snapshot only on save', '  Paint.png = null; clearTimeout(Paint.pngTimer);\n',
      '  Paint.png = null; clearTimeout(Paint.pngTimer);\n  if (window.KLegacy) return; // older iPads: the picture is drawn when a grown-up saves it\n'],
    ['free the saved picture canvas', ".then(c => new Promise(res => c.toBlob(b => res(b), 'image/png')));",
      ".then(c => new Promise(res => c.toBlob(b => { res(b); if (window.KLegacy) KLegacy.freeCanvas([c]); }, 'image/png')));"],
  ],
  garden: [
    // give the garden pictures an intrinsic size (from their viewBox) so old Safari lays them out square
    ['art size', 'u = svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><g',
      'u = svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${vb.split(\' \')[2]}" height="${vb.split(\' \')[3]}"><g'],
  ],
};

/* Extra CSS for Safari before 15 only (no aspect-ratio support is the marker). */
const LEGACY_CSS = {
  all: 'html{touch-action:manipulation;-webkit-text-size-adjust:100%}',
  colors: '.bigbtn:active{-webkit-animation:none;animation:none}',
};

const REDIRECT_ID = 'kassie-legacy-redirect';
function redirectSnippet(target) {
  return `<script id="${REDIRECT_ID}">(function(){var l=0;try{l=!(window.CSS&&CSS.supports&&CSS.supports('aspect-ratio','1/1'));if(!l)new Function('a?.b;a??b')}catch(e){l=1}` +
    `if(l){window.__kassieLegacy=1;document.documentElement.style.visibility='hidden';location.replace('${target}'+location.search+location.hash)}})();</script>`;
}
function stripRedirect(html) { return html.replace(new RegExp(`<script id="${REDIRECT_ID}">[\\s\\S]*?</script>`, 'g'), ''); }

/* ---------------- CSS ---------------- */
function splitTop(value) {
  const parts = []; let cur = [];
  valueParser(value).nodes.forEach(n => { if (n.type === 'space') { if (cur.length) parts.push(cur); cur = []; } else cur.push(n); });
  if (cur.length) parts.push(cur);
  return parts.map(p => valueParser.stringify(p));
}
function specificity(sel) {
  let s = sel.replace(/:not\(([^)]*)\)/g, ' $1 ');
  const a = (s.match(/#[\w-]+/g) || []).length;
  const b = (s.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+(\([^)]*\))?/g) || []).length;
  s = s.replace(/\[[^\]]*\]|::?[\w-]+(\([^)]*\))?|#[\w-]+|\.[\w-]+/g, ' ');
  const c = (s.match(/[a-zA-Z][\w-]*/g) || []).filter(t => t !== 'n').length;
  return a * 10000 + b * 100 + c;
}
const DYNAMIC = /:(hover|active|focus|focus-within|focus-visible|checked|target)\b|::?(before|after|placeholder|selection|marker|backdrop)/;
function mediaOf(node) {
  const m = [];
  for (let p = node.parent; p; p = p.parent) if (p.type === 'atrule' && p.name === 'media') m.unshift(p.params);
  return m.length > 1 ? m.map(x => x.includes(',') ? x : x).join(' and ') : (m[0] || '');
}
function inKeyframes(node) { for (let p = node.parent; p; p = p.parent) if (p.type === 'atrule' && /keyframes$/.test(p.name)) return true; return false; }

const LOGICAL = {
  'padding-block': ['padding-top', 'padding-bottom'], 'padding-inline': ['padding-left', 'padding-right'],
  'margin-block': ['margin-top', 'margin-bottom'], 'margin-inline': ['margin-left', 'margin-right'],
  'inset-block': ['top', 'bottom'], 'inset-inline': ['left', 'right'],
};
const LOGICAL1 = {
  'padding-block-start': 'padding-top', 'padding-block-end': 'padding-bottom', 'padding-inline-start': 'padding-left', 'padding-inline-end': 'padding-right',
  'margin-block-start': 'margin-top', 'margin-block-end': 'margin-bottom', 'margin-inline-start': 'margin-left', 'margin-inline-end': 'margin-right',
  'inset-block-start': 'top', 'inset-block-end': 'bottom', 'inset-inline-start': 'left', 'inset-inline-end': 'right',
};

function legacyPlugins(ctx) {
  return [
    { postcssPlugin: 'k-focus-visible', Rule(rule) {
      if (!rule.selector.includes(':focus-visible')) return;
      const keep = rule.selectors.filter(s => !s.includes(':focus-visible'));
      if (keep.length) rule.selectors = keep; else rule.remove();
    } },
    { postcssPlugin: 'k-individual-transforms', Rule(rule) {
      const ind = {};
      rule.each(d => { if (d.type === 'decl' && /^(translate|rotate|scale)$/.test(d.prop)) ind[d.prop] = d; });
      if (!Object.keys(ind).length) return;
      let hasT = false; rule.each(d => { if (d.type === 'decl' && d.prop === 'transform') hasT = true; });
      if (hasT) { ctx.warn.push(`individual transform next to transform in "${rule.selector}"`); return; }
      const fn = [];
      if (ind.translate) fn.push(`translate(${splitTop(ind.translate.value).join(',')})`);
      if (ind.rotate) fn.push(`rotate(${ind.rotate.value})`);
      if (ind.scale) { const v = splitTop(ind.scale.value); fn.push(`scale(${v.length > 1 ? v.join(',') : v[0]})`); }
      const first = ind.translate || ind.rotate || ind.scale;
      first.cloneBefore({ prop: 'transform', value: fn.join(' ') });
      Object.values(ind).forEach(d => d.remove());
    } },
    { postcssPlugin: 'k-inset', Declaration: { inset(d) {
      const v = splitTop(d.value); if (!v.length || v.length > 4) return;
      const [t, r = t, b = t, l = r] = v;
      [['top', t], ['right', r], ['bottom', b], ['left', l]].forEach(([p, x]) => d.cloneBefore({ prop: p, value: x }));
      d.remove();
    } } },
    { postcssPlugin: 'k-logical', Declaration(d) {
      if (LOGICAL[d.prop]) {
        const v = splitTop(d.value); const [a, b = a] = v; const [pa, pb] = LOGICAL[d.prop];
        d.cloneBefore({ prop: pa, value: a }); d.cloneBefore({ prop: pb, value: b }); d.remove();
      } else if (LOGICAL1[d.prop]) { d.cloneBefore({ prop: LOGICAL1[d.prop] }); d.remove(); }
    } },
    postcssClamp({ precalculate: false }),
    { postcssPlugin: 'k-grid-gap', Declaration(d) {
      if (!/^(gap|row-gap|column-gap)$/.test(d.prop) || d.__k) return;
      d.__k = true;
      const prev = d.prev();
      if (!(prev && prev.type === 'decl' && prev.prop === 'grid-' + d.prop)) d.cloneBefore({ prop: 'grid-' + d.prop });
    } },
    { postcssPlugin: 'k-overflow-touch', Rule(rule) {
      let scroll = false, has = false;
      rule.each(d => { if (d.type !== 'decl') return; if (/^overflow(-x|-y)?$/.test(d.prop) && /\b(auto|scroll)\b/.test(d.value)) scroll = true; if (d.prop === '-webkit-overflow-scrolling') has = true; });
      if (scroll && !has) rule.append({ prop: '-webkit-overflow-scrolling', value: 'touch' });
    } },
    autoprefixer({ overrideBrowserslist: ['ios_saf >= 12', 'safari >= 12'], flexbox: 'no-2009', grid: false, remove: false }),
    { postcssPlugin: 'k-tables', OnceExit(root) {
      root.walkDecls(d => {
        const rule = d.parent;
        if (!rule || rule.type !== 'rule' || inKeyframes(rule)) return;
        if (d.prop === 'touch-action') {
          const media = mediaOf(rule);
          rule.selectors.forEach(s => { s = s.trim(); if (!DYNAMIC.test(s)) ctx.ta.push([s, d.value.trim(), specificity(s), ctx.order++, media]); });
        } else if (/^(gap|row-gap|column-gap)$/.test(d.prop)) {
          rule.selectors.forEach(s => { s = s.trim(); if (!DYNAMIC.test(s)) ctx.gaps.add(s); });
        }
      });
    } },
  ];
}
function transformCSS(css, ctx) {
  return postcss(legacyPlugins(ctx)).process(css, { from: undefined }).css;
}
const CSS_BAD = [
  [/clamp\(/, 'clamp()'], [/(^|[;{\s])inset\s*:/, 'inset'], [/(padding|margin)-(block|inline)\s*:/, 'logical shorthand'],
  [/:focus-visible/, ':focus-visible'], [/(^|[;{\s])(scale|translate|rotate)\s*:/, 'individual transform'],
  [/\d(dvh|svh|lvh|cqw|cqh|lh)\b/, 'new units'], [/@layer|@container|:has\(|:is\(|:where\(/, 'new selector/at-rule'],
  [/(^|[^-])user-select\s*:\s*none/, null], // checked separately: must have -webkit- twin
];

/* ---------------- JS ---------------- */
function transformJS(code, label) {
  const saved = [];
  // keep the huge base64 sound/picture literals out of Babel's way
  code = code.split('\n').map(line => {
    if (line.length < 20000) return line;
    const m = line.match(/^(\s*(?:const|let|var)\s+[\w$]+\s*=\s*)([\s\S]*?)(;?\s*)$/);
    if (!m || /\?\.|\?\?/.test(m[2].replace(/"(?:[^"\\]|\\.)*"/g, '""'))) throw new Error(`${label}: unexpected long line`);
    saved.push(m[2]);
    return m[1] + `__KLEGACY_DATA_${saved.length - 1}__` + m[3];
  }).join('\n');
  let out = babel.transformSync(code, {
    babelrc: false, configFile: false, sourceType: 'script', compact: false, comments: true, retainLines: false,
    assumptions: { noDocumentAll: true },
    presets: [[require.resolve('@babel/preset-env'), { targets: { ios: '12', safari: '12' }, modules: false }]],
    generatorOpts: { jsescOption: { minimal: true, isScriptContext: true } },
  }).code;
  out = out.replace(/__KLEGACY_DATA_(\d+)__/g, (_, i) => saved[+i]);
  return out;
}
function checkJS(code, label) {
  const regexes = [];
  try { acorn.parse(code, { ecmaVersion: 2019, sourceType: 'script', onToken: t => { if (t.type.label === 'regexp') regexes.push(t.value.pattern); } }); }
  catch (e) {
    const at = e.pos || 0;
    throw new Error(`${label}: not valid ES2019 (Safari 12): ${e.message}\n  …${code.slice(Math.max(0, at - 80), at + 80)}…`);
  }
  regexes.forEach(p => { if (/\(\?<[=!]/.test(p)) throw new Error(`${label}: regex lookbehind is not supported in Safari 12: /${p}/`); });
  if (/<\/script/i.test(code)) throw new Error(`${label}: contains </script`);
  const apis = [[/\bstructuredClone\(/, 'structuredClone'], [/\.findLast(Index)?\(/, 'findLast'], [/\bResizeObserver\b/, 'ResizeObserver'],
    [/\.(toSorted|toReversed|toSpliced|with)\(/, 'change-array-by-copy'], [/\bObject\.groupBy\b/, 'groupBy'], [/\.matchAll\(/, 'matchAll'],
    [/\bnew (Gain|Oscillator|AudioBufferSource|BiquadFilter|StereoPanner)Node\(/, 'audio node constructors'], [/createStereoPanner|createConstantSource/, 'newer Web Audio nodes'],
    [/\.roundRect\(/, 'canvas roundRect'], [/createImageBitmap|OffscreenCanvas/, 'ImageBitmap/OffscreenCanvas'], [/\bcrypto\.randomUUID\b/, 'randomUUID'],
    [/\.arrayBuffer\(\)\s*\.then|await [\w.]+\.arrayBuffer\(\)/, 'Blob.arrayBuffer (check receiver)'], [/\bsignal\s*:/, 'AbortSignal listener option']];
  return apis.filter(([re]) => re.test(code)).map(([, n]) => n);
}

/* ---------------- HTML ---------------- */
function processPage(page) {
  let html = stripRedirect(fs.readFileSync(path.join(SITE, page.src), 'utf8'));
  // the modern hub's service-worker line is replaced below; remove any old legacy guard first
  html = html.replace(/!window\.__kassieLegacy&&/g, '');
  for (const [desc, find, rep, many] of PATCHES[page.id] || []) {
    if (find instanceof RegExp) {
      const n = (html.match(find) || []).length;
      if (!n || (!many && n !== 1)) throw new Error(`${page.id}: patch "${desc}" matched ${n} times`);
      html = html.replace(find, rep);
    } else {
      const n = html.split(find).length - 1;
      if (n !== 1) throw new Error(`${page.id}: patch "${desc}" matched ${n} times`);
      html = html.replace(find, rep);
    }
  }
  const ctx = { ta: [], gaps: new Set(), order: 0, warn: [] };
  const notes = [];
  // walk scripts and styles in document order
  const re = /<(script|style)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let outHtml = '', last = 0, m, nScripts = 0;
  while ((m = re.exec(html))) {
    outHtml += checkMarkup(html.slice(last, m.index), page.id);
    const [whole, tag, attrs = '', body] = m;
    if (tag.toLowerCase() === 'style') {
      outHtml += `<style${attrs}>${transformCSS(body, ctx)}</style>`;
    } else if (/\bsrc=/.test(attrs) || (/\btype=/.test(attrs) && !/type=["']?(text\/javascript|module)/.test(attrs))) {
      outHtml += whole;
    } else {
      let js = body;
      if (page.id === 'hub' && /serviceWorker\.register\('\/sw\.js'\)/.test(js)) {
        js = "if('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost')){addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}";
      }
      const out = transformJS(js, `${page.id} script ${nScripts}`);
      const apis = checkJS(out, `${page.id} script ${nScripts}`);
      if (apis.length) notes.push(`script ${nScripts} mentions: ${apis.join(', ')}`);
      outHtml += `<script${attrs}>${out}</script>`;
      nScripts++;
    }
    last = m.index + whole.length;
  }
  outHtml += checkMarkup(html.slice(last), page.id);
  html = outHtml;

  // runtime first in <head>
  const up = '../'.repeat(page.depth);
  const cfg = { page: page.id, ta: ctx.ta, gaps: [...ctx.gaps] };
  if (page.unmute === false) cfg.unmute = false;
  const headAdd = '\n<meta name="format-detection" content="telephone=no">\n' +
    `<script>window.KLEGACY_CFG=${JSON.stringify(cfg).replace(/</g, '\\u003c')};</script>\n` +
    `<script src="${up}lib/legacy-runtime.js"></script>\n` +
    (page.anim ? `<script src="${up}lib/web-animations.min.js"></script>\n` : '') +
    '<script>window.KLegacy&&KLegacy.afterPolyfills&&KLegacy.afterPolyfills();</script>\n';
  const vp = html.match(/<meta name=["']?viewport["']?[^>]*>/i);
  if (!vp) throw new Error(`${page.id}: no viewport meta`);
  html = html.slice(0, vp.index + vp[0].length) + headAdd + html.slice(vp.index + vp[0].length);

  // legacy-only CSS after the page's last stylesheet
  const extra = LEGACY_CSS.all + (LEGACY_CSS[page.id] || '');
  const lastStyle = html.lastIndexOf('</style>');
  html = html.slice(0, lastStyle + 8) + `\n<style id="klegacy-css">@supports not (aspect-ratio:1/1){${extra}}</style>` + html.slice(lastStyle + 8);
  // run the layout helpers once the markup exists, just before the game's own code
  const bodyAt = html.search(/<body[\s>]/i);
  const firstScript = html.indexOf('<script', Math.max(html.lastIndexOf('</style>'), bodyAt));
  if (firstScript < 0) throw new Error(`${page.id}: no body script`);
  html = html.slice(0, firstScript) + '<script>window.KLegacy&&KLegacy.early&&KLegacy.early();</script>\n' + html.slice(firstScript);

  const outFile = path.join(OUT, page.src);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html);
  return { id: page.id, bytes: html.length, ta: ctx.ta.length, gaps: ctx.gaps.size, scripts: nScripts, notes, warn: ctx.warn };
}
function checkMarkup(chunk, id) {
  // inline style attributes: these games only use simple ones; make sure nothing new slipped in
  const bad = [];
  chunk.replace(/\sstyle="([^"]*)"/g, (_, v) => { if (/clamp\(|(^|;)\s*inset\s*:|-(block|inline)\s*:|aspect-ratio|(^|;)\s*gap\s*:/.test(v)) bad.push(v); return _; });
  if (bad.length) throw new Error(`${id}: style attribute needs converting: ${bad[0]}`);
  return chunk;
}
function checkCSS(html, id) {
  const problems = [];
  const styles = (html.match(/<style[^>]*>[\s\S]*?<\/style>/gi) || []).join('\n');
  for (const [re, name] of CSS_BAD) if (name && re.test(styles)) problems.push(name);
  const us = styles.match(/[^;{]*user-select\s*:\s*none/g) || [];
  if (us.some(d => !/-webkit-/.test(d)) && !/-webkit-user-select\s*:\s*none/.test(styles)) problems.push('user-select without -webkit-');
  return problems;
}

/* ---------------- go ---------------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'lib'), { recursive: true });
const report = [];
for (const p of PAGES) {
  const r = processPage(p);
  r.css = checkCSS(fs.readFileSync(path.join(OUT, p.src), 'utf8'), p.id);
  if (r.css.length) throw new Error(`${p.id}: CSS still has ${r.css.join(', ')}`);
  report.push(r);
}

// shared files
const rt = fs.readFileSync(path.join(HERE, 'src/legacy-runtime.js'), 'utf8');
checkJS(rt, 'legacy-runtime.js');
acorn.parse(rt, { ecmaVersion: 5, sourceType: 'script' }); // the runtime itself stays ES5
fs.writeFileSync(path.join(OUT, 'lib/legacy-runtime.js'), rt);
const wa = fs.readFileSync(require.resolve('web-animations-js/web-animations.min.js'), 'utf8').replace(/\n\/\/# sourceMappingURL=.*$/m, '\n');
fs.writeFileSync(path.join(OUT, 'lib/web-animations.min.js'), wa);
let check = fs.readFileSync(path.join(HERE, 'src/check.html'), 'utf8');
fs.writeFileSync(path.join(OUT, 'check.html'), check);

const CORE = ['./', 'index.html', 'collect/', 'collect/index.html', 'market/', 'market/index.html', 'colors/', 'colors/index.html', 'garden/', 'garden/index.html',
  'check.html', 'manifest.webmanifest', 'lib/legacy-runtime.js', 'lib/web-animations.min.js',
  '../icons/icon-192.png', '../icons/icon-512.png', '../icons/apple-touch-icon.png', '../icons/favicon-32.png'];
fs.writeFileSync(path.join(OUT, 'sw.js'), `// Offline cache for the older-iPad copy of The Kassie Kangaroo Hoppin' Party (served from /legacy/).
var CACHE = 'kassie-party-${VERSION}';
var CORE = ${JSON.stringify(CORE)};
var BASE = self.registration.scope;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE.map(function (p) { return new URL(p, BASE).href; })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('kassie-party-legacy') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(function (res) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(u.href.split('#')[0], cp); }); return res; })
      .catch(function () {
        return caches.match(r, { ignoreSearch: true }).then(function (hit) { return hit || caches.match(u.href.split('#')[0].replace(/\\/?$/, '/index.html')); })
          .then(function (hit) { return hit || caches.match(BASE); });
      }));
    return;
  }
  if (u.origin === location.origin || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(r).then(function (hit) {
      var net = fetch(r).then(function (res) { if (res && (res.ok || res.type === 'opaque')) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); }); } return res; }).catch(function () { return hit; });
      return hit || net;
    }));
  }
});
`);
acorn.parse(fs.readFileSync(path.join(OUT, 'sw.js'), 'utf8'), { ecmaVersion: 2019 });
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: "The Kassie Kangaroo Hoppin' Party", short_name: "Hoppin' Party", description: 'Every Kassie Kangaroo game for toddlers in one place.',
  start_url: './', scope: './', display: 'standalone', orientation: 'any', background_color: '#E84A86', theme_color: '#E84A86',
  icons: [{ src: '../icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' }, { src: '../icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }],
}, null, 2));

// modern pages: send older browsers to the legacy copy
for (const p of PAGES) {
  const file = path.join(SITE, p.src);
  let html = stripRedirect(fs.readFileSync(file, 'utf8'));
  const target = p.depth ? `../legacy/${p.src.replace(/index\.html$/, '')}` : 'legacy/';
  const cs = html.match(/<meta charset=[^>]*>/i);
  if (!cs) throw new Error(`${p.id}: no charset meta`);
  html = html.slice(0, cs.index + cs[0].length) + redirectSnippet(target) + html.slice(cs.index + cs[0].length);
  if (p.id === 'hub') {
    html = html.replace(/!window\.__kassieLegacy&&/g, '');
    const n = html.split("if('serviceWorker' in navigator &&").length - 1;
    if (n !== 1) throw new Error('hub: service worker line not found');
    html = html.replace("if('serviceWorker' in navigator &&", "if(!window.__kassieLegacy&&'serviceWorker' in navigator &&");
  }
  fs.writeFileSync(file, html);
}

for (const r of report) {
  console.log(`legacy/${r.id.padEnd(8)} ${(r.bytes / 1024).toFixed(0).padStart(5)} KB  scripts ${r.scripts}  touch-action rules ${r.ta}  gap selectors ${r.gaps}` +
    (r.notes.length ? `\n    note: ${r.notes.join('; ')}` : '') + (r.warn.length ? `\n    warn: ${r.warn.join('; ')}` : ''));
}
console.log('legacy build ok');
