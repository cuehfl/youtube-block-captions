# YouTube 자동 자막 정리기

![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)
![Chrome 111+](https://img.shields.io/badge/Chrome-111%2B-4285F4?logo=googlechrome&logoColor=white)

YouTube 자막을 읽기 편하게 정리하는 Chrome 확장 프로그램입니다.

## 기능

- **자동 생성 자막을 한 번에 표시** — 단어가 하나씩 흘러나오는 자동 생성 자막을 일반 자막처럼 한 줄씩 한 번에 띄웁니다. 한 번에 1~3줄까지 묶어 볼 수 있습니다.
- **번역 자막 문장 정리** — 자동 번역 자막을 문장 단위로 다시 나누고, 표시 시간을 실제 말에 맞춥니다.
- **내 언어로 자막 보기** — 여러 언어의 자막이 달린 영상에서 엉뚱한 언어 대신 내 언어(YouTube 표시 언어) 자막을 띄웁니다. 내 언어 자막이 없으면 원어 자막을 자동 번역합니다.
  - 고르는 순서: 내 언어 업로더 자막 → 원어 업로더 자막 번역 → 원어 자동 생성 자막 번역 → 영어 업로더 자막 번역
  - 자막이 꺼져 있으면 켜지 않고, 메뉴에서 직접 고른 언어는 그대로 둡니다.
- **레터박스 자막 사라짐 방지** — 전체 화면에서 영상 밖 검은 영역에 놓인 자막이 사라지는 현상을 막습니다.
- **자막 스타일 유지** — 글꼴·크기·색·위치 등 YouTube 자막 설정이 그대로 유지됩니다.
- **임베드 플레이어 지원** — 다른 사이트에 삽입된 YouTube 플레이어(`youtube-nocookie.com` 포함)에도 적용됩니다.

모든 기능은 툴바 아이콘을 눌러 여는 설정 화면에서 켜고 끌 수 있습니다(기본값은 모두 켬).

## 설치

1. 저장소를 내려받습니다: `git clone https://github.com/cuehfl/youtube-block-captions.git` (또는 **Code → Download ZIP**)
2. `chrome://extensions`에서 **개발자 모드**를 켜고, **압축해제된 확장 프로그램을 로드합니다**를 눌러 이 폴더를 선택합니다.
3. 열려 있던 YouTube 탭을 새로고침합니다.

권한은 설정 저장용 `storage` 하나만 쓰며, YouTube 밖으로 데이터를 보내지 않습니다.

<details>
<summary>English</summary>

A Chrome extension (Manifest V3, Chrome 111+) that makes YouTube captions easier to read.

- **Auto-captions shown a line at a time** instead of word by word (1–3 lines per block).
- **Tidy translated captions**: auto-translated captions are regrouped into sentences and re-timed to the speech.
- **Captions in my language**: when captions turn on, shows captions in your YouTube language, auto-translating the original if there are none. Captions stay off if you turned them off, and languages you pick yourself are left alone.
- **Keep letterbox captions visible** in full screen.
- Your YouTube caption style is kept, and embedded players are supported.

To install, open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, select this folder, and reload any open YouTube tabs. The only permission used is `storage`, and no data is sent anywhere other than YouTube itself.

</details>
