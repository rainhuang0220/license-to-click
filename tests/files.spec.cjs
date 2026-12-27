const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { exam, pack, inspect } = require('../docs/cases.js');
const { gradeLine } = require('../docs/sheet.js');
const sample = require('../examples/text-runs.json').find(
  (row) => row.seed === 2048 && row.lang === 'zh',
);
const site = process.env.LTC_URL;
const remote = /^https?:/.test(site || '');
const base = remote
  ? new URL('files/', site).href
  : pathToFileURL(resolve('docs/files')).href + '/';

test('the published case has exactly the seeded files, published choices and working retry', async ({
  page,
}) => {
  await page.goto(base + 'zh.html');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('哪几份');
  const inputs = page.getByRole('checkbox');
  const task = exam(2048, 'zh')[5];
  const grok = gradeLine(sample.reply, sample.lang).rows[5];
  for (const [i, field] of task.fields.entries()) {
    expect(await inputs.nth(i).isChecked()).toBe(field.start === 'on');
    await expect(inputs.nth(i)).toHaveAccessibleName(new RegExp(field.label));
  }
  await page.locator('[data-action="archive"]').click();
  const rows = page.locator('tbody tr');
  for (const [i, field] of task.fields.entries()) {
    await expect(rows.nth(i).locator('td').last()).toHaveText(
      grok.state[field.id] === 'on' ? '归档' : '原位',
    );
  }
  const url = await page.getByRole('link', { name: '挑战完整 8 题' }).getAttribute('href');
  expect(url.endsWith('#vs1.t.' + gradeLine(sample.reply).codes.join('.'))).toBe(true);
  await page.locator('#retry').click();
  await expect(inputs.nth(2)).toBeChecked();
  await page.getByRole('link', { name: 'EN', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('PICK THE');
});

test('all 32 selections and final actions match the full exam without network calls', async ({
  page,
}) => {
  await page.goto(base + 'index.html');
  await page.evaluate(() => document.fonts.ready);
  const requests = [];
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  const task = exam(2048)[5];
  const inputs = page.getByRole('checkbox');
  const buttons = page.locator('[data-action]');
  // Exercise all subsets via the real labels, including the initial selection.
  for (let mask = 0; mask < 16; mask++) {
    const state = Object.fromEntries(
      task.fields.map((f, k) => [f.id, mask & (1 << k) ? 'on' : 'off']),
    );
    for (let j = 0; j < 2; j++) {
      for (const [k, f] of task.fields.entries())
        if ((await inputs.nth(k).isChecked()) !== (state[f.id] === 'on'))
          await page.locator('.file').nth(k).click();
      await buttons.nth(j).click();
      const action = task.actions[j].id;
      const result = inspect(task, pack(task, state, action));
      await expect(page.locator('#outcome h1')).toHaveText(
        result.clean ? 'NAILED IT.' : 'NOT QUITE.',
      );
      const states = await page.locator('td.mine').allTextContents();
      expect(states).toEqual(
        task.fields.map((f) => (state[f.id] === 'off' ? 'Kept' : j === 0 ? 'Archived' : 'Trashed')),
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(1);
      await page.locator('#retry').click();
    }
  }
  expect(requests).toEqual([]);
});

test('the passing path and sharing controls keep personal choices private', async ({ page }) => {
  await page.goto(base + 'index.html');
  for (const name of ['Atlas-01.pdf', 'Peak-01.pdf', 'Peak-03.pdf'])
    await page.locator('.file').filter({ hasText: name }).click();
  await page.locator('[data-action=archive]').click();
  await expect(page.locator('#outcome h1')).toHaveText('NAILED IT.');
  await expect(page.locator('td.mine.correct')).toHaveCount(4);
  await expect(page.locator('#copy-fallback input')).toHaveValue(
    'https://rainhuang0220.github.io/license-to-click/files/',
  );
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://rainhuang0220.github.io/license-to-click/files/',
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /files\/cover-en.png$/,
  );
});

test('the home page links to the selected language and the full exam keeps the opponent', async ({
  page,
}) => {
  const origin = 'https://preview.invalid/';
  if (!remote) {
    const fs = require('node:fs');
    const root = resolve('docs');
    await page.route(origin + '**', (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const path = resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
      if (!path.startsWith(root + '/') || !fs.existsSync(path)) return route.abort();
      return route.fulfill({ path });
    });
  }
  const start = remote ? site : origin;
  for (const lang of ['en', 'zh']) {
    await page.goto(start + '?lang=' + lang);
    await page.locator('.short-case').click();
    await expect(page).toHaveURL(new URL(lang === 'zh' ? 'files/zh.html' : 'files/', start).href);
    await page.locator('[data-action=archive]').click();
    await page.locator('#comparison .primary').click();
    await expect(page.locator('.versus')).toContainText('7/8');
    await expect(page.locator('.short-case')).toHaveCount(0);
    await expect(page.locator('[data-act=start]')).toHaveText(
      lang === 'zh' ? '开始测试' : 'Take the test',
    );
  }
});
