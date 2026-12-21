// 在 maimai DX NET 左下角加一个 B50 按钮，点击后抓取成绩并打开结果页。
(() => {
  const LABEL = 'B50';
  const host = document.createElement('div');
  host.id = 'b50-generator';
  // Shadow DOM 隔离官网样式
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      button {
        position: fixed; left: 20px; bottom: 24px; z-index: 2147483647;
        padding: 14px 22px; border: 3px solid #fff; border-radius: 999px;
        background: #7b3fc4; color: #fff; font: 700 18px/1.2 system-ui, sans-serif;
        box-shadow: 0 4px 14px rgb(0 0 0 / .35); cursor: pointer;
      }
      button:hover { background: #6a32ae; }
      button:disabled { background: #666; cursor: progress; }
    </style>
    <button type="button">${LABEL}</button>`;
  const button = root.querySelector('button');

  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const payload = await B50Scraper.scrape((done, total) => {
        button.textContent = `${LABEL} ${done}/${total}`;
      });
      const reply = await chrome.runtime.sendMessage({ type: 'b50:scraped', payload });
      if (!reply?.ok) throw new Error(reply?.error ?? 'no response');
    } catch (error) {
      console.error('[B50]', error);
      const t = B50I18n.translator(await B50I18n.loadLanguage());
      alert(error.i18nKey ? t(error.i18nKey) : t('failed', { message: error.message }));
    } finally {
      button.disabled = false;
      button.textContent = LABEL;
    }
  });

  document.documentElement.append(host);
})();

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.type !== 'b50:jackets' || sender.url !== chrome.runtime.getURL('src/result.html')) return;
  B50Scraper.jackets(message.scrapedAt, message.positions).then(respond, () => respond({}));
  return true;
});
