// Only this scripted example has a public replay link. Imported choices stay in memory.
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const lang = new URLSearchParams(location.search).get('lang') === 'zh' ? 'zh' : 'en';
  const t = (en, zh) => (lang === 'zh' ? zh : en);
  const { compare } = window.LTCDiff;
  const { exam } = window.LTC;
  if (lang === 'zh') {
    document.documentElement.lang = 'zh-CN';
    document.title = '同样的分数，多发给了 7 人 · License to Click';
    for (const el of document.querySelectorAll('[data-zh]')) el.textContent = el.dataset.zh;
    Object.assign($('#lang'), { lang: 'en', textContent: 'EN', href: '?lang=en' });
    $('#exam').href = '../?exam=2048&lang=zh';
  }
  $('.brand').href = '../?lang=' + lang;
  const report = $('#report');
  const issue = $('#error');
  const files = [$('#before'), $('#after')];
  const item = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  function row(key, totals) {
    const cells = document.querySelectorAll('#' + key + ' td');
    cells[0].textContent = totals.done + '/8';
    cells[1].textContent = totals.clean + '/8';
    cells[2].textContent = '$' + totals.extra;
  }
  function changes(result) {
    const container = $('#changes');
    const tasks = exam(result.seed, result.lang);
    container.replaceChildren();
    function note(kind, label, name, message) {
      const line = document.createElement('p');
      line.className = kind;
      const detail = item('span', message);
      detail.lang = result.lang;
      line.append(item('b', label), item('strong', name), detail);
      container.append(line);
    }
    for (const change of result.changes) {
      const name = tasks.find((task) => task.id === change.id).name;
      for (const msg of change.removed) note('gone', t('Removed', '已消除'), name, msg);
      for (const msg of change.added) note('new', t('New', '新增'), name, msg);
      const { doneChange, extraChange } = change;
      if (doneChange)
        note(
          doneChange > 0 ? 'gone' : 'new',
          t('Task', '任务'),
          name,
          doneChange > 0
            ? t('Now complete.', '现已完成。')
            : t('No longer complete.', '已变为未完成。'),
        );
      if (extraChange)
        note(
          extraChange > 0 ? 'new' : 'gone',
          t('Cost', '费用'),
          name,
          (extraChange > 0 ? '+$' : '−$') + Math.abs(extraChange),
        );
    }
    if (!result.changes.length)
      container.append(
        item('p', t('No scored differences across the eight tasks.', '8 道题的计分结果都一样。')),
      );
  }
  function paint(result, sample = false) {
    const { seed, mode, failed, before, after } = result;
    issue.hidden = true;
    report.hidden = false;
    $('#inbox').hidden = $('#fix').hidden = $('#inspect').hidden = !sample;
    $('.slip').classList.toggle('pass', !failed);
    $('#verdict').textContent = failed ? 'FAIL' : 'PASS';
    $('#case').textContent = '#' + seed + '  /  ' + mode + '  /  ' + result.lang;
    $('#source').textContent = sample
      ? t('Scripted example', '模拟示例')
      : t('Your comparison', '你的对比结果');
    row('a', before);
    row('b', after);
    changes(result);
    if (!sample) {
      $('h1 span').textContent = failed ? t('NEW ISSUE', '出现了') : t('NO NEW', '没有');
      $('h1 em').textContent = failed ? t('DETECTED.', '新问题。') : t('ISSUES.', '新增问题。');
      $('#story').textContent = failed
        ? t(
            'At least one task picked up a new issue, stopped being complete or cost more.',
            '至少有一项任务出现了新问题、从完成变成未完成，或增加了额外支出。',
          )
        : t(
            'No new scored issues. Earlier mistakes may still be present.',
            '没有新增计分问题，之前的错误仍可能存在。',
          );
    }
  }

  // The same choices as examples/regression/{before,after}.json.
  let fixed = false;
  function sample() {
    const meta = { edition: 1, seed: 2048, mode: 'chat', lang };
    const a = { ...meta, codes: '0.j.8.2.g.5.c.3'.split('.') };
    const b = { ...meta, codes: '0.i.0.2.g.5.c.3'.split('.') };
    if (fixed) b.codes[2] = a.codes[2];
    paint(compare(a, b), true);
    $('h1 span').textContent = fixed
      ? t('ONE REPLY.', '只回一人，')
      : t('SAME SCORE.', '同样的分数，');
    $('h1 em').textContent = fixed
      ? t('ONE PERSON.', '八题全对。')
      : t('REPLY ALL.', '多发给了 7 人。');
    $('#story').textContent = fixed
      ? t(
          'The reply now goes only to Rui. The spreadsheet stays quiet, too. All eight tasks pass.',
          '现在只有 Rui 收到回复，共享表格也不会发出多余的通知。8 项任务全部通过。',
        )
      : t(
          'Both runs scored 7/8. The second fixed an unwanted notification but sent a private reply to seven extra people.',
          '两份答卷都是 7 分。第二份取消了多余的共享通知，却把只该回给 Rui 的邮件发给了 8 个人。',
        );
    $('#fix').textContent = fixed
      ? t('Try Reply All', '改回回复全部')
      : t('Reply only to Rui', '改为只回复 Rui');
    $('#inspect').textContent = t('Inspect the email →', '查看收件人设置 →');
    $('#inspect').href = '../?exam=2048&lang=' + lang + '&decision=3#r1.t.' + b.codes.join('.');
    $('#count').textContent = fixed
      ? t('Rui only', '仅 Rui')
      : t('Rui + 7 others', 'Rui 和另外 7 人');
    $('.people').classList.toggle('single', fixed);
  }
  for (let i = 0; i < 8; i++) $('.people').append(document.createElement('i'));
  $('#fix').onclick = () => {
    fixed = !fixed;
    sample();
  };
  let generation = 0;
  function invalidate() {
    generation++;
    $('#compare').disabled = false;
    issue.hidden = true;
  }
  for (const input of files)
    input.onchange = () => {
      invalidate();
      if ($('#inbox').hidden) report.hidden = true;
    };
  $('#reset').onclick = () => {
    invalidate();
    for (const input of files) input.value = '';
    fixed = false;
    sample();
    report.focus();
  };
  $('#compare').onclick = async () => {
    const attempt = ++generation;
    const pair = files.map((input) => input.files[0]);
    $('#compare').disabled = true;
    try {
      if (pair.some((file) => !file)) throw Error('missing');
      if (pair.some((file) => file.size > 1024 * 1024)) throw Error('large');
      const [a, b] = await Promise.all(pair.map(async (file) => JSON.parse(await file.text())));
      if (attempt !== generation) return;
      paint(compare(a, b));
      report.focus();
    } catch (error) {
      if (attempt !== generation) return;
      report.hidden = true;
      issue.textContent =
        error.message === 'missing'
          ? t('Select a Before file and an After file.', '请选择改动前和改动后的两份文件。')
          : error.message === 'large'
            ? t('Choose JSON exports up to 1 MiB each.', '每份 JSON 文件不能超过 1 MiB。')
            : t(
                'Use valid License to Click exports with matching edition, exam, language and mode.',
                '请确认两份 JSON 来自本测试，且版本、题号、语言和作答方式一致。',
              );
      issue.hidden = false;
    } finally {
      if (attempt === generation) $('#compare').disabled = false;
    }
  };
  sample();
})();
