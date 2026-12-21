import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildIndex, findSheet, resolveJackets } from '../src/lib/songs.js';
import { buildB50 } from '../src/lib/b50.js';
import '../src/scraper.js';

const covers = [
  '721639140a9430475770fe5ba130c76e0298bc5bfa86db1fd5e624a4ed1f7af2.png',
  '39fe3f0024f36553ce39b4c030a727f1b523d7f14ce2672fc81f587075e805e7.png',
];
const files = ['1e44516a8a3b5a51.png', 'e90f79d9dcff84df.png'];
const link = { title: 'Link', level: '12', difficulty: 'master', kind: 'std', achievement: 100 };
function makeIndex(counts) {
  const songs = counts.map((total, i) => ({
    title: 'Link', imageName: covers[i], sheets: [{
      type: 'std', difficulty: 'master', version: 'old', regions: { intl: true },
      level: '12', internalLevel: '12.5', internalLevelValue: 12.5, noteCounts: { total },
    }],
  }));
  return buildIndex({ versions: [], songs }, 'intl');
}
const index = makeIndex([308, 613]);

test('matching DX maximum or a unique chart avoids detail requests', async () => {
  let calls = 0;
  const request = () => { calls++; };
  const charts = [924, 1839].map((dxScoreMax) => ({ ...link, dxScoreMax }));
  await resolveJackets(charts, index, request);
  await resolveJackets([link], makeIndex([308]), request);
  assert.equal(calls, 0);
  assert.deepEqual(charts.map((c) => findSheet(index, c).cover), covers);
});

test('only unresolved positions need a jacket, including equal note counts', async () => {
  for (const [db, max] of [[index, null], [index, 999], [makeIndex([308, 308]), 924]]) {
    const charts = [{ ...link, title: 'Other' }, { ...link, dxScoreMax: max }];
    let requested;
    await resolveJackets(charts, db, async (positions) => {
      requested = positions;
      return { 1: files[1] };
    });
    assert.deepEqual(requested, [1]);
    assert.equal(findSheet(db, charts[1]).cover, covers[1]);
    assert.equal(findSheet(db, charts[1]).ambiguous, false);
  }
});

test('closed tabs, missing or unknown jackets preserve the ambiguity warning', async () => {
  for (const request of [async () => { throw Error('closed'); }, () => ({}),
    () => ({ 0: 'unrelated.png' }), () => ({ 0: '0000000000000000.png' })]) {
    const charts = [{ ...link }];
    await resolveJackets(charts, index, request);
    const result = buildB50({ charts, player: {} }, index);
    assert.equal(result.warnings[0].key, 'warnAmbiguous');
  }
});

test('identical NET achievements keep separate badges and never export idx', async (t) => {
  const mock = (name, value) => {
    const old = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name]);
  };
  mock('location', { hostname: 'maimaidx-eng.com' });
  mock('setTimeout', (fn) => fn());
  const img = (src) => ({ getAttribute: () => '/img/' + src + '.png' });
  const form = (id, fc) => ({
    matches: () => false,
    querySelector: (sel) => ({
      '.music_name_block': { textContent: 'Link' }, '.music_lv_block': { textContent: '12' },
      '.music_score_block': { textContent: '100%' }, 'img[src*="/diff_"]': img('diff_master'),
      'input[name="idx"]': { value: id },
    })[sel],
    querySelectorAll: (sel) => {
      if (sel.includes('music_icon_')) return [img('music_icon_' + fc)];
      if (sel === '.music_score_block') return [{ textContent: '100%' }];
      return [img('music_standard')];
    },
  });
  const docs = {
    home: { querySelector: () => ({ textContent: 'Demo' }) },
    targets: { querySelectorAll: () => [{ matches: () => true }, form('target1'), form('target0')] },
    scores: { querySelectorAll: () => [form('score0', 'fc'), form('score1', 'ap')] },
  };
  mock('fetch', async (url) => {
    const u = new URL(url, 'https://maimaidx-eng.com');
    const key = u.searchParams.get('idx') ||
      (url.includes('ratingTarget') ? 'targets' : url.includes('musicGenre') ? 'scores' : 'home');
    return { ok: true, url: u.href, text: async () => key };
  });
  mock('DOMParser', class {
    parseFromString(key) {
      return docs[key] ?? { querySelector: () => ({
        getAttribute: () => '/img/Music/' + files[Number(key.at(-1))] + '?v=1',
      }) };
    }
  });
  const { charts, scrapedAt } = await B50Scraper.scrape();
  assert.deepEqual(charts.map((c) => c.fc), ['ap', 'fc']);
  assert.ok(charts.every((c) => !Object.getOwnPropertySymbols(c).length));
  assert.doesNotMatch(JSON.stringify(charts), /target[01]|score[01]/);
  assert.deepEqual(await B50Scraper.jackets('stale', [0]), {});
  await resolveJackets(charts, index, (positions) => B50Scraper.jackets(scrapedAt, positions));
  assert.deepEqual(charts.map((c) => findSheet(index, c).cover), [covers[1], covers[0]]);
});
