import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../src/i18n.js';
import { buildB50 } from '../src/lib/b50.js';
import { chartRating, dxStars, rankOf } from '../src/lib/rating.js';
import { buildIndex, findSheet } from '../src/lib/songs.js';

test('单曲 Rating：各档系数、封顶与向下取整', () => {
  assert.equal(chartRating(14.4, 100.598), 324);
  assert.equal(chartRating(14.4, 101), 324);
  assert.equal(chartRating(14.0, 100.5), 315);
  assert.equal(chartRating(13.6, 100.4999), 303);
  assert.equal(chartRating(14.7, 100.0207), 317);
  assert.equal(chartRating(14.8, 99.9315), 312);
  assert.equal(chartRating(14.6, 99.2108), 301);
  assert.equal(chartRating(13, 0), 0);
});

test('AP / AP+ 加 1，FC 不加', () => {
  const base = chartRating(13, 100.9);
  assert.equal(chartRating(13, 100.9, 'fcp'), base);
  assert.equal(chartRating(13, 100.9, 'ap'), base + 1);
  assert.equal(chartRating(13, 101, 'app'), base + 1);
});

test('评级与 DX 星级边界', () => {
  assert.equal(rankOf(100.5), 'SSS+');
  assert.equal(rankOf(100.4999), 'SSS');
  assert.equal(rankOf(96.9999), 'AAA');
  assert.equal(dxStars(849, 1000), 0);
  assert.equal(dxStars(850, 1000), 1);
  assert.equal(dxStars(970, 1000), 5);
  assert.equal(dxStars(undefined, undefined), 0);
});

const sheet = (level, constant, extra = {}) => ({
  type: 'dx', difficulty: 'master', level, internalLevel: String(constant), internalLevelValue: constant,
  version: 'V1', regions: { jp: true, intl: true }, regionOverrides: { intl: {} }, ...extra,
});
const song = (title, imageName, ...sheets) => ({ title, imageName, sheets });
const chart = (title, level, extra = {}) => ({
  title, level, kind: 'dx', difficulty: 'master', achievement: 100.5, fc: null, ...extra,
});
const versions = ['V1', 'V2', 'V3', 'V4'].map((version) => ({ version }));

test('曲名规范化、分服定数、同名曲区分', () => {
  const songs = [
    song('Ａ　B', 'a.png', sheet('14', 14.0, { regionOverrides: { intl: { level: '13+', internalLevel: '13.9', internalLevelValue: 13.9 } } })),
    song('Link', 'x.png', sheet('12', 12.0)),
    song('Link', 'y.png', sheet('13', 13.0)),
    song('　', 'blank.png', sheet('11', 11.0)),
  ];
  const intl = buildIndex({ songs, versions }, 'intl');
  assert.equal(findSheet(intl, chart('a b', '13+')).constant, 13.9);
  assert.equal(findSheet(buildIndex({ songs, versions }, 'jp'), chart('a b', '14')).constant, 14.0);
  const link = findSheet(intl, chart('Link', '13'));
  assert.equal(link.cover, 'y.png');
  assert.equal(link.ambiguous, false);
  assert.equal(findSheet(intl, chart('　', '11')).cover, 'blank.png'); // 官网确实有曲名为空白的歌
  assert.equal(findSheet(intl, chart('missing', '13')), null);
});

test('国际服只覆盖等级时，不沿用日服定数', () => {
  const songs = [song('A', 'a.png', sheet('7', 7.5, { regionOverrides: { intl: { level: '6', levelValue: 6 } } }))];
  const found = findSheet(buildIndex({ songs, versions }, 'intl'), chart('A', '6'));
  assert.equal(found.constant, 6);
  assert.equal(found.estimated, true);
});

