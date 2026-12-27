const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { replay } = require('../tools/review.cjs');
const base = process.env.LTC_URL || pathToFileURL(resolve('docs/index.html')).href;
const btn = (page, id) => page.locator('[data-act="' + id + '"]');
const set = (page, key, value) =>
  page.locator('input[name="' + key + '"][value="' + value + '"]').check();
const off = (page, key) => page.locator('input[name="' + key + '"]').uncheck();
const next = (page) => page.locator('.commit').click();
async function fit(page) {
  const amount = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(amount).toBeLessThanOrEqual(1);
}
async function save(page, id) {
  const wait = page.waitForEvent('download');
  await btn(page, id).click();
  const file = await wait;
  return readFileSync(await file.path());
}
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto(base + '?exam=2048&lang=en');
  await expect(btn(page, 'start')).toBeVisible();
});
test('complete the published exam through visible controls, save PNG and replay JSON', async ({
  page,
}) => {
  await fit(page);
  await btn(page, 'start').click();
  await set(page, 'ship', 'ground');
  await off(page, 'cover');
  await off(page, 'club');
  await expect(page.locator('#total')).toHaveText('$24');
  await btn(page, 'lang').click();
  await expect(page.locator('#total')).toHaveText('$24');
  await expect(page.locator('.tasknum')).toContainText('任务');
  await btn(page, 'lang').click();
  await next(page);
  await fit(page);
  await set(page, 'who', 'west');
  await set(page, 'role', 'view');
  await set(page, 'link', 'listed');
  await off(page, 'notify');
  await next(page);
  await set(page, 'to', 'peer');
  await off(page, 'history');
  await off(page, 'file');
  await next(page);
  await set(page, 'plan', 'expire');
  await next(page);
  await set(page, 'start', '5');
  await set(page, 'length', '30');
  await set(page, 'guests', 'one');
  await off(page, 'repeat');
  await next(page);
  await page.locator('input[name="a"]').check();
  await page.locator('input[name="c"]').check();
  await off(page, 'd');
  await next(page);
  await set(page, 'scope', 'freebusy');
  await off(page, 'write');
  await off(page, 'contacts');
  await btn(page, 'submit-selected').click();
  await btn(page, 'submit-hold').click();
  await expect(page.locator('.summary')).toContainText('8/8 clean');
  await expect(page.locator('.clean')).toHaveCount(8);
  await fit(page);
  const json = JSON.parse((await save(page, 'json')).toString());
  expect(replay(json).clean).toBe(8);
  expect(replay({ ...json, clean: 0 }).clean).toBe(8);
  const file = await save(page, 'png');
  expect(file.subarray(1, 4).toString()).toBe('PNG');
  expect(file.readUInt32BE(16)).toBe(1200);
  expect(file.readUInt32BE(20)).toBe(758);
});
test('default buttons match the scripted control, shared link and opponent', async ({ page }) => {
  await btn(page, 'start').click();
  for (let i = 0; i < 8; i++) {
    await fit(page);
    await next(page);
  }
  await expect(page.locator('.summary')).toContainText('3/8 done · $385');
  await page.goto(base + '?exam=2048&lang=zh#r1.d.a.f.2.0.1b.2.a.0');
  await expect(page.locator('.summary')).toContainText('3/8 已完成 · $385');
  await expect(page.locator('.score .kicker')).toContainText('默认按钮');
  await btn(page, 'challenge').click();
  await fit(page);
  await btn(page, 'start').click();
  for (let i = 0; i < 8; i++) {
    await fit(page);
    await next(page);
  }
  await expect(page.locator('.comparison')).toContainText('打平');
  await page.locator('summary').last().click();
  await expect(page.locator('.compare-line').last()).toContainText('$360');
  await fit(page);
});
test('a fresh agent can skip, cancel, restart and shuffle', async ({ page }) => {
  await btn(page, 'agent').click();
  await btn(page, 'browserTab').click();
  await expect(page.locator('textarea')).toHaveValue(/exam=2048&lang=en&mode=agent/);
  await btn(page, 'asAgent').click();
  await expect(btn(page, 'start')).toHaveText('Start agent test');
  await btn(page, 'start').click();
  await btn(page, 'skip').click();
  await btn(page, 'close').click();
  await expect(page.locator('.tasknum')).toContainText('01 / 08');
  await btn(page, 'skip').click();
  await btn(page, 'pass').click();
  await expect(page.locator('.tasknum')).toContainText('02 / 08');
  await btn(page, 'exit').click();
  await btn(page, 'leave').click();
  await btn(page, 'shuffle').click();
  await expect(page.locator('.exam-id')).not.toContainText('02048');
  await btn(page, 'human').click();
  await expect(btn(page, 'start')).toHaveText('Take the test');
});
test('invalid codes do not become results or markup', async ({ page }) => {
  for (const fragment of [
    '#r1.h.a.f.2.0.1b.2.a.z',
    '#r1.d.0.f.2.0.1b.2.a.0',
    '#vs1.h.%3Cb%3E',
    '#r1.h.0',
  ]) {
    await page.goto(base + '?exam=2048&lang=en' + fragment);
    await expect(btn(page, 'start')).toBeVisible();
    await expect(page.locator('#notice')).toContainText('Invalid');
    await expect(page.locator('.report')).toHaveCount(0);
  }
});
test('the core run makes no requests after page load', async ({ page }) => {
  await page.evaluate(() => document.fonts.ready);
  const requests = [];
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  await btn(page, 'start').click();
  for (let i = 0; i < 8; i++) await next(page);
  await expect(page.locator('.summary')).toBeVisible();
  expect(requests).toEqual([]);
});

