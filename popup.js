const DEFAULTS = { enabled: true, linesPerBlock: 1, fixTranslated: true, keepVisible: true };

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

const enabledInput = document.getElementById('enabled');
const fixTranslatedInput = document.getElementById('fixTranslated');
const keepVisibleInput = document.getElementById('keepVisible');
const lineInputs = [...document.querySelectorAll('input[name="lines"]')];
const subRows = [...document.querySelectorAll('.row.sub')];

// 블록 표시를 끄면 그에 딸린 설정(줄 수, 번역 자막 문장 정리)은 의미가 없으므로 비활성화한다.
function setSubEnabled(enabled) {
  for (const row of subRows) row.classList.toggle('disabled', !enabled);
  for (const input of [...lineInputs, fixTranslatedInput]) input.disabled = !enabled;
}

function render(settings) {
  enabledInput.checked = settings.enabled;
  fixTranslatedInput.checked = settings.fixTranslated;
  keepVisibleInput.checked = settings.keepVisible;
  setSubEnabled(settings.enabled);
  for (const input of lineInputs) {
    input.checked = Number(input.value) === Number(settings.linesPerBlock);
  }
}

chrome.storage.sync.get(DEFAULTS, render);

enabledInput.addEventListener('change', () => {
  setSubEnabled(enabledInput.checked);
  chrome.storage.sync.set({ enabled: enabledInput.checked });
});

fixTranslatedInput.addEventListener('change', () => {
  chrome.storage.sync.set({ fixTranslated: fixTranslatedInput.checked });
});

keepVisibleInput.addEventListener('change', () => {
  chrome.storage.sync.set({ keepVisible: keepVisibleInput.checked });
});

for (const input of lineInputs) {
  input.addEventListener('change', () => {
    if (input.checked) chrome.storage.sync.set({ linesPerBlock: Number(input.value) });
  });
}
