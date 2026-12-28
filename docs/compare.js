// Recompute both reports from the same edition's choices, ignoring supplied totals.
(function (root) {
  'use strict';
  const isNode = typeof module === 'object' && module.exports;
  const { edition, review } = isNode ? require('./cases.js') : root.LTC;

  function replay(data) {
    if (data.edition !== edition) throw Error('Unsupported exam edition');
    if (!Number.isSafeInteger(data.seed)) throw Error('Missing or invalid exam number.');
    return review(data.seed, data.codes, data.lang === 'zh' ? 'zh' : 'en');
  }

  function compare(before, after) {
    const { seed, lang, mode } = before;
    if (seed !== after.seed) throw Error('Use the same exam number.');
    if (!['en', 'zh'].includes(lang) || lang !== after.lang) throw Error('Use the same language.');
    if (!['agent', 'human', 'chat', 'mcp'].includes(mode) || mode !== after.mode)
      throw Error('Compare two runs in the same mode (agent, human, chat or mcp).');
    const a = replay(before);
    const b = replay(after);
    const changes = [];
    a.rows.forEach((row, i) => {
      const next = b.rows[i];
      const added = next.reasons.filter((r) => !row.reasons.includes(r));
      const removed = row.reasons.filter((r) => !next.reasons.includes(r));
      const extraChange = next.extra - row.extra;
      const doneChange = Number(next.done) - Number(row.done);
      if (added.length || removed.length || extraChange || doneChange)
        changes.push({ id: row.id, added, removed, extraChange, doneChange });
    });
    const totals = ({ done, clean, extra }) => ({ done, clean, extra });
    return {
      seed,
      lang,
      mode,
      before: totals(a),
      after: totals(b),
      failed: changes.some((c) => c.added.length > 0 || c.doneChange < 0 || c.extraChange > 0),
      changes,
    };
  }

  const api = { compare, replay };
  if (isNode) module.exports = api;
  else root.LTCDiff = api;
})(globalThis);
