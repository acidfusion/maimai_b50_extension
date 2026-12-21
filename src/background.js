// 内容脚本抓完成绩后发到这里；数据只放在内存型的 session storage，关闭浏览器即清除。
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'b50:scraped') return;
  (async () => {
    await chrome.storage.session.set({ b50: message.payload, b50TabId: sender.tab.id });
    await chrome.tabs.create({ url: chrome.runtime.getURL('src/result.html') });
    sendResponse({ ok: true });
  })().catch((error) => sendResponse({ ok: false, error: error.message }));
  return true; // 异步响应
});
