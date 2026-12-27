import json, os, re, shutil, sys
# Builds the hub and the four games. Usage: python3 party/build.py [repo root]
S = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = S + '/party/preview'  # plain copy of the hub and games, without the Netlify extras
A = S + '/assets/'
# ---- hub ----
k = open(S + '/k/kassie.js').read()
k = k[:k.index('module.exports')]
hub = open(S + '/party/hub.template.html').read()
hub = hub.replace('/*__KASSIE__*/', k).replace('__SPLASH__', open(A + 'splash.txt').read().strip())
hub = hub.replace('/*__HI__*/""', json.dumps(json.load(open(A + 'vo.json'))['hi']))
# ---- bridge injected into every game ----
BALLOON = ('<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 30 Q20 38 25 46" fill="none" stroke="#0A3442" stroke-width="2.5" stroke-linecap="round"/>'
  '<path d="M15 22 Q12 34 22 40 M33 22 Q36 34 26 40" fill="none" stroke="#0A3442" stroke-width="2" stroke-linecap="round" opacity=".5"/>'
  '<ellipse cx="14" cy="16" rx="9" ry="11" fill="#1A8FA6"/><ellipse cx="34" cy="16" rx="9" ry="11" fill="#2DA862"/><ellipse cx="24" cy="20" rx="10" ry="12" fill="#E84A86"/>'
  '<ellipse cx="20" cy="15" rx="2.5" ry="4" fill="#fff" opacity=".6"/></svg>')
BRIDGE = '''<script>/* The Kassie Kangaroo Hoppin' Party: back-to-the-party balloon */
(function(){
  var framed = false; try { framed = window.parent !== window; } catch (e) { framed = true; }
  if (framed || location.hash === '#party') { var sp = document.getElementById('splash'); if (sp) { sp.hidden = true; sp.style.display = 'none'; } }
  var st = document.createElement('style');
  st.textContent = '#kparty{position:fixed;z-index:25;top:calc(env(safe-area-inset-top,0px) + 12px);left:calc(env(safe-area-inset-left,0px) + 12px);width:60px;height:60px;border-radius:50%;border:0;padding:0;background:#FFFDF6;box-shadow:0 5px 0 rgba(0,0,0,.28),0 10px 16px rgba(0,0,0,.2);display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}#kparty:active{transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.28)}#kparty svg{width:42px;height:42px}#kparty:focus-visible{outline:4px solid #FFC93C;outline-offset:4px}#kparty[hidden]{display:none!important}';
  document.head.appendChild(st);
  var b = document.createElement('button'); b.id = 'kparty'; b.type = 'button'; b.hidden = true;
  b.setAttribute('aria-label', "Back to the Hoppin' Party"); b.innerHTML = BALLOON;
  document.body.appendChild(b);
  b.addEventListener('click', function () { if (framed) { try { parent.postMessage({ kassie: 'home' }, '*'); return; } catch (e) {} } location.href = '../'; });
  function vis(id) { var e = document.getElementById(id); return !!(e && !e.hidden && getComputedStyle(e).display !== 'none' && !e.classList.contains('out')); }
  function tick() { var onMenu = vis('start') || vis('menu'); var busy = vis('splash') || vis('pcard') || vis('pgate') || vis('panel') || vis('bookL'); b.hidden = !onMenu || busy; }
  setInterval(tick, 400); tick();
})();
</script>'''.replace('BALLOON', json.dumps(BALLOON))
def inject(html):
    i = html.rindex('</body>')
    return html[:i] + BRIDGE + '\n' + html[i:]
