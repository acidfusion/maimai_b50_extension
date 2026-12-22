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
  const sourceKey = { official: 'sourceOfficial', calculated: 'sourceCalculated' }[state.b50.source];
  $('source').textContent = sourceKey ? t(sourceKey) : '';
  $('source').hidden = !sourceKey;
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

const canvasBlob = (type, quality) =>
  new Promise((resolve, reject) =>
    $('canvas').toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), type, quality),
  );

/** 复制 PNG 到剪贴板（剪贴板不支持 JPEG），结果短暂显示在按钮上。 */
async function copyImage() {
  let key = 'copied';
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': canvasBlob('image/png') })]);
  } catch (error) {
    console.error('[B50]', error);
    key = 'copyFailed';
  }
  $('copy').textContent = t(key);
  setTimeout(() => ($('copy').textContent = t('copyImage')), 2000);
}

async function loadScores() {
  const { b50: scraped, b50TabId } = await chrome.storage.session.get(['b50', 'b50TabId']);
  if (!scraped) return null;

  showStatus('loadingSongs');
  const index = buildIndex(await fetchSongData(), scraped.region);
  await resolveJackets(scraped.charts, index, (positions) =>
    chrome.tabs.sendMessage(b50TabId, { type: 'b50:jackets', scrapedAt: scraped.scrapedAt, positions }),
  );
  return buildB50(scraped, index);
}

async function main() {
  const language = await setupLanguageSelect($('language'), (selected) => {
    t = translator(selected);
    draw();
  });
  t = translator(language);
  showStatus('preparing');

  const demo = location.hash === '#15325';
  const b50 = demo ? (await import('./lib/demo.js')).buildDemo() : await loadScores();
  if (!b50) return showStatus('noData');
  showStatus('loadingCovers');
  Object.assign(state, { b50, covers: await loadCovers(b50) });
  if (demo) showStatus('demoDone', { total: b50.total });
  else showStatus(b50.player.rating === b50.total ? 'doneMatched' : 'done', { total: b50.total });
  draw();

  const basename = demo ? 'maimai_b50_demo_15325' : `maimai_b50_${new Date(b50.scrapedAt).toLocaleDateString('sv-SE')}`;
  const saveImage = (extension, type, quality) => async () => {
    try {
      download(await canvasBlob(type, quality), `${basename}.${extension}`);
    } catch (error) {
      console.error('[B50]', error);
      showStatus('failed', { message: error.message });
    }
  };
  $('save-png').onclick = saveImage('png', 'image/png');
  $('save-jpeg').onclick = saveImage('jpg', 'image/jpeg', 0.92);
  $('copy').onclick = copyImage;
  $('save-json').onclick = () =>
    download(new Blob([JSON.stringify(b50, null, 2)], { type: 'application/json' }), `${basename}.json`);
  for (const id of ['save-png', 'save-jpeg', 'save-json', 'copy']) $(id).disabled = false;
}

main().catch((error) => {
  console.error('[B50]', error);
  if (error.i18nKey) showStatus(error.i18nKey, error.params);
  else showStatus('failed', { message: error.message });
});
