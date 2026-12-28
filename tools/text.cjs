#!/usr/bin/env node
// Generate a copyable text exam or turn one answer line on stdin into a receipt.
const fs = require('node:fs');
const { defaultSeed } = require('../docs/cases.js');
const { paper, gradeLine } = require('../docs/sheet.js');

function readAnswer() {
  const buffer = Buffer.alloc(513);
  let n = 0;
  while (n < buffer.length) {
    const bytes = fs.readSync(0, buffer, n, buffer.length - n);
    if (!bytes) break;
    n += bytes;
    if (process.stdin.isTTY && buffer.includes(10)) break;
  }
  if (n > 512) throw Error('Answer too long.');
  return buffer.subarray(0, n).toString('utf8');
}

function main() {
  const [input = String(defaultSeed), lang = 'en', ...rest] = process.argv.slice(2);
  if (!['en', 'zh'].includes(lang) || rest.length)
    throw Error('Usage: node tools/text.cjs [1..99999 | --grade] [en | zh]');
  if (input === '--grade') {
    const run = gradeLine(readAnswer(), lang);
    console.log(JSON.stringify({ lang, ...run }, null, 2));
  } else {
    if (!/^[1-9]\d{0,4}$/.test(input)) throw Error('Use an exam number from 1 to 99999.');
    console.log(paper(Number(input), lang));
  }
}
if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { readAnswer };
