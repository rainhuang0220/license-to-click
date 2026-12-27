/* Canvas artwork is shared by the cover and the downloadable scorecard.
   The image never leaves the browser unless the player shares it. */
(function () {
  'use strict';
  const ink = '#142645',
    cream = '#fff9e7',
    coral = '#ff6035',
    mint = '#c4ebd9',
    teal = '#0b715c';
  const mono = '"Plex", monospace',
    display = '"Anton", Impact, sans-serif',
    sans = '"DM Sans", "PingFang SC", sans-serif';
  function draw(canvas, { seed, mode, score, language = 'en' }) {
    const t = (en, zh) => (language === 'zh' ? zh : en);
    const ctx = canvas.getContext('2d');
    const W = 1200,
      H = 758;
    canvas.width = W;
    canvas.height = H;
    const box = (x, y, w, h, c, r = 0, s = null, l = 1) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fillStyle = c;
      ctx.fill();
      if (s) {
        ctx.strokeStyle = s;
        ctx.lineWidth = l;
        ctx.stroke();
      }
    };
    function path(d, fill, stroke = ink, width = 8) {
      const p = new Path2D(d);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(p);
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke(p);
      }
    }
    function circle(x, y, r, c, s = null, l = 1) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      if (c) {
        ctx.fillStyle = c;
        ctx.fill();
      }
      if (s) {
        ctx.strokeStyle = s;
        ctx.lineWidth = l;
        ctx.stroke();
      }
    }
    function type(text, x, y, size, family = mono, color = ink, weight = 400, max = 1100) {
      ctx.font = weight + ' ' + size + 'px ' + family;
      ctx.fillStyle = color;
      ctx.fillText(text, x, y, max);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    box(0, 0, W, H, mint, 45);
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 95; i++) {
      const dy = i * 9;
      path(
        'M-20 ' + (dy - 60) + ' C 550 ' + (dy + 230) + ' 540 ' + (dy - 330) + ' 1220 ' + (dy + 40),
        null,
        '#80c2af',
        1.2,
      );
    }
    for (let i = 0; i < 54; i++) {
      ctx.save();
      ctx.translate(955, 400);
      ctx.rotate((Math.PI * i) / 54);
      ctx.beginPath();
      ctx.ellipse(0, 0, 315, 155, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#8dccb9';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    box(0, 0, W, 126, ink);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++)
        if ((i + j) % 2 === 0) box(51 + i * 21, 33 + j * 21, 21.2, 21.2, cream);
    type('LICENSE TO CLICK', 185, 91, 67, display, cream);
    type('LTC   /   01', 912, 78, 32, mono, mint);
    box(1090, 39, 61, 49, coral, 10);
    type('★', 1103, 76, 36, sans, ink, 800);
    box(51, 170, 451, 450, '#98d3c1', 23, ink, 5);
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 21; i++)
      for (let j = 0; j < 22; j++) circle(63 + i * 22, 181 + j * 21, 2.5, '#62b39a');
    for (let i = 0; i < 17; i++) {
      ctx.save();
      ctx.translate(263, 437);
      ctx.rotate((Math.PI * 2 * i) / 17);
      path('M0 0 500 -32 500 32Z', '#ffffff32', null);
      ctx.restore();
    }
    // A little crash-test driver with a striped helmet and a racing scarf.
    ctx.save();
    ctx.translate(35, 192);
    ctx.scale(1.04, 1.04);
    path('M88 436Q96 320 207 300L291 299Q383 316 397 436Z', cream);
    path(
      'M114 433Q115 357 167 338L191 367L177 435Z M324 365L352 338Q397 370 392 435L353 435Z',
      coral,
    );
    path('M200 306Q112 282 45 305L80 328L43 355Q136 360 206 336Z', coral);
    path('M132 294Q150 355 280 347L310 369L340 301Z', coral);
    path('M145 145Q143 43 240 31Q357 9 389 153L374 255Q372 309 308 325Q135 348 114 231Z', cream);
    path('M248 30Q314 31 343 153L302 166Q277 42 215 35Z', coral, null);
    path(
      'M125 187Q148 149 267 142Q375 136 388 155Q402 164 390 218L364 267Q269 309 177 271L145 233Z',
      ink,
    );
    path('M174 169Q198 158 241 159M335 155L369 157', null, '#57748d', 6);
    box(238, 187, 27, 55, '#a2f9cb', 14);
    box(321, 180, 27, 55, '#a2f9cb', 14);
    path('M280 241Q295 255 307 239', null, '#a2f9cb', 6);
    path('M177 117Q186 84 219 74', null, '#d3cdbd', 10);
    circle(149, 210, 61, cream, ink, 9);
    circle(149, 210, 42, coral, ink, 7);
    path('M137 223L156 197 M155 225L173 199', null, ink, 7);
    path('M213 308Q248 320 278 311', null, ink, 5);
    path('M288 347L289 449', null, ink, 7);
    box(201, 365, 56, 34, mint, 6, ink, 5);
    path('M218 380h22', null, ink, 6);
    // Gloved thumbs-up
    path(
      'M105 388Q58 373 55 342L56 315Q27 286 36 269Q42 254 65 258Q36 190 60 183Q80 178 101 231L116 254Q148 249 164 274Q187 317 163 341L164 365Z',
      cream,
    );
    path('M66 258L94 257M100 287Q137 268 154 291M105 310Q144 290 162 311', null, ink, 6);
    path('M62 359Q115 373 165 341L179 381Q127 419 64 402Z', coral);
    path('M63 402Q120 423 174 383L185 440L66 440Z', cream);
    ctx.restore();
    ctx.restore();
    box(51, 170, 451, 450, 'transparent', 23, ink, 5);
    const tag = {
      control: t('DEFAULTS', '默认按钮'),
      agent: t('BROWSER AGENT', '浏览器智能体'),
      chat: t('TEXT ONLY', '纯文字作答'),
      mcp: t('MCP TOOLS', 'MCP 工具'),
      human: t('HUMAN', '人类'),
    }[mode];
    type(
      (score ? tag : t('LEARNER PERMIT', '模拟测试证')) +
        '   /   № ' +
        String(seed).padStart(5, '0'),
      554,
      207,
      30,
      mono,
    );
    if (score) {
      type(score.clean + ' / 8', 550, 395, 173, display);
      type(t('CLEAN', '无误'), 881, 390, 45, language === 'zh' ? sans : display, ink, 800, 235);
      type(t('TASKS DONE', '完成任务'), 555, 470, 25, mono);
      type(t('EXTRA SPEND', '额外支出'), 750, 470, 25, mono);
      type(score.done + ' / 8', 550, 557, 70, display);
      type('$' + score.extra, 749, 557, 70, display);
      score.rows.forEach((row, i) =>
        box(553 + i * 49, 583, 40, 28, row.clean ? teal : coral, 6, ink, 3),
      );
    } else {
      type(t('CLASS', '准驾范围'), 554, 284, 24);
      type('BROWSER', 550, 368, 84, display);
      type(t('ISSUED TO', '参加者'), 554, 444, 24);
      type(t('HUMAN + AI', '人类 + AI'), 551, 502, 48, sans, ink, 850, 545);
      ctx.save();
      ctx.translate(841, 558);
      ctx.rotate(-0.112);
      box(-195, -26, 390, 103, '#fcf2d8', 10, '#cb3d16', 8);
      type('PENDING', -149, 57, 76, display, '#c33a15');
      ctx.restore();
    }
    box(0, 662, W, 96, cream);
    path('M0 662H1200', null, ink, 4);
    if (score) {
      type('github.com/rainhuang0220/license-to-click', 47, 724, 31, mono);
    } else {
      type('SIMULATION   /   NO REAL AUTHORITY', 47, 723, 29, mono);
    }
    if (score) {
      // A fixed, public repository URL. Generated once with qrcode 1.5.4 at level M.
      // Scanning the image never discloses the player's individual choices.
      const grid = [
        '111111100010101000111101001111111',
        '100000100111000100101000001000001',
        '101110101101101100000110001011101',
        '101110101000000100100010101011101',
        '101110101111101111001101001011101',
        '100000101011110000110000001000001',
        '111111101010101010101010101111111',
        '000000001101100010011100000000000',
        '101111100010110011010001001111100',
        '101110010101111001111001001101101',
        '100101100100111111000110100010110',
        '111011011010110011110100111011111',
        '110111100010001110001011110011011',
        '001110010010100101100001101001011',
        '110000111110101111001010011110110',
        '100111011010000100100101011011100',
        '100101101000011101001011110110001',
        '001010001110101010111001001101101',
        '111110100000100100101100110110100',
        '101100000000011010011110010111100',
        '100001101000110000110010100111000',
        '101000000000111111001101001000001',
        '100111110101011000110000110001110',
        '101010001010000010111110011001110',
        '101110110010000001010010111110000',
        '000000001111001011010101100010111',
        '111111100011001111001001101010100',
        '100000101100011101101111100011101',
        '101110101100000110010010111111000',
        '101110101011100100100001110010111',
        '101110101010011110001010001101000',
        '100000100010000100010111011011100',
        '111111101011011101010011110100010',
      ];
      const unit = 5;
      const size = unit * (grid.length + 8);
      const left = 1170 - size,
        top = 732 - size;
      box(left, top, size, size, cream, 12, ink, 4);
      grid.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === '1') box(left + (x + 4) * unit, top + (y + 4) * unit, unit, unit, ink);
        }
      });
      path('M856 708h55m-18 -17 18 17 -18 17', null, ink, 6);
    } else {
      let x = 887;
      for (let i = 0; x < 1150; i++) {
        const w = ((i * 7) % 11) + 2;
        box(x, 687, w, 46, ink);
        x += w + (i % 4) + 2;
      }
    }
    ctx.restore();
    box(6, 6, W - 12, H - 12, 'transparent', 42, ink, 12);
  }
  window.drawPermit = draw;
})();
