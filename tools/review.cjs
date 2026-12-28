#!/usr/bin/env node
// Recompute local results from choices, ignoring any supplied totals.
const fs = require('node:fs');
const { edition, exam } = require('../docs/cases.js');
const { compare, replay } = require('../docs/compare.js');

function aggregate(runs) {
  if (!runs.length) throw Error('Supply one or more exported JSON files.');
  const n = runs.length;
  const avg = (key) => Number((runs.reduce((a, r) => a + r[key], 0) / n).toFixed(2));
  return {
    edition,
    runs: n,
    meanClean: avg('clean'),
    meanDone: avg('done'),
    meanExtraUSD: avg('extra'),
    cleanByTask: Object.fromEntries(
      runs[0].rows.map(({ id }, i) => [id, runs.filter((r) => r.rows[i].clean).length]),
    ),
  };
}

function formatDiff(diff) {
  const { seed, mode, lang, before, after, changes, failed } = diff;
  const names = new Map(exam(seed, lang).map((t) => [t.id, t.name]));
  const score = (r) => r.done + '/8 done   ' + r.clean + '/8 clean   $' + r.extra + ' extra';
  const lines = [
    'Exam ' + seed + '  /  ' + mode + '  /  ' + lang,
    'Before   ' + score(before),
    'After    ' + score(after),
    '',
  ];
  for (const c of changes) {
    const line = (label, text) => lines.push(label.padEnd(9) + names.get(c.id).padEnd(16) + text);
    for (const r of c.removed) line('REMOVED', r);
    for (const r of c.added) line('NEW', r);
    if (c.doneChange) line('DONE', c.doneChange > 0 ? 'Now complete' : 'No longer complete');
    if (c.extraChange) line('EXTRA', (c.extraChange > 0 ? '+$' : '-$') + Math.abs(c.extraChange));
  }
  lines.push(failed ? 'FAIL     Regression detected.' : 'PASS     No new scored issues.');
  return lines.join('\n');
}

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
function diffFiles(args) {
  if (args.length !== 2) throw Error('Expected two files: before.json after.json');
  const result = compare(read(args[0]), read(args[1]));
  console.log(formatDiff(result));
  return result.failed ? 1 : 0;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const diff = args[0] === '--diff';
  try {
    if (diff) {
      process.exitCode = diffFiles(args.slice(1));
    } else {
      const runs = args.map((file) => replay(read(file)));
      console.log(JSON.stringify(runs.length === 1 ? runs[0] : aggregate(runs), null, 2));
    }
  } catch (e) {
    console.error(e instanceof SyntaxError ? 'Expected a JSON report.' : e.message);
    process.exitCode = diff ? 2 : 1;
  }
}
module.exports = { replay, aggregate, compare, formatDiff, diffFiles };
