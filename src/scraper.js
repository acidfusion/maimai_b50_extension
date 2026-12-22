// 读取 maimai DX NET 的成绩。作为普通内容脚本加载，通过 globalThis.B50Scraper 暴露。
//
// 优先使用官网给出的 Rating 名单；看不到名单时（日服免费课程）读取全部五个难度的成绩，
// 由 lib/b50.js 计算并排序。
(() => {
  const BASE = '/maimai-mobile';
  const REGIONS = { 'maimaidx-eng.com': 'intl', 'maimaidx.jp': 'jp' };
  const DIFFICULTIES = ['basic', 'advanced', 'expert', 'master', 'remaster']; // 下标即官网的 diff 参数
  const KIND_SELECTOR = 'img[src*="/music_dx"], img[src*="/music_standard"]';
  const REQUEST_INTERVAL_MS = 800; // 串行请求并留间隔，避免给官网造成压力
  const RETRY_DELAY_MS = 2000;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  // 错误信息用文案键名表示，显示时再翻译
  const fail = (key) => Object.assign(new Error(key), { i18nKey: key });
  const text = (root, selector) => root.querySelector(selector)?.textContent.trim() ?? '';
  // ".../img/music_icon_sssp.png?ver=1.50" -> "music_icon_sssp"
  const imageName = (img) =>
    img.getAttribute('src').split('?')[0].split('/').pop().replace(/\.png$/, '');

  /** 读取一个页面；网络错误、超时和 5xx 会重试，登录失效或没有权限则直接失败。 */
  async function fetchDocument(path, { timeout = 20_000, retries = 1 } = {}) {
    for (let attempt = 0; ; attempt++) {
      let response;
      let html;
      try {
        response = await fetch(BASE + path, { credentials: 'same-origin', signal: AbortSignal.timeout(timeout) });
        if (!(response.status >= 500)) html = await response.text();
      } catch {
        // 国际服登录失效时会跳转到其他域名的登录页，被浏览器拦截后也表现为网络错误
      }
      if (html !== undefined) {
        if (!response.ok || !new URL(response.url).pathname.startsWith(BASE + path.split('?')[0])) {
          throw Object.assign(fail('errorLogin'), { denied: true });
        }
        return new DOMParser().parseFromString(html, 'text/html');
      }
      if (attempt >= retries) throw fail('errorLogin');
      await sleep(RETRY_DELAY_MS);
    }
  }

  // DX / 标准谱图标在 form 外层，往外最多找两层。
  function chartKind(form) {
    for (let node = form, depth = 0; node && depth < 3; node = node.parentElement, depth++) {
      const icons = node.querySelectorAll(KIND_SELECTOR);
      if (icons.length === 1) return imageName(icons[0]) === 'music_dx' ? 'dx' : 'std';
      if (icons.length > 1) break;
    }
    throw fail('errorLayout');
  }

  const chartForms = (doc) => [...doc.querySelectorAll('form')].filter((f) => f.querySelector('.music_name_block'));

  // Only the source tab retains the temporary NET detail parameters.
  const detailId = Symbol('idx');
  const knownJacket = Symbol('jacket');
  let latest;
  const parseChart = (form) => ({
    [detailId]: form.querySelector('input[name="idx"]')?.value,
    title: form.querySelector('.music_name_block').textContent,
    kind: chartKind(form),
    difficulty: imageName(form.querySelector('img[src*="/diff_"]')).replace('diff_', ''),
    level: text(form, '.music_lv_block'),
    achievement: Number.parseFloat(text(form, '.music_score_block')),
  });

  const chartKey = (c) => JSON.stringify([c.title, c.kind, c.difficulty, c.level, c.achievement]);

  /** 解析一个难度的成绩列表，只返回游玩过的谱面。 */
  function parseScoreList(doc) {
    const forms = chartForms(doc);
    if (!forms.length) throw fail('errorLayout');
    return forms.filter((form) => form.querySelector('.music_score_block')).map((form) => {
      const icons = [...form.querySelectorAll('img[src*="/music_icon_"]')].map((img) =>
        imageName(img).replace('music_icon_', ''),
      );
      const dx = [...form.querySelectorAll('.music_score_block')].at(-1).textContent.replace(/,/g, '');
      const [score, max] = dx.match(/(\d+)\s*\/\s*(\d+)/)?.slice(1).map(Number) ?? [];
      return {
        ...parseChart(form),
        fc: icons.find((i) => ['fc', 'fcp', 'ap', 'app'].includes(i)) ?? null,
        sync: icons.find((i) => ['sync', 'fs', 'fsp', 'fdx', 'fdxp'].includes(i)) ?? null,
        dxScore: score ?? null,
        dxScoreMax: max ?? null,
      };
    });
  }

  /**
   * 官网的“Rating 对象乐曲”页，依次为 新曲 / 旧曲 / 新曲候补 / 旧曲候补，只取前两段。
   * 拿不到名单时 targets 为 null；fallback 为需要告知用户的原因（文案键名），
   * 没有权限（日服免费课程）属于正常情况，不提示。
   */
  async function fetchRatingTargets() {
    let doc;
    try {
      doc = await fetchDocument('/home/ratingTargetMusic/');
    } catch (error) {
      return { targets: null, fallback: error.denied ? null : 'warnTargetsNetwork' };
    }
    try {
      const sections = [];
      for (const node of doc.querySelectorAll('.screw_block, form')) {
        if (node.matches('.screw_block')) sections.push([]);
        else if (sections.length && node.querySelector('.music_name_block')) sections.at(-1).push(node);
      }
      const [newForms = [], oldForms = []] = sections;
      if (!newForms.length && !oldForms.length) return { targets: null, fallback: null };
      return {
        targets: [
          ...newForms.map((form) => ({ ...parseChart(form), isNew: true })),
          ...oldForms.map((form) => ({ ...parseChart(form), isNew: false })),
        ],
        fallback: null,
      };
    } catch (error) {
      console.warn('[B50] 无法解析 Rating 名单，改为自行计算', error);
      return { targets: null, fallback: 'warnTargetsLayout' };
    }
  }

  /**
   * 返回 source 为 'official'（charts 就是官网名单，带 isNew）
   * 或 'calculated'（charts 为全部成绩，由 lib/b50.js 挑选）。
   * onProgress(已完成步数, 总步数)
   */
  async function scrape(onProgress = () => {}) {
    onProgress(0, DIFFICULTIES.length + 2);
    const home = await fetchDocument('/home/');
    const player = {
      name: text(home, '.name_block').normalize('NFKC'),
      rating: Number.parseInt(text(home, '.rating_block'), 10) || null,
    };
    if (!player.name) throw fail('errorLogin');

    const { targets, fallback } = await fetchRatingTargets();
    // 有官网名单时，只需要为名单涉及的难度补充 FC / Sync / DX 分数
    const needed = targets
      ? DIFFICULTIES.filter((d) => targets.some((c) => c.difficulty === d))
      : DIFFICULTIES;
    const scores = [];
    for (const [i, difficulty] of needed.entries()) {
      onProgress(i + 2, needed.length + 2);
      await sleep(REQUEST_INTERVAL_MS);
      const index = DIFFICULTIES.indexOf(difficulty);
      scores.push(...parseScoreList(await fetchDocument(`/record/musicGenre/search/?genre=99&diff=${index}`)));
    }

    const charts = targets ? await joinTargets(targets, scores) : scores;
    const scrapedAt = new Date().toISOString();
    latest = {
      scrapedAt,
      ids: charts.map((chart) => chart[detailId]),
      files: charts.map((chart) => chart[knownJacket]),
    };
    for (const chart of charts) {
      delete chart[detailId];
      delete chart[knownJacket];
    }
    if (!charts.length) throw fail('errorNoScores');
    return {
      region: REGIONS[location.hostname],
      source: targets ? 'official' : 'calculated',
      fallback,
      player,
      charts,
      scrapedAt,
    };
  }

  async function readJacket(idx) {
    if (!idx) return null;
    await sleep(REQUEST_INTERVAL_MS);
    try {
      const path = '/record/musicDetail/?' + new URLSearchParams({ idx });
      const doc = await fetchDocument(path, { timeout: 6000, retries: 0 });
      const src = doc.querySelector('img[src*="/Music/" i]')?.getAttribute('src');
      return src?.split(/[?#]/)[0].split('/').pop() ?? null;
    } catch {
      return null;
    }
  }

  // Identical achievements can also collide when joining the two NET lists.
  async function joinTargets(targets, scores) {
    const groups = new Map();
    for (const score of scores) {
      const key = chartKey(score);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(score);
    }
    const joined = [];
    for (const target of targets) {
      const group = groups.get(chartKey(target)) ?? [];
      let match = group[0];
      if (group.length > 1) {
        match = undefined;
        const jacket = await readJacket(target[detailId]);
        target[knownJacket] = jacket;
        if (jacket) {
          for (const score of group) {
            score[knownJacket] ??= await readJacket(score[detailId]);
            if (score[knownJacket] === jacket) {
              match = score;
              break;
            }
          }
        }
      }
      if (match) group.splice(group.indexOf(match), 1);
      joined.push({ ...match, ...target, [detailId]: target[detailId] || match?.[detailId] });
    }
    return joined;
  }

  async function jackets(scrapedAt, positions) {
    const files = {};
    if (!latest || latest.scrapedAt !== scrapedAt) return files;
    const { ids, files: cached } = latest;
    for (const i of positions) {
      if (ids[i]) files[i] = cached[i] ??= await readJacket(ids[i]);
    }
    return files;
  }

  globalThis.B50Scraper = { scrape, jackets };
})();
