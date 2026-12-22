# Contributing to maimai B50 Generator

## Branches and reviews

- `main` tracks stable releases. Keep it ready to load in Chrome.
- `dev` integrates changes for the next release. Start from an updated dev and target dev in pull requests.
- Use short branches such as `feat/json-import`, `fix/rating-rounding` or `docs/install`. Keep each PR focused and use commit titles like `fix: preserve AP bonus at the rating cap`.
- For an urgent release fix, branch from main, target main, then merge main back into dev. Never force-push shared branches.

Start with a clean working tree. Commit any existing work on a separate branch before switching.

```sh
git fetch origin
git switch -c feat/json-import origin/dev
npm test
```

## Checks before review

Use Node.js 22 or later. No install or build step is needed. Load the repository as an unpacked extension in Chrome developer mode.

- Run `npm test` and `git diff --check`. Add a regression test for a bug. Cover rounding boundaries, regional chart differences and missing data when relevant.
- For scraping, rendering or UI changes, run `npm run test:e2e` with a compatible Chrome binary. Set `CHROME_PATH` outside the default macOS installation. The test uses synthetic scores and downloads real song data and artwork. Report skipped checks and failures.
- Keep translations and placeholders aligned. Verify affected regions, language selection, PNG and JSON exports, and error messages where applicable.
- Keep permissions narrow. Explain new hosts, storage or data flows and update [the privacy policy](PRIVACY.md). Never commit cookies, account data, personal exports, real player screenshots or signing keys.
- CI checks JavaScript syntax, version consistency, tracked extension entry points, unit tests and the end-to-end test. Wait for checks to pass before merging.

## Releases

1. On dev, align the versions in manifest.json and package.json and update the README for each supported language.
2. Open a release PR from dev to main. Include user-visible changes, known limitations and test results. Merge with a merge commit to preserve shared history.
3. Tag the merged main commit as `vX.Y.Z`. From that commit run `git archive --format=zip --output=maimai-b50-vX.Y.Z.zip HEAD manifest.json src`, replacing X.Y.Z with the release version.
4. Unpack the ZIP in a clean directory and test it in Chrome. Confirm manifest.json is at the root. Include only runtime assets. Check the store disclosures, test instructions and third-party permissions before distribution.
