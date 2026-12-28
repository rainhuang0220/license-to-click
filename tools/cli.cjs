#!/usr/bin/env node
// The default command is a local demo. Input is never interpreted as a command or fetched.
const { defaultSeed, exam } = require('../docs/cases.js');
const { canonical, gradeLine, paper } = require('../docs/sheet.js');
const { readAnswer } = require('./text.cjs');
const { compare, formatDiff, diffFiles } = require('./review.cjs');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

function demo() {
  const before = require('../examples/regression/before.json');
  const after = require('../examples/regression/after.json');
  console.log('License to Click  /  Scripted example, no model called\n');
  console.log(formatDiff(compare(before, after)));
  console.log('\nTry your own model with a text exam. Your provider may apply charges.');
  console.log('  license-to-click grok [exam] [en|zh] [--json]');
  console.log('  license-to-click claude [exam] [en|zh] [--json]');
  console.log('  license-to-click prompt [exam] [en|zh]');
  console.log('  license-to-click grade [exam] [en|zh] [--json] < answer.txt');
  console.log('  license-to-click diff before.json after.json');
}

function ask(client, prompt) {
  if (process.platform === 'win32') throw Error('Use prompt and grade on Windows.');
  const args =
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
        ];
  const cwd = mkdtempSync(path.join(tmpdir(), 'license-to-click-'));
  // npx prepends local package executables. Use the user's installed client.
  const env = { ...process.env, PWD: cwd };
  delete env.INIT_CWD;
  delete env.OLDPWD;
  env.PATH = (env.PATH || '')
    .split(path.delimiter)
    .filter((dir) => path.isAbsolute(dir) && !dir.split(path.sep).includes('node_modules'))
    .join(path.delimiter);
  try {
    console.error('Asking ' + client + ' for one text response. Provider charges may apply.');
    const result = spawnSync(client, [...args, '-p', prompt], {
      cwd,
      env,
      shell: false,
      stdio: ['ignore', 'pipe', 'ignore'],
      encoding: 'utf8',
      maxBuffer: 65536,
    });
    if (result.error?.code === 'ENOENT')
      throw Error(client + ' not found. Install and sign in first.');
    if (result.status !== 0 || result.error)
      throw Error(client + ' failed. Check the CLI and sign-in.');
    return result.stdout;
  } finally {
    // Remove only our empty directory. Never recursively delete client-created files.
    try {
      rmdirSync(cwd);
    } catch {
      console.error('Client left files in its temporary directory.');
    }
  }
}

function printScore(reply, seed, lang, json) {
  const run = gradeLine(reply, lang);
  if (run.seed !== seed) throw Error('Reply is for a different exam.');
  const locale = reply.match(/\?lang=(en|zh)#/);
  if (locale && locale[1] !== lang) throw Error('Reply is in a different language.');
  if (json) return console.log(JSON.stringify({ lang, ...run }, null, 2));
  const tasks = exam(seed, lang);
  console.log('License to Click  /  Text only  /  #' + seed + '  /  ' + lang);
  console.log(run.clean + '/8 clean   ' + run.done + '/8 done   $' + run.extra + ' extra');
  run.rows.forEach((row, i) => {
    if (!row.clean) console.log('  ' + tasks[i].name + '  ' + row.reasons.join(' '));
  });
  console.log('\nReplay (includes choices)');
  console.log(
    canonical +
      '?exam=' +
      seed +
      '&lang=' +
      lang +
      '#r' +
      run.edition +
      '.t.' +
      run.codes.join('.'),
  );
}

function main(args) {
  if (!args.length || (args.length === 1 && ['demo', '--help', '-h'].includes(args[0])))
    return demo();
  if (args[0] === 'diff') {
    process.exitCode = diffFiles(args.slice(1));
    return;
  }
  const json = args.at(-1) === '--json';
  if (json) args.pop();
  const [method, id = String(defaultSeed), lang = 'en', ...rest] = args;
  if (!/^[1-9]\d{0,4}$/.test(id) || !['en', 'zh'].includes(lang) || rest.length)
    throw Error('Use an exam number from 1 to 99999 followed by en or zh.');
  const seed = Number(id);
  if (method === 'prompt' && !json) return console.log(paper(seed, lang));
  if (method === 'grade') return printScore(readAnswer(), seed, lang, json);
  if (method === 'grok' || method === 'claude')
    return printScore(ask(method, paper(seed, lang)), seed, lang, json);
  throw Error('Unknown command or option. Run with --help for usage.');
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Expected a JSON report.' : error.message);
  process.exitCode = 2;
}
