# maimai B50 Generator

**v0.2.0-beta.1** · [Privacy policy](PRIVACY.md)

**English** | [简体中文](README.zh-CN.md)

A Chrome extension that turns your **maimai DX NET** scores into a Best 50 image (15 new charts + 35 old charts). It works with both the International and the Japanese version.

![Example with made-up scores](docs/demo.jpg)

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the repository folder.

Requires Chrome 111 or later. There is no build step and no dependency.

## Use

1. Log in to maimai DX NET: [International](https://maimaidx-eng.com/maimai-mobile/home/) or [Japan](https://maimaidx.jp/maimai-mobile/home/). The extension icon has both links.
2. Press the **B50** button at the bottom left of the page.
3. On the page that opens, save the image as PNG or JPEG (smaller), copy it, or export the data as JSON.

The interface and the image are in English by default. You can switch to 日本語 or 简体中文 on the result page or from the extension icon.

## How it works

1. **Chart selection**: the official "Songs for Rating" page is used when your account can open it. Otherwise (it is not part of the free course in Japan), scores from all five difficulties are read, rated and ranked by the extension. The result page shows which one was used.
2. **FC, Sync and DX score** come from the score list of each difficulty.
3. **Chart constants and jackets**: the official site does not show exact constants, so they come from [arcade-songs](https://arcade-songs.zetaraku.dev/), using the values for your region.
4. **Rating**: `floor(constant × min(achievement, 100.5%) × factor)`, plus 1 for AP / AP+. The factor table is in [`src/lib/rating.js`](src/lib/rating.js) and was taken from the [Gamerch wiki](https://gamerch.com/maimai/533647).
5. **Check**: the result page tells you if the calculated total differs from your official DX Rating. The image always shows the official one.

## Privacy

- Scores are processed in your browser and are never uploaded. They are kept in memory and cleared when you close the browser.
- The extension never reads your password and never changes anything in your account.
- Apart from maimai DX NET, it only connects to the arcade-songs data server.

## Known limitations

- Most BASIC charts and some ADVANCED charts have no confirmed constant. An estimate is used and marked with `?`, so the total may be slightly off for new players.
- After a game update it can take a while for the constants to catch up.
- For identical titles such as *Link*, the extension checks the maximum DX score against the note count. When a match is still unclear, it checks the jacket on the song detail page. Keep the original tab open until generation finishes. Unresolved matches show a warning.
- The Japanese version has only been tested with simulated pages so far. Reports are welcome.
- If maimai DX NET changes its layout, [`src/scraper.js`](src/scraper.js) may need an update.

## Development

```
manifest.json
src/
  scraper.js      reads maimai DX NET
  content.js      the B50 button
  background.js   stores the scores and opens the result page
  i18n.js         translations
  popup.*         extension icon menu
  result.*        result page
  lib/
    rating.js     rating formula, ranks, DX stars
    songs.js      chart constants and chart matching
    b50.js        chart selection and warnings
    render.js     image drawing
tests/
```

To add a language, add a translation with the same keys to `MESSAGES` in [`src/i18n.js`](src/i18n.js).

Tests need Node.js 22 or later, without `npm install`:

```bash
npm test          # unit tests
npm run test:e2e  # loads the extension in a temporary Chrome with made-up scores
```

The end-to-end test uses the macOS path of Chrome by default. Set `CHROME_PATH` on other systems. Add `intl` or `jp` to `node tests/e2e.js` to test one region.

## Disclaimer

This is an unofficial fan project and is not affiliated with SEGA. maimai, jackets and other game assets belong to their respective owners and are not covered by the MIT license of this repository.

## License

[MIT](LICENSE)
