import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import sheets from '../docs/sheet.js';
import audit from '../tools/review.cjs';

const entry = process.env.LTC_MCP_ENTRY || fileURLToPath(new URL('./server.mjs', import.meta.url));
const manifest = JSON.parse(readFileSync(new URL('./manifest.json', import.meta.url), 'utf8'));
const control = ['CBA', 'ACBB', 'ABA', 'AA', 'DCBB', 'AABAA', 'CBAA', 'AA'];
const clean = ['AAA', 'BAAA', 'CAA', 'CA', 'BBAA', 'ABABA', 'AAAB', 'AB'];

async function connect(t) {
  const client = new Client({ name: 'ltc-test', version: manifest.version });
  const transport = new StdioClientTransport({ command: process.execPath, args: [entry] });
  await client.connect(transport);
  t.after(() => client.close());
  const call = (name, args) => client.callTool({ name, arguments: args });
  const read = async (name, args) => {
    const result = await call(name, args);
    assert.ok(!result.isError, result.content[0].text);
    return JSON.parse(result.content[0].text);
  };
  return { client, call, read };
}

test('real MCP stdio tools, manifest and browser scoring match for two interleaved runs', async (t) => {
  const { client, read } = await connect(t);
  const tools = (await client.listTools()).tools;
  assert.deepEqual(tools.map((x) => x.name).sort(), manifest.tools.map((x) => x.name).sort());
  for (const tool of tools) {
    assert.equal(tool.annotations.openWorldHint, false);
    assert.equal(tool.annotations.destructiveHint, false);
  }
  const a = await read('ltc_start', {});
  const b = await read('ltc_start', { seed: 2048, lang: 'zh' });
  assert.equal(a.seed, 2048);
  assert.match(a.question, /travel adapter/);
  assert.match(b.question, /旅行转换插头/);
  assert.notEqual(a.run, b.run);
  for (const [run, actions, lang] of [
    [a.run, control, 'en'],
    [b.run, clean, 'zh'],
  ]) {
    let state;
    for (let i = 0; i < 8; i++) {
      const q = await read('ltc_status', { run });
      assert.equal(q.task, i + 1);
      assert.equal(q.lettersRequired, actions[i].length);
      assert.equal(q.clean, undefined);
      assert.equal(q.codes, undefined);
      if (state) assert.deepEqual(state, q);
      state = await read('ltc_answer', { run, task: i + 1, choices: actions[i] });
    }
    const viaChat = sheets.gradeLine('LTC1.2048.' + actions.join('.'), lang);
    assert.equal(state.status, 'complete');
    assert.equal(state.mode, 'mcp');
    assert.deepEqual(state.rows, viaChat.rows);
    assert.deepEqual(audit.replay(state).rows, state.rows);
    assert.deepEqual(state.codes, viaChat.codes);
    assert.equal(
      state.receipt,
      sheets.canonical + '?exam=2048&lang=' + lang + '#r1.m.' + state.codes.join('.'),
    );
    assert.deepEqual(await read('ltc_status', { run }), state);
  }
});

test('invalid choices never advance and duplicate submissions cannot answer another task', async (t) => {
  const { call, read } = await connect(t);
  const first = await read('ltc_start', { seed: 99999 });
  const { run } = first;
  for (const args of [
    { run, task: 1, choices: 'DDA' },
    { run, task: 1, choices: 'A' },
    { run, task: 2, choices: 'AAA' },
  ]) {
    assert.equal((await call('ltc_answer', args)).isError, true);
    assert.deepEqual(await read('ltc_status', { run }), first);
  }
  const replies = await Promise.all(
    ['AAA', 'AAA'].map((choices) => call('ltc_answer', { run, task: 1, choices })),
  );
  assert.equal(replies.filter((r) => r.isError).length, 1);
  assert.equal((await read('ltc_status', { run })).task, 2);
  for (let task = 2; task <= 8; task++) await read('ltc_answer', { run, task, choices: '-' });
  const end = await read('ltc_status', { run });
  assert.equal(end.rows.filter((r) => r.action === 'skip').length, 7);
  assert.equal((await call('ltc_answer', { run, task: 8, choices: 'AB' })).isError, true);
  assert.deepEqual(await read('ltc_status', { run }), end);
});

test('old runs expire at the documented memory bound', async (t) => {
  const { call, read } = await connect(t);
  const a = await read('ltc_start', { seed: 1 });
  for (let seed = 2; seed <= 33; seed++) await read('ltc_start', { seed });
  assert.equal((await call('ltc_status', { run: a.run })).isError, true);
});
