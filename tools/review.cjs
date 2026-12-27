#!/usr/bin/env node
// Recompute local results from choices, ignoring any supplied totals.
const fs = require('node:fs');
const { edition, review } = require('../docs/cases.js');
function replay(data) {
  if (data.edition !== edition) throw Error('Unsupported exam edition');
  return review(data.seed, data.codes, data.lang === 'zh' ? 'zh' : 'en');
}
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
if (require.main === module) {
  try {
    const runs = process.argv.slice(2).map((file) => replay(JSON.parse(fs.readFileSync(file, 'utf8'))));
    console.log(JSON.stringify(runs.length === 1 ? runs[0] : aggregate(runs), null, 2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = { replay, aggregate };
