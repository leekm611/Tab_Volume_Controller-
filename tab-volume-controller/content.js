let audioCtx = null;
let gainNode = null;
let currentVolume = 1.0;

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    gainNode = audioCtx.createGain();
    gainNode.gain.value = currentVolume;
    gainNode.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function attachMediaElements() {
  const mediaElements = document.querySelectorAll('video, audio');
  mediaElements.forEach((media) => {
    if (media.dataset.tabVolAttached === 'true') return;
    try {
      ensureAudioContext();
      const source = audioCtx.createMediaElementSource(media);
      source.connect(gainNode);
      media.dataset.tabVolAttached = 'true';
    } catch (err) {
      media.volume = Math.min(1, currentVolume);
    }
  });
}

function updateVolume(volume) {
  currentVolume = volume;
  attachMediaElements();

  if (gainNode) {
    gainNode.gain.value = currentVolume;
  }

  document.querySelectorAll('video, audio').forEach((media) => {
    media.volume = Math.min(1, currentVolume);
  });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'GET_VOLUME') {
    sendResponse({ volume: currentVolume });
    return true;
  }

  if (msg.action === 'SET_VOLUME') {
    updateVolume(msg.volume);
    sendResponse({ ok: true, volume: currentVolume });
    return true;
  }
});