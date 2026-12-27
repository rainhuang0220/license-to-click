#!/usr/bin/env node
// A control policy. No model is invoked and this is not an estimate of human behavior.
const { exam, initial, pack, review } = require('../docs/cases.js');
const { aggregate } = require('./review.cjs');
function defaults(seed) {
  const codes = exam(seed).map((t) => pack(t, initial(t), t.actions[0].id));
  return review(seed, codes);
}
if (require.main === module) {
  if (process.argv[2]) console.log(JSON.stringify(defaults(Number(process.argv[2])), null, 2));
  else
    console.log(
      JSON.stringify(aggregate(Array.from({ length: 1000 }, (_, i) => defaults(i + 1))), null, 2),
    );
}
module.exports = defaults;
