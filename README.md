# YouTube 자동 자막 정리기

![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)
![Chrome 111+](https://img.shields.io/badge/Chrome-111%2B-4285F4?logo=googlechrome&logoColor=white)

단어가 하나씩 흘러나오는 YouTube **자동 생성 자막**을 일반 자막처럼 **한 줄씩 한 번에** 보여 주는 Chrome 확장 프로그램입니다.
**자동 번역 자막**은 문장 단위로 다시 나누고 표시 시간을 실제 말에 맞춰 정리합니다.
전체 화면에서 **레터박스(영상 밖 검은 영역)의 자막이 사라지는 현상**도 막습니다.
여러 언어의 자막이 달린 영상에서는 엉뚱한 언어 대신 **내 언어로 읽을 수 있는 가장 좋은 자막**(없으면 원어 자막을 자동 번역)을 띄웁니다.

## 무엇이 달라지나요

### 자동 생성 자막

YouTube의 자동 생성 자막은 말하는 속도에 맞춰 단어가 하나씩 덧붙여지기 때문에 읽는 동안 글자가 계속 움직입니다.
이 확장 프로그램은 한 줄을 통째로 한 번에 띄웁니다.

```text
기존                                    확장 프로그램 사용
0.0s  오늘은                            0.0s  오늘은 새로운 맥북을 살펴보겠습니다
0.3s  오늘은 새로운
0.7s  오늘은 새로운 맥북을
1.1s  오늘은 새로운 맥북을 살펴보겠습니다
```

### 자동 번역 자막

YouTube는 번역문을 원문 자막의 줄 칸에 단어 정렬로 끼워 넣습니다.
그래서 마침표만 다음 줄로 밀리거나, 한 줄이 비거나, 문장 대부분이 마지막 줄에 몰리는 일이 흔합니다.
**번역 자막 문장 정리**를 켜면 글자를 모두 이어 붙인 뒤 문장부호를 기준으로 다시 나눕니다.
자동 생성 자막의 번역본뿐 아니라, 업로더가 올린 자막을 자동 번역한 경우에도 같은 일이 생기므로 함께 정리합니다.

```text
기존 (원문 줄 칸에 끼워 넣어진 번역)       문장 정리 후
[줄 1] 이 영상에서는                      [블록 1] 이 영상에서는 새로운 M5 맥북 프로를 살펴보겠습니다.
[줄 2]                                    [블록 2] 디자인부터 시작해 보죠.
[줄 3] 새로운 M5 맥북 프로를 살펴보겠습니다
[줄 4] . 디자인부터
[줄 5] 시작해 보죠.
```

<sub>※ 동작을 설명하기 위한 예시입니다.</sub>

### 전체 화면에서 레터박스의 자막

영상 비율이 화면과 달라 위아래나 양옆에 검은 영역(레터박스)이 생기면, 전체 화면에서 레터박스에만 걸쳐 있는 자막이 통째로 사라지는 경우가 있습니다.
Windows의 Chrome은 전체 화면에서 영상 위에 겹쳐 그려지는 것이 하나도 없으면 영상을 하드웨어 오버레이로 올리고 그 아래 화면을 끕니다.
이때 영상 영역과 닿지 않는 자막은 겹친 것으로 치지 않아 함께 사라집니다. 모니터와 그래픽 드라이버가 이 방식을 지원할 때만 일어나므로 일부 환경에서만 나타납니다.

**레터박스 자막 사라짐 방지**를 켜 두면, 자막이 떠 있는 동안 영상 한가운데에 눈에 보이지 않는 점 하나를 겹쳐 두어 자막이 그대로 보이게 합니다.

### 여러 언어의 자막이 달린 영상

업로더가 여러 언어로 자막을 올린 영상에서 YouTube가 처음 띄우는 자막은 영상의 원래 언어와 상관없이 정해질 때가 많습니다.
YouTube 표시 언어(예: 한국어)의 자막이 있으면 그 자막이 뜨지만, 없으면 일본어 노래에 영어 자막이, 영어 강연에 베트남어 자막이 뜨기도 합니다.
마지막으로 고른 자막 언어를 기억했다가 다음 영상에 그대로 쓰는 탓도 있습니다.

**내 언어로 자막 보기**를 켜 두면, 자막이 처음 켜질 때 내 언어(YouTube 표시 언어)로 읽을 수 있는 자막 중 품질이 가장 좋은 것으로 바꿉니다. 내 언어 자막이 없으면 원어 자막을 자동 번역해 띄웁니다.

| 영상 (한국어 업로더 자막 없음) | YouTube가 고른 자막 | 내 언어로 자막 보기 |
| --- | --- | --- |
| 영어 강연 (자막 60여 개) | 베트남어 | 영어 >> 한국어 |
| 일본어 노래 (영어·일본어 자막) | 영어 | 일본어 >> 한국어 |
| 한국어로 더빙된 영어 영상 | 일본어 | 영어 >> 한국어 |
| 태국 드라마 예고편 (영어 자막, 태국어 자동 자막) | 영어 >> 한국어 | 태국어 (자동 생성됨) >> 한국어 |

<sub>※ 동작을 설명하기 위한 예시입니다. "A >> 한국어"는 A 자막을 YouTube가 한국어로 자동 번역한 자막입니다.</sub>

#### 자막 품질 순서

번역을 몇 번 거치는지, 번역하는 원문이 얼마나 정확한지를 기준으로 고릅니다.

1. **내 언어 업로더 자막** — 사람이 만든 자막
2. **원어 업로더 자막 >> 내 언어** — 원문이 정확하고(사람이 받아 적고 문장부호도 있음) 기계 번역은 한 번
3. **원어 자동 생성 자막 >> 내 언어** — 음성 인식 오류와 끊긴 문장 위에 기계 번역이 얹힘
4. **영어 업로더 자막 >> 내 언어** — 원어가 영어가 아닐 때. 원어 → 영어(사람) → 내 언어(기계)로 두 번 거침
5. **원어 자막 그대로** — 번역할 수 없는 자막일 때
6. 위에 해당하는 것이 없으면 YouTube가 고른 자막을 그대로 둡니다.

원어가 곧 내 언어면 번역할 필요가 없으므로 내 언어 업로더 자막, 그다음 내 언어 자동 생성 자막입니다.
이렇게 고른 번역 자막에도 **번역 자막 문장 정리**가 그대로 적용됩니다.

#### 원래 언어를 알아내는 순서

1. **더빙 영상**: 오디오 트랙 중 YouTube가 '원본'으로 표시한 트랙의 언어. 한국어 더빙을 듣고 있어도 원본 언어를 씁니다.
2. **자동 생성 자막의 언어**: 음성 인식 언어라 실제로 말하는 언어와 맞습니다. 일본어 제목을 단 영어 방송 클립처럼 제목과 말하는 언어가 다른 영상도 맞힙니다. 자동 생성 자막이 여러 언어로 있으면 제목·설명에서도 보이는 언어를 씁니다.
3. **제목과 설명의 언어**(Chrome 내장 언어 감지): 자동 생성 자막이 없는 영상에 씁니다.

같은 언어의 업로더 자막이 있으면 자동 생성 자막보다 업로더 자막을 고릅니다.

## 기능

- **자동 생성 자막을 블록 단위로 표시** — 단어별로 나타나던 자막을 줄 단위로 한 번에 표시합니다.
- **한 번에 1~3줄 표시** — 여러 줄을 한 블록으로 묶을 수 있습니다. 말이 2초 넘게 끊기면 다음 줄과 묶지 않습니다.
- **번역 자막 문장 정리**
  - 문장부호(`. ! ? … 。 ！ ？`)를 기준으로 문장을 다시 나눕니다. `3.5`, `example.com`, `Dr.` 같은 마침표는 문장 끝으로 보지 않습니다.
  - 같은 자막의 원문을 함께 받아, 원문의 단어별 시각으로 문장이 시작하고 끝나는 시각을 맞춥니다.
  - 업로더가 올린 자막의 번역본에도 적용합니다. 업로더 자막에는 단어별 시각이 없어, 자막 칸의 표시 시간을 원문 줄 길이에 비례해 나눠 추정합니다. 글꼴·색·위치 같은 꾸밈이 들어간 자막은 꾸밈을 잃지 않도록 그대로 둡니다.
  - 긴 문장은 블록 길이가 고르고 끊는 자리가 자연스러운 곳(쉼표 뒤, 조사로 끝난 말 뒤 등)에서 나눕니다. 꾸미는 말과 꾸밈을 받는 말, 보조 용언, 의존 명사, 이어지는 영문 이름(`Final Cut Pro`) 사이는 되도록 끊지 않습니다.
  - 아주 짧게 지나가는 문장은 이웃 문장과 한 블록으로 묶습니다.
  - 글자 수에 비해 너무 빨리 지나가는 블록은 앞뒤 여유 시간을 가져와 읽을 시간을 확보합니다(한글 기준 초당 약 12자, 1~3초).
  - 2~3줄로 설정하면, 한 줄에 다 들어가지 않는 블록은 줄 길이가 고르게 직접 줄바꿈합니다.
  - `[음악]`, `(박수)` 같은 효과음 표시는 따로 떼어 둡니다.
- **레터박스 자막 사라짐 방지** — 전체 화면에서 영상 밖 검은 영역에 놓인 자막이 사라지지 않게 합니다. 업로더 자막을 포함한 모든 자막에 적용되며, 블록 단위 표시를 꺼도 따로 동작합니다.
- **내 언어로 자막 보기** — 자막이 처음 켜질 때 YouTube가 고른 언어 대신, 내 언어로 읽을 수 있는 가장 좋은 자막을 품질 순서대로 골라 띄웁니다. 내 언어 자막이 없으면 원어 자막을 자동 번역합니다.
  - 영상마다 자막이 처음 켜질 때 한 번만 바꿉니다. 그 뒤에 메뉴에서 다른 언어를 고르면 그대로 둡니다.
  - 자막이 꺼져 있으면 켜지 않습니다. 자막 버튼(또는 `C` 키)으로 처음 켤 때 적용됩니다.
  - 설정 메뉴에서 직접 언어를 골라 자막을 켠 경우에는 바꾸지 않습니다.
  - 광고가 나오는 동안은 기다렸다가 본 영상의 자막에 적용합니다.
  - 바꾼 직후 플레이어가 자막을 되돌리면(영상을 불러오는 동안 생깁니다) 다시 바꿉니다.
  - 다른 사이트에 삽입한 플레이어에서 삽입한 쪽이 자막 언어를 정해 둔 경우(`cc_lang_pref`)에는 따릅니다.
- **자막 스타일 유지** — 자막 데이터만 바꾸고 그리기는 YouTube 플레이어가 그대로 하므로 글꼴·크기·색·위치 등 사용자의 자막 설정이 유지됩니다.
- **업로더 자막의 원문은 그대로** — 블록 변환은 자동 생성 자막에만 적용합니다. 업로더가 직접 올린 자막은 자동 번역해서 볼 때만 문장 단위로 정리하고, 번역하지 않은 원문에는 손대지 않습니다.
- **즉시 적용** — 설정을 바꾸면 재생 중인 영상의 자막을 바로 다시 불러옵니다.
- **임베드 플레이어 지원** — 다른 사이트에 삽입된 YouTube 플레이어(`youtube-nocookie.com` 포함)에도 적용됩니다.

## 설치

압축해제된 확장 프로그램으로 직접 설치합니다. **Chrome 111 이상**이 필요합니다. Edge 등 다른 Chromium 기반 브라우저에서도 같은 방법으로 로드할 수 있습니다.

1. 저장소를 내려받습니다.
   ```bash
   git clone https://github.com/cuehfl/youtube-block-captions.git
   ```
   또는 GitHub 페이지에서 **Code → Download ZIP**으로 받아 압축을 풉니다.
2. 주소창에 `chrome://extensions`를 입력합니다.
3. 오른쪽 위의 **개발자 모드**를 켭니다.
4. **압축해제된 확장 프로그램을 로드합니다**를 누르고, `manifest.json`이 들어 있는 폴더를 선택합니다.
5. 이미 열려 있던 YouTube 탭은 **새로고침**해야 적용됩니다.

### 업데이트

```bash
git pull
```

그런 다음 `chrome://extensions`에서 이 확장 프로그램의 새로고침(↻) 버튼을 누르고 YouTube 탭을 새로고침합니다.

## 사용법

YouTube에서 자동 생성 자막(예: "한국어(자동 생성됨)")이나 자동 번역 자막을 켜면 바로 적용됩니다.
툴바의 확장 프로그램 아이콘을 누르면 설정 화면이 열립니다.

| 설정 | 기본값 | 설명 |
| --- | --- | --- |
| 블록 단위로 표시 | 켬 | 자동 자막의 블록 변환을 켜고 끕니다. 끄면 YouTube 원래 방식대로 단어가 하나씩 나타납니다. |
| ↳ 한 번에 표시할 줄 수 | 1줄 | 한 블록에 담을 줄 수(1~3줄)입니다. |
| ↳ 번역 자막 문장 정리 | 켬 | 자동 번역 자막을 문장 단위로 다시 나누고 표시 시간을 맞춥니다. 끄면 번역 자막도 줄 단위로만 표시합니다. |
| 레터박스 자막 사라짐 방지 | 켬 | 전체 화면에서 영상 밖 검은 영역의 자막이 사라지지 않게 합니다. |
| 내 언어로 자막 보기 | 켬 | 자막이 처음 켜질 때 내 언어로 읽을 수 있는 가장 좋은 자막으로 바꿉니다. 없으면 원어 자막을 자동 번역합니다. |

↳ 표시가 붙은 두 설정은 **블록 단위로 표시**를 끄면 비활성화됩니다. **레터박스 자막 사라짐 방지**와 **내 언어로 자막 보기**는 따로 동작합니다.
자막 표시 설정은 재생 중인 영상에 바로 적용되고, **내 언어로 자막 보기**는 다음에 자막이 켜질 때(다음 영상)부터 적용됩니다.

설정은 `chrome.storage.sync`에 저장되므로, Chrome 동기화를 켜 두면 같은 계정으로 로그인한 다른 기기에도 적용됩니다.

## 작동 방식

```mermaid
flowchart LR
    popup["popup.js<br/>설정 화면"] -- "chrome.storage.sync" --> bridge["bridge.js<br/>격리된 world"]
    bridge -- "변환 설정 + 변경 이벤트" --> inject["inject.js<br/>페이지(MAIN) world"]
    bridge -- "사라짐 방지 켬/끔" --> css["caption-visibility.css"]
    bridge -- "자막 언어 설정 + 언어 감지 결과" --> lang["caption-language.js<br/>페이지(MAIN) world"]
    player["YouTube 플레이어"] -- "/api/timedtext 요청" --> inject
    inject -- "블록 형식으로 바꾼 응답" --> player
    inject -- "자막 요청 알림" --> lang
    lang -- "자막 바꾸기(번역 포함)<br/>setOption('captions', 'track')" --> player
    css -. "자막이 떠 있는 동안<br/>영상 가운데에 보이지 않는 점" .-> player
```

1. `inject.js`는 페이지(MAIN world)에서 `document_start` 시점에 실행되어 `XMLHttpRequest`와 `fetch`를 감쌉니다.
2. 플레이어가 자막(`/api/timedtext`, json3 형식)을 받으면 응답을 가로채, 자동 생성 자막이거나 업로더 자막의 번역본인 경우에만 이벤트를 블록 단위로 다시 만들어 돌려줍니다.
   - **줄 단위**: 자동 자막의 한 줄(타임스탬프 하나)을 그대로 한 블록으로 만듭니다.
   - **문장 단위**(자동 번역 자막): 모든 줄의 글자를 이어 붙인 뒤 문장으로 나누고, 블록 길이와 표시 시간을 다시 배분합니다. 업로더 자막의 번역본은 자막 칸 안의 각 줄을 한 줄로 삼아 같은 방식으로 다룹니다.
3. 번역 자막을 요청하면, 요청 주소에서 `tlang`만 뺀 원문 자막을 먼저 받아 둔 다음 원래 요청을 보냅니다(보통 0.2초쯤 늦어집니다). 원문을 3초 안에 받지 못하면 번역문만으로 문장 경계 시각을 추정합니다.
4. 페이지 world에서는 `chrome.storage`를 쓸 수 없으므로, `bridge.js`가 변환 설정(블록 표시, 줄 수, 문장 정리)을 `<html data-yt-block-captions>` 속성에 적어 전달합니다. 이 설정이 바뀌면 이벤트로 알리고, `inject.js`가 플레이어에 자막을 다시 불러오도록 요청합니다.
5. **레터박스 자막 사라짐 방지**가 켜져 있으면 `bridge.js`가 `<html data-yt-caption-keep-visible>` 속성을 붙입니다. `caption-visibility.css`는 이 속성이 있고 자막 창이 떠 있을 때만 플레이어 한가운데에 4px짜리 점을 영상보다 위에 그립니다. 플레이어의 한가운데는 레터박스가 어느 쪽에 생기든 항상 영상 안쪽입니다. 완전히 투명하면 겹친 것으로 치지 않으므로 눈에 띄지 않을 만큼 옅은 색(불투명도 2%)을 씁니다. 이 설정만 바뀔 때는 자막을 다시 불러오지 않습니다.
6. **내 언어로 자막 보기**는 `caption-language.js`(페이지 world)가 맡습니다. `inject.js`는 자막 요청이 나갈 때마다 이벤트로 알리고, `caption-language.js`는 그 영상에서 처음 나간 요청일 때 플레이어가 고른 자막(`getOption('captions', 'track')`)과 자막 목록을 살펴 고를 자막이 다르면 `setOption('captions', 'track', …)`으로 바꿉니다. 자동 번역은 자막 항목에 `translationLanguage`(플레이어의 `translationLanguages` 목록에 있는 내 언어)를 붙여 요청합니다. 요청 직후에 바꾸므로 잘못 고른 자막의 응답이 화면에 비치기 전에 끝납니다.
   - 영상을 불러오는 동안 플레이어는 처음 고른 자막을 수십~수백 ms 간격으로 한 번 더 불러오는데, 그 사이에 바꾸면 자기가 처음 고른 자막에 새 번역 언어만 얹어 되돌립니다(`일본어 >> 한국어` → `영어 >> 한국어`). 그래서 바꾼 뒤 3초 동안은 되돌려졌는지 살펴 두 번까지 다시 바꿉니다. 그 사이 설정 메뉴를 만지면 그만둡니다.
   - 원래 언어를 알아내는 데에는 플레이어 응답(`getPlayerResponse()`)의 정보를 씁니다. 더빙 영상의 원본 오디오는 오디오 형식의 `xtags`(protobuf)에 `acont=original`로 표시되어 있습니다. 제목과 설명은 `videoDetails`에 든 원래 글(시청자 언어로 번역되지 않은 글)을 씁니다.
   - 페이지 world에서는 Chrome 내장 언어 감지(`chrome.i18n.detectLanguage`)를 쓸 수 없으므로 `bridge.js`가 대신 감지해 이벤트로 돌려줍니다. 0.5초 안에 답이 없으면 제목·설명 언어 없이 판단합니다.
   - 자막 언어 설정은 `bridge.js`가 `<html data-yt-caption-language>` 속성에 적어 전달합니다. 이 설정은 다음에 자막이 켜질 때 쓰이므로, 바뀌어도 자막을 다시 불러오지 않습니다.
   - 설정 메뉴(`.ytp-settings-menu`)를 누른 뒤 1.5초 안에 처음 켜진 자막은 사용자가 고른 것으로 보고 바꾸지 않습니다. 광고 자막 요청은 광고 영상의 ID로 나가므로 본 영상과 섞이지 않고, 광고가 나오는 동안 본 영상의 자막 요청이 나가면 광고가 끝난 뒤에 살펴봅니다.

### 파일 구성

| 파일 | 역할 |
| --- | --- |
| `manifest.json` | 확장 프로그램 정의(Manifest V3) |
| `inject.js` | 자막 응답 가로채기와 블록 변환 로직 |
| `caption-language.js` | 자막이 처음 켜질 때 자막 언어 고르기(원래 언어 알아내기, 품질 순서, 자동 번역) |
| `bridge.js` | 저장된 설정을 페이지 스크립트와 CSS에 전달, 제목·설명의 언어 감지 |
| `caption-visibility.css` | 전체 화면에서 레터박스 자막이 사라지는 현상 방지 |
| `popup.html` / `popup.css` / `popup.js` | 툴바 설정 화면(라이트·다크 모드 지원) |
| `icons/` | 확장 프로그램 아이콘 |
| `_locales/` | 확장 프로그램 이름·설명의 언어별 문구(`en`: Tidy Captions for YouTube, `ko`: YouTube 자동 자막 정리기) |

## 권한과 개인정보

- 요청하는 권한은 설정 저장용 `storage` 하나뿐입니다.
- 스크립트는 `youtube.com`, `youtube-nocookie.com` 페이지에서만 실행됩니다.
- 외부 서버로 데이터를 보내거나 사용 기록을 수집하지 않습니다. 확장 프로그램이 직접 보내는 요청은 번역 자막을 정리할 때 YouTube에서 원문 자막을 받아 오는 요청뿐입니다.
- 영상 제목·설명의 언어 감지는 Chrome에 들어 있는 언어 감지 기능으로 브라우저 안에서 처리합니다.

## 알려진 제한

- json3 형식의 자막 응답만 변환합니다. 다른 형식(srv3 등)이 오면 그대로 둡니다.
- 긴 문장을 나누는 규칙은 한국어를 기준으로 만든 어림 규칙입니다. 다른 언어로 번역할 때는 문장부호와 띄어쓰기 위주로 나누고, 띄어쓰기가 없는 일본어·중국어는 글자 단위로 나눕니다.
- 번역문에 문장부호가 너무 적으면 문장으로 나누지 않고 줄 단위 표시로 되돌아갑니다.
- 원문 자막을 받지 못하면 문장 경계 시각이 실제 말과 0.5초 안팎 어긋날 수 있습니다.
- 레터박스 자막 사라짐 방지는 이 현상이 나타나던 Windows 환경(OLED 모니터)에서 효과를 확인했습니다. 현상이 일어나지 않는 환경에서는 켜 두어도 눈에 보이는 변화가 없습니다.
- 원래 언어를 알아내는 규칙은 어림 규칙입니다. 자동 생성 자막도 더빙도 없는 영상은 제목·설명의 언어로 판단하므로, 영어로 제목을 단 일본어 애니메이션 예고편처럼 글과 말의 언어가 다르면 틀릴 수 있습니다.
- 노래는 음성 인식 언어가 엉뚱하게 잡히는 일이 있습니다(일본 노래에 폴란드어 자동 생성 자막 등). 음악 영상을 따로 가리지 않으므로, 이런 영상은 그 엉뚱한 언어를 원어로 보고 그 자동 생성 자막을 번역해 띄울 수 있습니다.
- 자막을 바꾸면 YouTube는 이를 마지막으로 고른 언어(번역 언어 포함)로 기억해 다음 영상에서 먼저 고릅니다. 이 설정이 켜져 있는 동안은 영상마다 다시 고르므로 상관없지만, 설정을 끄면 YouTube가 기억한 언어가 뜰 수 있습니다.
- YouTube의 내부 자막 요청 방식이나 응답 구조, 플레이어의 자막 요소 구조(`.ytp-caption-window-container`, `.caption-window`)나 플레이어 API(`getOption`/`setOption`의 `captions` 모듈)가 바뀌면 동작하지 않을 수 있습니다.

## 문제 해결

- **적용되지 않을 때** — 확장 프로그램을 설치하거나 새로고침한 뒤에는 YouTube 탭도 새로고침해야 합니다. 스크립트가 페이지 로드 시작 시점에 들어가야 하기 때문입니다.
- **일부 영상에서만 그대로일 때** — 업로더가 올린 자막을 번역 없이 보고 있거나, 글꼴·위치 같은 꾸밈이 들어간 업로더 자막이거나, json3가 아닌 형식으로 받은 자막일 수 있습니다. 이런 자막은 바꾸지 않습니다.
- **번역 자막이 줄 단위로만 나올 때** — 설정에서 **번역 자막 문장 정리**가 켜져 있는지 확인하세요. 켜져 있어도 번역문에 문장부호가 거의 없으면 줄 단위로 표시됩니다.
- **전체 화면에서 영상 밖의 자막이 사라질 때** — 설정에서 **레터박스 자막 사라짐 방지**가 켜져 있는지 확인하세요. 이 설정은 블록 단위 표시와 따로 동작하므로, 블록 표시를 끈 상태에서도 켜 둘 수 있습니다.
- **기대한 언어의 자막이 뜨지 않을 때** — 설정에서 **내 언어로 자막 보기**가 켜져 있는지 확인하세요. 원래 언어를 알아내지 못했거나 고를 자막이 없는 영상은 YouTube가 고른 자막을 그대로 둡니다. 이미 재생 중인 영상에는 설정을 바꿔도 적용되지 않으니 다음 영상에서 확인하세요.

## 개발

빌드 과정은 없습니다. 파일을 고친 뒤 `chrome://extensions`에서 새로고침(↻)하고 YouTube 탭을 새로고침하면 됩니다.

웹 스토어 업로드용 ZIP은 Git에 올라간 파일만 묶어서 만들 수 있습니다.

```bash
git archive -o youtube-block-captions.zip HEAD
```

<details>
<summary>English</summary>

A Chrome extension (Manifest V3, Chrome 111+) that shows YouTube's **auto-generated captions** one full line at a time instead of word by word, like regular captions.
For **auto-translated captions**, it re-splits the text into sentences and re-times them using the word timings of the original auto-generated track.

It works by intercepting the player's `/api/timedtext` (json3) responses and rewriting the caption events, so the player still renders them with your caption style settings. Captions uploaded by the creator are left untouched.

When a video has captions in many languages, YouTube often turns on an unrelated language first. With **Captions in my language**, the extension re-picks captions when they first turn on, showing the best captions you can read in your YouTube language: uploaded captions in your language, then the original-language uploaded captions auto-translated, then the original auto-captions auto-translated, then English uploaded captions auto-translated. The original language comes from the original audio track of dubbed videos, the speech-recognition language, or the title and description (Chrome's built-in language detection). Languages you pick yourself are never changed.

It also fixes captions disappearing in fullscreen when they sit only in the letterbox (the black bars outside the video). This happens with Chrome on Windows on some monitors and graphics drivers. While captions are shown, the extension places an invisible dot over the center of the video so the captions stay visible. This option has its own switch and works on all captions.

The only permission used is `storage`, and no data is sent anywhere other than YouTube itself.

To install, open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, select this folder, and reload any open YouTube tabs.

</details>
