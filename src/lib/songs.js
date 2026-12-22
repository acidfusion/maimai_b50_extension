// 定数与曲绘来自 arcade-songs（https://arcade-songs.zetaraku.dev）。
const DATA_ROOT = 'https://dp4p6x0xfi5o9.cloudfront.net/maimai';
// CiRCLE 起，新曲枠包含当前版本和上一个版本
const NEW_VERSION_COUNT = 2;

export async function fetchSongData() {
  const fail = (i18nKey, params) => Object.assign(new Error(i18nKey), { i18nKey, params });
  let response;
  try {
    response = await fetch(`${DATA_ROOT}/data.json`, { signal: AbortSignal.timeout(60_000) });
    if (response.ok) return await response.json();
  } catch {
    throw fail('errorSongsNetwork'); // 断网、超时或下载中断
  }
  throw fail('errorSongs', { status: response.status });
}

export const coverUrl = (imageName) => `${DATA_ROOT}/img/cover/${imageName}`;

// 官网与曲库的全角 / 半角、空白写法不完全一致，比较前统一。
export const normalizeTitle = (title) => title.normalize('NFKC').replace(/\s+/g, '').toLowerCase();

const keyOf = (title, kind, difficulty) => `${kind}|${difficulty}|${normalizeTitle(title)}`;

// 基础数据是日服的；其他服不同的等级、定数和收录版本写在 regionOverrides 里。
function localize(base, region) {
  const override = base.regionOverrides?.[region] ?? {};
  const sheet = { ...base, ...override };
  // 只覆盖了等级时，日服定数不再适用，退回按等级估算
  if ('level' in override && !('internalLevel' in override)) {
    sheet.internalLevel = null;
    sheet.internalLevelValue = sheet.levelValue;
  }
  return sheet;
}

/** 为指定服（'intl' / 'jp'）建立谱面索引。 */
export function buildIndex(data, region) {
  const sheets = new Map();
  const released = new Set();
  for (const song of data.songs) {
    for (const base of song.sheets) {
      if (base.type !== 'dx' && base.type !== 'std') continue;
      const sheet = localize(base, region);
      const available = base.regions?.[region] === true;
      const version = sheet.version ?? song.version;
      if (available) released.add(version);

      const key = keyOf(song.title, base.type, base.difficulty);
      if (!sheets.has(key)) sheets.set(key, []);
      sheets.get(key).push({
        level: sheet.level,
        constant: sheet.internalLevelValue,
        estimated: sheet.internalLevel == null,
        available,
        version,
        cover: song.imageName,
        notes: sheet.noteCounts?.total,
      });
    }
  }
  const versions = data.versions.map((v) => v.version).filter((v) => released.has(v));
  return { sheets, newVersions: new Set(versions.slice(-NEW_VERSION_COUNT)) };
}

/** 查找谱面。同名曲（如两首 Link）用等级和是否在该服收录来区分。 */
export function findSheet(index, chart) {
  let candidates = index.sheets.get(keyOf(chart.title, chart.kind, chart.difficulty)) ?? [];
  for (const test of [(s) => s.level === chart.level, (s) => s.available]) {
    const narrowed = candidates.filter(test);
    if (narrowed.length) candidates = narrowed;
  }
  if (!candidates.length) return null;
  if (candidates.length > 1 && chart.dxScoreMax > 0) {
    const exact = candidates.filter((s) => s.notes * 3 === chart.dxScoreMax);
    if (exact.length) candidates = exact;
  }
  if (candidates.length > 1 && chart.jacket) {
    const exact = candidates.filter((s) => s.cover === chart.jacket);
    if (exact.length) candidates = exact;
  }
  const [sheet] = candidates;
  return {
    ...sheet,
    isNew: index.newVersions.has(sheet.version),
    ambiguous: candidates.length > 1,
    levelMismatch: sheet.level !== chart.level,
  };
}

// arcade-songs hashes the canonical Japanese URL even for International charts.
export async function jacketName(file) {
  if (!/^[a-f0-9]{16}\.png$/i.test(file)) return null;
  const url = 'https://maimaidx.jp/maimai-mobile/img/Music/' + file;
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(url));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('') + '.png';
}

export async function resolveJackets(charts, index, request) {
  const positions = [];
  charts.forEach((chart, i) => {
    if (findSheet(index, chart)?.ambiguous) positions.push(i);
  });
  if (!positions.length) return;
  try {
    const files = await request(positions);
    for (const i of positions) {
      const jacket = await jacketName(files?.[i]);
      if (jacket) charts[i].jacket = jacket;
    }
  } catch {
    // The original tab may have closed. buildB50 keeps the ambiguity warning.
  }
}
