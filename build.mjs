// Folds everything into one file, isogloss.html, that opens with a double-click.
// No bundler: the modules are joined in dependency order with their import and
// export words taken off. Names are therefore shared, and a clash is an error.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dir = import.meta.dirname, src = path.join(dir, 'src'), done = new Set(), parts = [], owners = new Map();
function add(file) {
  if (done.has(file)) return; done.add(file);
  let t = fs.readFileSync(file, 'utf8');
  t = t.replace(/^import\s+(?:[\s\S]*?\s+from\s+)?'(\.[^']+)';\s*$/gm, (_, p) => { add(path.resolve(path.dirname(file), p)); return ''; });
  const rel = path.relative(src, file).replace(/\\/g, '/');
  if (/^import\s/m.test(t)) throw new Error('unhandled import in ' + rel);
  t = t.replace(/^export\s+(?=(const|let|function|class|async))/gm, '');
  if (/^export\s/m.test(t)) throw new Error('unhandled export in ' + rel);
  for (const m of t.matchAll(/^(?:const|let|class|(?:async )?function\*?)\s+([A-Za-z_$][\w$]*)/gm)) { if (owners.has(m[1])) throw new Error(`${m[1]} is declared in both ${owners.get(m[1])} and ${rel}`); owners.set(m[1], rel); }
  parts.push(`// ======== ${rel} ========\n${t.trim()}\n`);
}
add(path.join(src, 'ui/main.js'));
const js = `{\n'use strict';\n${parts.join('\n')}}`;
new vm.Script(js); // a syntax error stops the build here
if (/<\/script/i.test(js)) throw new Error('script would close itself');

const face = (fam, file, weight, style) => `@font-face{font-family:'${fam}';font-weight:${weight};font-style:${style};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, 'assets', file)).toString('base64')}) format('woff2')}`;
const credit = ['Gentium', 'AlegreyaSans'].map((f) => fs.readFileSync(path.join(dir, `assets/OFL-${f}.txt`), 'utf8').split('\n')[0].trim());
const fonts = [`/* Two typefaces travel inside this page, cut down to the letters it uses, both under the\n   SIL Open Font License 1.1 (openfontlicense.org).\n   Isogloss Serif is a renamed subset of Gentium: ${credit[0]}\n   Isogloss Sans is a subset of Alegreya Sans: ${credit[1]} */`, face('Isogloss Serif', 'serif.woff2', 400, 'normal'), face('Isogloss Serif', 'serif-italic.woff2', 400, 'italic'), face('Isogloss Serif', 'serif-bold.woff2', 700, 'normal'), face('Isogloss Sans', 'sans.woff2', 400, 'normal'), face('Isogloss Sans', 'sans-bold.woff2', 700, 'normal')].join('\n');
const html = fs.readFileSync(path.join(src, 'ui/shell.html'), 'utf8').replace('/*FONTS*/', () => fonts).replace('/*STYLE*/', () => fs.readFileSync(path.join(src, 'ui/style.css'), 'utf8').trim()).replace('/*SCRIPT*/', () => js);
fs.writeFileSync(path.join(dir, 'isogloss.html'), html);
console.log(`isogloss.html  ${(html.length / 1024).toFixed(0)} KB from ${parts.length} modules`);
