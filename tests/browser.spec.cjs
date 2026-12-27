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
  const amount = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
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
