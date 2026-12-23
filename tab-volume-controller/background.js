function drawVolumeIcon(size, mode) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // 배경 원형
  ctx.clearRect(0, 0, size, size);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);

  if (mode === 'muted') {
    ctx.fillStyle = '#ef4444';
  } else if (mode === 'boost') {
    ctx.fillStyle = '#d97706';
  } else {
    ctx.fillStyle = '#2563eb';
  }
  ctx.fill();

  // 스피커 본체
  ctx.fillStyle = '#ffffff';
  const w = size * 0.14;
  const h = size * 0.28;
  const x = size * 0.24;
  const y = (size - h) / 2;

  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.25);
  ctx.lineTo(x + w * 0.55, y + h * 0.25);
  ctx.lineTo(x + w * 1.2, y - h * 0.1);
  ctx.lineTo(x + w * 1.2, y + h * 1.1);
  ctx.lineTo(x + w * 0.55, y + h * 0.75);
  ctx.lineTo(x, y + h * 0.75);
  ctx.closePath();
  ctx.fill();

  // 음파 또는 음소거 X 표시
  if (mode === 'muted') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.5, size * 0.08);
    ctx.beginPath();
    ctx.moveTo(size * 0.58, size * 0.36);
    ctx.lineTo(size * 0.78, size * 0.64);
    ctx.moveTo(size * 0.78, size * 0.36);
    ctx.lineTo(size * 0.58, size * 0.64);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.5, size * 0.075);
    ctx.beginPath();
    ctx.arc(size * 0.52, size * 0.5, size * 0.18, -0.65, 0.65);
    ctx.stroke();

    if (mode === 'boost') {
      ctx.beginPath();
      ctx.arc(size * 0.52, size * 0.5, size * 0.3, -0.65, 0.65);
      ctx.stroke();
    }
  }

  return ctx.getImageData(0, 0, size, size);
}

async function updateBadgeAndIcon(tabId, percent) {
  if (!tabId) return;

  const isMuted = percent === 0;
  const isBoost = percent > 100;
  const mode = isMuted ? 'muted' : isBoost ? 'boost' : 'normal';

  const badgeText = isMuted ? '0' : String(percent);
  const badgeColor = isMuted ? '#dc2626' : isBoost ? '#d97706' : '#1d4ed8';

  await chrome.action.setBadgeText({ tabId, text: badgeText });
  await chrome.action.setBadgeBackgroundColor({ tabId, color: badgeColor });

  const imageData = {
    16: drawVolumeIcon(16, mode),
    32: drawVolumeIcon(32, mode),
    48: drawVolumeIcon(48, mode)
  };
  await chrome.action.setIcon({ tabId, imageData });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'SYNC_BADGE') {
    const targetTabId = msg.tabId ?? sender?.tab?.id;
    updateBadgeAndIcon(targetTabId, msg.percent).then(() => sendResponse({ ok: true }));
    return true;
  }
});

// 탭이 새로 로드될 때 배지 초기화
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    chrome.action.setBadgeText({ tabId, text: '' });
  }
});