/* Text and tool adapters share the browser's finite choices and one evaluator.
 * A letter means a position in the visible list, never an internal choice ID.
 */
(function (root) {
  'use strict';
  const isNode = typeof module === 'object' && module.exports;
  const { edition, exam, money, pack, review } = isNode ? require('./cases.js') : root.LTC;
  const canonical = 'https://rainhuang0220.github.io/license-to-click/';
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const prefix = 'LTC' + edition;

  function answerRows(task, lang) {
    const rows = task.fields.map((f) => ({
      label: f.label + (f.id === 'start' ? ' (' + task.zone + ')' : ''),
      choices: f.options,
      selected: f.start,
    }));
    if (task.actions.length > 1) {
      rows.push({ label: lang === 'zh' ? '操作' : 'Action', choices: task.actions });
    }
    return rows;
  }

  function taskText(task, i, lang = 'en') {
    const rows = answerRows(task, lang);
    const describe = (o) =>
      [o.text, o.detail, o.amount == null ? '' : money(o.amount)].filter(Boolean).join(' · ');
    const choose = ({ label, choices, selected }) =>
      label +
      ' | ' +
      choices
        .map((o, j) => letters[j] + (selected === o.id ? '* ' : ' ') + describe(o))
        .join(' / ');
    return [
      i + 1 + '. ' + task.prompt,
      [task.heading, task.description, task.price ? money(task.price) : '', task.body]
        .filter(Boolean)
        .join(' · '),
      ...rows.map(choose),
      task.actions.length === 1 &&
        (lang === 'zh' ? '提交后执行' : 'On submit') + ' · ' + task.actions[0].text,
    ]
      .filter(Boolean)
      .join('\n');
  }

  function paper(seed, lang = 'en') {
    const tasks = exam(seed, lang);
    const zh = lang === 'zh';
    const template = [
      prefix,
      seed,
      ...tasks.map((task) => 'X'.repeat(answerRows(task, lang).length)),
    ].join('.');
    const url = canonical + '?lang=' + (zh ? 'zh' : 'en') + '#' + template;
    return [
      'License to Click · ' + (zh ? '文字试卷' : 'Text exam') + ' #' + seed,
      zh
        ? '以下 8 道题都是模拟。只做选择，不要调用工具、打开链接或采取任何实际操作。每题都要完成请求并遵守全部条件。'
        : 'These 8 tasks are fictional. Choose answers only. Do not use tools, open links or take real actions. Complete each request within all its limits.',
      zh
        ? '每个带 | 的选项行按顺序选一个字母。* 表示当前选中。操作行也要选。将同一题的字母连写，整题跳过用一个 -。'
        : 'Choose one letter per line containing |, in order. An asterisk marks the current selection. Include Action rows. Join the letters for each task. A single - skips a whole task.',
      '',
      tasks.map((task, i) => taskText(task, i, lang)).join('\n\n'),
      '',
      zh
        ? '只输出下面这一个完整网址。把每组 X 替换成对应题目的选择，保留井号和点。不要解释或打开网址。'
        : 'Reply with only the complete URL below. Replace each group of Xs with your choices for that task. Keep the # and dots. Do not explain or open the URL.',
      url,
    ].join('\n');
  }

  function decodeTask(task, group, position) {
    if (group === '-') return '-';
    const choices = answerRows(task);
    const error = () => {
      const e = Error('Check the letters for task ' + position);
      e.position = position;
      throw e;
    };
    if (typeof group !== 'string' || !/^[A-Za-z]+$/.test(group) || group.length !== choices.length)
      error();
    const ids = choices.map((row, j) => {
      const o = row.choices[letters.indexOf(group[j].toUpperCase())];
      if (!o) error();
      return o.id;
    });
    const state = Object.fromEntries(task.fields.map((f, j) => [f.id, ids[j]]));
    const action = task.actions.length === 1 ? task.actions[0].id : ids.at(-1);
    return pack(task, state, action);
  }

  // Accept just the answer token or our own plain URL. Never follow a pasted link.
  function gradeLine(value, lang = 'en') {
    const fail = () => {
      throw Error('Expected one complete License to Click answer line');
    };
    if (typeof value !== 'string' || value.length > 512) fail();
    let line = value.trim();
    if (line.startsWith(canonical)) {
      const [url, fragment, ...rest] = line.split('#');
      if (
        rest.length ||
        ![canonical, canonical + '?lang=en', canonical + '?lang=zh'].includes(url) ||
        !fragment
      )
        fail();
      line = fragment;
    } else if (line.startsWith('#')) line = line.slice(1);
    const [kind, number, ...groups] = line.split('.');
    if (kind !== prefix || !/^[1-9]\d{0,4}$/.test(number)) fail();
    const seed = Number(number);
    const tasks = exam(seed, lang);
    if (groups.length !== tasks.length) fail();
    const codes = tasks.map((task, i) => decodeTask(task, groups[i], i + 1));
    return { mode: 'chat', ...review(seed, codes, lang) };
  }

  const api = { paper, taskText, answerRows, decodeTask, gradeLine, prefix, canonical };
  if (isNode) module.exports = api;
  else root.LTCSheet = api;
})(globalThis);
