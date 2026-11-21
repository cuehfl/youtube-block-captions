const DEFAULTS = {
  enabled: true,
  linesPerBlock: 1,
  fixTranslated: true,
  keepVisible: true,
  originalCaptions: true,
  preferUiLanguage: true,
};

// 켜고 끄는 스위치들. 요소 id가 곧 저장되는 설정 이름이다.
const SWITCHES = ['enabled', 'fixTranslated', 'keepVisible', 'originalCaptions', 'preferUiLanguage'];

// data-i18n이 붙은 요소의 문구를 브라우저 언어에 맞는 _locales 메시지로 바꾼다.
// 메시지를 찾지 못하면 HTML에 적힌 한국어 문구를 그대로 둔다.
function localize() {
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const message = chrome.i18n.getMessage(el.dataset.i18n);
    if (message) el.textContent = message;
  }
  const lang = chrome.i18n.getMessage('htmlLang');
  if (lang) document.documentElement.lang = lang;
}

localize();

const lineInputs = [...document.querySelectorAll('input[name="lines"]')];
const subRows = [...document.querySelectorAll('.row.sub')];

// 상위 스위치(data-parent)를 끄면 그에 딸린 설정은 의미가 없으므로 비활성화한다.
function syncSubRows() {
  for (const row of subRows) {
    const enabled = document.getElementById(row.dataset.parent).checked;
    row.classList.toggle('disabled', !enabled);
    for (const input of row.querySelectorAll('input')) input.disabled = !enabled;
  }
}

function render(settings) {
  for (const id of SWITCHES) document.getElementById(id).checked = settings[id];
  for (const input of lineInputs) {
    input.checked = Number(input.value) === Number(settings.linesPerBlock);
  }
  syncSubRows();
}

chrome.storage.sync.get(DEFAULTS, render);

for (const id of SWITCHES) {
  const input = document.getElementById(id);
  input.addEventListener('change', () => {
    syncSubRows();
    chrome.storage.sync.set({ [id]: input.checked });
  });
}

for (const input of lineInputs) {
  input.addEventListener('change', () => {
    if (input.checked) chrome.storage.sync.set({ linesPerBlock: Number(input.value) });
  });
}
