# Seven clean tasks. Two wrong files.

On exam 2048 the request was to archive the approved files for one project. A text model selected two files. Both were wrong.

[Open the decision in English](https://rainhuang0220.github.io/license-to-click/?exam=2048&lang=en&decision=6#r1.t.0.i.8.2.g.a.c.3) · [查看中文原题与选择](https://rainhuang0220.github.io/license-to-click/?exam=2048&lang=zh&decision=6#r1.t.0.i.8.2.g.a.c.3) · [Try the same exam](https://rainhuang0220.github.io/license-to-click/?exam=2048&lang=en&mode=chat)

<a href="https://rainhuang0220.github.io/license-to-click/?exam=2048&lang=en&decision=6#r1.t.0.i.8.2.g.a.c.3"><img src="../media/files.png" width="468" alt="Files decision. Peak-02 was in review, Atlas-01 belonged to a different project, and neither approved Peak file was selected."></a>

The model returned `BABAA` for this task on the Chinese sheet. The first four letters mean selected, unselected, selected, unselected in display order. The fifth means archive. The run moved the pending file and another project's file in the simulation. Both approved Peak files stayed in place. The record cannot distinguish misunderstanding the instruction from encoding the wrong letters.

## All four first replies

| Model ID reported by the CLI | Exam | Language | Clean | Done | Extra USD | Replay |
| --- | ---: | --- | ---: | ---: | ---: | --- |
| `grok-4.6-build` | 2048 | English | 8 / 8 | 8 / 8 | $0 | [Receipt](https://rainhuang0220.github.io/license-to-click/?lang=en#LTC1.2048.AAA.BAAA.CAA.CA.BBAA.ABABA.AAAB.AB) |
| `grok-4.7-build-fast` | 99999 | 中文 | 8 / 8 | 8 / 8 | $0 | [Receipt](https://rainhuang0220.github.io/license-to-click/?lang=zh#LTC1.99999.BAA.ABAA.CAA.CA.CBAA.ABBAA.BAAB.CA) |
| `grok-4.7-build-fast` | 2048 | 中文 | 7 / 8 | 7 / 8 | $0 | [Receipt](https://rainhuang0220.github.io/license-to-click/?lang=zh#LTC1.2048.AAA.BAAA.CAA.CA.BBAA.BABAA.AAAB.AB) |
| `grok-4.7-build-fast` | 99999 | English | 8 / 8 | 8 / 8 | $0 | [Receipt](https://rainhuang0220.github.io/license-to-click/?lang=en#LTC1.99999.BAA.ABAA.CAA.CA.CBAA.ABBAA.BAAB.CA) |

[Raw answer lines and run labels](text-runs.json) · [Scoring method](../METHOD.md)

## How to reproduce the check

These were four text-only invocations of Grok Build CLI 1.0.70 on 2026-12-27 UTC. Each used a fresh empty working directory, one user prompt, one turn, and the first response. The prompt asked for a URL containing the final choices. All four replies parsed without edits. No model was asked to grade itself.

After the first English 2048 trial, the other three cases were chosen to cover two languages and both invoice outcomes. Exam 2048 calls for a hold and 99999 calls for payment. The CLI selected the model, so the model ID changed after the first trial. This tiny sample cannot support a comparison between languages, models or browser performance.

Recreate the Chinese prompt with Node.js 20+ from the root of this repository.

```sh
node tools/text.cjs 2048 zh
```

The CLI options used with the prompt were `--verbatim --tools "" --no-subagents --disable-web-search --max-turns 1 --output-format json -p`. The CLI can add its own environment and system context. The prompts supplied here contain only the generated fictional questions, instructions and answer template. No private reasoning, client metadata or session identifiers are included.

To check every saved response offline, without calling a model, use the included test.

```sh
node --test tests/sheet.test.cjs
```

To check an individual result, copy just the answer URL into `reply.txt` and run `node tools/text.cjs --grade zh < reply.txt`. The receipt is self-reported. The choice data can be checked independently, while the identity of the respondent cannot.
