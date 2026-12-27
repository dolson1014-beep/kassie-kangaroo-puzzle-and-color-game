const { chromium } = require('playwright');
const K = require('./kassie.js');
const fs = require('fs');
// app icon: Kassie's head and shoulders on the game's grape background, kept inside the maskable safe zone
function iconSVG() {
  const b = K.mk(null), s = 400, cx = 252, cy = 262;
  const kx = cx - .06 * s, ky = cy + 1.08 * s;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs><radialGradient id="g" cx="50%" cy="0%" r="120%"><stop offset="0" stop-color="#FF8DB5"/><stop offset=".45" stop-color="#E84A86"/><stop offset="1" stop-color="#A72A63"/></radialGradient></defs>
<rect width="512" height="512" fill="url(#g)"/>
<g stroke-linejoin="round" stroke-linecap="round">${K.kassie(b, { x: kx, y: ky, s, arm: -1.4, mouth: 'open', hat: 'party', shadow: false })}</g></svg>`;
}
(async () => {
  const svg = iconSVG();
  fs.writeFileSync(process.argv[2] + '/icons/icon.svg', svg);
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [name, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180], ['favicon-32.png', 32]]) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<body style="margin:0"><img style="display:block;width:${size}px;height:${size}px" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}"></body>`);
    await p.waitForTimeout(150);
    await p.screenshot({ path: process.argv[2] + '/icons/' + name, omitBackground: false });
  }
  await b.close();
})();
