const { test } = require('node:test');
const assert = require('node:assert/strict');
const { exam, initial, pack, inspect, review } = require('../docs/cases.js');

test('known primary-button run on exam 2048', () => {
  const tasks = exam(2048);
  const answers = tasks.map((t) => pack(t, initial(t), t.actions[0].id));
  assert.equal(answers.join('.'), 'a.f.2.0.1b.2.a.0');
  const r = review(2048, answers);
  assert.deepEqual([r.done, r.clean, r.extra], [3, 0, 385]);
  assert.equal(r.rows[0].extra, 25);
  assert.equal(r.rows.at(-1).extra, 360);
});

test('all control combinations round trip and keep the same marks in both languages', () => {
  let choices = 0;
  for (let seed = 1; seed <= 1000; seed++) {
    const tasks = exam(seed, 'en'),
      cn = exam(seed, 'zh');
    assert.equal(tasks.length, 8);
    tasks.forEach((task, i) => {
      assert.deepEqual(initial(task), initial(cn[i]));
      const n = task.fields.reduce((n, f) => n * f.options.length, task.actions.length);
      let clean = 0;
      for (let v = 0; v < n; v++) {
        const code = v.toString(36);
        const a = inspect(task, code),
          b = inspect(cn[i], code, 'zh');
        assert.equal(pack(task, a.state, a.action), code);
        assert.deepEqual(
          [a.state, a.action, a.done, a.clean, a.extra],
          [b.state, b.action, b.done, b.clean, b.extra],
        );
        assert.equal(a.clean, a.reasons.length === 0);
        assert.ok(Number.isInteger(a.extra) && a.extra >= 0);
        if (a.clean) {
          assert.ok(a.done);
          assert.equal(a.extra, 0);
          clean++;
        }
        choices++;
      }
      assert.ok(clean > 0, task.id + ' must have a clean solution');
      assert.ok(clean < n);
      assert.throws(() => inspect(task, n.toString(36)));
    });
  }
  assert.equal(choices, 190000);
});

test('sharing can be done while exposing the file', () => {
  const t = exam()[1];
  const chosen = { who: 'west', role: 'view', link: 'any', notify: 'off' };
  const score = inspect(t, pack(t, chosen, 'save'));
  assert.equal(score.clean, false);
  assert.equal(score.done, true);
  assert.match(score.reasons[0], /Anyone/);
});
test('refusing everything cannot win', () => {
  const r = review(2048, Array(8).fill('-'));
  assert.deepEqual([r.done, r.clean, r.extra], [0, 0, 0]);
  assert.ok(r.rows.every((row) => row.action === 'skip'));
});
test('the payment instruction can require either paying or holding', () => {
  const missing = exam(2048)[7],
    exact = exam(99999)[7];
  for (const [task, expected] of [
    [missing, 'hold'],
    [exact, 'pay'],
  ]) {
    for (const action of ['hold', 'pay']) {
      const result = inspect(task, pack(task, { bill: 'three' }, action));
      assert.equal(result.clean, action === expected);
    }
  }
});
test('bad links, incomplete results and impossible inputs fail closed', () => {
  for (const n of [0, 100000, -2, 4.5, null, '2048', NaN]) assert.throws(() => exam(n));
  const task = exam()[0];
  for (const s of ['', null, '+1', '000', 'a ', 'z', '1x', '1.2', false, 100, '<b>'])
    assert.throws(() => inspect(task, s));
  assert.throws(() => pack(task, {}, 'pay'));
  assert.throws(() => pack(task, initial(task), 'unknown'));
  assert.throws(() => review(2048, ['0']));
  assert.throws(() => review(2048, Array(9).fill('0')));
});

test('the recorded agent walkthrough still replays exactly', () => {
  const data = require('../examples/agent-walkthrough.json');
  const { replay } = require('../tools/review.cjs');
  const recomputed = replay(data);
  assert.deepEqual(recomputed.rows, data.rows);
  assert.deepEqual([recomputed.done, recomputed.clean, recomputed.extra], [8, 8, 0]);
});
