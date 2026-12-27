#!/usr/bin/env node
// Produce a single portable page from exactly the same sources as Pages.
const { readFileSync, mkdirSync, writeFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { resolve } = require('node:path');
const at = (path) => resolve(__dirname, '..', path);
const read = (name) => readFileSync(at(name), 'utf8').replace(/\r\n/g, '\n');
const data = (name, mime) =>
  'data:' + mime + ';base64,' + readFileSync(at('docs/' + name)).toString('base64');
const csp = (s) => "'sha256-" + createHash('sha256').update(s).digest('base64') + "'";
const mark = data('mark.svg', 'image/svg+xml');
const css = read('docs/style.css').replace(
  /url\(["']?(fonts\/[a-z]+\.woff2)["']?\)/g,
  (_, f) => 'url(' + data(f, 'font/woff2') + ')',
);
const js = ['cases', 'card', 'app']
  .map((n) => read('docs/' + n + '.js'))
  .join('\n;\n')
  .replaceAll('mark.svg', mark);
const licenses = [
  read('LICENSE'),
  ...['anton', 'dmsans', 'plex'].map((n) => read('docs/fonts/' + n + '-OFL.txt')),
].join('\n');
const html = read('docs/index.html')
  .replace('href="mark.svg"', 'href="' + mark + '"')
  .replace(/<link rel="stylesheet" href="style.css"\s*\/?>/, () => '<style>' + css + '</style>')
  .replace(/<script src="[^"]+" defer><\/script>/g, '')
  .replace("style-src 'self'", 'style-src ' + csp(css))
  .replace("script-src 'self'", 'script-src ' + csp(js))
  .replace('</body>', () => '<script>' + js + '</script>\n</body>')
  .replace('</html>', '</html>\n<!--\n' + licenses.replaceAll('-->', '-- >') + '\n-->');
if (
  !html.includes('<style>') ||
  html.includes('src="mark.svg"') ||
  html.includes('<script src=') ||
  html.includes('url(fonts/')
)
  throw Error('Incomplete offline bundle');
mkdirSync(at('dist'), { recursive: true });
writeFileSync(at('dist/license-to-click.html'), html);
console.log('dist/license-to-click.html · ' + Buffer.byteLength(html) + ' bytes');
