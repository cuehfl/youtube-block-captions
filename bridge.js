// 격리된 world에서 실행된다. 페이지 스크립트(inject.js)는 chrome.storage를 쓸 수 없으므로,
// 저장된 설정을 <html> 속성에 적어 전달하고, 바뀌면 이벤트로 알려 준다.
(() => {
  'use strict';

  const SETTINGS_ATTR = 'data-yt-block-captions';
  const KEEP_VISIBLE_ATTR = 'data-yt-caption-keep-visible'; // caption-visibility.css가 본다
  const CHANGED_EVENT = 'yt-block-captions:changed';
  const DEFAULTS = { enabled: true, linesPerBlock: 1, fixTranslated: true, keepVisible: true };

  let published = null;

  function publish(settings) {
    const root = document.documentElement;
    root.toggleAttribute(KEEP_VISIBLE_ATTR, Boolean(settings.keepVisible));

    // 자막 변환에 쓰이는 설정이 바뀌었을 때만 자막을 다시 불러오게 한다.
    const { enabled, linesPerBlock, fixTranslated } = settings;
    const conversion = JSON.stringify({ enabled, linesPerBlock, fixTranslated });
    if (conversion === published) return;
    root.setAttribute(SETTINGS_ATTR, conversion);
    if (published !== null) document.dispatchEvent(new CustomEvent(CHANGED_EVENT));
    published = conversion;
  }

  chrome.storage.sync.get(DEFAULTS, publish);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync') chrome.storage.sync.get(DEFAULTS, publish);
  });
})();
