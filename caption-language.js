// 페이지(MAIN world)에서 document_start 시점에 실행된다.
// 여러 언어의 자막이 달린 영상에서 YouTube가 처음 띄우는 자막은 영상의 원래 언어와 상관없이 정해질 때가 많다.
// (YouTube 표시 언어의 자막이 없으면 일본어 노래에 영어 자막, 영어 강연에 베트남어 자막이 뜨는 식)
// 플레이어가 자막을 처음 고르는 순간을 잡아, 번역 전 원래 언어의 자막으로 바꿔 준다.
// 자막이 꺼져 있으면 켜지 않고, 사용자가 설정 메뉴에서 직접 고른 자막은 건드리지 않는다.
//
// 영상의 원래 언어는 다음 순서로 정한다.
// 1. 더빙(다국어 오디오) 영상: 오디오 트랙 중 '원본' 표시(acont=original)가 붙은 트랙의 언어
// 2. 음악이 아닌 영상: 자동 생성 자막의 언어. 음성 인식 언어라 실제로 말하는 언어와 맞는다.
//    (일본어 제목을 단 영어 방송 클립처럼 제목 언어와 말하는 언어가 다른 영상도 맞힌다)
// 3. 제목과 설명의 언어. Chrome 내장 언어 감지를 쓰는데, 페이지에서는 쓸 수 없으므로 bridge.js가 대신 돌려준다.
//    음악 영상은 노래에 음성 인식이 엉뚱한 언어로 잡히는 일이 잦아서(일본 노래에 폴란드어 자동 자막 등)
//    제목·설명의 언어를 먼저 보고, 자동 생성 자막의 언어는 제목·설명에서도 그 언어가 보일 때만 쓴다.
// 원래 언어를 알 수 없거나 그 언어의 자막이 없으면 YouTube가 고른 자막을 그대로 둔다.
(() => {
  'use strict';

  if (window.__ytCaptionLanguage) return;
  window.__ytCaptionLanguage = true;

  const SETTINGS_ATTR = 'data-yt-caption-language';
  const REQUEST_EVENT = 'yt-block-captions:caption-request'; // inject.js가 자막 요청마다 알린다
  const DETECT_EVENT = 'yt-block-captions:detect-language';
  const DETECTED_EVENT = 'yt-block-captions:language-detected';
  const DEFAULTS = { originalCaptions: true, preferUiLanguage: true };

  const MENU_GRACE_MS = 1500; // 설정 메뉴를 만진 뒤 이 시간 안에 처음 켜진 자막은 사용자가 고른 것으로 본다
  const AD_RETRY_MS = 1000; // 광고가 끝나기를 기다리며 다시 살펴보는 간격
  const AD_RETRY_LIMIT = 300;
  const DETECT_TIMEOUT_MS = 500;
  const MAX_DETECT_TEXT = 2000;

  // 언어 코드의 옛 이름과 같은 언어의 다른 이름 (YouTube는 히브리어를 iw로 쓴다)
  const LANGUAGE_ALIASES = { iw: 'he', in: 'id', ji: 'yi', jw: 'jv', tl: 'fil', nb: 'no', nn: 'no' };
  // 제목·설명에 흔히 붙는 영어 꼬리표. 일본어·한국어 노래 제목도 대개 이런 말을 달고 있어 감지를 흐린다.
  const LABEL_WORDS =
    /\b(?:official|music|video|lyrics?|mv|m\/v|pv|teaser|trailer|audio|visualizer|ver|version|feat|ft|prod)\b\.?/gi;

  // 설정은 bridge.js(격리된 world)가 <html> 속성에 써 준다.
  function getSettings() {
    try {
      const raw = document.documentElement.getAttribute(SETTINGS_ATTR);
      if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {}
    return DEFAULTS;
  }

  // 임베드한 쪽이 자막 언어를 정해 둔 플레이어(cc_lang_pref)는 그 뜻을 따른다.
  const embedChoosesLanguage = (() => {
    try {
      return new URLSearchParams(location.search).has('cc_lang_pref');
    } catch {
      return false;
    }
  })();

  // ---- 언어 코드 ----

  function baseLanguage(code) {
    const base = String(code || '')
      .toLowerCase()
      .split(/[-_]/)[0];
    return LANGUAGE_ALIASES[base] || base;
  }

  // 중국어 자막은 간체와 번체를 가린다. 어느 쪽인지 코드에 드러나지 않으면 null.
  function chineseScript(code) {
    const lower = String(code || '').toLowerCase();
    if (/^zh-(?:hant|tw|hk|mo)/.test(lower)) return 'hant';
    if (/^zh-(?:hans|cn|sg|my)/.test(lower)) return 'hans';
    return null;
  }

  // 자막의 언어 코드가 찾는 언어와 얼마나 잘 맞는지. 0이면 다른 언어다.
  function matchScore(trackCode, language) {
    if (!trackCode || baseLanguage(trackCode) !== baseLanguage(language)) return 0;
    if (trackCode.toLowerCase() === String(language).toLowerCase()) return 3;
    const script = chineseScript(trackCode);
    return script && script === chineseScript(language) ? 2 : 1;
  }

  // 그 언어의 자막을 고른다. 업로더 자막을 자동 생성 자막보다 앞세우고, 같은 조건이면 목록 순서를 따른다.
  function findTrack(tracks, language, allowAsr) {
    let best = null;
    let bestRank = 0;
    for (const track of tracks) {
      const asr = track.kind === 'asr';
      if (asr && !allowAsr) continue;
      const score = matchScore(track.languageCode, language);
      const rank = score && score + (asr ? 0 : 10);
      if (rank > bestRank) {
        best = track;
        bestRank = rank;
      }
    }
    return best;
  }

  function translationOf(track) {
    const translation = track && track.translationLanguage;
    return (translation && translation.languageCode) || '';
  }

  function sameTrack(a, b) {
    return Boolean(a && b) && a.vss_id === b.vss_id && translationOf(a) === translationOf(b);
  }

  // YouTube 표시 언어. YouTube도 이 언어의 자막이 있으면 그 자막을 먼저 띄운다.
  function uiLanguage() {
    try {
      const hl = window.ytcfg && typeof window.ytcfg.get === 'function' && window.ytcfg.get('HL');
      if (hl) return hl;
    } catch {}
    return document.documentElement.lang || navigator.language || '';
  }

  // ---- 원래 언어 알아내기 ----

  // 오디오 형식마다 붙은 xtags를 읽는다. protobuf를 base64로 적은 것으로, 안에 acont=original, lang=en 같은
  // 키·값 쌍이 들어 있다. (바깥 필드 1이 쌍 하나, 그 안의 필드 1이 키, 필드 2가 값)
  function decodeXtags(value) {
    const tags = {};
    try {
      const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
      const bytes = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
      let i = 0;
      const varint = () => {
        let n = 0;
        let shift = 0;
        let b;
        do {
          b = bytes.charCodeAt(i++);
          n += (b & 127) * 2 ** shift;
          shift += 7;
        } while (b & 128);
        return n;
      };
      // end까지 길이가 붙은 필드를 하나씩 visit(필드 번호, 필드 끝)에 넘긴다.
      const fields = (end, visit) => {
        while (i < end) {
          const key = varint();
          if ((key & 7) !== 2) return;
          const length = varint();
          const stop = i + length;
          visit(key >> 3, stop);
          i = stop;
        }
      };
      fields(bytes.length, (field, stop) => {
        if (field !== 1) return;
        let name = '';
        let text = '';
        fields(stop, (inner, innerStop) => {
          if (inner === 1) name = bytes.slice(i, innerStop);
          if (inner === 2) text = bytes.slice(i, innerStop);
        });
        if (name) tags[name] = text;
      });
    } catch {}
    return tags;
  }

  // 더빙 영상의 원본 오디오 언어. 더빙이 없는 영상에는 이 표시가 없다.
  // (기본 오디오(audioIsDefault)는 사용자의 언어로 더빙된 트랙일 수 있어 원본 표시를 본다)
  function originalAudioLanguage(response) {
    const formats = (response.streamingData && response.streamingData.adaptiveFormats) || [];
    for (const format of formats) {
      if (!format || !format.audioTrack || typeof format.xtags !== 'string') continue;
      const tags = decodeXtags(format.xtags);
      if (tags.acont === 'original') return tags.lang || String(format.audioTrack.id || '').split('.')[0] || null;
    }
    return null;
  }

  // 언어 감지에 넘길 글. videoDetails의 제목과 설명은 시청자의 언어로 번역되지 않은 원래 글이다.
  function describingText(response) {
    const details = response.videoDetails || {};
    return [details.title, details.shortDescription]
      .filter((text) => typeof text === 'string')
      .join('\n')
      .replace(/https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+/g, ' ')
      .replace(/[#@]\S+/g, ' ')
      .replace(LABEL_WORDS, ' ')
      .slice(0, MAX_DETECT_TEXT);
  }

  // bridge.js에 언어 감지를 맡긴다. 결과는 비율이 높은 순서의 [{ language, percentage }]이고,
  // 감지하지 못했거나 응답이 없으면 빈 배열이다.
  let detectCount = 0;
  function detectLanguages(text) {
    return new Promise((resolve) => {
      if (!text.trim()) return resolve([]);
      const id = 'detect-' + ++detectCount;
      let timer = null;
      const finish = (languages) => {
        document.removeEventListener(DETECTED_EVENT, onReply);
        clearTimeout(timer);
        resolve(
          languages
            .filter((l) => l && typeof l.language === 'string' && l.language !== 'und')
            .sort((a, b) => (b.percentage || 0) - (a.percentage || 0))
        );
      };
      const onReply = (event) => {
        try {
          const reply = JSON.parse(event.detail);
          if (reply && reply.id === id) finish(Array.isArray(reply.languages) ? reply.languages : []);
        } catch {}
      };
      timer = setTimeout(() => finish([]), DETECT_TIMEOUT_MS);
      document.addEventListener(DETECTED_EVENT, onReply);
      document.dispatchEvent(new CustomEvent(DETECT_EVENT, { detail: JSON.stringify({ id, text }) }));
    });
  }

  async function originalLanguage(response, tracks) {
    const audio = originalAudioLanguage(response);
    if (audio) return audio;

    const asr = tracks.filter((t) => t.kind === 'asr').map((t) => t.languageCode);
    const renderer = response.microformat && response.microformat.playerMicroformatRenderer;
    const music = Boolean(renderer && renderer.category === 'Music');
    if (asr.length === 1 && !music) return asr[0];

    const detected = await detectLanguages(describingText(response));
    if (detected.length && findTrack(tracks, detected[0].language, true)) return detected[0].language;
    // 제목·설명의 언어로 된 자막이 없으면, 자동 생성 자막 중 제목·설명에서도 보이는 언어를 쓴다.
    return asr.find((code) => detected.some((l) => baseLanguage(l.language) === baseLanguage(code))) || null;
  }

  // 지금 자막이 이미 그 언어의 업로더 자막인지 (en-GB와 en-US처럼 지역만 다른 것도 같은 언어로 본다)
  function alreadyShowing(current, language) {
    return current.kind !== 'asr' && !translationOf(current) && matchScore(current.languageCode, language) > 0;
  }

  // 띄울 자막을 고른다. 지금 자막을 그대로 둘 때는 null.
  async function chooseTrack(player, current, settings) {
    const tracks = player.getOption('captions', 'tracklist', { includeAsr: true });
    if (!Array.isArray(tracks) || !tracks.length) return null;

    if (settings.preferUiLanguage) {
      const ui = uiLanguage();
      if (ui && alreadyShowing(current, ui)) return null;
      const mine = ui && findTrack(tracks, ui, false);
      if (mine) return mine;
      // 내 언어로 자동 번역해 보던 자막(YouTube가 지난번 선택을 기억해 띄운 것)도 그대로 둔다.
      if (ui && matchScore(translationOf(current), ui)) return null;
    }

    const response = player.getPlayerResponse && player.getPlayerResponse();
    if (!response) return null;
    const language = await originalLanguage(response, tracks);
    if (!language || alreadyShowing(current, language)) return null;
    return findTrack(tracks, language, true);
  }

  // ---- 자막이 처음 켜지는 순간 ----

  const decided = new WeakMap(); // 플레이어 → 자막 언어를 이미 정한 영상 ID
  const waitingForAd = new Set();
  let menuTouchedAt = -Infinity;

  // 설정 메뉴(자막 언어 목록이 있는 곳)를 누르거나 키보드로 다룬 시각을 기억해 둔다.
  const touchMenu = (event) => {
    const target = event.target;
    if (target && typeof target.closest === 'function' && target.closest('.ytp-settings-menu, .ytp-popup')) {
      menuTouchedAt = performance.now();
    }
  };
  for (const type of ['pointerdown', 'click', 'keydown']) document.addEventListener(type, touchMenu, true);

  // 그 영상을 재생 중인 플레이어. 광고 자막 요청은 광고 영상의 ID로 나가므로 여기서 걸러진다.
  function findPlayer(videoId) {
    for (const element of document.querySelectorAll('.html5-video-player')) {
      try {
        if (typeof element.getVideoData === 'function' && element.getVideoData().video_id === videoId) return element;
      } catch {}
    }
    return null;
  }

  function showingAd(player) {
    return player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting');
  }

  async function review(videoId) {
    const settings = getSettings();
    if (!settings.originalCaptions || embedChoosesLanguage) return;
    const player = findPlayer(videoId);
    if (!player || decided.get(player) === videoId) return;

    // 광고가 나오는 동안은 플레이어의 자막 목록도 광고의 것이다. 광고가 끝나면 다시 본다.
    if (showingAd(player)) {
      if (waitingForAd.has(videoId)) return;
      waitingForAd.add(videoId);
      let tries = 0;
      const timer = setInterval(() => {
        if (showingAd(player) && ++tries < AD_RETRY_LIMIT) return;
        clearInterval(timer);
        waitingForAd.delete(videoId);
        review(videoId);
      }, AD_RETRY_MS);
      return;
    }

    let current;
    try {
      current = player.getOption('captions', 'track');
    } catch {
      return;
    }
    if (!current || !current.languageCode) return; // 자막이 꺼져 있다

    decided.set(player, videoId);
    if (performance.now() - menuTouchedAt < MENU_GRACE_MS) return; // 사용자가 메뉴에서 직접 골랐다

    try {
      const target = await chooseTrack(player, current, settings);
      if (!target || sameTrack(current, target)) return;
      // 언어를 감지하는 동안 다른 영상으로 넘어갔거나 자막이 바뀌었으면 그만둔다.
      if (findPlayer(videoId) !== player || !sameTrack(player.getOption('captions', 'track'), current)) return;
      player.setOption('captions', 'track', target);
    } catch {}
  }

  // 자막 요청은 플레이어가 자막을 고른 직후에 나간다. 요청을 보내는 플레이어 코드 안에서 자막을 바꾸지 않도록
  // 한 박자 뒤에 살펴본다. 그래도 응답이 오기 전이라, 잘못 고른 자막이 화면에 비치지는 않는다.
  document.addEventListener(REQUEST_EVENT, (event) => {
    const match = String(event.detail || '').match(/[?&]v=([^&]+)/);
    if (match) setTimeout(() => review(decodeURIComponent(match[1])), 0);
  });
})();
