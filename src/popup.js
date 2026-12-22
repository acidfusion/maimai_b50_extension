B50I18n.setupLanguageSelect(document.getElementById('language'));

// A five-digit Easter egg, scoped to the extension popup.
let sequence = '';
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  sequence = /^\d$/.test(event.key) ? (sequence + event.key).slice(-5) : '';
  if (sequence === '15325') {
    sequence = '';
    chrome.tabs.create({ url: chrome.runtime.getURL('src/result.html#15325') });
  }
});
