const slider = document.getElementById('vol-slider');
const volText = document.getElementById('vol-text');
const statusText = document.getElementById('status-text');
const muteBtn = document.getElementById('mute-btn');
const resetBtn = document.getElementById('reset-btn');
const presetBtns = document.querySelectorAll('.preset-btn');

let lastNonZeroVolume = 1.0;

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function renderUI(volume) {
  const percent = Math.round(volume * 100);
  slider.value = percent;
  volText.textContent = `${percent}%`;

  volText.classList.remove('boost', 'muted');
  muteBtn.classList.remove('muted');

  if (percent === 0) {
    volText.classList.add('muted');
    statusText.textContent = '음소거 상태';
    muteBtn.textContent = '음소거 해제';
    muteBtn.classList.add('muted');
  } else if (percent > 100) {
    volText.classList.add('boost');
    statusText.textContent = '소리 증폭 중';
    muteBtn.textContent = '음소거';
    lastNonZeroVolume = volume;
  } else {
    statusText.textContent = percent === 100 ? '기본 음량' : '음량 줄임';
    muteBtn.textContent = '음소거';
    lastNonZeroVolume = volume;
  }

  presetBtns.forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.val) === percent);
  });
}

async function applyVolume(volume) {
  const percent = Math.round(volume * 100);
  renderUI(volume);

  const tab = await getActiveTab();
  if (!tab || !tab.id) return;

  chrome.runtime.sendMessage({
    action: 'SYNC_BADGE',
    tabId: tab.id,
    percent
  });

  chrome.tabs.sendMessage(tab.id, { action: 'SET_VOLUME', volume }, () => {
    void chrome.runtime.lastError;
  });
}

(async () => {
  const tab = await getActiveTab();
  if (!tab || !tab.id) return;

  chrome.tabs.sendMessage(tab.id, { action: 'GET_VOLUME' }, (res) => {
    const vol = !chrome.runtime.lastError && res && typeof res.volume === 'number'
      ? res.volume
      : 1.0;
    renderUI(vol);
    chrome.runtime.sendMessage({
      action: 'SYNC_BADGE',
      tabId: tab.id,
      percent: Math.round(vol * 100)
    });
  });
})();

slider.addEventListener('input', () => {
  applyVolume(Number(slider.value) / 100);
});

presetBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyVolume(Number(btn.dataset.val) / 100);
  });
});

muteBtn.addEventListener('click', () => {
  const current = Number(slider.value) / 100;
  if (current === 0) {
    applyVolume(lastNonZeroVolume > 0 ? lastNonZeroVolume : 1.0);
  } else {
    lastNonZeroVolume = current;
    applyVolume(0);
  }
});

resetBtn.addEventListener('click', () => {
  applyVolume(1.0);
});