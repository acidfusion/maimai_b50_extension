import { buildB50 } from './lib/b50.js';
import { renderB50 } from './lib/render.js';
import { buildIndex, coverUrl, fetchSongData, resolveJackets } from './lib/songs.js';

const { setupLanguageSelect, translator } = globalThis.B50I18n;
const $ = (id) => document.getElementById(id);

// 切换语言时按 state 重新绘制，无需重新下载
const state = { status: { key: 'preparing' }, b50: null, covers: null };
let t = translator('en');

function showStatus(key, params) {
  state.status = { key, params };
  $('status').textContent = t(key, params);
}

function draw() {
  showStatus(state.status.key, state.status.params);
  if (!state.covers) return;
  renderB50($('canvas'), state.b50, state.covers, t);
  $('canvas').hidden = false;
  const items = state.b50.warnings.map(({ key, params }) =>
    Object.assign(document.createElement('li'), { textContent: t(key, params) }),
  );
  $('warnings').replaceChildren(...items);
  $('warnings').hidden = !items.length;
}

async function loadCovers(b50) {
  const names = new Set(b50.sections.flatMap((s) => s.charts.map((c) => c.cover)).filter(Boolean));
  const covers = new Map();
  let failed = 0;
  await Promise.all(
    [...names].map(async (name) => {
      try {
        const response = await fetch(coverUrl(name));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        covers.set(name, await createImageBitmap(await response.blob()));
      } catch (error) {
        failed++;
        console.warn('[B50] 曲绘下载失败', name, error);
      }
    }),
  );
  if (failed) b50.warnings.push({ key: 'warnCovers', params: { count: failed } });
  return covers;
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function main() {
  const language = await setupLanguageSelect($('language'), (selected) => {
    t = translator(selected);
    draw();
  });
  t = translator(language);
  showStatus('preparing');

  const { b50: scraped, b50TabId } = await chrome.storage.session.get(['b50', 'b50TabId']);
  if (!scraped) return showStatus('noData');

  showStatus('loadingSongs');
  const index = buildIndex(await fetchSongData(), scraped.region);
  await resolveJackets(scraped.charts, index, (positions) =>
    chrome.tabs.sendMessage(b50TabId, { type: 'b50:jackets', scrapedAt: scraped.scrapedAt, positions }),
  );
  const b50 = buildB50(scraped, index);
  showStatus('loadingCovers');
  Object.assign(state, { b50, covers: await loadCovers(b50) });
  showStatus(b50.player.rating === b50.total ? 'doneMatched' : 'done', { total: b50.total });
  draw();

  const basename = `maimai_b50_${new Date(b50.scrapedAt).toLocaleDateString('sv-SE')}`;
  $('save-png').onclick = () => $('canvas').toBlob((blob) => download(blob, `${basename}.png`));
  $('save-json').onclick = () =>
    download(new Blob([JSON.stringify(b50, null, 2)], { type: 'application/json' }), `${basename}.json`);
  $('save-png').disabled = $('save-json').disabled = false;
}

main().catch((error) => {
  console.error('[B50]', error);
  if (error.i18nKey) showStatus(error.i18nKey, error.params);
  else showStatus('failed', { message: error.message });
});
