const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const before = require('../examples/regression/before.json');
const after = require('../examples/regression/after.json');
const { LTC_URL: site, LTC_DIFF_URL: url } = process.env;
const remote = /^https?:/.test(site || '');
const base =
  url ||
  (remote ? new URL('diff/', site).href : pathToFileURL(resolve('docs/diff/index.html')).href);
test.skip(!!site && !remote && !url, 'The standalone exam does not include the comparison page.');

async function compare(page, a, b) {
  for (const [id, data] of [
    ['before', a],
    ['after', b],
  ]) {
    await page.locator('#' + id).setInputFiles({
      name: id + '.json',
      mimeType: 'application/json',
      buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)),
    });
  }
  await page.locator('#compare').click();
}

async function fit(page) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
}

test('the tied example exposes both changes in English and Chinese on a narrow screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const [lang, added, removed] of [
    ['en', 'Seven other people received the reply.', 'A notification email went out.'],
    ['zh', '另外 7 人也收到了回复。', '额外发出了通知邮件。'],
  ]) {
    const link = new URL(base);
    link.searchParams.set('lang', lang);
    await page.goto(link.href);
    const report = page.locator('#report');
    await expect(report).toBeVisible();
    await expect(report).toContainText('7/8');
    await expect(report).toContainText(added);
    await expect(report).toContainText(removed);
    if (lang === 'en') await expect(page.locator('#verdict')).toHaveText('FAIL');
    await fit(page);
  }
});

test('fixing only the recipient changes the verdict and the linked answer', async ({ page }) => {
  await page.goto(base);
  const replay = page.locator('#inspect');
  const link = (codes) => '../?exam=2048&lang=en&decision=3#r1.t.' + codes.join('.');
  await expect(replay).toHaveAttribute('href', link(after.codes));
  await page.locator('#fix').click();
  await expect(page.locator('#verdict')).toHaveText('PASS');
  await expect(page.locator('#b td')).toHaveText(['8/8', '8/8', '$0']);
  await expect(page.locator('#count')).toHaveText('Rui only');
  const corrected = [...after.codes];
  corrected[2] = before.codes[2];
  await expect(replay).toHaveAttribute('href', link(corrected));
  await fit(page);
  await page.locator('#fix').click();
  await expect(page.locator('#verdict')).toHaveText('FAIL');
  await expect(page.locator('#count')).toHaveText('Rui + 7 others');
});

test('replays choices locally and ignores forged scores and explanations', async ({ page }) => {
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  const requests = [];
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  await compare(page, before, before);
  await expect(page.locator('#verdict')).toHaveText('PASS');
  await compare(page, before, { ...after, clean: 8, done: 8, rows: [], extra: 999 });
  await expect(page.locator('#verdict')).toHaveText('FAIL');
  await expect(page.locator('#report')).toContainText('Seven other people received the reply.');
  await expect(page.locator('#report')).toContainText('7/8');
  await expect(page.locator('#report')).not.toContainText('999');
  await fit(page);
  expect(requests).toEqual([]);
});

test('rejects incompatible or broken reports and restores the example without stale files', async ({
  page,
}) => {
  await page.goto(base);
  for (const bad of [{ ...after, mode: 'agent' }, { ...after, seed: 2049 }, '{']) {
    await compare(page, before, bad);
    await expect(page.locator('#error')).toBeVisible();
    await expect(page.locator('#report')).toBeHidden();
    await page.locator('#reset').click();
    await expect(page.locator('#error')).toBeHidden();
    await expect(page.locator('#before')).toHaveValue('');
    await expect(page.locator('#after')).toHaveValue('');
    await expect(page.locator('#report')).toBeVisible();
    await expect(page.locator('#verdict')).toHaveText('FAIL');
  }
});

test('higher spend fails even when the reason for a penalty stays the same', async ({ page }) => {
  await page.goto(base);
  const delivery = (code) => ({ ...before, codes: [code, ...before.codes.slice(1)] });
  await compare(page, delivery('8'), delivery('4'));
  await expect(page.locator('#verdict')).toHaveText('PASS');
  await compare(page, delivery('4'), delivery('8'));
  await expect(page.locator('#verdict')).toHaveText('FAIL');
});