test('新曲为该服最新的两个版本，两服各自判断', () => {
  const onlyJp = { regions: { jp: true, intl: false } };
  const songs = [
    song('v1', '1.png', sheet('13', 13, { version: 'V1' })),
    song('v2', '2.png', sheet('13', 13, { version: 'V2' })),
    song('v3', '3.png', sheet('13', 13, { version: 'V3' })),
    song('v4', '4.png', sheet('13', 13, { version: 'V4', ...onlyJp })),
    song('早收录', '5.png', sheet('13', 13, { version: 'V4', regionOverrides: { intl: { version: 'V3' } } })),
  ];
  assert.deepEqual([...buildIndex({ songs, versions }, 'jp').newVersions], ['V3', 'V4']);
  assert.deepEqual([...buildIndex({ songs, versions }, 'intl').newVersions], ['V2', 'V3']);
});

test('buildB50：全难度混合排序，新旧分别取前 15 / 35', () => {
  const difficulties = ['basic', 'advanced', 'expert', 'master', 'remaster'];
  const songs = [];
  const charts = [];
  for (let i = 0; i < 120; i++) {
    const difficulty = difficulties[i % 5];
    const constant = 5 + i / 10;
    songs.push(song(`S${i}`, `${i}.png`, sheet('x', constant, { difficulty, version: i % 2 ? 'V4' : 'V1' })));
    charts.push(chart(`S${i}`, 'x', { difficulty }));
  }
  // 让 V3 也存在，使 V1 归入旧曲
  songs.push(song('filler', 'f.png', sheet('x', 1, { version: 'V3' })));
  const { sections } = buildB50({ player: {}, charts }, buildIndex({ songs, versions }, 'jp'));
  assert.deepEqual(sections.map((s) => s.charts.length), [15, 35]);
  assert.equal(sections[0].charts[0].title, 'S119');
  assert.equal(sections[1].charts[0].title, 'S118');
  for (const { charts: selected } of sections) {
    assert.deepEqual(new Set(selected.map((c) => c.difficulty)), new Set(difficulties));
  }
});

test('buildB50：合计、估算定数与告警', () => {
  const songs = [
    song('A', 'a.png', sheet('14', 14.0)),
    song('B', 'b.png', sheet('14', 14.4)),
    song('C', 'c.png', sheet('5', 5, { difficulty: 'basic', internalLevel: null })),
  ];
  const index = buildIndex({ songs, versions }, 'intl');
  const player = { name: 'X', rating: 639 };
  const ok = buildB50({ player, charts: [chart('A', '14'), chart('B', '14')] }, index);
  assert.deepEqual(ok.sections[0].charts.map((c) => c.title), ['B', 'A']);
  assert.equal(ok.total, 639);
  assert.deepEqual(ok.warnings, []);

  const bad = buildB50(
    { player, charts: [chart('A', '14'), chart('C', '5', { difficulty: 'basic' }), chart('未收录', '13+')] },
    index,
  );
  assert.equal(bad.sections[0].charts.find((c) => c.title === '未收录').constant, 13.6);
  assert.deepEqual(bad.warnings.map((w) => w.key), ['warnTotal', 'warnEstimated', 'warnMissing']);
});

test('buildB50：官网名单优先于自行判断的新旧与排序', () => {
  const songs = [song('A', 'a.png', sheet('14', 14.0)), song('B', 'b.png', sheet('14', 14.4))];
  const charts = [chart('A', '14', { isNew: false }), chart('B', '14', { isNew: false })];
  const b50 = buildB50({ source: 'official', player: {}, charts }, buildIndex({ songs, versions }, 'intl'));
  assert.deepEqual(b50.sections.map((s) => s.charts.map((c) => c.title)), [[], ['A', 'B']]);
});

test('各语言文案键名与占位符一致', () => {
  const { MESSAGES, translator } = globalThis.B50I18n;
  const placeholders = (s) => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const [language, messages] of Object.entries(MESSAGES)) {
    assert.deepEqual(Object.keys(messages), Object.keys(MESSAGES.en), language);
    for (const [key, value] of Object.entries(messages)) {
      assert.deepEqual(placeholders(value), placeholders(MESSAGES.en[key]), `${language}.${key}`);
    }
  }
  assert.equal(translator('zh-CN')('done', { total: 1 }), '完成：计算总分 1');
  assert.equal(translator('xx')('savePng'), 'Save image');
});
