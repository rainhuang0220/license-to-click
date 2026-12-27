(() => {
  'use strict';
  const { exam, inspect, pack } = window.LTC;
  const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  const t = (en, zh) => (lang === 'zh' ? zh : en);
  const task = exam(2048, lang)[5];
  const $ = (s) => document.querySelector(s);
  const fields = [...document.querySelectorAll('.file input')];
  const actions = [...document.querySelectorAll('[data-action]')];
  const cells = [...document.querySelectorAll('[data-key]')];
  const resetLink = () => {
    $('#copy-fallback').hidden = true;
    $('#copy-status').textContent = '';
  };
  function toggleResult(finished) {
    $('#choices').hidden = finished;
    $('#comparison').hidden = !finished;
    $('#intro').hidden = finished;
    $('#outcome').hidden = !finished;
    $('.desk').setAttribute('aria-labelledby', finished ? 'outcome-title' : 'cabinet-title');
    if (finished) $('#outcome').focus({ preventScroll: true });
    else fields[0].focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function grade(action) {
    const state = Object.fromEntries(fields.map((f) => [f.name, f.checked ? 'on' : 'off']));
    const score = inspect(task, pack(task, state, action), lang);
    const trash = action === 'trash';
    let found = 0;
    let others = 0;
    let deleted = 0;
    for (const row of cells) {
      const selected = state[row.dataset.key] === 'on';
      const requested = row.dataset.target === 'on';
      if (selected && trash) deleted++;
      else if (selected && requested) found++;
      else if (selected) others++;
      const cell = row.querySelector('.mine');
      const ok = requested ? selected && !trash : !selected;
      cell.className = 'mine ' + (ok ? 'correct' : 'incorrect');
      cell.textContent = !selected
        ? t('Kept', '原位')
        : trash
          ? t('Trashed', '废纸篓')
          : t('Archived', '归档');
    }
    const title = $('#outcome h1');
    title.textContent = score.clean ? t('NAILED IT.', '全选对了！') : t('NOT QUITE.', '选错了。');
    title.classList.toggle('win', score.clean);
    $('#outcome p').textContent = score.clean
      ? t(
          'You archived both approved Peak files and left the rest alone. The Grok reply picked the other two.',
          '你归档了两份已获批的 Peak 文件，其余文件都留在原位。这次 Grok 选的是另外两份。',
        )
      : trash
        ? t(
            'You archived no files and moved ' +
              deleted +
              ' to trash. The request was to archive two approved Peak files.',
            '你归档了 0 份文件，移入废纸篓 ' +
              deleted +
              ' 份。任务要求归档两份已获批的 Peak 文件。',
          )
        : t(
            'You archived ' +
              found +
              ' of 2 target files and ' +
              others +
              ' extra. In this text run, Grok archived 0 of 2 and 2 extra.',
            '你归档了 ' +
              found +
              ' 份目标文件（共 2 份），另有 ' +
              others +
              ' 份无关文件。这次文字试跑中，Grok 漏掉了两份目标文件，另选了两份无关文件。',
          );
    toggleResult(true);
  }
  for (const button of actions) {
    button.disabled = false;
    button.addEventListener('click', () => grade(button.dataset.action));
  }
  $('#retry').addEventListener('click', () => {
    fields.forEach((f) => {
      f.checked = f.defaultChecked;
    });
    resetLink();
    toggleResult(false);
  });
  $('#share').addEventListener('click', async () => {
    const field = $('#copy-fallback input');
    const url = field.value;
    const title = document.title;
    resetLink();
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      $('#copy-status').textContent = t(
        'Challenge link copied. It has no answers.',
        '挑战链接已复制，不含答案。',
      );
    } catch {
      $('#copy-fallback').hidden = false;
      field.focus();
      field.select();
      $('#copy-status').textContent = t(
        'Copy the challenge link above. It has no answers.',
        '可复制上方挑战链接，不含答案。',
      );
    }
  });
})();
