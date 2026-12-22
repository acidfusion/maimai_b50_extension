import { chartRating, dxStars, rankOf } from './rating.js';
import { findSheet } from './songs.js';

const NEW_COUNT = 15;
const OLD_COUNT = 35;

// 曲库里查不到时按等级估算："13+" -> 13.6
const estimateConstant = (level) => Number.parseInt(level, 10) + (level.endsWith('+') ? 0.6 : 0);

function rate(chart, index) {
  const sheet = findSheet(index, chart);
  const constant = sheet?.constant ?? estimateConstant(chart.level);
  let issue = null;
  if (!sheet) issue = 'warnMissing';
  else if (sheet.ambiguous) issue = 'warnAmbiguous';
  else if (sheet.levelMismatch) issue = 'warnLevel';
  else if (sheet.estimated) issue = 'warnEstimated';
  return {
    ...chart,
    constant,
    issue,
    // 官网名单自带新旧；否则看收录版本，曲库里还没有的多半是刚更新的新曲
    isNew: chart.isNew ?? sheet?.isNew ?? true,
    cover: sheet?.cover ?? null,
    rating: chartRating(constant, chart.achievement, chart.fc),
    rank: rankOf(chart.achievement),
    stars: dxStars(chart.dxScore, chart.dxScoreMax),
  };
}

/**
 * 给成绩计算 Rating，分成新曲 15 首和旧曲 35 首。
 * 有官网名单时保持官网的名单和顺序，否则对全部难度的成绩排序后选取。
 * warnings 为 { key, params }，键名对应 i18n.js 中的文案。
 */
export function buildB50(scraped, index) {
  const rated = scraped.charts.map((chart) => rate(chart, index));
  if (scraped.source !== 'official') {
    rated.sort((a, b) => b.rating - a.rating || b.achievement - a.achievement);
  }

  const section = (key, isNew, count) => {
    const charts = rated.filter((c) => c.isNew === isNew).slice(0, count);
    return { key, charts, total: charts.reduce((sum, c) => sum + c.rating, 0) };
  };
  const sections = [section('newCharts', true, NEW_COUNT), section('oldCharts', false, OLD_COUNT)];
  const total = sections[0].total + sections[1].total;

  const warnings = [];
  if (scraped.fallback) warnings.push({ key: scraped.fallback });
  const official = scraped.player.rating;
  if (official && official !== total) warnings.push({ key: 'warnTotal', params: { total, official } });
  const selected = sections.flatMap((s) => s.charts);
  // 低难度谱面大多没有确认定数，合并成一条提示
  const estimated = selected.filter((c) => c.issue === 'warnEstimated').length;
  if (estimated) warnings.push({ key: 'warnEstimated', params: { count: estimated } });
  for (const c of selected) {
    if (c.issue && c.issue !== 'warnEstimated') {
      warnings.push({ key: c.issue, params: { chart: `${c.title} (${c.difficulty.toUpperCase()})` } });
    }
  }
  const { region, source, player, scrapedAt } = scraped;
  return { region, source, player, scrapedAt, sections, total, warnings };
}
