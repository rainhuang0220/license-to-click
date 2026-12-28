const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { paper } = require('../docs/sheet.js');
const root = path.join(__dirname, '..');
const line = 'LTC1.2048.AAA.BAAA.CAA.CA.BBAA.BABAA.AAAB.AB';
const invoke = (args, input = '', env = {}) => {
  const entry = require('../package.json').bin?.['license-to-click'];
  assert.ok(entry, 'No executable registered for npx');
  return spawnSync(process.execPath, [path.resolve(root, entry), ...args], {
    env: { ...process.env, PATH: '', ...env },
    input,
    encoding: 'utf8',
    timeout: 15000,
  });
};

test('running without a provider replays a bundled example and works without a model CLI', () => {
  const { status, stdout, stderr } = invoke([]);
  assert.equal(status, 0);
  assert.equal(stderr, '');
  assert.match(stdout, /scripted/i);
  assert.match(stdout, /seven other people/i);
  assert.match(stdout, /prompt/i);
  assert.match(stdout, /grade/i);
  assert.match(stdout, /charges|billing|costs/i);
});

test('prompt and grade work with another client using stdin and stdout', () => {
  const plain = invoke(['prompt', '2048', 'zh']);
  assert.equal(plain.status, 0);
  assert.equal(plain.stdout.trim(), paper(2048, 'zh'));
  const score = invoke(['grade'], line);
  assert.equal(score.status, 0);
  assert.match(score.stdout, /7\/8 clean/);
  assert.match(score.stdout, /under review/);
  assert.match(
    score.stdout,
    /https:\/\/rainhuang0220\.github\.io\/license-to-click\/\?exam=2048&lang=en#r1\.t\.0\.i\.8\.2\.g\.a\.c\.3/,
  );
  const json = invoke(['grade', '2048', 'zh', '--json'], line);
  assert.equal(json.status, 0);
  const r = JSON.parse(json.stdout);
  assert.deepEqual(
    [r.lang, r.seed, r.mode, r.clean, r.done, r.extra],
    ['zh', 2048, 'chat', 7, 7, 0],
  );
  assert.equal(r.rows[5].state.b, 'on');
});

test('wrong exam, invalid arguments and noisy replies never produce a score', () => {
  for (const [args, input] of [
    [['grade', '99999'], line],
    [['grade'], 'junk ' + line],
    [['grade'], line + ' '.repeat(600)],
    [['grade'], 'https://rainhuang0220.github.io/license-to-click/?lang=zh#' + line],
    [['grade'], line + '\n' + line],
    [['prompt', '0']],
    [['unknown']],
    [['grok', '--help']],
    [['grade', '2048', 'xx']],
  ]) {
    const result = invoke(args, input);
    assert.equal(result.status, 2, args.join(' '));
    assert.equal(result.stdout, '');
    assert.ok(result.stderr);
    assert.doesNotMatch(result.stderr, /junk|LTC1\./);
  }
});

const fs = require('node:fs');
const os = require('node:os');
const posix = { skip: process.platform === 'win32' };

function withClient(t, name, program) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ltc-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.symlinkSync(process.execPath, path.join(dir, 'node'));
  fs.writeFileSync(path.join(dir, name), '#!/usr/bin/env node\n' + program, { mode: 0o700 });
  return dir;
}

test(
  'explicit client commands use an empty working directory, fixed flags and one public prompt',
  posix,
  (t) => {
    for (const client of ['grok', 'claude']) {
      const flags =
        client === 'grok'
          ? [
              '--verbatim',
              '--tools',
              '',
              '--no-subagents',
              '--disable-web-search',
              '--max-turns',
              '1',
              '--output-format',
              'plain',
              '-p',
            ]
          : [
              '--tools',
              '',
              '--strict-mcp-config',
              '--no-session-persistence',
              '--max-turns',
              '1',
              '--output-format',
              'text',
              '-p',
            ];
      const dir = withClient(
        t,
        client,
        [
          'const assert = require("node:assert/strict");',
          'assert.deepEqual(require("node:fs").readdirSync("."), []);',
          'assert.deepEqual(process.argv.slice(2,-1), ' + JSON.stringify(flags) + ');',
          'assert.equal(process.argv.at(-1), ' + JSON.stringify(paper(2048, 'en')) + ');',
          'console.error("private client diagnostic");',
          'console.log(' + JSON.stringify(line) + ');',
        ].join('\n'),
      );
      const result = invoke([client, '2048', 'en', '--json'], '', { PATH: dir });
      assert.equal(result.status, 0, result.stderr);
      assert.equal(JSON.parse(result.stdout).clean, 7);
      assert.doesNotMatch(result.stderr + result.stdout, /private client diagnostic/);
    }
  },
);

test('client failures and invalid replies do not leak output or fabricate a score', posix, (t) => {
  for (const body of [
    'console.error("secret-token");process.exit(1)',
    'console.log("secret-token");',
    'console.log("secret-token" + "x".repeat(600));',
  ]) {
    const dir = withClient(t, 'grok', body);
    const r = invoke(['grok'], '', { PATH: dir });
    assert.equal(r.status, 2);
    assert.equal(r.stdout, '');
    assert.doesNotMatch(r.stderr, /secret-token/);
  }
  const missing = invoke(['claude']);
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /not found/i);
});

test('npx diff returns the same success, regression and invalid-input statuses as the reviewer', () => {
  const old = path.join(root, 'examples/regression/before.json');
  const candidate = path.join(root, 'examples/regression/after.json');
  const diff = invoke(['diff', old, candidate]);
  assert.equal(diff.status, 1);
  assert.match(diff.stdout, /Seven other people/);
  assert.equal(invoke(['diff', old, old]).status, 0);
  assert.equal(invoke(['diff', old]).status, 2);
});

test('the runner cannot shadow a global client with an npx project binary', posix, (t) => {
  const local = withClient(t, 'grok', 'console.log(' + JSON.stringify(line) + ')');
  const projectBin = path.join(local, 'node_modules', '.bin');
  fs.mkdirSync(projectBin, { recursive: true });
  fs.copyFileSync(path.join(local, 'grok'), path.join(projectBin, 'grok'));
  fs.symlinkSync(process.execPath, path.join(projectBin, 'node'));
  const result = invoke(['grok'], '', { PATH: projectBin });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /not found/i);
});
