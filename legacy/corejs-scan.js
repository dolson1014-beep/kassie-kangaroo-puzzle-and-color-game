// Lists the core-js polyfills Babel thinks each legacy script needs for iOS 12 (report only; nothing is injected).
const fs = require('fs'), babel = require('@babel/core');
const files = process.argv.slice(2);
for (const f of files) {
  const html = fs.readFileSync(f, 'utf8');
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi; let m; const need = new Set();
  while ((m = re.exec(html))) {
    if (m[1] && /src=/.test(m[1])) continue;
    const code = m[2].split('\n').map(l => l.length > 20000 ? '' : l).join('\n');
    const out = babel.transformSync(code, { babelrc: false, configFile: false, sourceType: 'script',
      plugins: [[require.resolve('babel-plugin-polyfill-corejs3'), { method: 'usage-global', version: '3.38', targets: { ios: '12' } }]] }).code;
    (out.match(/require\("core-js\/modules\/([^"]+)"\)|import "core-js\/modules\/([^"]+)"/g) || []).forEach(x => need.add(x.replace(/.*modules\/|"\)?;?/g, '')));
  }
  console.log(f.split('/netlify/')[1], '\n   ', [...need].sort().join(' ') || '(none)');
}
