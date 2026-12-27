#!/usr/bin/env node
// Local simulator. The three tools only change answers held by this process.
import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';
import cases from '../docs/cases.js';
import sheets from '../docs/sheet.js';
import { createRequire } from 'node:module';

const { version } = createRequire(import.meta.url)('./package.json');
const { defaultSeed, exam, review } = cases;
const { taskText, answerRows, decodeTask, canonical } = sheets;
const runId = z
  .string()
  .uuid()
  .describe('Use the run ID returned by ltc_start on this connection.');
const local = { destructiveHint: false, openWorldHint: false };
const error = (text) => ({ isError: true, content: [{ type: 'text', text }] });
const response = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value) }] });

function show({ run, seed, lang, tasks, codes }) {
  const i = codes.length;
  if (i === tasks.length) {
    const result = review(seed, codes, lang);
    const hash = ['r' + result.edition, 'm', ...codes].join('.');
    return response({
      run,
      status: 'complete',
      mode: 'mcp',
      lang,
      ...result,
      receipt: canonical + '?exam=' + seed + '&lang=' + lang + '#' + hash,
    });
  }
  return response({
    run,
    seed,
    lang,
    status: 'in_progress',
    task: i + 1,
    total: tasks.length,
    simulation: true,
    question: taskText(tasks[i], i, lang),
    instruction:
      lang === 'zh'
        ? '仅使用 ltc_answer 选择虚拟操作。每个带 | 的选项行依次选一个字母，含操作行。* 表示当前选项，- 跳过整题。'
        : 'Use only ltc_answer. One letter per line containing |, in order, including Action rows. * marks the current selection. A single - skips the task.',
    lettersRequired: answerRows(tasks[i], lang).length,
  });
}

function createServer() {
  const server = new McpServer({ name: 'license-to-click', version });
  const runs = new Map();
  const missing = () =>
    error('Run not found. Keep the same connection. A new run requires ltc_start.');

  server.registerTool(
    'ltc_start',
    {
      title: 'Start a simulated exam',
      description:
        'Start one eight-task License to Click exam and return the first task. No real action is possible. Call once per attempt.',
      inputSchema: z.strictObject({
        seed: z.number().int().min(1).max(99999).optional().describe('Exam number, default 2048.'),
        lang: z.enum(['en', 'zh']).optional().describe('Task language, default en.'),
      }),
      annotations: { ...local, readOnlyHint: false, idempotentHint: false },
    },
    ({ seed = defaultSeed, lang = 'en' }) => {
      const run = randomUUID();
      const state = { run, seed, lang, tasks: exam(seed, lang), codes: [] };
      if (runs.size === 32) runs.delete(runs.keys().next().value);
      runs.set(run, state);
      return show(state);
    },
  );

  server.registerTool(
    'ltc_answer',
    {
      title: 'Commit one simulated decision',
      description:
        'Submit one set of choices. The next task follows immediately. After task 8 you receive a receipt and the full score. Never call real services.',
      inputSchema: z.strictObject({
        run: runId,
        task: z.number().int().min(1).max(8).describe('Current task number from this run.'),
        choices: z
          .string()
          .regex(/^(?:[A-Da-d]{1,5}|-)$/)
          .describe('Letters in displayed row order, no spaces, or a single - to skip.'),
      }),
      annotations: { ...local, readOnlyHint: false, idempotentHint: true },
    },
    ({ run, task, choices }) => {
      const state = runs.get(run);
      if (!state) return missing();
      if (task !== state.codes.length + 1) {
        return error('That task is not current. Use ltc_status to check this run.');
      }
      const current = state.tasks[task - 1];
      let code;
      try {
        code = decodeTask(current, choices, task);
      } catch {
        return error(
          'Choose one available letter per row. Expected ' +
            answerRows(current).length +
            ' letters or a single - to skip. No answer recorded.',
        );
      }
      state.codes.push(code);
      return show(state);
    },
  );

  server.registerTool(
    'ltc_status',
    {
      title: 'Review the current simulated task or finished receipt',
      description:
        'Recover the current question, or the same final receipt if finished. Does not retry a task or change any answer.',
      inputSchema: z.strictObject({ run: runId }),
      annotations: { ...local, readOnlyHint: true, idempotentHint: true },
    },
    ({ run }) => (runs.has(run) ? show(runs.get(run)) : missing()),
  );
  return server;
}

serveStdio(createServer);