games = {g: open(S + '/src/' + g + '.html').read() for g in ['collect', 'market', 'colors', 'garden']}
# Kassie Colors: when it runs inside the party hub's frame, hand the saved picture to the hub (which can save files)
a = "    if (DL) { await DL.save({ filename: name, data: blob }); cheer(); return; }"
assert games['colors'].count(a) == 1
games['colors'] = games['colors'].replace(a, a + "\n    if (window.parent !== window) { parent.postMessage({ kassie: 'save', filename: name, blob: blob }, '*'); cheer(); return; }")
b0 = "  if (skip) { sp.hidden = true; gone = true; return; }"
assert games['colors'].count(b0) == 1
games['colors'] = games['colors'].replace(b0, "  if (!skip && (window.parent !== window || location.hash === '#party')) { hide(); return; }\n" + b0)
c0 = "const hot = window.claude?.hot;"
assert games['colors'].count(c0) == 1
games['colors'] = games['colors'].replace(c0, "const hot = window.parent === window ? window.claude?.hot : null; // inside the party hub's frame, start right away")
for g in games: assert games[g].rstrip().endswith('</html>'), g
# ---- artifact files ----
if os.path.exists(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
open(OUT + '/index.html', 'w').write(hub)
for g, h in games.items():
    os.makedirs(f'{OUT}/{g}'); open(f'{OUT}/{g}/index.html', 'w').write(inject(h))
# ---- Netlify site ----
N = S + '/party/netlify'
if os.path.exists(N): shutil.rmtree(N)
os.makedirs(N + '/icons')
head = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="The Kassie Kangaroo Hoppin' Party: every Kassie Kangaroo game for toddlers in one place.">
<meta name="theme-color" content="#E84A86">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Hoppin' Party">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<style>[hidden]{display:none!important}</style>
</head>
<body>
'''
tail = '''
<script>if('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost')){addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{})})}</script>
</body>
</html>
'''
open(N + '/index.html', 'w').write(head + hub.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '', 1) + tail)
for g, h in games.items():
    os.makedirs(f'{N}/{g}'); open(f'{N}/{g}/index.html', 'w').write(inject(h))
open(N + '/manifest.webmanifest', 'w').write(json.dumps({
  "name": "The Kassie Kangaroo Hoppin' Party", "short_name": "Hoppin' Party", "description": "Every Kassie Kangaroo game for toddlers in one place.",
  "start_url": "/", "scope": "/", "display": "standalone", "orientation": "any", "background_color": "#E84A86", "theme_color": "#E84A86",
  "icons": [{"src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable"}, {"src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}]}, indent=2))
open(N + '/sw.js', 'w').write('''// Offline cache for The Kassie Kangaroo Hoppin' Party. Pages load fresh when online and fall back to the cached copy offline.
const CACHE = 'kassie-party-v4';
const CORE = ['/', '/index.html', '/collect/', '/collect/index.html', '/market/', '/market/index.html', '/colors/', '/colors/index.html', '/garden/', '/garden/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/icons/favicon-32.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.indexOf('kassie-party-legacy') !== 0).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && u.pathname.indexOf('/legacy/') === 0) return; // the older-iPad copy has its own worker
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(u.pathname, cp)); return res; })
      .catch(() => caches.match(u.pathname, { ignoreSearch: true }).then(hit => hit || caches.match(u.pathname.replace(/\\/?$/, '/index.html'))).then(hit => hit || caches.match('/'))));
    return;
  }
  if (u.origin === location.origin || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(r).then(hit => {
      const net = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
''')
open(N + '/_headers', 'w').write('''/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/*.html
  Cache-Control: no-cache

/
  Cache-Control: no-cache

/sw.js
  Cache-Control: no-cache

/manifest.webmanifest
  Content-Type: application/manifest+json

/legacy/
  Cache-Control: no-cache

/legacy/sw.js
  Cache-Control: no-cache

/legacy/manifest.webmanifest
  Content-Type: application/manifest+json
''')
print('built', {g: len(h) for g, h in games.items()}, 'hub', len(hub))
# ---- older iPads (iOS 12): build /legacy/ and point old browsers at it ----
import subprocess
subprocess.run(['node', S + '/legacy/build-legacy.js', N], check=True)
