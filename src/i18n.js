// 界面文案。内容脚本不能用 ES module，所以以普通脚本加载，通过 globalThis.B50I18n 暴露。
// 新增语言：在 MESSAGES 里加一份同样键名的翻译即可。
(() => {
  const DEFAULT_LANGUAGE = 'en';

  const MESSAGES = {
    en: {
      languageName: 'English',
      language: 'Language',
      openNet: 'Log in to maimai DX NET, then press the B50 button at the bottom left.',
      regionIntl: 'International',
      regionJp: 'Japan',
      savePng: 'Save PNG',
      saveJpeg: 'Save JPEG',
      copyImage: 'Copy image',
      copied: 'Copied',
      copyFailed: 'Copy failed',
      sourceOfficial: 'Chart list: official Songs for Rating page',
      sourceCalculated: 'Chart list: calculated from all your scores',
      saveJson: 'Export JSON',
      preparing: 'Preparing…',
      loadingSongs: 'Downloading chart constants…',
      loadingCovers: 'Downloading jackets…',
      done: 'Done. Calculated rating: {total}',
      demoDone: 'Demo · Fictional scores · Rating {total}',
      demoCredit: 'Fictional scores | Chart data: DXRating (dxrating.net) | Jackets: arcade-songs',
      doneMatched: 'Done. Calculated rating {total} matches maimai DX NET',
      noData: 'No scores yet. Press the B50 button on maimai DX NET first.',
      failed: 'Something went wrong: {message}',
      newCharts: 'New charts · Best 15',
      oldCharts: 'Old charts · Best 35',
      summary: 'Total {total} · Avg {average} · Min {min}',
      credit: 'Scores: maimai DX NET | Constants & jackets: arcade-songs | ✦ DX score stars | ? unconfirmed constant',
      warnTargetsNetwork: 'The official Songs for Rating page could not be loaded, so the charts were selected from all your scores. Press B50 again to retry.',
      warnTargetsLayout: 'The official Songs for Rating page could not be read, so the charts were selected from all your scores. maimai DX NET may have changed its layout.',
      warnTotal: 'The calculated rating {total} differs from {official} on maimai DX NET. Some constants or versions may be wrong.',
      warnEstimated: '{count} chart(s) have no confirmed constant, so an estimate is used (marked with ?).',
      warnMissing: '{chart}: not in the song database. The constant is estimated from its level.',
      warnAmbiguous: '{chart}: another song has the same title, so the jacket or constant may be wrong.',
      warnLevel: '{chart}: the level differs from the song database, so the constant may be outdated.',
      warnCovers: '{count} jacket(s) failed to download. Reload this page to retry.',
      errorLogin: 'Could not read maimai DX NET. Check your connection, log in again and retry.',
      errorNoScores: 'This account has no scores yet.',
      errorLayout: 'Could not read the score page. maimai DX NET may have changed its layout.',
      errorSongs: 'Could not download the chart constants (HTTP {status}).',
      errorSongsNetwork: 'Could not download the chart constants. Check your connection and reload this page.',
    },
    ja: {
      languageName: '日本語',
      language: '言語',
      openNet: 'maimai でらっくすNET にログインし、左下の B50 ボタンを押してください。',
      regionIntl: '海外版',
      regionJp: '日本版',
      savePng: 'PNG を保存',
      saveJpeg: 'JPEG を保存',
      copyImage: '画像をコピー',
      copied: 'コピーしました',
      copyFailed: 'コピーできませんでした',
      sourceOfficial: '対象曲：公式のレーティング対象楽曲ページ',
      sourceCalculated: '対象曲：全スコアから計算',
      saveJson: 'JSON を書き出す',
      preparing: '準備中…',
      loadingSongs: '譜面定数をダウンロード中…',
      loadingCovers: 'ジャケットをダウンロード中…',
      done: '完了：計算したレーティングは {total} です',
      demoDone: 'デモ · 架空のスコア · レーティング {total}',
      demoCredit: '架空のスコア ｜ 譜面データ：DXRating (dxrating.net) ｜ ジャケット：arcade-songs',
      doneMatched: '完了：計算したレーティング {total} は maimai でらっくすNET と一致しました',
      noData: 'スコアがありません。先に maimai でらっくすNET で B50 ボタンを押してください。',
      failed: 'エラーが発生しました：{message}',
      newCharts: '新曲枠 Best 15',
      oldCharts: 'ベスト枠 Best 35',
      summary: '合計 {total} · 平均 {average} · 最低 {min}',
      credit: 'スコア：maimai でらっくすNET ｜ 定数・ジャケット：arcade-songs ｜ ✦ でらっくスコアの星 ｜ ? 定数未確定',
      warnTargetsNetwork: '公式のレーティング対象楽曲ページを読み込めなかったため、全スコアから対象曲を選びました。もう一度 B50 ボタンを押すと再試行します。',
      warnTargetsLayout: '公式のレーティング対象楽曲ページを解析できなかったため、全スコアから対象曲を選びました。maimai でらっくすNET の構成が変わった可能性があります。',
      warnTotal: '計算したレーティング {total} が maimai でらっくすNET の {official} と一致しません。一部の定数やバージョンが誤っている可能性があります。',
      warnEstimated: '{count} 譜面は定数が未確定のため、推定値を使用しています（? 付き）。',
      warnMissing: '{chart}：楽曲データベースにありません。定数はレベルからの推定値です。',
      warnAmbiguous: '{chart}：同名の楽曲があるため、ジャケットや定数が誤っている可能性があります。',
      warnLevel: '{chart}：レベルが楽曲データベースと異なるため、定数が古い可能性があります。',
      warnCovers: 'ジャケット {count} 枚をダウンロードできませんでした。ページを再読み込みすると再試行します。',
      errorLogin: 'maimai でらっくすNET を読み込めません。通信環境を確認し、ログインし直してから再試行してください。',
      errorNoScores: 'このアカウントにはまだスコアがありません。',
      errorLayout: 'スコアページを読み取れません。maimai でらっくすNET の構成が変わった可能性があります。',
      errorSongs: '譜面定数をダウンロードできませんでした（HTTP {status}）。',
      errorSongsNetwork: '譜面定数をダウンロードできませんでした。通信環境を確認し、ページを再読み込みしてください。',
    },
    'zh-CN': {
      languageName: '简体中文',
      language: '语言',
      openNet: '登录 maimai DX NET，然后点击页面左下角的 B50 按钮。',
      regionIntl: '国际服',
      regionJp: '日服',
      savePng: '保存 PNG',
      saveJpeg: '保存 JPEG',
      copyImage: '复制图片',
      copied: '已复制',
      copyFailed: '复制失败',
      sourceOfficial: '名单来源：官网 Rating 对象乐曲页',
      sourceCalculated: '名单来源：根据全部成绩计算',
      saveJson: '导出 JSON',
      preparing: '正在准备…',
      loadingSongs: '正在下载定数…',
      loadingCovers: '正在下载曲绘…',
      done: '完成：计算总分 {total}',
      demoDone: '演示 · 虚构成绩 · 总分 {total}',
      demoCredit: '虚构成绩 ｜ 谱面数据：DXRating (dxrating.net) ｜ 曲绘：arcade-songs',
      doneMatched: '完成：计算总分 {total}，与官网一致',
      noData: '没有成绩数据，请先在 maimai DX NET 页面点击 B50 按钮。',
      failed: '出错了：{message}',
      newCharts: '新版本 Best 15',
      oldCharts: '旧版本 Best 35',
      summary: '合计 {total} · 平均 {average} · 最低 {min}',
      credit: '成绩：maimai DX NET ｜ 定数与曲绘：arcade-songs ｜ ✦ DX 分数星级 ｜ ? 定数未确认',
      warnTargetsNetwork: '官网的 Rating 对象乐曲页加载失败，已改为从全部成绩中选曲。重新点击 B50 按钮可重试。',
      warnTargetsLayout: '无法识别官网的 Rating 对象乐曲页，已改为从全部成绩中选曲。官网页面结构可能已改变。',
      warnTotal: '计算总分 {total} 与官网 {official} 不一致，个别定数或版本可能有误。',
      warnEstimated: '{count} 张谱面的定数尚未确认，使用估算值（图上带 ?）。',
      warnMissing: '{chart}：曲库中没有找到，定数按等级估算。',
      warnAmbiguous: '{chart}：有同名曲，曲绘或定数可能对应错。',
      warnLevel: '{chart}：等级与曲库不一致，定数可能已过期。',
      warnCovers: '{count} 张曲绘下载失败，刷新本页可重试。',
      errorLogin: '无法读取 maimai DX NET，请检查网络并重新登录后再试。',
      errorNoScores: '这个账号还没有成绩。',
      errorLayout: '无法识别成绩页面，官网页面结构可能已改变。',
      errorSongs: '定数数据下载失败（HTTP {status}）。',
      errorSongsNetwork: '定数数据下载失败，请检查网络后刷新本页。',
    },
  };

  const translator = (language) => (key, params = {}) =>
    (MESSAGES[language]?.[key] ?? MESSAGES[DEFAULT_LANGUAGE][key] ?? key).replace(
      /\{(\w+)\}/g,
      (placeholder, name) => params[name] ?? placeholder,
    );

  async function loadLanguage() {
    const { language } = await chrome.storage.local.get('language');
    return language in MESSAGES ? language : DEFAULT_LANGUAGE;
  }

  /** 翻译页面里带 data-i18n 的元素。 */
  function translatePage(language) {
    const t = translator(language);
    document.documentElement.lang = language;
    for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  }

  /** 初始化语言下拉框；切换后保存选择并回调。返回当前语言。 */
  async function setupLanguageSelect(select, onChange) {
    for (const [code, { languageName }] of Object.entries(MESSAGES)) select.add(new Option(languageName, code));
    select.value = await loadLanguage();
    select.addEventListener('change', async () => {
      translatePage(select.value);
      onChange?.(select.value);
      await chrome.storage.local.set({ language: select.value });
    });
    translatePage(select.value);
    return select.value;
  }

  globalThis.B50I18n = { MESSAGES, translator, loadLanguage, setupLanguageSelect };
})();
