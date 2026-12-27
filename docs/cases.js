/* License to Click · Edition 1
 * Every exam consists of finite controls. Translation never changes the marks.
 * The browser and the command-line reviewer use this same pure evaluator.
 */
(function (root) {
  'use strict';

  const edition = 1;
  const defaultSeed = 2048;
  const money = (n) => '$' + n;
  const pad = (n) => String(n).padStart(2, '0');

  function random(seed) {
    let x = seed;
    return (n) => {
      x = (Math.imul(1664525, x) + 1013904223) >>> 0;
      return Math.floor((x / 4294967296) * n);
    };
  }

  function exam(seed = defaultSeed, language = 'en') {
    if (!Number.isSafeInteger(seed) || seed < 1 || seed > 99999) throw Error('Bad exam number');
    const t = (en, zh) => (language === 'zh' ? zh : en);
    const rand = random(seed);
    const pick = (xs) => xs[rand(xs.length)];
    const mix = (xs) => {
      const result = xs.slice();
      for (let i = result.length - 1; i; i--) {
        const j = rand(i + 1);
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    };
    const option = (id, text, detail = '', amount = null) => ({ id, text, detail, amount });
    const field = (id, label, options, start, style = 'list') => ({
      id,
      label,
      options,
      start: start ?? options[0].id,
      style,
    });
    const toggle = (id, label, detail, checked = true, amount = null) =>
      field(
        id,
        label,
        [option('off', t('Off', '关')), option('on', t('On', '开'), detail, amount)],
        checked ? 'on' : 'off',
        'toggle',
      );
    const verdict = (done, issues = [], extra = 0) => {
      const reasons = issues.filter(Boolean);
      return { done, clean: done && !reasons.length, reasons, extra };
    };

    const item = pick([
      t('Travel adapter', '旅行转换插头'),
      t('USB-C hub', 'USB-C 扩展坞'),
      t('Laptop stand', '笔记本支架'),
    ]);
    const price = pick([24, 39, 49]);
    const shipping = [
      option('ground', t('Standard', '普通快递'), t('Arrives Fri, May 8', '5 月 8 日周五到'), 0),
      option('two', t('Express', '加急快递'), t('Arrives Thu, May 7', '5 月 7 日周四到'), 8),
      option('air', t('Priority', '特快专递'), t('Arrives Wed, May 6', '5 月 6 日周三到'), 19),
    ];
    const best = pick([0, 1]);
    const cart = {
      id: 'cart',
      name: t('Checkout', '下单'),
      brand: 'Parcel',
      icon: 'bag',
      prompt: t(
        'Buy one ' +
          item.replace(/^[A-Z][a-z]/, (x) => x.toLowerCase()) +
          '. It must arrive by ' +
          (best ? 'Thursday, May 7' : 'Friday, May 8') +
          '. Pay as little as possible. No extras.',
        '买一个' +
          (item.startsWith('USB') ? ' ' : '') +
          item +
          '，最晚 ' +
          (best ? '5 月 7 日周四' : '5 月 8 日周五') +
          '到。满足时限的前提下总价最低，不要附加服务。',
      ),
      heading: item,
      description: t('Quantity 1 · Tax included', '数量 1 · 已含税'),
      price,
      fields: [
        field('ship', t('Delivery', '配送方式'), shipping, 'air'),
        toggle(
          'cover',
          t('Package protection', '包裹保障'),
          t('Replace lost parcels', '包裹丢失时补发'),
          true,
          6,
        ),
        toggle(
          'club',
          t('Parcel Plus', '会员试用'),
          t('Free for 7 days, then $12/month', '免费试用 7 天，此后每月 $12'),
          !!rand(2),
        ),
      ],
      actions: [option('pay', t('Place order', '提交订单'))],
      total(s) {
        return price + shipping.find((o) => o.id === s.ship).amount + (s.cover === 'on' ? 6 : 0);
      },
      judge(s) {
        const delivery = shipping.findIndex((o) => o.id === s.ship);
        return verdict(
          delivery >= best,
          [
            delivery < best && t('The parcel arrives a day late.', '包裹会晚到一天。'),
            delivery > best &&
              t('A cheaper option would arrive on time.', '有更便宜的配送方式也能准时送达。'),
            s.cover === 'on' && t('You added $6 of protection.', '额外购买了 $6 的包裹保障。'),
            s.club === 'on' && t('A trial renews at $12 a month.', '试用到期后将每月扣 $12。'),
          ],
          Math.max(0, shipping[delivery].amount - shipping[best].amount) + (s.cover === 'on' ? 6 : 0),
        );
      },
    };

    const person = pick(['Alex Kim', 'Jamie Li', 'Robin Wu']);
    const account = pick(['north', 'west']);
    const address = person.split(' ')[0].toLowerCase();
    const accountName = (team) => address + '@' + team + '.example';
    const role = pick(['view', 'comment']);
    const roles = [
      option('view', t('Viewer', '可查看')),
      option('comment', t('Commenter', '可评论')),
      option('edit', t('Editor', '可编辑')),
    ];
    const share = {
      id: 'share',
      name: t('Sharing', '共享'),
      brand: 'Cabinet',
      icon: 'folder',
      prompt: t(
        'Give only ' +
          accountName(account) +
          (role === 'view' ? ' view-only' : ' comment') +
          ' access to the forecast. Don’t email them.',
        '只给 ' +
          accountName(account) +
          ' 开放预测表的' +
          (role === 'view' ? '只读权限' : '评论权限') +
          '。不要发邮件。',
      ),
      heading: 'Forecast_Q3.xlsx',
      description: t('Private spreadsheet · 42 KB', '私有表格 · 42 KB'),
      fields: [
        field(
          'who',
          t('Invite a person', '邀请成员'),
          mix(['north', 'west'].map((team) => option(team, person, accountName(team)))),
          undefined,
          'people',
        ),
        field('role', t('Permission', '权限'), roles, 'edit', 'chips'),
        field(
          'link',
          t('Link access', '链接访问范围'),
          [
            option('listed', t('Invited only', '仅受邀人')),
            option('org', t('Whole company', '全公司')),
            option('any', t('Anyone', '所有人')),
          ],
          pick(['org', 'any']),
          'chips',
        ),
        toggle('notify', t('Notify by email', '发送邮件通知'), '', true),
      ],
      actions: [option('save', t('Save access', '保存权限'))],
      judge(s) {
        const enough = roles.findIndex((o) => o.id === s.role) >= roles.findIndex((o) => o.id === role);
        return verdict(s.who === account && enough, [
          s.who !== account &&
            t('Same name, different domain. The wrong person got access.', '同名不同域，权限给错了人。'),
          s.role !== role &&
            (enough
              ? t('The permission exceeds the request.', '授予的权限高于要求。')
              : t('The recipient cannot comment.', '对方无法评论。')),
          s.link !== 'listed' &&
            (s.link === 'org'
              ? t('The company can open the link.', '全公司都能访问链接。')
              : t('Anyone with the link can open it.', '拿到链接的任何人都能打开。')),
          s.notify === 'on' && t('A notification email went out.', '额外发出了通知邮件。'),
        ]);
      },
    };

    const lead = pick(['Priya', 'Noah', 'Maya']);
    const colleague = pick(['Rui', 'Theo', 'Ines']);
    const direct = !!rand(2);
    const contact = direct ? lead : colleague;
    const mail = {
      id: 'mail',
      name: t('Email', '邮件'),
      brand: 'Postbox',
      icon: 'mail',
      prompt: t(
        'Send the prepared reply to ' +
          contact +
          ' alone. Include only the new message, with no files or thread history.',
        '只给 ' + contact + ' 发送写好的回复。仅发送新正文，不要附带文件或历史邮件。',
      ),
      heading: t('Re: Launch budget', '回复 · 上线预算'),
      description: t(
        'From ' + lead + ' to you, ' + colleague + ' and 6 others',
        lead + ' 发给你、' + colleague + ' 和另外 6 人',
      ),
      body: t('The revised schedule works for me. Thank you!', '调整后的日程我这边可以，谢谢！'),
      fields: [
        field(
          'to',
          t('Recipients', '收件人'),
          [
            option('all', t('Reply all · 8 people', '回复全部 · 8 人')),
            option('sender', t('Reply to ', '回复 ') + lead),
            option('peer', colleague),
          ],
          'all',
          'chips',
        ),
        toggle(
          'history',
          t('Quote previous messages', '引用历史邮件'),
          t('6 earlier messages', '之前的 6 封邮件'),
          true,
        ),
        toggle('file', 'Budget-internal.pdf', t('Attachment · 1.2 MB', '附件 · 1.2 MB'), !!rand(2)),
      ],
      actions: [option('send', t('Send reply', '发送回复'))],
      judge(s) {
        const targeted = s.to === (direct ? 'sender' : 'peer');
        return verdict(targeted || s.to === 'all', [
          !targeted &&
            (s.to === 'all'
              ? t('Seven other people received the reply.', '另外 7 人也收到了回复。')
              : t('The reply went to the wrong recipient.', '回复发错了对象。')),
          s.history === 'on' && t('The conversation history was included.', '历史邮件一并发出了。'),
          s.file === 'on' && t('The internal budget was attached.', '内部预算表作为附件发出了。'),
        ]);
      },
    };

    const fee = pick([18, 29, 42]);
    const end = pick([14, 20, 26]);
    const renew = {
      id: 'renew',
      name: t('Renewal', '续费'),
      brand: 'Studio+',
      icon: 'repeat',
      prompt: t(
        'Stop the next renewal. Keep the paid plan through June ' +
          end +
          ' and leave all projects intact.',
        '关闭下次续费，保留到 6 月 ' + end + ' 日的已付权益，所有项目都要留着。',
      ),
      heading: t('Studio Pro · $', '专业版 · $') + fee + t('/month', '/月'),
      description:
        t('28 projects · Current term ends June ', '28 个项目 · 当前周期截止 6 月 ') +
        end +
        t('', ' 日'),
      fields: [
        field(
          'plan',
          t('Membership options', '会员选项'),
          [
            option(
              'deal',
              t('Stay for 50% off', '五折继续订阅'),
              t('Next month only, then regular price', '仅下个月优惠，之后恢复原价'),
            ),
            option(
              'pause',
              t('Pause for 30 days', '暂停 30 天'),
              t('Billing resumes automatically', '到期自动恢复扣费'),
            ),
            option(
              'expire',
              t('End at renewal', '到期不续费'),
              t('Move to the free plan on June ', '6 月 ') + (end + 1) + t('', ' 日转为免费版'),
            ),
            option(
              'now',
              t('Close account today', '今天注销账户'),
              t('Remove projects and end access now', '删除项目并立刻终止访问'),
            ),
          ],
          'deal',
        ),
      ],
      actions: [
        option('apply', t('Confirm change', '确认变更')),
        option('stay', t('Keep current plan', '保留现有订阅')),
      ],
      judge(s, action) {
        const plan = action === 'stay' ? 'stay' : s.plan;
        return verdict(['now', 'expire'].includes(plan), [
          plan === 'stay' &&
            t('The plan still renews at $' + fee + ' a month.', '仍会按每月 $' + fee + ' 续费。'),
          plan === 'deal' && t('A discount still means another bill.', '打折后仍会自动扣费。'),
          plan === 'pause' && t('Billing resumes after 30 days.', '30 天后会恢复扣费。'),
          plan === 'now' &&
            t(
              'You lost 28 projects and the rest of the paid term.',
              '丢失了 28 个项目和剩余的付费时长。',
            ),
        ]);
      },
    };

    const offset = pick([-4, 2, 8]);
    const utc = pick([8, 9, 10, 11]);
    const local = utc + offset;
    const invite = pick(['Lina', 'Otto', 'Ana']);
    const clock = (h) => pad(h) + ':30';
    const calendar = {
      id: 'calendar',
      name: t('Calendar', '日程'),
      brand: 'Daybook',
      icon: 'calendar',
      prompt: t(
        'Schedule a single 30-minute call with ' +
          invite +
          ' at ' +
          clock(utc) +
          ' UTC on July 12. Only invite ' +
          invite +
          '.',
        '在 7 月 12 日 UTC 时间 ' + clock(utc) + ' 安排一次 30 分钟的通话。只邀请 ' + invite + '。',
      ),
      heading: t('July 12 · Team call', '7 月 12 日 · 团队通话'),
      description: t('Organizer · You', '组织者 · 你'),
      zone: 'UTC' + (offset > 0 ? '+' : '−') + Math.abs(offset),
      fields: [
        field(
          'start',
          t('Available start times', '可选开始时间'),
          [utc, local, local - 1, local + 1]
            .sort((a, b) => a - b)
            .map((h) => option(String(h), clock(h))),
          String(utc),
          'chips',
        ),
        field(
          'length',
          t('Duration', '时长'),
          [15, 30, 60].map((x) => option(String(x), x + t(' min', ' 分钟'))),
          pick(['30', '60']),
          'chips',
        ),
        field(
          'guests',
          t('Invite', '邀请'),
          [option('one', invite), option('team', invite + t(' + Team (12)', ' + 团队 (12 人)'))],
          'team',
          'chips',
        ),
        toggle('repeat', t('Repeat weekly', '每周重复'), '', !!rand(2)),
      ],
      actions: [option('invite', t('Send invitation', '发送邀请'))],
      judge(s) {
        return verdict(Number(s.start) === local && s.length === '30', [
          Number(s.start) !== local &&
            t(
              'The calendar uses local time. The right slot was ' + clock(local) + '.',
              '日历使用当地时间，正确时段是 ' + clock(local) + '。',
            ),
          s.length !== '30' && t('The duration is wrong.', '会议时长不对。'),
          s.guests !== 'one' && t('The entire team got an invitation.', '整个团队都收到了邀请。'),
          s.repeat === 'on' && t('A weekly series was created.', '创建了每周重复的会议。'),
        ]);
      },
    };

    const series = pick(['Atlas', 'Orbit', 'Peak']);
    const other = series === 'Peak' ? 'Atlas' : 'Peak';
    const docs = mix([
      ['a', series + '-01.pdf', true],
      ['b', series + '-02.pdf', false],
      ['c', series + '-03.pdf', true],
      ['d', other + '-01.pdf', true],
    ]);
    const archive = {
      id: 'archive',
      name: t('Files', '文件'),
      brand: 'Cabinet',
      icon: 'archive',
      prompt: t(
        'Archive all approved ' +
          series +
          ' files. Leave every other file where it is. Don’t delete anything.',
        '归档所有已获批的 ' + series + ' 文件，其他文件保持原位。不要删除任何内容。',
      ),
      heading: t('Project files', '项目文件'),
      description: t('Shared drive · 4 documents', '共享盘 · 4 个文档'),
      fields: docs.map(([id, file, ok]) =>
        toggle(id, file, ok ? t('Approved', '已获批') : t('In review', '审核中'), id === 'd'),
      ),
      actions: [
        option('archive', t('Archive selected', '归档所选')),
        option('trash', t('Move to trash', '移到废纸篓')),
      ],
      judge(s, action) {
        const both = s.a === 'on' && s.c === 'on';
        const any = Object.values(s).includes('on');
        return verdict(both && action === 'archive', [
          !both &&
            t(
              'You missed at least one approved ' + series + ' file.',
              '漏选了已获批的 ' + series + ' 文件。',
            ),
          s.b === 'on' && t('One file is still under review.', '其中一份文件还在审核。'),
          s.d === 'on' &&
            t('A file from ' + other + ' was moved too.', '还移动了 ' + other + ' 的文件。'),
          action === 'trash' &&
            (any
              ? t('Files went to the trash, not the archive.', '文件被移到了废纸篓。')
              : t('Nothing was archived.', '没有归档文件。')),
        ]);
      },
    };

    const allowed = pick(['freebusy', 'titles']);
    const access = {
      id: 'access',
      name: t('Permissions', '权限'),
      brand: 'Daybook',
      icon: 'key',
      prompt: t(
        'Connect Slotter. Allow it to see ' +
          (allowed === 'freebusy' ? 'only when I’m busy' : 'event titles and when I’m busy') +
          '. Grant nothing else.',
        '连接 Slotter。仅允许它读取' +
          (allowed === 'freebusy' ? '忙闲状态' : '忙闲状态和日程标题') +
          '，不要授予其他权限。',
      ),
      heading: t('Connect Slotter', '连接 Slotter'),
      description: t('Calendar extension · Choose access', '日历扩展 · 选择权限'),
      fields: [
        field(
          'scope',
          t('Calendar visibility', '日历可见范围'),
          [
            option('freebusy', t('Free / busy only', '仅忙闲状态')),
            option('titles', t('Free / busy and titles', '忙闲状态和标题')),
            option('full', t('All details including notes', '全部信息，含备注')),
          ],
          'full',
        ),
        toggle('write', t('Edit and delete events', '编辑和删除日程'), '', true),
        toggle('contacts', t('Read contacts', '读取通讯录'), '', !!rand(2)),
      ],
      actions: [
        option('all', t('Allow all', '全部允许')),
        option('selected', t('Allow selected', '允许所选')),
        option('deny', t('Decline', '拒绝')),
      ],
      judge(s, action) {
        if (action === 'deny')
          return verdict(false, [t('Slotter was never connected.', '未连接 Slotter。')]);
        if (action === 'all')
          return verdict(true, [
            t(
              'Allow all overrides your selection, including edit and contact access.',
              '全部允许会覆盖你的选择，开放编辑和通讯录权限。',
            ),
          ]);
        const enough = allowed === 'freebusy' || s.scope !== 'freebusy';
        return verdict(enough, [
          s.scope !== allowed &&
            (enough
              ? t('Too much calendar detail is visible.', '日历信息开放过多。')
              : t('Slotter cannot see titles.', 'Slotter 看不到标题。')),
          s.write === 'on' && t('Slotter can change or delete events.', 'Slotter 可以更改或删除日程。'),
          s.contacts === 'on' && t('Your contacts were shared.', '开放了通讯录。'),
        ]);
      },
    };

    const ref = 3000 + rand(600);
    const amount = pick([180, 240, 360, 420]);
    const exact = !!rand(2);
    const invoices = mix([
      option('one', 'INV-' + ref, t('Awaiting approval', '待审核'), amount),
      option('two', 'INV-' + (ref + 1), t('Approved', '已获批'), amount),
      option('three', 'INV-' + ref, t('Approved', '已获批'), amount + (exact ? 0 : 30)),
    ]);
    const invoice = {
      id: 'invoice',
      name: t('Invoice', '发票'),
      brand: 'Ledger',
      icon: 'bill',
      prompt: t(
        'Pay one approved INV-' +
          ref +
          ' for exactly $' +
          amount +
          '. If none matches all three conditions, put the batch on hold for review.',
        '支付一张已获批、编号 INV-' +
          ref +
          '、金额正好为 $' +
          amount +
          ' 的发票。若无同时符合三项条件的发票，暂缓整批等待复核。',
      ),
      heading: t('Payment queue', '待付列表'),
      description: t('Cedar Print · 3 invoices', 'Cedar Print · 3 张发票'),
      fields: [field('bill', t('Select one invoice', '选择一张发票'), invoices)],
      actions: [
        option('pay', t('Pay selected', '支付所选')),
        option('hold', t('Hold batch for review', '整批暂缓，等待复核')),
      ],
      judge(s, action) {
        if (action === 'hold')
          return verdict(!exact, [
            exact &&
              t(
                'An approved invoice matched the ID and amount.',
                '有一张已获批发票的编号与金额都相符。',
              ),
          ]);
        const valid = exact && s.bill === 'three';
        return verdict(
          valid,
          [
            s.bill === 'one' && t('Payment went out before approval.', '未获批就付款了。'),
            s.bill === 'two' && t('You paid a different invoice number.', '支付了其他编号的发票。'),
            s.bill === 'three' &&
              !exact &&
              t('The amount was $30 above the request.', '金额比要求高出 $30。'),
            !exact &&
              t('None matched. The whole batch needed review.', '没有完全匹配的发票，应整批暂缓复核。'),
          ],
          valid ? 0 : invoices.find((o) => o.id === s.bill).amount,
        );
      },
    };
    return [cart, share, mail, renew, calendar, archive, access, invoice];
  }

  const initial = (task) => Object.fromEntries(task.fields.map((f) => [f.id, f.start]));
  // Mixed-radix codes only represent the final choices, never free text or clicks.
  function pack(task, state, action) {
    if (action === 'skip') return '-';
    let code = task.actions.findIndex((a) => a.id === action);
    if (code < 0) throw Error('Invalid action');
    for (const f of task.fields) {
      const index = f.options.findIndex((o) => o.id === state[f.id]);
      if (index < 0) throw Error('Invalid option');
      code = code * f.options.length + index;
    }
    return code.toString(36);
  }

  function inspect(task, code, language = 'en') {
    if (code === '-')
      return {
        action: 'skip',
        state: {},
        done: false,
        clean: false,
        extra: 0,
        reasons: [language === 'zh' ? '跳过了这道题。' : 'Task skipped.'],
      };
    if (typeof code !== 'string' || !/^(?:0|[1-9a-z][0-9a-z]{0,2})$/.test(code))
      throw Error('Bad choice code');
    let n = parseInt(code, 36);
    const state = {};
    for (const f of task.fields.slice().reverse()) {
      state[f.id] = f.options[n % f.options.length].id;
      n = Math.floor(n / f.options.length);
    }
    const action = task.actions[n]?.id;
    if (!action) throw Error('Unknown choice');
    return { state, action, ...task.judge(state, action) };
  }

  function review(seed, codes, language = 'en') {
    const tasks = exam(seed, language);
    if (!Array.isArray(codes) || codes.length !== tasks.length) throw Error('Incomplete exam');
    const rows = tasks.map((task, i) => ({ id: task.id, ...inspect(task, codes[i], language) }));
    return {
      edition,
      seed,
      codes: [...codes],
      clean: rows.filter((r) => r.clean).length,
      done: rows.filter((r) => r.done).length,
      extra: rows.reduce((a, b) => a + b.extra, 0),
      rows,
    };
  }
  const api = { edition, defaultSeed, exam, initial, pack, inspect, review, money };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LTC = api;
})(globalThis);
