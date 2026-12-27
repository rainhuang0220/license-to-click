# Contributing

Start with one decision that could go wrong even when the interface says the task succeeded. Describe it as a fictional example and include a case where doing nothing would also be wrong. Avoid real account data, names of individuals, copied app screenshots and credentials.

## Check the work

Use Node.js 20 or later. The scoring engine and offline packer only use the Node standard library.

```sh
npm test
npm ci
npx playwright install chromium webkit
npm run check
node tools/challenge.cjs --check
node tools/offline.cjs
```

The desktop project uses full Chromium. Set `LTC_CHROME=chrome` to use installed Chrome in a fresh test profile. The phone project runs WebKit at a mobile viewport. Set `LTC_URL` to a local file URL or a deployment of this project to test another copy.

The [one-question challenge](docs/files/) uses the archived choices from [four text trials](examples/text-runs.json). Run `node tools/challenge.cjs` to regenerate both static translations after changing the template. The challenge has its own [browser tests](tests/files.spec.cjs) for every selection and action. The standalone download contains the full eight-task exam. Use `npm run test:ui -- tests/browser.spec.cjs` to isolate its tests. See the [MCP guide](mcp/) for the optional server suite.

## Keep shared results readable

- Keep field and action ordering, random draws, option ordering and scoring stable within an edition. A change to one of them can silently change old results.
- Add coverage in [the engine tests](tests/engine.test.cjs) and [the browser suite](tests/browser.spec.cjs). Keep English and Chinese tasks equivalent.
- Keep the app usable from a file. No trackers, real checkout flows, unnecessary permissions or external assets.
- For a new edition, preserve the old decoder and include a fixture for each previous edition.

By contributing code you agree to distribute it under the project's MIT license.
