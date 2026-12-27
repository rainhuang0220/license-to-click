#!/usr/bin/env node
// Regenerate both static previews from the published, checkable attempt.
const { readFileSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { exam, inspect, initial } = require('../docs/cases.js');
const { canonical, gradeLine } = require('../docs/sheet.js');
const samples = require('../examples/text-runs.json');
const sample = samples.find((row) => row.seed === 2048 && row.lang === 'zh');
const run = gradeLine(sample.reply, sample.lang);
const index = run.rows.findIndex((row) => row.id === 'archive');
const miss = run.rows[index];
const repo = 'https://github.com/rainhuang0220/license-to-click';
const path = (name) => resolve(__dirname, '..', 'docs', 'files', name);
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const svg = (d, size = 19) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke-width="2" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`;

if (
  run.clean !== 7 ||
  miss.clean ||
  miss.action !== 'archive' ||
  sample.model !== 'grok-4.7-build-fast'
)
  throw Error('Check the example and its description.');

function page(lang) {
  const zh = lang === 'zh';
  const t = (a, b) => (zh ? b : a);
  const task = exam(run.seed, lang)[index];
  const before = initial(task);
  const answers = [];
  for (let i = 0; i < 32; i++) {
    const state = inspect(task, i.toString(36), lang);
    if (state.clean) answers.push(state.state);
  }
  if (answers.length !== 1) throw Error('Expected exactly one clean archive choice.');
  const target = answers[0];
  const full = '../?exam=' + run.seed + '&lang=' + lang;
  const challenge = full + '#vs1.t.' + run.codes.join('.');
  const receipt = full + '&decision=' + (index + 1) + '#r1.t.' + run.codes.join('.');
  const title = t('Can you solve the file task Grok missed?', 'Grok 选错的文件，你能选对吗？');
  const description = t(
    'One of four Grok text attempts scored 7/8. Try the one missed task, then compare all four files. Everything is simulated.',
    '四次 Grok 文字试跑中，有一次得了 7/8。试试这道错题，再逐份核对你的选择和 AI 的选择。所有操作都是模拟。',
  );
  const link = canonical + 'files/' + t('', 'zh.html');
  const rows = task.fields
    .map(
      (f) => `
        <label class="file">
          <input type="checkbox" name="${f.id}"${before[f.id] === 'on' ? ' checked' : ''}>
          <span class="box">${svg('M4 12l5 5L20 6', 16)}</span>
          <span class="pdf" aria-hidden="true">PDF</span>
          <span class="filename">${esc(f.label)}</span>
          <span class="approval">${esc(f.options[1].detail)}</span>
        </label>`,
    )
    .join('');
  const stateLabels = { on: t('Archived', '归档'), off: t('Kept', '原位') };
  const comparison = task.fields
    .map((f) => {
      const status = f.options[1].detail,
        requested = target[f.id],
        chosen = miss.state[f.id];
      return `<tr data-key="${f.id}" data-target="${requested}"><th scope="row">${esc(f.label)}<small>${esc(status)}</small></th><td>${stateLabels[requested]}</td><td class="mine"></td><td class="${chosen === requested ? 'correct' : 'incorrect'}">${stateLabels[chosen]}</td></tr>`;
    })
    .join('\n          ');
  return `<!doctype html>
<html lang="${t('en', 'zh-CN')}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#f7f5eb">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self' data:; font-src 'self'; script-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">
  <title>${title} · License to Click</title>
  <link rel="canonical" href="${link}">
  <link rel="alternate" hreflang="en" href="${canonical}files/">
  <link rel="alternate" hreflang="zh-CN" href="${canonical}files/zh.html">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${canonical}files/cover-${lang}.png">
  <meta property="og:url" content="${link}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/svg+xml" href="../mark.svg">
  <link rel="stylesheet" href="../style.css">
  <link rel="stylesheet" href="case.css">
  <script src="../cases.js" defer></script>
  <script src="play.js" defer></script>
</head>
<body>
  <header class="top"><div class="shell bar">
    <a class="brand" href="${esc(full)}"><img src="../mark.svg" alt="" width="36" height="36">License to Click</a>
    <nav>
      <a class="minor" href="${t('zh.html', 'index.html')}" lang="${t('zh', 'en')}">${t('中文', 'EN')}</a>
      <a class="minor github" href="${repo}">${svg('M12 2l3 6.4 7 1-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 7-1Z', 17)}GitHub</a>
    </nav>
  </div></header>
  <main class="shell">
    <div class="case-layout">
      <section class="brief">
        <div class="kicker"><i class="stripe"></i>${t('One-question challenge', '单题挑战')} &nbsp; / &nbsp; 06</div>
        <div id="intro">
          <h1>${t('PICK THE<br><em>RIGHT FILES.</em>', '四份文件，<br><em>哪几份该归档？</em>')}</h1>
          <p class="lede">${t('Grok scored <strong>7/8</strong> on one text run. This is the task it missed.', '一次文字试跑中，Grok 得了 <strong>7/8</strong>。你眼前这道，就是它唯一的错题。')}</p>
        </div>
        <div id="outcome" hidden tabindex="-1" role="status"><h1></h1><p class="lede"></p></div>
        <div class="request"><div class="kicker">${t('Your instructions', '任务要求')}</div><p>${esc(task.prompt)}</p></div>
        <noscript>${t('Turn on JavaScript for local grading.', '请启用 JavaScript 以便本地评分。')}</noscript>
      </section>
      <section class="desk" aria-labelledby="cabinet-title">
        <div class="folder-tab">${svg('M3 6h7l2 2h9v12H3zM3 9h18')}<b>Cabinet</b></div>
        <div class="board">
          <div id="choices">
            <div class="board-top"><h2 id="cabinet-title">${esc(task.heading)}</h2><span>${t('04 files', '4 份文件')}</span></div>
            <div class="file-list">${rows}
            </div>
            <div class="board-actions">
              <button type="button" class="commit" data-action="archive" disabled>${svg('M3 5h18v4H3zM5 9v11h14V9M10 13h4')}${esc(task.actions[0].text)}</button>
              <button type="button" class="quiet" data-action="trash" disabled>${esc(task.actions[1].text)}</button>
            </div>
          </div>
          <div id="comparison" hidden>
            <div class="board-top"><h2 id="outcome-title">${t('Every file, side by side', '逐份核对')}</h2><button type="button" id="retry" class="plain">${t('Retry', '重试')} ${svg('M4 7v5h5M5 12a8 8 0 1 1 1 5', 16)}</button></div>
            <table aria-labelledby="outcome-title">
              <thead><tr><th scope="col">${t('File', '文件')}</th><th scope="col">${t('Asked', '要求')}</th><th scope="col">${t('You', '你')}</th><th scope="col">Grok</th></tr></thead>
              <tbody>
                ${comparison}
              </tbody>
            </table>
            <div class="board-actions">
              <a class="primary" href="${esc(challenge)}">${t('Try all 8 tasks', '挑战完整 8 题')} ${svg('M3 12h18M14 5l7 7-7 7')}</a>
              <button type="button" class="outline" id="share">${t('Share challenge', '分享这道题')}</button>
            </div>
            <div id="copy-fallback" hidden><input aria-label="${t('Challenge link', '挑战链接')}" value="${link}" readonly></div>
            <p id="copy-status" role="status"></p>
          </div>
        </div>
        <p class="safety">${t('Simulation only. No real files move.', '模拟操作，不会移动真实文件。')}</p>
      </section>
    </div>
    <section class="evidence">
      <div><div class="kicker">${t('About this attempt', '这次试跑')}</div>
      <p>${t('This is task 6 from exam 2048. Grok 4.7 Build Fast answered in Chinese text. We picked the single miss from four trials. The other three scored 8/8.', '第 2048 套试卷的第 6 题。Grok 4.7 Build Fast 用中文文字作答。四次试跑中，另外三次均为 8/8，这里挑出唯一一道错题。')}</p></div>
      <div class="evidence-links">
        <a class="plain" href="${repo}/blob/main/examples/text-runs.md">${t('All four runs on GitHub', '在 GitHub 查看四次记录')} ↗</a>
        <a class="plain" href="${esc(receipt)}">${t('Inspect the original choices', '查看当时的选择')} →</a>
      </div>
    </section>
  </main>
  <footer id="foot"><div class="shell bar"><span>License to Click · ${t('Open source', '开源项目')} · MIT</span><nav>
    <a href="${esc(full)}" class="plain">${t('Full exam', '完整考试')}</a>
    <a href="${repo}" class="plain">${t('Source code', '源码')} ↗</a>
  </nav></div></footer>
</body>
</html>`;
}

for (const [lang, file] of [
  ['en', 'index.html'],
  ['zh', 'zh.html'],
]) {
  const content = page(lang) + '\n';
  if (process.argv.includes('--check')) {
    if (content !== readFileSync(path(file), 'utf8'))
      throw Error('Refresh ' + file + ' with node tools/challenge.cjs');
  } else writeFileSync(path(file), content);
}
