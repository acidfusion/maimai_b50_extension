// 达成率下限 -> Rank 系数。x.9999 几档是官方取整造成的特殊值。
// 来源：https://gamerch.com/maimai/533647
const FACTORS = [
  [100.5, 22.4], [100.4999, 22.2], [100, 21.6], [99.9999, 21.4], [99.5, 21.1], [99, 20.8],
  [98.9999, 20.6], [98, 20.3], [97, 20.0], [96.9999, 17.6], [94, 16.8], [90, 15.2], [80, 13.6],
  [79.9999, 12.8], [75, 12.0], [70, 11.2], [60, 9.6], [50, 8.0], [40, 6.4], [30, 4.8], [20, 3.2],
  [10, 1.6], [0, 0],
];

const RANKS = [
  [100.5, 'SSS+'], [100, 'SSS'], [99.5, 'SS+'], [99, 'SS'], [98, 'S+'], [97, 'S'], [94, 'AAA'],
  [90, 'AA'], [80, 'A'], [75, 'BBB'], [70, 'BB'], [60, 'B'], [50, 'C'], [0, 'D'],
];

const lookup = (table, achievement) => table.find(([min]) => achievement >= min)[1];

export const rankOf = (achievement) => lookup(RANKS, achievement);

/**
 * 单曲 Rating = floor(定数 × min(达成率, 100.5%) × 系数)，AP / AP+ 额外 +1（CiRCLE 起）。
 * 先放大成整数再算，避免浮点误差影响向下取整。
 */
export function chartRating(constant, achievement, fc = null) {
  const c = Math.round(constant * 10);
  const a = Math.round(Math.min(achievement, 100.5) * 10000);
  const f = Math.round(lookup(FACTORS, achievement) * 10);
  return Math.floor((c * a * f) / 1e8) + (fc === 'ap' || fc === 'app' ? 1 : 0);
}

/** DX 分数星级（0-5）。 */
export function dxStars(score, max) {
  if (!max) return 0;
  return [85, 90, 93, 95, 97].filter((p) => score * 100 >= max * p).length;
}
