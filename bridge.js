// 격리된 world에서 실행된다. 페이지 스크립트(inject.js)는 chrome.storage를 쓸 수 없으므로,
// 저장된 설정을 <html> 속성에 적어 전달하고, 바뀌면 이벤트로 알려 준다.
(() => {
  'use strict';

  const SETTINGS_ATTR = 'data-yt-block-captions';
  const CHANGED_EVENT = 'yt-block-captions:changed';
  const DEFAULTS = { enabled: true, linesPerBlock: 1, fixTranslated: true };

  function publish(settings, notify) {
    document.documentElement.setAttribute(SETTINGS_ATTR, JSON.stringify(settings));
    if (notify) document.dispatchEvent(new CustomEvent(CHANGED_EVENT));
  }

  chrome.storage.sync.get(DEFAULTS, (settings) => publish(settings, false));

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    chrome.storage.sync.get(DEFAULTS, (settings) => publish(settings, true));
  });
})();