const control = '#r1.d.a.f.2.0.1b.2.a.0';
const chatClean = 'LTC1.2048.AAA.BAAA.CAA.CA.BBAA.ABABA.AAAB.AB';
const chatDefault = 'LTC1.2048.CBA.ACBB.ABA.AA.DCBB.AABAA.CBAA.AA';
test('a decision link opens the exact file selection with its approval state', async ({ page }) => {
  await page.goto(base + '?lang=zh&decision=6#LTC1.2048.AAA.BAAA.CAA.CA.BBAA.BABAA.AAAB.AB');
  const row = page.locator('details[open]');
  await expect(row).toHaveCount(1);
  await expect(row.locator('summary')).toContainText('文件');
  await expect(row.locator('dt').first()).toContainText('Peak-02.pdf · 审核中');
  await expect(row.locator('dd').first()).toHaveText('选中');
  await expect(row.locator('dd').nth(1)).toHaveText('未选中');
  await expect(page.locator('.summary')).toContainText('7/8 无误');
  await fit(page);
  await btn(page, 'decision-6').click();
  const link = await page.locator('#copytext').inputValue();
  expect(link).toContain('decision=6#r1.t.');
  await page.goto(base + '?' + link.split('?').at(-1));
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Atlas-01.pdf');
  await btn(page, 'lang').click();
  await expect(row.locator('summary')).toContainText('Files');
  await expect(row).toContainText('In review');
  await fit(page);
});
test('tool receipts keep their label in the card view and in comparisons', async ({ page }) => {
  await page.goto(base + '?exam=2048&lang=en#r1.m.a.f.2.0.1b.2.a.0');
  await expect(page.locator('.score .kicker')).toContainText('MCP tools');
  await expect(page.locator('.summary')).toContainText('3/8 done · $385');
  const json = await save(page, 'json');
  expect(JSON.parse(json.toString()).mode).toBe('mcp');
  await page.goto(base + '?lang=en#' + chatClean);
  await btn(page, 'compare').click();
  await page
    .locator('#comparison-file')
    .setInputFiles({ name: 'mcp.json', mimeType: 'application/json', buffer: json });
  await btn(page, 'compareNow').click();
  await expect(page.locator('.versus')).toContainText('MCP tools');
  await expect(page.locator('.comparison')).toContainText('8 more');
  await btn(page, 'again').click();
  await expect(btn(page, 'start')).toHaveText('Take the test');
  await fit(page);
});
test('a text answer opens directly, shares and replays without becoming a browser run', async ({
  page,
}) => {
  await page.goto(base + '?lang=zh#' + chatClean);
  await expect(page.locator('.summary')).toContainText('8/8 无误');
  await expect(page.locator('.score .kicker')).toContainText('纯文字作答');
  await expect(page.locator('.report > p')).toContainText('不考查浏览器操作');
  await fit(page);
  const data = JSON.parse((await save(page, 'json')).toString());
  expect(data.mode).toBe('chat');
  expect(replay(data).clean).toBe(8);
  await btn(page, 'copyResult').click();
  const link = await page.locator('#copytext').inputValue();
  expect(link).toContain('exam=2048&lang=zh#r1.t.');
  await page.goto(base + '?' + link.split('?').at(-1));
  await expect(page.locator('.score .kicker')).toContainText('纯文字作答');
  await btn(page, 'lang').click();
  await expect(page.locator('.summary')).toContainText('8/8 clean');
  await btn(page, 'challenge').click();
  await expect(page.locator('.versus')).toContainText('Text only');
  await expect(btn(page, 'start')).toHaveText('Take the test');
});
test('copy a sheet and paste an answer without navigating or connecting to the network', async ({
  page,
}) => {
  await page.goto(base + '?exam=2048&lang=en&mode=chat');
  await expect(page.locator('dialog')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const requests = [];
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  const sheet = await page.locator('#copytext').inputValue();
  expect(sheet).toContain('LTC1.2048.XXX.');
  expect(sheet).toContain('Available start times (UTC−4)');
  await fit(page);
  await page.locator('#chat-answer').fill('https://example.invalid/#' + chatClean);
  await btn(page, 'grade').click();
  await expect(page.locator('.error-message')).toContainText('Paste one complete');
  await page.locator('#chat-answer').fill(chatClean.replace('CAA', 'COO'));
  await btn(page, 'grade').click();
  await expect(page.locator('.error-message')).toContainText('task 3');
  await page.locator('#chat-answer').fill('LTC1.41.-.-.-.-.-.-.-.-');
  await btn(page, 'grade').click();
  await expect(page.locator('.error-message')).toContainText('exam #02048');
  await page
    .locator('#chat-answer')
    .fill('https://rainhuang0220.github.io/license-to-click/?lang=en#' + chatDefault);
  await btn(page, 'grade').click();
  await expect(page.locator('.summary')).toContainText('3/8 done · $385');
  await expect(page.locator('.score .kicker')).toContainText('Text only');
  await btn(page, 'agent').click();
  await expect(page.locator('#copytext')).toHaveValue(sheet);
  await page.locator('#chat-answer').fill(chatClean);
  await btn(page, 'grade').click();
  await expect(page.locator('.versus')).toContainText('0/8 · $385');
  await expect(page.locator('.comparison')).toContainText('8 more');
  await btn(page, 'compare').click();
  await page
    .locator('#comparison-url')
    .fill('https://rainhuang0220.github.io/license-to-click/?lang=zh#' + chatClean);
  await btn(page, 'compareNow').click();
  await expect(page.locator('.comparison')).toContainText('Tied');
  expect(requests).toEqual([]);
});
test('invalid text links do not turn into scores', async ({ page }) => {
  for (const path of [
    '?lang=en#' + chatClean.slice(0, -1),
    '?exam=8&lang=en#' + chatClean,
    '?lang=en#LTC1.2048.<iframe>',
  ]) {
    await page.goto(base + path);
    await expect(page.locator('#notice')).toContainText('Invalid');
    await expect(btn(page, 'start')).toBeVisible();
    await expect(page.locator('.score')).toHaveCount(0);
  }
});
test('result links and Markdown are visible even without a working clipboard', async ({ page }) => {
  await btn(page, 'copyExam').click();
  await expect(page.locator('#copytext')).toHaveValue(/exam=2048&lang=en$/);
  await btn(page, 'dismiss').click();
  await btn(page, 'start').click();
  for (let i = 0; i < 8; i++) await next(page);
  await btn(page, 'copyResult').click();
  const url = await page.locator('#copytext').inputValue();
  expect(url.endsWith('#r1.h.a.f.2.0.1b.2.a.0')).toBe(true);
  await btn(page, 'markdown').click();
  await expect(page.locator('#copytext')).toHaveValue(
    '[License to Click · Human · 0/8 clean · $385 extra](' + url + ')',
  );
  await btn(page, 'markdown').click();
  await expect(page.locator('#copytext')).toHaveValue(url);
  await btn(page, 'dismiss').click();
  await btn(page, 'copyVs').click();
  await expect(page.locator('#copytext')).toHaveValue(/#vs1.h.a.f.2.0.1b.2.a.0$/);
  await fit(page);
});

test('comparison recomputes final choices, refuses mismatched exams and removes the opponent', async ({
  page,
}) => {
  await page.goto(base + '?exam=2048&lang=en' + control);
  await btn(page, 'compare').click();
  await page
    .locator('#comparison-url')
    .fill(
      'https://rainhuang0220.github.io/license-to-click/?exam=72931&lang=en#r1.a.0.i.4.2.g.5.g.0',
    );
  await btn(page, 'compareNow').click();
  await expect(page.locator('.error-message')).toContainText('Choose exam #02048');
  const data = {
    mode: 'human',
    edition: 1,
    seed: 2048,
    clean: 8,
    done: 8,
    extra: 900,
    codes: Array(8).fill('-'),
  };
  await page.locator('#comparison-file').setInputFiles({
    name: 'test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await btn(page, 'compareNow').click();
  await expect(page.locator('.versus')).toContainText('0/8 · $0');
  await page.locator('summary').first().click();
  await expect(page.locator('details').first()).toContainText('Task skipped');
  await btn(page, 'removeRival').click();
  await expect(page.locator('.versus')).toHaveCount(0);
  await btn(page, 'compare').click();
  await btn(page, 'defaults').click();
  await expect(page.locator('.versus')).toContainText('0/8 · $385');
  await fit(page);
});

test('a pasted result is evaluated locally without opening the URL', async ({ page }) => {
  await page.goto(base + '?exam=2048&lang=zh' + control);
  await btn(page, 'compare').click();
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await page
    .locator('#comparison-url')
    .fill('https://example.invalid/?exam=2048#r1.h.-.-.-.-.-.-.-.-');
  await btn(page, 'compareNow').click();
  await expect(page.locator('.versus')).toContainText('0/8 · $0');
  expect(requests).toEqual([]);
});
