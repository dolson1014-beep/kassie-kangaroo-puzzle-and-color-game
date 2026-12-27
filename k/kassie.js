// ---- port of the series Kassie (side profile, flat) to colorable SVG ----
const n = v => Math.round(v * 10) / 10;
const f3 = v => Math.round(v * 1000) / 1000;
const INK = '#0A3442', FUR = '#E8954A', FURL = '#F7D3A0', DARK = '#B8652B', EAR = '#F4A6A0';
const deg = r => f3(r * 180 / Math.PI);
function mk(colors) {
  const defs = {};
  const col = (k, d) => { defs[k] = d; return (colors && colors[k]) || d; };
  return { defs,
    p: (k, d, path, ex = '') => `<path data-c="${k}" fill="${col(k, d)}" d="${path}" ${ex}/>`,
    e: (k, d, cx, cy, rx, ry, ex = '') => `<ellipse data-c="${k}" fill="${col(k, d)}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${ex}/>`,
    c: (k, d, cx, cy, r, ex = '') => `<circle data-c="${k}" fill="${col(k, d)}" cx="${cx}" cy="${cy}" r="${r}" ${ex}/>`,
    r: (k, d, x, y, w, h, rx = 0, ex = '') => `<rect data-c="${k}" fill="${col(k, d)}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${ex}/>`,
  };
}
const line = (d, w = 5, color = INK, ex = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`;
function thickQuad(p0, c, p2, w, N = 14) {
  const P = [], Nn = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    P.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1]]);
    const dx = 2 * u * (c[0] - p0[0]) + 2 * t * (p2[0] - c[0]), dy = 2 * u * (c[1] - p0[1]) + 2 * t * (p2[1] - c[1]), L = Math.hypot(dx, dy) || 1;
    Nn.push([-dy / L, dx / L]);
  }
  const h = w / 2, pt = (i, sg) => `${f3(P[i][0] + sg * Nn[i][0] * h)} ${f3(P[i][1] + sg * Nn[i][1] * h)}`;
  let d = `M${pt(0, 1)}`;
  for (let i = 1; i <= N; i++) d += ` L${pt(i, 1)}`;
  d += ` A${h} ${h} 0 0 0 ${pt(N, -1)}`;
  for (let i = N - 1; i >= 0; i--) d += ` L${pt(i, -1)}`;
  return d + ` A${h} ${h} 0 0 0 ${pt(0, 1)} Z`;
}
const kPaw = a => [.26 - .15 * Math.sin(a), -.62 + .15 * Math.cos(a)];
function joeyHead(b) {
  const J = '#F2A865', jx = .1, jy = -.43, r = .088;
  const E = (k, d, cx, cy, rx, ry, rot) => b.e(k, d, f3(cx), f3(cy), rx, ry, `transform="rotate(${deg(rot)} ${f3(cx)} ${f3(cy)})"`);
  return E('j-fur', J, jx - .04, jy - .1, .028, .075, -.3) + E('j-fur', J, jx + .03, jy - .105, .028, .075, .15)
    + E('j-ear', EAR, jx - .04, jy - .095, .012, .05, -.3) + E('j-ear', EAR, jx + .03, jy - .1, .012, .05, .15)
    + b.c('j-fur', J, jx, jy, r) + E('j-cream', FURL, jx + .058, jy + .026, .052, .038, 0)
    + `<ellipse cx="${f3(jx + .106)}" cy="${f3(jy + .014)}" rx=".016" ry=".013" fill="${INK}"/>`
    + `<circle cx="${f3(jx + .024)}" cy="${f3(jy - .022)}" r=".02" fill="#fff"/><circle cx="${f3(jx + .031)}" cy="${f3(jy - .026)}" r=".012" fill="${INK}"/>`;
}
function kassie(b, o = {}) {
  const { x = 400, y = 570, s = 260, flip = false, arm = -.6, joey = false, eyes = 'open', mouth = 'smile', hat = null, scarf = false,
    helmet = false, tail = true, boots = null, mitts = null, shadow = true } = o;
  const E = (k, d, cx, cy, rx, ry, rot = 0) => b.e(k, d, cx, cy, rx, ry, rot ? `transform="rotate(${deg(rot)} ${cx} ${cy})"` : '');
  let g = '';
  if (shadow) g += `<ellipse cx=".05" cy=".005" rx=".45" ry=".07" fill="#28140A" fill-opacity=".2"/>`;
  if (tail) g += b.p('k-fur', FUR, thickQuad([-.2, -.25], [-.58, -.12], [-.74, -.03], .16));
  if (boots) g += E(boots[0], boots[1], -.02, -.05, .3, .075) + `<ellipse cx="-.02" cy="-.05" rx=".3" ry=".075" fill="#000" fill-opacity=".16"/>`;
  else g += E('k-foot', DARK, -.02, -.05, .3, .075);
  g += E('k-fur', FUR, 0, -.46, .33, .46, -.12) + E('k-fur', FUR, -.06, -.2, .28, .21);
  g += boots ? E(boots[0], boots[1], .13, -.045, .3, .075) : E('k-fur', FUR, .13, -.045, .3, .075);
  g += E('k-cream', FURL, .06, -.3, .22, .2);
  if (joey) g += joeyHead(b);
  g += b.p('k-pouch', FURL, 'M-.124 -.41 Q.06 -.32 .244 -.41 A.22 .2 0 1 1 -.124 -.41 Z');
  g += line('M-.15 -.41 Q.06 -.33 .27 -.41', .025, DARK);
  g += E('k-fur', FUR, .26, -.62, .065, .15, arm);
  if (mitts) { const p = kPaw(arm); g += b.c(mitts[0], mitts[1], f3(p[0]), f3(p[1]), .062); }
  let h = '';
  const ears = E('k-fur', FUR, -.12, -.28, .075, .21, -.25) + E('k-fur', FUR, .09, -.3, .075, .21, .2)
    + E('k-ear', EAR, -.12, -.26, .035, .14, -.25) + E('k-ear', EAR, .09, -.28, .035, .14, .2);
  h += ears + b.c('k-fur', FUR, 0, 0, .24) + E('k-cream', FURL, .15, .07, .15, .11) + E('k-nose', INK, .28, .03, .045, .035);
  if (mouth === 'open') h += `<path d="M.23 .1 A.06 .06 0 0 1 .11 .1 Z" fill="#8C2F2F"/><ellipse cx=".17" cy=".135" rx=".03" ry=".015" fill="#FF8A8A"/>`;
  else h += line(`M${f3(.17 + .06 * Math.cos(.3))} ${f3(.08 + .06 * Math.sin(.3))} A.06 .06 0 0 1 ${f3(.17 + .06 * Math.cos(Math.PI - .3))} ${f3(.08 + .06 * Math.sin(Math.PI - .3))}`, .02);
  h += `<ellipse cx=".04" cy=".11" rx=".04" ry=".03" fill="#FF7878" fill-opacity=".35"/>`;
  for (const ex of [.02, .14]) {
    if (eyes === 'closed') h += line(`M${f3(ex + .03 * Math.cos(.2))} ${f3(-.06 + .03 * Math.sin(.2))} A.03 .03 0 0 1 ${f3(ex - .03 * Math.cos(.2))} ${f3(-.06 + .03 * Math.sin(.2))}`, .018);
    else h += `<circle cx="${ex}" cy="-.055" r=".045" fill="#fff"/><circle cx="${f3(ex + .012)}" cy="-.066" r=".024" fill="${INK}"/>`;
  }
  if (hat === 'party') h += b.p('hat', '#7B61FF', 'M-.085 -.222 L.075 -.236 L-.012 -.5 Z') + b.c('hat-dot', '#FFD23F', -.02, -.29, .02) + b.c('hat-dot', '#FFD23F', .005, -.37, .016) + b.c('hat-pom', '#FF5A5F', -.012, -.505, .04);
  if (hat === 'night') h += b.p('cap', '#7FD1FF', 'M-.17 -.15 Q-.02 -.27 .15 -.19 C.12 -.3 .04 -.4 -.08 -.42 C-.18 -.43 -.27 -.38 -.33 -.3 C-.3 -.26 -.26 -.24 -.22 -.25 C-.2 -.21 -.19 -.18 -.17 -.15 Z')
    + b.p('cap-band', '#FFFFFF', 'M-.19 -.12 Q-.02 -.25 .17 -.16 L.15 -.11 Q-.02 -.2 -.17 -.08 Z') + b.c('cap-pom', '#FFFFFF', -.34, -.3, .055);
  if (helmet) h += `<circle cx="0" cy="-.13" r=".48" fill="#FFFFFF" fill-opacity=".16" stroke="#FFFFFF" stroke-width=".022" stroke-opacity=".95"/>`
    + `<path d="M-.36 -.33 A.38 .38 0 0 1 -.16 -.5" fill="none" stroke="#fff" stroke-width=".04" stroke-linecap="round" opacity=".8"/>`
    + b.e('collar', '#C9D3E3', 0, .3, .36, .08);
  g += `<g transform="translate(.06 -.98)">${h}</g>`;
  if (scarf) g += b.p('k-scarf', '#FF5A5F', 'M-.08 -.77 L-.25 -.6 L-.16 -.55 L-.01 -.72 Z') + b.p('k-scarf', '#FF5A5F', 'M-.15 -.8 Q.06 -.71 .27 -.79 L.28 -.72 Q.06 -.63 -.15 -.72 Z');
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${g}</g>`;
}
function kassieSVG(o = {}) {
  const b = mk(null);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-88 -156 142 166" width="142" height="166"><g stroke-linejoin="round" stroke-linecap="round">${kassie(b, Object.assign({ x: 0, y: 0, s: 100 }, o))}</g></svg>`;
}
module.exports = { kassie, kassieSVG, mk, line, thickQuad, kPaw, n, f3, INK, FUR, FURL, DARK, EAR, joeyHead, deg };
