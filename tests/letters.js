/* The page fetches only the Japanese letters it paints. This checks that none is
   missing. After changing any Japanese words, run: node tests/letters.js --write */
'use strict';
const fs = require('fs'), path = require('path'), { open } = require('./stand-in'), dir = path.join(__dirname, '../web'), page = path.join(dir, 'index.html');
let html = fs.readFileSync(page, 'utf8'), bad = 0; const { LETTERS } = open(dir).FM, written = [...html.matchAll(/lang="ja"[^>]*>(.*?)<\/p>/g)].map(m => m[1].replace(/<[^>]*>/g, '')).join('');
for (const [name, family] of [['poster', 'Dela+Gothic+One'], ['film', 'Noto+Serif+JP:wght@900'], ['brush', 'Yuji+Boku']]) {
  const want = [...new Set(LETTERS[name] + (name === 'poster' ? written : ''))].sort().join(''), all = new RegExp(`(family=${family.replace(/[+]/g, '\\+')}&display=swap&text=)([^']*)`), [, , now] = all.exec(html), missing = [...want].filter(c => !decodeURIComponent(now).includes(c));
  if (process.argv[2] === '--write') html = html.replace(all, (_, a) => a + encodeURIComponent(want).replace(/'/g, '%27')); else if (missing.length) { bad++; console.log(`${name} is missing ${missing.join('')}`); }
  console.log(`${name}: ${want.length} letters`);
}
if (process.argv[2] === '--write') fs.writeFileSync(page, html); console.log(bad ? 'FAILED' : 'All there'); process.exitCode = bad ? 1 : 0;
