// 페이지(MAIN world)에서 document_start 시점에 실행된다.
// YouTube 플레이어가 받아 가는 자막 응답(/api/timedtext, json3 형식)을 가로채서,
// 단어 단위로 흘러나오는 자동 생성 자막을 일반 자막과 같은 블록 형식으로 바꿔 돌려준다.
// 플레이어가 직접 그리므로 글꼴·크기·위치 등 사용자의 자막 설정은 그대로 유지된다.
//
// 변환 방식은 두 가지다.
// - 줄 단위: 자동 자막의 한 줄(타임스탬프 하나)을 그대로 한 블록으로 만든다.
// - 문장 단위: 자동 번역 자막에 쓴다(자동 생성 자막의 번역본과, 꾸밈이 없는 업로더 자막의 번역본).
//   YouTube는 번역문을 원문 줄 칸에 단어 정렬로 끼워 넣기 때문에
//   마침표만 다음 줄로 밀리거나 문장 대부분이 마지막 줄에 몰린다. 그래서 글자를 모두 이어 붙인 뒤
//   문장부호를 기준으로 다시 나누고, 표시 시간도 문장 길이에 맞게 다시 배분한다.
//   문장이 시작하고 끝나는 시각은 같은 영상의 원문 자동 자막(단어별 시각이 정확하다)에서 가져온다.
(() => {
  'use strict';

  if (window.__ytBlockCaptions) return;
  window.__ytBlockCaptions = true;

  const SETTINGS_ATTR = 'data-yt-block-captions';
  const CHANGED_EVENT = 'yt-block-captions:changed';
  const CAPTION_REQUEST_EVENT = 'yt-block-captions:caption-request'; // caption-language.js가 듣는다
  const DEFAULTS = { enabled: true, linesPerBlock: 1, fixTranslated: true };

  const MIN_DURATION_MS = 100;

  // 줄 단위: 말이 이 시간보다 오래 끊기면 다음 줄을 같은 블록으로 묶지 않는다.
  const MAX_JOIN_GAP_MS = 2000;

  // 문장 단위. 너비는 한글·한자·가나를 2, 그 밖의 글자를 1로 센다.
  const LINE_WIDTH = 60; // 화면 한 줄에 들어가는 정도의 너비
  const SHORT_MS = 1200; // 이보다 짧게 지나가는 문장은 이웃 문장과 한 블록으로 묶는다
  const MAX_LEAD_MS = 2000; // 짧은 문장을 앞 블록에 묶을 때, 그 문장이 말보다 먼저 보여도 되는 한도
  const MAX_SENTENCE_WIDTH = LINE_WIDTH * 3; // 문장부호 없이 이보다 길어지면 줄 경계에서 끊는다
  const MIN_TERMINATORS_PER_WIDTH = 1 / 300; // 문장부호가 이보다 드물면 줄 단위로 되돌아간다
  // 긴 문장을 나눌 때의 비용. 블록 하나의 비용은 (한 줄 너비에서 모자란 비율)²이다.
  const OVERFLOW_WEIGHT = 25; // 한 줄 너비를 넘칠 때는 이만큼 더 무겁게 친다
  const MAX_OVERFLOW = 1.25; // 블록은 한 줄 너비의 이 배수를 넘지 않는다
  const BAD_BREAK = 0.35; // 붙어 다니는 말 사이를 끊을 때
  const WEAK_BREAK = 0.15; // 끊을 수는 있지만 덜 좋은 자리
  const COMMA_BONUS = 0.25; // 쉼표 뒤에서 끊을 때
  const READ_MS_PER_WIDTH = 40; // 읽는 데 필요한 최소 시간(한글 기준 초당 약 12자)
  const MIN_READ_MS = 1000;
  const MAX_READ_MS = 3000;
  // 읽을 시간을 확보하려고 블록 경계를 옮길 수 있는 한도
  const MAX_EARLY_MS = 200; // 말보다 먼저 띄우는 쪽
  const MAX_LATE_MS = 1000; // 말이 끝난 뒤 더 남겨 두는 쪽
  const LAST_WORD_MS = 500; // 원문에서 문장의 마지막 단어가 이어진다고 보는 시간
  const SOURCE_TIMEOUT_MS = 3000; // 원문 자막을 기다리는 한도

  const WIDE_CHAR = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/;
  const UNSPACED_SCRIPT = /[\u2e80-\u312f\u31a0-\u9fff\uf900-\ufaff\uff66-\uff9f]/; // 한자·가나: 띄어 쓰지 않는다
  const TERMINATOR = /[.!?…。！？]/;
  const CLOSING_QUOTE = /["'”’)\]」』】]/;
  const CLOSING_MARK = /[.,!?;:%…。，、！？)\]}」』】”’]/;
  const OPENING_MARK = /[(\[{「『【“‘]/;
  const PAUSE_MARK = /[,;:，、]/;
  const ABBREVIATION = /(?:^|[\s(\[])(?:[A-Z]|Mr|Mrs|Ms|Dr|Prof|St|vs|etc|No|Inc|Ltd|Jr|Sr)$/;
  const TRAILING_MARKS = /[^\p{L}\p{N}]+$/u;

  // 번역문에서 조사만 다음 줄로 떨어져 나온 경우 앞말에 붙이기 위한 목록.
  // '이', '한'처럼 띄어 쓰는 말과 모양이 같은 것은 넣지 않았다.
  const ATTACHED_PARTICLE =
    /^(?:은|는|을|를|의|에|가|도|와|과|로|으로|에서|에게|에는|에도|까지|부터|처럼|마다|조차|밖에|라고|이라고|라는|이라는|이라면|입니다|이며|이지만|였습니다|이었습니다|예요|이에요|이죠|죠|요|들|들이|들은|들을|들의|들도|적인|적으로|씩|째|쯤)$/;

  // 긴 문장을 나눌 때 끊지 않는 편이 좋은 자리를 가려내는 규칙(한국어 기준의 어림 규칙).
  // 뒷말을 꾸미는 말: 목적격 조사, 관형형(~하는, 새로운, 다른, ~적인), 정도 부사 등
  const BINDS_FORWARD =
    /(?:[을를야]|(?:하|있|없|되|라|다)는|[운한른떤런]|적인|많은|같은|작은|좋은|높은|가장|매우|아주|정말|너무|훨씬|더욱|거의|모든|여러|바로|가지|번째)$/;
  // 앞말에 기대는 말: 보조 용언(~고 있다, ~지 않다, ~고 싶다, ~해 본)과 '위해', '대한', '때문' 등
  const BINDS_BACKWARD = /^(?:있|없|않|못하|싶|같|봤|위해|위한|대한|대해|관한|관해|통해|따라|때문|동안|정도)|^본$/;
  // 조사나 어미로 끝난 말. 이렇게 끝나지 않은 말(맥북 / 프로, 시각 / 자료)은 뒷말과 한 덩어리일 때가 많다.
  const PHRASE_END = /[은는이가에도로서고며면만와과나요죠다지게히데럼터니까라써엔]$/;
  // 의존 명사(수, 것, 중, 때…)도 앞말에 기댄다. 뒤에 조사가 붙은 꼴까지 본다.
  const DEPENDENT_WORD =
    /^(?:수|것|중|때|등|뿐|줄|데|듯|점|채|만큼)(?:에|에서|은|는|이|가|을|를|도|만|의|처럼|으로|로|인|일|입니다|이다)?$/;
  const ENDS_WITH_PARTICLE = /[에의은는이가을를도로와과서며고]$/;
  const NAME_PART = /^[A-Z0-9][A-Za-z0-9.+-]*$/; // 이어지는 영문·숫자 이름(Final Cut Pro, M5 Max)
  const SOUND_TAG =/^\s*[\[(（［][^\[\]()（）［］]*[\])）］]\s*$/; // [음악], (박수)
  const HAS_WORD = /[\p{L}\p{N}]/u;

  // 설정은 bridge.js(격리된 world)가 <html> 속성에 써 준다.
  function getSettings() {
    try {
      const raw = document.documentElement.getAttribute(SETTINGS_ATTR);
      if (raw) {
        const s = { ...DEFAULTS, ...JSON.parse(raw) };
        s.linesPerBlock = Math.min(3, Math.max(1, Number(s.linesPerBlock) || 1));
        return s;
      }
    } catch {}
    return DEFAULTS;
  }

  function isTimedTextUrl(url) {
    return typeof url === 'string' && url.includes('/api/timedtext');
  }

  // 자동 생성 자막인지. 업로더가 올린 자막은 번역본을 문장 단위로 정리할 때만 바꾼다.
  function isAutoCaption(data, url) {
    if (/[?&]kind=asr(&|$)/.test(url)) return true;
    return data.events.some(
      (ev) => ev && Array.isArray(ev.segs) && ev.segs.some((s) => s && 'acAsrConf' in s)
    );
  }

  function isTranslated(url) {
    return /[?&]tlang=[^&]/.test(url);
  }

  function textWidth(text) {
    let width = 0;
    for (let i = 0; i < text.length; i++) width += WIDE_CHAR.test(text[i]) ? 2 : 1;
    return width;
  }

  // 자동 자막의 이벤트들을 "줄" 단위로 정리한다. 각 줄은 시작 시각과 단어(토큰)별 시각을 가진다.
  // - 일반 이벤트: 새 줄 하나 (segs 안의 단어들은 tOffsetMs로 하나씩 나타난다)
  // - aAppend 이벤트: 앞 줄에 덧붙이는 내용. 보통은 줄바꿈("\n")뿐이다.
  // 줄바꿈이 내용 없이 연달아 오면 그 사이는 빈 줄이다. 번역 자막에서는 원문에 말이 있었지만
  // 번역문이 배정되지 않은 줄이 이렇게 나타나므로, 문장의 시작 시각을 정할 때 쓴다.
  function extractSlots(events) {
    const slots = [];
    let current = null; // 내용을 덧붙일 수 있는 줄
    let pendingBreak = null; // 줄바꿈 뒤 아직 내용이 오지 않은 줄의 시작 시각

    const open = (start, end) => {
      current = { start, end, tokens: [] };
      slots.push(current);
      pendingBreak = null;
    };

    for (const ev of events) {
      if (!ev || !Array.isArray(ev.segs)) continue;
      const start = Number(ev.tStartMs) || 0;
      const end = start + (Number(ev.dDurationMs) || 0);
      const texts = ev.segs.map((s) => (s && typeof s.utf8 === 'string' ? s.utf8 : ''));

      if (ev.aAppend !== 1) {
        if (!texts.join('').trim()) continue;
        open(start, end);
        ev.segs.forEach((s, i) => {
          if (texts[i]) current.tokens.push({ text: texts[i], time: start + (s.tOffsetMs > 0 ? s.tOffsetMs : 0) });
        });
        continue;
      }

      texts
        .join('')
        .split('\n')
        .forEach((part, index) => {
          if (index > 0) {
            if (pendingBreak !== null) slots.push({ start: pendingBreak, end: pendingBreak, tokens: [] });
            pendingBreak = start;
            current = null;
          }
          if (part.trim()) {
            if (!current) open(start, end);
            current.tokens.push({ text: part, time: start });
            current.end = Math.max(current.end, end);
          }
        });
    }

    for (const slot of slots) {
      slot.key = String(slot.start); // 원문 자막의 같은 줄과 짝지을 때 쓴다
      slot.text = slot.tokens.map((t) => t.text).join('');
      slot.isTag = SOUND_TAG.test(slot.text);
    }
    return slots;
  }

  // ---- 업로더가 만든 자막 ----
  // 업로더 자막을 자동 번역하면, 번역본은 원문과 똑같은 자막 칸(시작 시각·길이)과 줄 구조를 유지하고
  // 번역문만 그 줄들에 다시 나뉘어 담긴다. 그래서 자동 자막의 번역본과 마찬가지로 빈 줄이 생기고
  // 짧은 칸에 긴 문장이 몰린다. 여기서는 자막 칸 안의 각 줄을 하나의 "줄"로 삼아 같은 방식으로 다룬다.

  function cueText(ev) {
    return ev.segs.map((s) => (s && typeof s.utf8 === 'string' ? s.utf8 : '')).join('');
  }

  // 글꼴·색·위치 같은 꾸밈이 없는 단순한 자막인지. 꾸밈이 있는 자막은 다시 나누면 꾸밈을 잃으므로 건드리지 않는다.
  function isPlainCues(data) {
    const blank = (list) => !Array.isArray(list) || list.every((item) => !item || !Object.keys(item).length);
    if (!blank(data.pens) || !blank(data.wsWinStyles) || !blank(data.wpWinPositions)) return false;
    return data.events.every((ev) => {
      if (!ev) return true;
      if ('wWinId' in ev || 'aAppend' in ev || 'wpWinPosId' in ev || 'wsWinStyleId' in ev || 'id' in ev) return false;
      return !Array.isArray(ev.segs) || ev.segs.every((s) => !s || (!('pPenId' in s) && !(s.tOffsetMs > 0)));
    });
  }

  // 자막 칸마다 줄별 길이를 구한다. 원문 자막에서 구해 두었다가, 자막 칸의 표시 시간을 줄에 나눠 줄 때 쓴다.
  function lineWeights(events) {
    const weights = new Map();
    for (const ev of events) {
      if (!ev || !Array.isArray(ev.segs)) continue;
      const lines = cueText(ev).split('\n');
      if (lines.length > 1) weights.set(Number(ev.tStartMs) || 0, lines.map((line) => textWidth(line.trim())));
    }
    return weights;
  }

  // 업로더 자막에는 단어별 시각이 없으므로 추정한다. 자막 칸의 표시 시간을 원문 줄 길이에 비례해
  // 줄에 나누고(원문을 모르면 똑같이 나누고), 줄 안에서는 글자 위치에 비례해 단어 시각을 매긴다.
  function extractCueSlots(events, weights) {
    const slots = [];
    for (const ev of events) {
      if (!ev || !Array.isArray(ev.segs)) continue;
      const start = Number(ev.tStartMs) || 0;
      const duration = Number(ev.dDurationMs) || 0;
      const lines = cueText(ev).split('\n');

      const known = weights && weights.get(start);
      const usable = known && known.length === lines.length && known.some((w) => w > 0);
      const weight = lines.map((line, i) => (usable ? known[i] : 1));
      const total = weight.reduce((sum, w) => sum + w, 0);

      let before = 0;
      lines.forEach((line, index) => {
        const lineStart = start + (duration * before) / total;
        const lineSpan = (duration * weight[index]) / total;
        before += weight[index];

        const tokens = [];
        let offset = 0;
        for (const word of line.match(/\s*\S+\s*/g) || []) {
          tokens.push({ text: word, time: lineStart + (lineSpan * offset) / line.length });
          offset += word.length;
        }
        slots.push({
          key: start + ':' + index,
          start: lineStart,
          end: start + duration,
          tokens,
          text: line,
          isTag: SOUND_TAG.test(line),
        });
      });
    }
    return slots;
  }

  // ---- 줄 단위 ----
  // 한 블록은 첫 줄의 시작 시각에 통째로 나타나고,
  // 다음 블록이 시작되면(또는 원래 표시 시간이 끝나면) 사라진다.
  function buildLineBlocks(slots, linesPerBlock) {
    const lines = slots
      .filter((slot) => slot.text.trim())
      .map((slot) => ({
        start: slot.start,
        end: slot.end,
        lastWord: Math.max(...slot.tokens.map((t) => t.time)),
        text: slot.text.replace(/\s+/g, ' ').trim(),
      }))
      .sort((a, b) => a.start - b.start);

    const blocks = [];
    let i = 0;
    while (i < lines.length) {
      const group = [lines[i]];
      while (group.length < linesPerBlock && i + group.length < lines.length) {
        const prev = group[group.length - 1];
        const next = lines[i + group.length];
        if (next.start - prev.lastWord > MAX_JOIN_GAP_MS) break;
        group.push(next);
      }
      i += group.length;

      const start = group[0].start;
      const nextStart = i < lines.length ? lines[i].start : Infinity;
      blocks.push({
        start,
        end: Math.min(group[group.length - 1].end, nextStart),
        text: group.map((line) => line.text).join('\n'),
      });
    }
    return blocks;
  }

  // ---- 문장 단위 ----

  // 모든 줄의 글자를 하나로 이어 붙이고, 글자마다 나타나는 시각과 속한 줄 번호를 기억한다.
  function buildStream(slots) {
    const chars = [];
    const time = [];
    const slot = [];
    let lastChar = '';
    let quotes = 0; // 지금까지 나온 곧은 따옴표(") 수. 홀수면 따옴표가 열려 있다.

    slots.forEach((s, index) => {
      const firstChar = s.text.trimStart()[0];
      if (!firstChar) return;

      // 줄과 줄 사이는 띄운다. 단, 닫는 문장부호 앞, 여는 문장부호 뒤, 띄어 쓰지 않는 문자끼리,
      // 그리고 조사만 다음 줄로 떨어져 나온 경우는 붙인다.
      const glue =
        !lastChar ||
        CLOSING_MARK.test(firstChar) ||
        OPENING_MARK.test(lastChar) ||
        (quotes % 2 === 1 && (lastChar === '"' || firstChar === '"')) ||
        (UNSPACED_SCRIPT.test(lastChar) && UNSPACED_SCRIPT.test(firstChar)) ||
        (HAS_WORD.test(lastChar) && ATTACHED_PARTICLE.test(s.tokens[0].text.trim()));
      if (!glue) {
        chars.push(' ');
        time.push(s.start);
        slot.push(index);
      }

      for (const token of s.tokens) {
        for (let i = 0; i < token.text.length; i++) {
          const ch = /\s/.test(token.text[i]) ? ' ' : token.text[i];
          chars.push(ch);
          time.push(token.time);
          slot.push(index);
          if (ch !== ' ') lastChar = ch;
          if (ch === '"') quotes++;
        }
      }
    });

    return { text: chars.join(''), time, slot };
  }

  // text[i..j)가 문장부호 묶음일 때, 거기서 문장이 끝나는지 판단한다.
  function isSentenceEnd(text, i, j) {
    if (text[i] !== '.' || j !== i + 1) return true; // 마침표 하나가 아니면(?, !, …, 。) 끝으로 본다
    const prev = text[i - 1] || '';
    const next = text[j] || '';
    if (/\d/.test(prev) && /\d/.test(next)) return false; // 3.5
    if (next && next !== ' ' && !WIDE_CHAR.test(next)) return false; // example.com, e.g
    if (ABBREVIATION.test(text.slice(Math.max(0, i - 6), i))) return false; // Dr. / J.
    return true;
  }

  function cleanText(text) {
    return text
      .replace(/\s+/g, ' ')
      .replace(/ ([.,!?;:%…。，、！？])/g, '$1')
      .trim();
  }

  // 원문(번역 전) 자동 자막에서 줄마다 문장이 끝나는 자리를 찾는다. 원문은 단어별 시각이 정확하므로
  // 번역 자막의 문장 경계를 실제 말에 맞추는 기준이 된다.
  // 결과: 줄 시작 시각 → [{ end: 문장의 마지막 단어가 끝나는 시각, next: 다음 문장의 첫 단어 시각(없으면 null) }]
  function sentenceMarks(slots) {
    const marks = new Map();
    slots.forEach((slot, index) => {
      const list = [];
      slot.tokens.forEach((token, i) => {
        const word = token.text.trim();
        const ending = word.match(/[.!?…。！？]+["'”’)\]」』】]*$/);
        if (!ending) return;
        if (ending[0] === '.' && ABBREVIATION.test(word.slice(0, ending.index))) return; // Dr.
        const following = slot.tokens[i + 1];
        const nextSlot = slots[index + 1];
        const next = following ? following.time : nextSlot ? nextSlot.start : null;
        list.push({ end: Math.min(token.time + LAST_WORD_MS, next === null ? Infinity : next), next });
      });
      if (list.length) marks.set(slot.key, list);
    });
    return marks;
  }

  // 글자 흐름을 문장으로 나누고, 문장마다 표시 구간을 정한다. 문장의 경계 시각은
  // - 원문 자막(marks)이 있으면: 번역문의 문장 끝 부호를 같은 줄의 원문 문장 끝과 순서대로 짝지어
  //   원문의 실제 단어 시각을 쓴다. 한 줄 안의 문장 수가 서로 다르면 그 줄은 아래 방법으로 추정한다.
  // - 없으면: 번역문의 문장 끝 부호가 놓인 시각으로 추정한다. 번역문의 단어 시각은 줄 안에서 고르게
  //   나눈 값일 뿐이라 0.5초 안팎 어긋날 수 있다.
  // 문장부호가 거의 없어 문장으로 나눌 수 없으면 null을 돌려준다.
  function splitSentences(stream, slots, marks, fromCues) {
    const { text, time, slot } = stream;
    const ranges = [];
    const endingsInSlot = new Map(); // 줄 번호 → 그 줄에서 끝난 문장 수
    let from = 0;
    const cut = (to, at) => {
      const range = { from, to, terminated: at >= 0 };
      if (range.terminated) {
        range.slot = slot[at];
        range.ordinal = endingsInSlot.get(range.slot) || 0;
        endingsInSlot.set(range.slot, range.ordinal + 1);
      }
      ranges.push(range);
      from = to;
    };

    let i = 0;
    while (i < text.length) {
      if (i > from && slot[i] !== slot[i - 1]) {
        // 줄이 바뀌는 자리: 효과음 표시는 따로 떼고, 문장부호 없이 너무 길어졌으면 여기서 끊는다.
        const tag = slots[slot[i]].isTag || slots[slot[i - 1]].isTag;
        if (tag || textWidth(text.slice(from, i)) > MAX_SENTENCE_WIDTH) cut(i, -1);
      }
      if (TERMINATOR.test(text[i])) {
        let j = i + 1;
        while (j < text.length && TERMINATOR.test(text[j])) j++;
        while (j < text.length && CLOSING_QUOTE.test(text[j])) j++;
        if (isSentenceEnd(text, i, j)) cut(j, i);
        i = j;
        continue;
      }
      i++;
    }
    if (from < text.length) cut(text.length, -1);

    const sentences = [];
    let terminatedCount = 0;
    let totalWidth = 0;
    let prev = null; // 앞 문장: { last: 마지막 글자 위치, start, mark, estimate }

    for (const range of ranges) {
      let a = range.from;
      let b = range.to;
      while (a < b && text[a] === ' ') a++;
      while (b > a && text[b - 1] === ' ') b--;
      const clean = cleanText(text.slice(a, b));
      if (!HAS_WORD.test(clean)) continue; // 문장부호만 남은 조각

      const last = b - 1;

      // 이 문장이 끝나는 시각: 원문에서 짝을 찾았으면 mark, 못 찾았으면 estimate
      let mark = null;
      if (range.terminated && marks) {
        const list = marks.get(slots[range.slot].key);
        if (list && list.length === endingsInSlot.get(range.slot)) mark = list[range.ordinal];
      }
      // 추정: 문장 끝 부호와 같은 줄의 다음 토큰 사이. 부호가 줄 맨 앞에 놓인 경우
      // (원문 줄이 앞 문장의 꼬리로 시작하는 경우) 부호 시각 그대로 쓰면 너무 이르다.
      let q = last + 1;
      while (q < text.length && slot[q] === slot[last] && time[q] === time[last]) q++;
      const estimate = q < text.length && slot[q] === slot[last] ? (time[last] + time[q]) / 2 : time[last];

      let start;
      if (!prev) {
        start = time[a];
      } else if (prev.mark && prev.mark.next !== null) {
        start = prev.mark.next; // 원문에서 이 문장의 첫 단어가 나오는 시각
      } else if (slot[a] === slot[prev.last]) {
        start = prev.estimate; // 앞 문장이 끝난 줄에서 바로 이어지는 문장
      } else {
        // 앞 문장이 끝난 줄과 이 문장의 첫 글자가 있는 줄 사이에, 번역문이 비어 있는 줄이 끼어 있을 수 있다.
        // 그 줄의 말이 어느 문장의 것인지는 알 수 없다. 자동 자막은 줄이 짧아 다음 문장의 머리인 경우가 많고,
        // 업로더 자막은 앞 문장의 꼬리("…in the field of computing")인 경우가 많았다.
        start = fromCues ? time[a] : Math.min(time[a], slots[slot[prev.last] + 1].start);
        // 앞 문장은 그 빈 줄들이 표시되는 동안에도 남아 있을 수 있다.
        const before = sentences[sentences.length - 1];
        for (let m = slot[prev.last] + 1; m < slot[a]; m++) before.naturalEnd = Math.max(before.naturalEnd, slots[m].end);
      }
      if (prev) start = Math.max(start, prev.start);

      const width = textWidth(clean);
      sentences.push({
        text: clean,
        width,
        start,
        anchor: !range.terminated ? null : mark ? mark.end : estimate,
        naturalEnd: slots[slot[last]].end,
        isTag: slots[slot[a]].isTag,
      });
      if (range.terminated) terminatedCount++;
      totalWidth += width;
      prev = { last, start, mark, estimate };
    }

    if (terminatedCount < totalWidth * MIN_TERMINATORS_PER_WIDTH) return null;

    sentences.forEach((s, k) => {
      const next = sentences[k + 1];
      const natural = Math.max(s.naturalEnd, s.anchor || 0);
      s.end = Math.max(s.start, next ? Math.min(next.start, natural) : natural);
      // 문장을 여러 블록으로 나눌 때 시간을 배분하는 구간의 끝
      s.spanEnd = s.anchor !== null && s.anchor > s.start ? Math.min(s.anchor, s.end) : s.end;
    });
    return sentences;
  }

  // 두 단어 사이에서 끊는 것이 얼마나 어색한지. 음수면 끊기 좋은 자리다.
  function breakPenalty(before, after, insideBrackets) {
    const prev = before.trim();
    const mark = prev.replace(/["'”’)\]」』】]+$/, '').slice(-1);
    const sentenceEnd = TERMINATOR.test(mark) && !ABBREVIATION.test(prev.slice(0, -1));
    if (PAUSE_MARK.test(mark) || sentenceEnd) return -COMMA_BONUS; // 쉼표나 문장 끝
    if (!/\s$/.test(before)) return 0; // 띄어쓰기가 아닌 자리(글자 단위로 쪼갠 경우)

    const word = prev.replace(TRAILING_MARKS, '');
    const next = after.trim().replace(TRAILING_MARKS, '');
    const last = word.charCodeAt(word.length - 1);
    const endsWithRieul = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 === 8;

    let penalty = 0;
    if (
      word.length === 1 || // 이, 그, 한, 큰, 수…
      endsWithRieul || // ~을/를, ~할
      BINDS_FORWARD.test(word) ||
      (/^\d/.test(word) && !ENDS_WITH_PARTICLE.test(word)) || // 16인치 (모델)
      (NAME_PART.test(word) && /^[A-Z0-9]/.test(next))
    ) {
      penalty += BAD_BREAK;
    } else if (word.endsWith('의') || (last >= 0xac00 && last <= 0xd7a3 && !PHRASE_END.test(word))) {
      penalty += WEAK_BREAK;
    }
    if (DEPENDENT_WORD.test(next) || BINDS_BACKWARD.test(next)) penalty += BAD_BREAK;
    if (insideBrackets) penalty += BAD_BREAK;
    return penalty;
  }

  // 한 블록의 너비가 얼마나 알맞은지. 한 줄 너비에 가까울수록 좋고, 넘치면 크게 나쁘다.
  function widthCost(width, maxWidth) {
    const slack = (maxWidth - width) / maxWidth;
    return slack >= 0 ? slack * slack : slack * slack * OVERFLOW_WEIGHT;
  }

  // 글을 끊을 수 있는 단위(띄어쓰기 기준)로 나누고, 경계마다 누적 너비와 끊을 때의 벌점을 구한다.
  function measure(text, maxWidth) {
    const units = [];
    for (const word of text.match(/\S+\s*/g) || []) {
      if (textWidth(word) > maxWidth) {
        // 띄어쓰기가 없는 긴 덩어리(일본어·중국어 등)는 글자 단위로 끊을 수 있게 한다.
        units.push(...word.match(/[\s\S][.,!?;:…。，、！？)\]」』】\s]*/gu));
      } else {
        units.push(word);
      }
    }

    const edge = [0]; // edge[i]: i번째 단위 앞까지의 누적 너비
    for (const unit of units) edge.push(edge[edge.length - 1] + textWidth(unit));

    // penalty[i]: i번째 단위 앞에서 끊을 때의 벌점. 괄호 안에서는 끊지 않는 편이 좋다.
    const penalty = [0];
    let depth = 0;
    for (let i = 1; i < units.length; i++) {
      for (const ch of units[i - 1]) depth += /[(\[（［]/.test(ch) ? 1 : /[)\]）］]/.test(ch) ? -1 : 0;
      penalty[i] = breakPenalty(units[i - 1], units[i], depth > 0);
    }
    return { units, edge, penalty };
  }

  // 문장을 블록 하나 또는 여러 개로 만든다. 길면 띄어쓰기에서 끊되, 블록 길이가 고르고
  // 끊는 자리가 자연스러운 조합을 고른다. 시간은 문장의 표시 구간을 글자 수에 비례해 나눈다.
  function splitSentence(sentence, maxWidth) {
    const { units, edge, penalty } = measure(sentence.text, maxWidth);
    const count = units.length;
    const total = edge[count];
    const chunkWidth = (i, j) => edge[j] - edge[i] - (units[j - 1].length - units[j - 1].trimEnd().length);

    // best[j]: 앞에서 j개 단위까지 나눴을 때의 최소 비용, cutAt[j]: 그때 마지막 블록이 시작하는 단위
    const best = [0];
    const cutAt = [0];
    for (let j = 1; j <= count; j++) {
      best[j] = Infinity;
      for (let i = j - 1; i >= 0; i--) {
        const width = chunkWidth(i, j);
        if (width > maxWidth * MAX_OVERFLOW && i < j - 1) break;
        const cost = best[i] + widthCost(width, maxWidth) + penalty[i];
        if (cost < best[j]) {
          best[j] = cost;
          cutAt[j] = i;
        }
      }
    }

    const cuts = [count];
    while (cuts[0] > 0) cuts.unshift(cutAt[cuts[0]]);

    const span = sentence.spanEnd - sentence.start;
    const blocks = [];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const text = units.slice(cuts[k], cuts[k + 1]).join('').trim();
      blocks.push({
        start: sentence.start + (span * edge[cuts[k]]) / total,
        end: k + 2 < cuts.length ? sentence.start + (span * edge[cuts[k + 1]]) / total : sentence.end,
        text,
        width: textWidth(text),
      });
    }
    return blocks;
  }

  // 문장들을 블록으로 만든다. 긴 문장은 나누고, 짧은 문장은 이웃과 묶는다.
  function packBlocks(sentences, maxWidth, mergeFreely) {
    const isShort = (b) => b.end - b.start < SHORT_MS;
    const blocks = [];
    let open = null; // 뒤 문장을 더 붙일 수 있는 블록

    for (const s of sentences) {
      const parts = s.isTag ? [] : splitSentence(s, maxWidth);
      if (parts.length > 1) {
        blocks.push(...parts);
        open = null;
        continue;
      }
      // 금방 지나가는 블록에는 뒤 문장을 이어 붙인다. 금방 지나가는 문장도 앞 블록에 붙이지만,
      // 앞 블록이 길면 붙이지 않는다. 그 문장이 앞 블록이 뜨는 순간부터, 즉 말해지기 한참 전부터 보이기 때문이다.
      const joinable =
        open &&
        !s.isTag &&
        open.end === s.start &&
        open.width + 1 + s.width <= maxWidth &&
        (mergeFreely || isShort(open) || (isShort(s) && open.end - open.start < MAX_LEAD_MS));
      if (joinable) {
        // 대화 표시(-)로 시작하는 문장은 줄을 바꿔 붙인다.
        open.text += (/^[-–—]\s/.test(s.text) ? '\n' : ' ') + s.text;
        open.width += 1 + s.width;
        open.end = s.end;
      } else {
        const block = { start: s.start, end: s.end, text: s.text, width: s.width };
        blocks.push(block);
        open = s.isTag ? null : block;
      }
    }
    return blocks;
  }

  // 글자 수에 비해 너무 빨리 지나가는 블록은 이웃 블록의 남는 시간(또는 빈 시간)을 가져와 늘린다.
  function balanceDurations(blocks) {
    const need = (b) => Math.min(MAX_READ_MS, Math.max(MIN_READ_MS, b.width * READ_MS_PER_WIDTH));
    const spare = (b) => Math.max(0, b.end - b.start - need(b));

    blocks.forEach((block, k) => {
      let shortBy = need(block) - (block.end - block.start);
      if (shortBy <= 0) return;

      const prev = blocks[k - 1];
      if (prev) {
        // 조금 일찍 띄운다. 말보다 먼저 뜨는 것이 눈에 띄지 않을 만큼만.
        const take = Math.min(shortBy, block.start - prev.end + spare(prev), MAX_EARLY_MS);
        if (take > 0) {
          block.start -= take;
          prev.end = Math.min(prev.end, block.start);
          shortBy -= take;
        }
      }

      const next = blocks[k + 1];
      if (shortBy > 0) {
        // 더 오래 둔다.
        const room = next ? next.start - block.end + spare(next) : shortBy;
        const take = Math.min(shortBy, room, MAX_LATE_MS);
        if (take > 0) {
          block.end += take;
          if (next) next.start = Math.max(next.start, block.end);
        }
      }
    });
  }

  // 한 줄에 다 들어가지 않는 블록에는 줄바꿈을 넣는다. 플레이어의 자동 줄바꿈에 맡기면
  // 낱말 중간에서 끊기고 줄 길이도 고르지 않다. 줄 길이가 고르고 끊는 자리가 자연스러운 조합을 고른다.
  function wrapLines(text, maxLines) {
    const count = Math.min(maxLines, Math.ceil(textWidth(text) / (LINE_WIDTH * MAX_OVERFLOW)));
    if (count < 2) return text;

    const { units, edge, penalty } = measure(text, LINE_WIDTH);
    const last = units.length;
    const ideal = edge[last] / count;
    const cost = (i, j) => ((edge[j] - edge[i] - ideal) / ideal) ** 2;

    let best = Infinity;
    let cuts = null;
    for (let a = 1; a < last; a++) {
      if (count === 2) {
        const total = cost(0, a) + cost(a, last) + penalty[a];
        if (total < best) [best, cuts] = [total, [a]];
        continue;
      }
      for (let b = a + 1; b < last; b++) {
        const total = cost(0, a) + cost(a, b) + cost(b, last) + penalty[a] + penalty[b];
        if (total < best) [best, cuts] = [total, [a, b]];
      }
    }
    if (!cuts) return text;

    const bounds = [0, ...cuts, last];
    return bounds
      .slice(1)
      .map((to, k) => units.slice(bounds[k], to).join('').trim())
      .join('\n');
  }

  function buildSentenceBlocks(slots, linesPerBlock, marks, fromCues) {
    const sentences = splitSentences(buildStream(slots), slots, marks, fromCues);
    if (!sentences) return null;
    const blocks = packBlocks(sentences, LINE_WIDTH * linesPerBlock, linesPerBlock > 1);
    balanceDurations(blocks);
    for (const block of blocks) block.text = wrapLines(block.text, linesPerBlock);
    return blocks;
  }

  // ---- 원문 자막: 번역 자막의 문장 경계를 실제 말에 맞추는 기준 ----
  // 번역 자막 요청 주소에서 tlang만 빼면 같은 자막 트랙의 원문을 받을 수 있다.
  // 플레이어가 원문 자막을 먼저 불러온 경우에는 그 응답을 그대로 기억해 두고 쓴다.
  const nativeFetch = typeof window.fetch === 'function' ? window.fetch : null;
  let source = null; // { key, marks: 줄별 문장 경계, weights: 자막 칸의 줄별 길이(업로더 자막만) }
  let sourceLoading = null; // { key, promise }

  // 같은 영상의 같은 자막 트랙인지 가리는 열쇠 (번역 여부만 다른 요청은 열쇠가 같다)
  function trackKey(url) {
    const param = (name) => (url.match(new RegExp('[?&]' + name + '=([^&]*)')) || [])[1] || '';
    return ['v', 'lang', 'kind', 'name'].map(param).join('|');
  }

  function sourceFor(url) {
    return source && source.key === trackKey(url) ? source : null;
  }

  function needsSource(url) {
    if (!nativeFetch || !isTimedTextUrl(url) || !isTranslated(url) || sourceFor(url)) return false;
    const settings = getSettings();
    return settings.enabled && settings.fixTranslated;
  }

  // 원문 자막에서 번역 자막을 다듬는 데 필요한 것을 뽑아 기억한다.
  function rememberSource(url, data) {
    const key = trackKey(url);
    if (isAutoCaption(data, url)) {
      source = { key, marks: sentenceMarks(extractSlots(data.events)), weights: null };
    } else if (isPlainCues(data)) {
      const weights = lineWeights(data.events);
      source = { key, marks: sentenceMarks(extractCueSlots(data.events, weights)), weights };
    }
  }

  // 원문 자막을 받아 둔다. 실패하거나 오래 걸리면 그냥 넘어가고, 그때는 문장 경계를 추정한다.
  function loadSource(url) {
    const key = trackKey(url);
    if (sourceLoading && sourceLoading.key === key) return sourceLoading.promise;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SOURCE_TIMEOUT_MS);
    const sourceUrl = url.replace(/([?&])tlang=[^&]*&?/, '$1').replace(/[?&]$/, '');
    const promise = nativeFetch
      .call(window, sourceUrl, { signal: controller.signal })
      .then((response) => (response.ok ? response.text() : ''))
      .then((text) => {
        const data = JSON.parse(text);
        if (Array.isArray(data.events)) rememberSource(sourceUrl, data);
      })
      .catch(() => {})
      .then(() => {
        clearTimeout(timer);
        if (sourceLoading && sourceLoading.promise === promise) sourceLoading = null;
      });
    sourceLoading = { key, promise };
    return promise;
  }

  // 변환할 대상이 아니면 null을 돌려준다.
  function convertData(data, url, settings) {
    if (!data || !Array.isArray(data.events)) return null;
    const auto = isAutoCaption(data, url);
    const translated = isTranslated(url);
    if (!translated) rememberSource(url, data);

    // 번역 자막: 문장 단위로 다시 나눈다. 자동 생성 자막의 번역본과, 꾸밈이 없는 업로더 자막의 번역본이 대상이다.
    let blocks = null;
    if (translated && settings.fixTranslated) {
      const origin = sourceFor(url);
      const slots = auto
        ? extractSlots(data.events)
        : isPlainCues(data)
          ? extractCueSlots(data.events, origin && origin.weights)
          : null;
      if (slots) blocks = buildSentenceBlocks(slots, settings.linesPerBlock, origin && origin.marks, !auto);
    }
    // 그 밖의 자동 생성 자막: 줄 단위 블록으로. 업로더 자막은 그대로 둔다.
    if (!blocks && auto) blocks = buildLineBlocks(extractSlots(data.events), settings.linesPerBlock);
    if (!blocks || !blocks.length) return null;

    // 블록이 시간 순서대로 겹치지 않게 놓이도록 마무리한다.
    const events = [];
    let lastStart = -Infinity;
    blocks.forEach((block, k) => {
      const start = Math.round(Math.max(block.start, lastStart + MIN_DURATION_MS));
      const nextStart = k + 1 < blocks.length ? blocks[k + 1].start : Infinity;
      const end = Math.max(start + MIN_DURATION_MS, Math.min(block.end, nextStart));
      events.push({ tStartMs: start, dDurationMs: Math.round(end - start), segs: [{ utf8: block.text }] });
      lastStart = start;
    });

    return { wireMagic: 'pb3', pens: [{}], wsWinStyles: [{}], wpWinPositions: [{}], events };
  }

  // 플레이어가 responseText를 여러 번 읽어도 한 번만 변환하도록 마지막 결과를 기억해 둔다.
  const textCache = { src: null, key: null, out: null };

  // 같은 응답이라도 설정이나 원문 자막 유무가 달라지면 결과가 달라진다.
  function conversionKey(settings, url) {
    return settings.linesPerBlock + '|' + settings.fixTranslated + '|' + (sourceFor(url) ? 'source' : '');
  }

  function convertText(text, url) {
    const settings = getSettings();
    if (!settings.enabled || typeof text !== 'string' || !text) return text;

    const key = conversionKey(settings, url) + '|' + url;
    if (textCache.src === text && textCache.key === key) return textCache.out;

    let out = text;
    try {
      const converted = convertData(JSON.parse(text), url, settings);
      if (converted) out = JSON.stringify(converted);
    } catch {
      // json3가 아닌 형식(srv3 등)이거나 예상하지 못한 구조면 그대로 둔다.
    }
    textCache.src = text;
    textCache.key = key;
    textCache.out = out;
    return out;
  }

  // ---- XMLHttpRequest 가로채기 ----
  const xhrProto = XMLHttpRequest.prototype;
  const xhrUrls = new WeakMap();
  const jsonCache = new WeakMap();

  const syncXhrs = new WeakSet();
  const waiting = new WeakMap(); // 원문 자막을 기다리느라 보내기를 미뤄 둔 요청

  const originalOpen = xhrProto.open;
  const originalSend = xhrProto.send;
  const originalAbort = xhrProto.abort;

  // YouTube가 자막 요청을 거절하면(요청이 잦을 때의 429 등) 플레이어는 아무 자막도 띄우지 않는다.
  // 확장 프로그램 탓인지 가릴 수 있도록 콘솔에 남겨 둔다.
  function warnIfRejected(status, url) {
    if (status < 400) return;
    const what = isTranslated(url) ? '번역 자막' : '자막';
    console.warn(
      `[YouTube 자동 자막 정리기] YouTube가 ${what} 요청을 거절했습니다 (HTTP ${status}). ` +
        '이때는 플레이어가 자막을 표시하지 않습니다. 잠시 뒤 페이지를 새로고침해 보세요.'
    );
  }

  function onCaptionRequestEnd() {
    warnIfRejected(this.status, xhrUrls.get(this) || '');
  }

  // 플레이어가 자막을 불러갈 때마다 알린다. caption-language.js는 이때 플레이어가 고른 자막 언어를 살핀다.
  // 블록 변환 설정과 상관없이 알린다.
  function announceCaptionRequest(url) {
    try {
      document.dispatchEvent(new CustomEvent(CAPTION_REQUEST_EVENT, { detail: url }));
    } catch {}
  }

  xhrProto.open = function (method, url, async) {
    try {
      xhrUrls.set(this, String(url));
      waiting.delete(this);
      if (async === false) syncXhrs.add(this);
      else syncXhrs.delete(this);
      if (isTimedTextUrl(String(url))) {
        this.addEventListener('loadend', onCaptionRequestEnd);
        announceCaptionRequest(String(url));
      }
    } catch {}
    return originalOpen.apply(this, arguments);
  };

  // 번역 자막 요청은 원문 자막을 먼저 받아 둔 다음에 보낸다. 플레이어가 응답을 읽는 순간에
  // 원문의 단어 시각이 준비되어 있어야 하기 때문이다. (보통 0.2초쯤 늦어진다)
  xhrProto.send = function () {
    const url = xhrUrls.get(this);
    if (syncXhrs.has(this) || !needsSource(url)) return originalSend.apply(this, arguments);

    const xhr = this;
    const args = arguments;
    const ticket = {};
    waiting.set(xhr, ticket);
    loadSource(url).then(() => {
      if (waiting.get(xhr) !== ticket) return; // 그 사이 취소되었거나 다른 요청으로 다시 열렸다
      waiting.delete(xhr);
      try {
        originalSend.apply(xhr, args);
      } catch {}
    });
  };

  xhrProto.abort = function () {
    waiting.delete(this);
    return originalAbort.apply(this, arguments);
  };

  function patchXhrGetter(prop, transform) {
    const desc = Object.getOwnPropertyDescriptor(xhrProto, prop);
    if (!desc || !desc.get) return;
    Object.defineProperty(xhrProto, prop, {
      ...desc,
      get() {
        const value = desc.get.call(this);
        const url = xhrUrls.get(this);
        if (!isTimedTextUrl(url) || this.readyState !== 4) return value;
        try {
          return transform(this, value, url);
        } catch {
          return value;
        }
      },
    });
  }

  patchXhrGetter('responseText', (xhr, value, url) => convertText(value, url));

  patchXhrGetter('response', (xhr, value, url) => {
    if (xhr.responseType === '' || xhr.responseType === 'text') return convertText(value, url);
    if (xhr.responseType === 'json' && value && typeof value === 'object') {
      const settings = getSettings();
      if (!settings.enabled) return value;
      const key = conversionKey(settings, url);
      const cached = jsonCache.get(value);
      if (cached && cached.key === key) return cached.out;
      const out = convertData(value, url, settings) || value;
      jsonCache.set(value, { key, out });
      return out;
    }
    return value;
  });

  // ---- fetch 가로채기 ----
  if (nativeFetch) {
    window.fetch = function (input) {
      const promise = nativeFetch.apply(this, arguments);

      let url = '';
      try {
        url = typeof input === 'string' ? input : (input && input.url) || String(input);
      } catch {}
      if (!isTimedTextUrl(url)) return promise;
      announceCaptionRequest(url);

      const sourceReady = needsSource(url) ? loadSource(url) : null;
      return promise.then(async (response) => {
        try {
          if (!response.ok) {
            warnIfRejected(response.status, url);
            return response;
          }
          if (sourceReady) await sourceReady;
          const text = await response.clone().text();
          const out = convertText(text, url);
          if (out === text) return response;

          const headers = new Headers(response.headers);
          headers.delete('content-length');
          headers.delete('content-encoding');
          const replaced = new Response(out, {
            status: response.status,
            statusText: response.statusText,
            headers,
          });
          Object.defineProperty(replaced, 'url', { value: response.url });
          return replaced;
        } catch {
          return response;
        }
      });
    };
  }

  // ---- 설정이 바뀌면 재생 중인 영상의 자막을 다시 불러온다 ----
  document.addEventListener(CHANGED_EVENT, () => {
    textCache.src = null;
    try {
      const player =
        document.getElementById('movie_player') || document.querySelector('.html5-video-player');
      if (player && typeof player.setOption === 'function') {
        player.setOption('captions', 'reload', true);
      }
    } catch {}
  });
})();
