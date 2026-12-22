import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildB50 } from '../src/lib/b50.js';
import { buildIndex, fetchSongData } from '../src/lib/songs.js';
import '../src/scraper.js';

const mock = (t, name, value) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  t.after(() => (old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name]));
};
const img = (name) => ({ getAttribute: () => `/img/${name}.png` });
const form = (hasKind) => ({
  matches: () => false,
  querySelector: (selector) => ({
    '.music_name_block': { textContent: 'A' }, '.music_lv_block': { textContent: '12' },
    '.music_score_block': { textContent: '100%' }, 'img[src*="/diff_"]': img('diff_master'),
  })[selector],
  querySelectorAll: (selector) => {
    if (selector.includes('music_icon_')) return [];
    if (selector === '.music_score_block') return [{ textContent: '100%' }];
    return hasKind ? [img('music_dx')] : [];
  },
});

/** targetsReply(第几次请求) 决定名单页的响应；返回抓取结果和名单页请求次数。 */
async function scrape(t, targetsReply, targetForm = form(true)) {
  const docs = {
    home: { querySelector: () => ({ textContent: 'Demo' }) },
    targets: { querySelectorAll: () => [{ matches: () => true }, targetForm] },
    scores: { querySelectorAll: () => [form(true)] },
  };
  let calls = 0;
  mock(t, 'location', { hostname: 'maimaidx-eng.com' });
  mock(t, 'setTimeout', (fn) => fn());
  mock(t, 'console', { ...console, warn() {} });
  mock(t, 'DOMParser', class { parseFromString(key) { return docs[key]; } });
  mock(t, 'fetch', async (path) => {
    const reply = (key) => ({ ok: true, status: 200, url: `https://maimaidx-eng.com${path}`, text: async () => key });
    if (path.includes('ratingTarget')) return { ...reply('targets'), ...targetsReply(++calls) };
    return reply(path.includes('musicGenre') ? 'scores' : 'home');
  });
  return { result: await globalThis.B50Scraper.scrape(), calls };
}

test('名单页偶发网络错误或 5xx 时重试一次即恢复', async (t) => {
  for (const failure of [() => { throw new TypeError('offline'); }, () => ({ ok: false, status: 503 })]) {
    const { result, calls } = await scrape(t, (n) => (n === 1 ? failure() : {}));
    assert.deepEqual([result.source, result.fallback, calls], ['official', null, 2]);
  }
});

test('名单页持续失败时改为自行计算，并告知原因', async (t) => {
  const { result, calls } = await scrape(t, () => { throw new TypeError('offline'); });
  assert.deepEqual([result.source, result.fallback, calls], ['calculated', 'warnTargetsNetwork', 2]);
  const b50 = buildB50(result, buildIndex({ songs: [], versions: [] }, 'intl'));
  assert.equal(b50.warnings[0].key, 'warnTargetsNetwork');
});

test('名单页改版时改为自行计算，而不是整体失败', async (t) => {
  const { result } = await scrape(t, () => ({}), form(false));
  assert.deepEqual([result.source, result.fallback], ['calculated', 'warnTargetsLayout']);
});

test('没有名单页权限时不重试、不提示', async (t) => {
  for (const denied of [{ ok: false, status: 404 }, { url: 'https://maimaidx-eng.com/maimai-mobile/error/' }]) {
    const { result, calls } = await scrape(t, () => denied);
    assert.deepEqual([result.source, result.fallback, calls], ['calculated', null, 1]);
  }
});

test('定数下载：断网与 HTTP 错误分别给出可翻译的提示', async (t) => {
  mock(t, 'fetch', async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(fetchSongData(), { i18nKey: 'errorSongsNetwork' });
  mock(t, 'fetch', async () => ({ ok: false, status: 503 }));
  await assert.rejects(fetchSongData(), { i18nKey: 'errorSongs', params: { status: 503 } });
});
