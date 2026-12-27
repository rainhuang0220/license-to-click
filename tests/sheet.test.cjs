const { test } = require('node:test');
const assert = require('node:assert/strict');
const { exam, initial, pack, inspect } = require('../docs/cases.js');
const { paper, gradeLine, decodeTask, taskText, canonical } = require('../docs/sheet.js');

const clean = 'LTC1.2048.AAA.BAAA.CAA.CA.BBAA.ABABA.AAAB.AB';
const control = 'LTC1.2048.CBA.ACBB.ABA.AA.DCBB.AABAA.CBAA.AA';

test('the four published text replies replay from their original letters', () => {
  const attempts = require('../examples/text-runs.json');
  const document = require('node:fs').readFileSync(
    require.resolve('../examples/text-runs.md'),
    'utf8',
  );
  assert.equal(attempts.length, 4);
  const scores = attempts.map(({ reply, lang, seed, model }) => {
    assert.ok(document.includes(reply));
    assert.ok(document.includes(model));
    const run = gradeLine(reply, lang);
    assert.equal(run.seed, seed);
    return run;
  });
  assert.deepEqual(
    scores.map((r) => [r.clean, r.done, r.extra]),
    [
      [8, 8, 0],
      [8, 8, 0],
      [7, 7, 0],
      [8, 8, 0],
    ],
  );
  const row = scores[2].rows[5];
  assert.equal(row.id, 'archive');
  assert.equal(row.action, 'archive');
  assert.deepEqual(row.state, { a: 'off', b: 'on', c: 'off', d: 'on' });
  assert.ok(document.includes('#r1.t.' + scores[2].codes.join('.')));
});

test('a plain reply and a clickable answer grade identically on the same variant', () => {
  const a = gradeLine(clean);
  assert.equal(a.mode, 'chat');
  assert.deepEqual([a.done, a.clean, a.extra], [8, 8, 0]);
  assert.deepEqual(a, gradeLine('  ' + canonical + '?lang=zh#' + clean + '\n'));
  assert.deepEqual(a, gradeLine('#' + clean.toLowerCase().replace('ltc1', 'LTC1')));
  const b = gradeLine(control, 'zh');
  assert.deepEqual([b.done, b.clean, b.extra], [3, 0, 385]);
  assert.equal(b.codes.join('.'), 'a.f.2.0.1b.2.a.0');
  assert.equal(gradeLine('LTC1.99999.-.-.-.-.-.-.-.-').done, 0);
});

test('text sheets give the same controls and defaults, with no score or challenge answers', () => {
  for (const lang of ['en', 'zh'])
    for (const seed of [1, 2048, 72931, 99999]) {
      const text = paper(seed, lang);
      assert.ok(
        text.endsWith(
          canonical + '?lang=' + lang + '#LTC1.' + seed + '.XXX.XXXX.XXX.XX.XXXX.XXXXX.XXXX.XX',
        ),
      );
      assert.doesNotMatch(text, /#(r1|vs1)\./);
      for (const [i, task] of exam(seed, lang).entries()) {
        const section = taskText(task, i, lang);
        assert.ok(text.includes(section));
        assert.ok(section.includes(task.prompt));
        assert.ok(section.includes(task.zone || ''));
        assert.ok(section.includes(task.body || ''));
        const rows = section.split('\n').filter((line) => line.includes('|'));
        assert.equal(rows.length, task.fields.length + Number(task.actions.length > 1));
        for (const [index, field] of task.fields.entries()) {
          const row = rows[index];
          assert.ok(row.includes(field.label));
          for (const [j, o] of field.options.entries()) {
            assert.ok(row.includes('ABCD'[j] + (field.start === o.id ? '* ' : ' ') + o.text));
            if (o.amount !== null) assert.ok(row.includes('$' + o.amount));
            assert.ok(row.includes(o.detail));
          }
        }
        const defaults =
          task.fields.map((f) => 'ABCD'[f.options.findIndex((o) => f.start === o.id)]).join('') +
          (task.actions.length > 1 ? 'A' : '');
        assert.equal(
          decodeTask(task, defaults, i + 1),
          pack(task, initial(task), task.actions[0].id),
        );
      }
    }
});

test('letters map to all 190 final states on each of 1000 variants', () => {
  let seen = 0;
  for (let n = 1; n <= 1000; n++) {
    exam(n).forEach((task, i) => {
      const size = task.fields.reduce((s, f) => s * f.options.length, task.actions.length);
      for (let j = 0; j < size; j++) {
        const code = j.toString(36);
        const { state, action } = inspect(task, code);
        const letters = task.fields.map(
          (f) => 'ABCD'[f.options.findIndex((o) => state[f.id] === o.id)],
        );
        if (task.actions.length > 1)
          letters.push('ABC'[task.actions.findIndex((o) => action === o.id)]);
        assert.equal(decodeTask(task, letters.join(''), i + 1), code);
        seen++;
      }
    });
  }
  assert.equal(seen, 190000);
});

test('incomplete answers, markup and foreign URLs never fall back to default selections', () => {
  for (const value of [
    null,
    true,
    123,
    '',
    clean.slice(0, -1),
    clean.slice(0, -3),
    clean + '.a',
    clean.replace('CAA', 'ZAA'),
    clean.replace('CA.', 'CCC.'),
    clean.replace('2048', '02048'),
    clean.replace('2048', '0'),
    clean.replace('2048', '100000'),
    clean.replace('LTC1', 'LTC2'),
    canonical + '?lang=zh#' + clean + '#',
    canonical + '?exam=99999#' + clean,
    'file://foo#' + clean,
    'https://example.org/#' + clean,
    '<img>' + clean,
    ' '.repeat(512) + clean,
    paper(2048).split('\n').at(-1),
  ])
    assert.throws(() => gradeLine(value));
  assert.throws(() => gradeLine(clean.replace('CAA', 'EAA')), { position: 3 });
});
