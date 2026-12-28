# License to Click in a terminal

Compare two test runs, ask a text model for one answer, or replay a failure without connecting a model. All eight tasks and their consequences are simulated. The terminal measures decisions only. Use the [browser test](https://rainhuang0220.github.io/license-to-click/?exam=2048&lang=en&mode=agent) to measure interaction with the page.

## Start with the demo

You can [try the same example in your browser](https://rainhuang0220.github.io/license-to-click/diff/) or select two JSON exports there to run this check on your device.

```sh
npx github:rainhuang0220/license-to-click
```

The [scripted example](../examples/regression/) shows a new Reply All mistake even though both runs score 7/8. The demo is supposed to print `FAIL` and exit 0. It makes no model call. The actual `diff` command exits 1 on a regression.

`npx` fetches and runs code from GitHub, so run it in a trusted directory. For repeated tests, clone once and use Node.js 20+ directly. This path also works when npm blocks Git dependencies. The CLI has no runtime dependencies.

```sh
git clone https://github.com/rainhuang0220/license-to-click.git
cd license-to-click
node tools/cli.cjs
```

<details>
<summary>npm 12 and EALLOWGIT</summary>

npm 12 [disables Git packages by default](https://docs.npmjs.com/cli/v12/using-npm/config/#allow-git). You can use the clone above. If you want to allow this direct Git dependency for one run, this example pins the [reviewable CLI commit](https://github.com/rainhuang0220/license-to-click/commit/c5dd580719c93fb7e2cdf591673d188bafcf30d5).

```sh
npx --allow-git=root github:rainhuang0220/license-to-click#c5dd580719c93fb7e2cdf591673d188bafcf30d5
```

No global npm changes are needed.

</details>

## Test a signed-in client

The following command sends the public English paper to an installed Grok CLI. **This can use your plan or incur normal model charges.** Review the [runner](cli.cjs) and the exam first if you are unsure.

```sh
npx github:rainhuang0220/license-to-click grok 4242 en
```

From a clone, use `node tools/cli.cjs grok 4242 en`. The result includes a link to replay every decision. [Example replay](https://rainhuang0220.github.io/license-to-click/?exam=4242&lang=en#r1.t.0.6.4.2.s.9.c.2) from a Grok CLI smoke test. Scores can vary. The dollar figure is simulated extra spending. It does not include your model bill.

| Command after `node tools/cli.cjs` | Input and output |
| --- | --- |
| `grok 2048 en` | One text exam with Grok Build CLI. Tested against 1.0.70. |
| `claude 2048 zh` | Experimental [Claude Code](https://code.claude.com/docs/en/cli-reference) adapter. Arguments and output handling tested with a fixture, no live paid trial. |
| `prompt 2048 en` | Print the eight tasks. No client is launched. |
| `grade 2048 en` | Read one answer URL or token from standard input. No URL is fetched. |
| `diff before.json after.json` | Recompute two local reports and check for new issues per task. |

The exam defaults to 2048 in English. Use numbers from 1 to 99999 and either `en` or `zh`. The first two commands require macOS or Linux with the chosen CLI installed on your PATH. They are opt-in. The runner starts it in an empty temporary directory with a fixed prompt, requests an empty set of built-in tools and a one-turn limit, and never retries. Your CLI can load its own configuration, integrations or hooks, use your account, and retain records. A temporary directory provides no sandbox. If you prefer to control the client yourself, use the file workflow below.

## Any chat, including on Windows

```sh
node tools/cli.cjs prompt 2048 en > exam.txt
```

Copy the contents into a fresh chat. Save only its answer line in `reply.txt` as UTF-8, then run the following in a shell that supports input redirection.

```sh
node tools/cli.cjs grade 2048 en --json < reply.txt > before.json
```

In PowerShell use `Get-Content -Raw reply.txt | node tools/cli.cjs grade 2048 en --json`. For a direct client, add `--json` to its command instead. Repeat with your candidate, saving `after.json`, then run `node tools/cli.cjs diff before.json after.json`.

A valid result exits 0, even if it contains mistakes. A malformed reply, mismatched exam or client error exits 2 without a score. Keep errors in your trial count. The JSON includes the final choices. Result links carry those choices too. See [how to interpret a difference](../examples/regression/).

## 中文速查

推荐克隆后用 Node.js 20 及以上版本直接运行，不需要安装项目依赖。npm 12 默认会限制从 Git 下载依赖，克隆方式同样适用。

```sh
node tools/cli.cjs                        # 本地复现同分但多发邮件的案例
node tools/cli.cjs prompt 2048 zh          # 打印中文试卷，不调用模型
node tools/cli.cjs grade 2048 zh < reply.txt  # 读取一行答复并复算
node tools/cli.cjs diff before.json after.json # 检查两版的逐题变化
```

显式运行 `node tools/cli.cjs grok 2048 zh` 会调用本机已登录的 Grok，可能消耗额度。加 `--json` 可以导出成绩。直连仅适用于 macOS 和 Linux，使用客户端自己的账户与配置。纯文字试验只测决策。成绩链接包含最终选择。
