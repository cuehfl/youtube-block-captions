const DEFAULTS = { enabled: true, linesPerBlock: 1, fixTranslated: true };

const enabledInput = document.getElementById('enabled');
const fixTranslatedInput = document.getElementById('fixTranslated');
const lineInputs = [...document.querySelectorAll('input[name="lines"]')];
const subRows = [...document.querySelectorAll('.row.sub')];

// 블록 표시를 끄면 나머지 설정은 의미가 없으므로 비활성화한다.
function setSubEnabled(enabled) {
  for (const row of subRows) row.classList.toggle('disabled', !enabled);
  for (const input of [...lineInputs, fixTranslatedInput]) input.disabled = !enabled;
}

function render(settings) {
  enabledInput.checked = settings.enabled;
  fixTranslatedInput.checked = settings.fixTranslated;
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

for (const input of lineInputs) {
  input.addEventListener('change', () => {
    if (input.checked) chrome.storage.sync.set({ linesPerBlock: Number(input.value) });
  });
}
