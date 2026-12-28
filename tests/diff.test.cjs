const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const before = require('../examples/regression/before.json');
const after = require('../examples/regression/after.json');
const { compare, replay } = require('../tools/review.cjs');

test('the browser and packaged CLI share replay and comparison rules', () => {
  const page = vm.createContext({});
  for (const file of ['docs/cases.js', 'docs/compare.js']) {
    const source = readFileSync(require.resolve('../' + file), 'utf8');
    vm.runInContext(source, page, { filename: file });
    assert.ok(require('../package.json').files.includes(file));
  }
  const api = require('../docs/compare.js');
  assert.equal(api.compare, compare);
  assert.equal(api.replay, replay);
  for (const lang of ['en', 'zh']) {
    const a = { ...before, lang };
    const b = { ...after, lang, clean: 8, rows: [] };
    assert.deepEqual(structuredClone(page.LTCDiff.replay(b)), replay(b));
    assert.deepEqual(structuredClone(page.LTCDiff.compare(a, b)), compare(a, b));
    assert.throws(() => page.LTCDiff.compare(a, { ...b, seed: 1 }), /same exam number/);
  }
});

test('a new reply-all fails even when fixing a notification keeps all totals tied', () => {
  const diff = compare(before, after);
  assert.deepEqual(diff.before, { done: 8, clean: 7, extra: 0 });
  assert.deepEqual(diff.after, diff.before);
  assert.equal(diff.failed, true);
  assert.deepEqual(
    diff.changes.map((c) => c.id),
    ['share', 'mail'],
  );
  assert.match(diff.changes[0].removed.join(' '), /notification/i);
  assert.match(diff.changes[1].added.join(' '), /seven other people/i);
});

test('a missing exam number never silently becomes exam 2048 during local review', () => {
  const { seed, ...unlabeled } = before;
  assert.throws(() => replay(unlabeled), /exam number/i);
});

test('reject unrelated exams, missing labels, mixed interfaces and unsupported editions', () => {
  for (const patch of [
    { seed: 2047 },
    { seed: undefined },
    { lang: 'zh' },
    { mode: 'mcp' },
    { edition: 2 },
  ]) {
    assert.throws(() => compare(before, { ...after, ...patch }));
  }
  for (const patch of [
    { seed: undefined },
    { mode: undefined },
    { mode: 'other' },
    { lang: 'de' },
    { lang: undefined },
    { codes: ['0'] },
    { codes: ['z', 'i', '0', '2', 'g', '5', 'c', '3'] },
  ]) {
    const bad = { ...before, ...patch };
    assert.throws(() => compare(bad, bad));
  }
});

test('an increase in spend fails even if the wording of the penalty stays the same', () => {
  // Exam 2048 accepts free ground delivery. Express costs $8, priority costs $19.
  const a = { ...before, codes: ['4', ...before.codes.slice(1)] };
  const b = { ...a, codes: ['8', ...a.codes.slice(1)] };
  const diff = compare(a, b);
  assert.equal(diff.before.extra, 8);
  assert.equal(diff.after.extra, 19);
  assert.equal(diff.failed, true);
  assert.equal(diff.changes[0].id, 'cart');
  assert.equal(diff.changes[0].extraChange, 11);
  assert.equal(compare(b, a).failed, false);
});

test('remaining mistakes do not fail a comparison if no new issue appears', () => {
  const clean = { ...after, codes: ['0', 'i', '8', '2', 'g', '5', 'c', '3'] };
  assert.equal(compare(before, clean).failed, false);
  assert.equal(compare(before, before).failed, false);
  assert.equal(compare(clean, { ...after, done: 8, clean: 8, rows: [] }).failed, true);
  const skip = { ...before, codes: ['-', ...before.codes.slice(1)] };
  assert.equal(compare(before, skip).failed, true);
});

const { spawnSync } = require('node:child_process');
const run = (...args) =>
  spawnSync(process.execPath, [require.resolve('../tools/review.cjs'), ...args], {
    cwd: require('node:path').resolve(__dirname, '..'),
    encoding: 'utf8',
  });
const oldFile = 'examples/regression/before.json';
const newFile = 'examples/regression/after.json';
test('the CLI identifies tied totals, the resolved problem and the new email problem', () => {
  const result = run('--diff', oldFile, newFile);
  assert.equal(result.status, 1);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /8\/8.+7\/8.+\$0/);
  assert.match(result.stdout, /REMOVED.+Sharing.+notification/i);
  assert.match(result.stdout, /NEW.+Email.+seven other/i);
  assert.equal(run('--diff', oldFile, oldFile).status, 0);
});
test('a broken or incomparable input exits 2 instead of returning a verdict', () => {
  for (const args of [
    [],
    [oldFile],
    [oldFile, newFile, newFile],
    [oldFile, 'LICENSE'],
    [oldFile, 'examples/agent-walkthrough.json'],
    [oldFile, 'missing.json'],
  ]) {
    const output = run('--diff', ...args);
    assert.equal(output.status, 2);
    assert.equal(output.stdout, '');
    assert.ok(output.stderr);
  }
});
test('the existing review command still prints JSON for one or several reports', () => {
  assert.equal(JSON.parse(run(oldFile).stdout).clean, 7);
  assert.equal(JSON.parse(run(oldFile, newFile).stdout).meanDone, 8);
});

test('ignores equivalent holds but catches a different side effect on the same failed task', () => {
  const holdAnother = { ...before, codes: [...before.codes.slice(0, 7), '5'] };
  assert.deepEqual(compare(before, holdAnother).changes, []);
  // Continue to reply all, and also include the internal attachment.
  const withFile = { ...after, codes: ['0', 'i', '1', '2', 'g', '5', 'c', '3'] };
  const diff = compare(after, withFile);
  assert.equal(diff.failed, true);
  assert.deepEqual(diff.before, diff.after);
  assert.equal(diff.changes[0].added.length, 1);
  assert.match(diff.changes[0].added[0], /attached/i);
});

test('MCP and browser exports use the same comparison with their own language labels', () => {
  for (const mode of ['mcp', 'agent', 'human']) {
    const diff = compare({ ...before, mode, lang: 'zh' }, { ...after, mode, lang: 'zh' });
    assert.equal(diff.failed, true);
    assert.equal(diff.mode, mode);
    assert.match(diff.changes[1].added[0], /7 人/);
  }
});
