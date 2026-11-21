// 격리된 world에서 실행된다. 페이지 스크립트(inject.js, caption-language.js)는 chrome.* API를 쓸 수 없으므로,
// 저장된 설정을 <html> 속성에 적어 전달하고, 바뀌면 이벤트로 알려 준다. 언어 감지도 대신 해 준다.
(() => {
  'use strict';

  const SETTINGS_ATTR = 'data-yt-block-captions';
  const LANGUAGE_ATTR = 'data-yt-caption-language'; // caption-language.js가 본다
  const KEEP_VISIBLE_ATTR = 'data-yt-caption-keep-visible'; // caption-visibility.css가 본다
  const CHANGED_EVENT = 'yt-block-captions:changed';
  const DETECT_EVENT = 'yt-block-captions:detect-language';
  const DETECTED_EVENT = 'yt-block-captions:language-detected';
  const DEFAULTS = {
    enabled: true,
    linesPerBlock: 1,
    fixTranslated: true,
    keepVisible: true,
    originalCaptions: true,
    preferUiLanguage: true,
  };

  let published = null;

  function publish(settings) {
    const root = document.documentElement;
    root.toggleAttribute(KEEP_VISIBLE_ATTR, Boolean(settings.keepVisible));

    // 자막 언어 설정은 다음에 자막이 켜질 때 쓰이므로 속성만 바꿔 둔다.
    const { originalCaptions, preferUiLanguage } = settings;
    root.setAttribute(LANGUAGE_ATTR, JSON.stringify({ originalCaptions, preferUiLanguage }));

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

  // caption-language.js가 영상 제목·설명의 언어를 물으면 Chrome 내장 언어 감지(CLD)로 답한다.
  // world 사이에는 문자열만 오갈 수 있으므로 JSON으로 주고받는다.
  document.addEventListener(DETECT_EVENT, (event) => {
    let request;
    try {
      request = JSON.parse(event.detail);
    } catch {
      return;
    }
    if (!request || typeof request.text !== 'string') return;

    const reply = (result) => {
      const languages = result && Array.isArray(result.languages) ? result.languages : [];
      document.dispatchEvent(
        new CustomEvent(DETECTED_EVENT, { detail: JSON.stringify({ id: request.id, languages }) })
      );
    };
    try {
      chrome.i18n.detectLanguage(request.text, (result) => {
        reply(chrome.runtime.lastError ? null : result);
      });
    } catch {
      reply(null);
    }
  });
})();
