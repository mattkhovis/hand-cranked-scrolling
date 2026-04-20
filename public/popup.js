const DEFAULT_SETTINGS = {
  enabled: true,
  size: 180,
  left: 18,
  top: 18,
  slipSpeed: 3,
};

const SLIP_SPEED_LABELS = ['', 'Slow', 'Moderate', 'Normal', 'Fast', 'Very fast'];

const elements = {
  enabled: document.getElementById('enabled'),
  size: document.getElementById('size'),
  left: document.getElementById('left'),
  top: document.getElementById('top'),
  slipSpeed: document.getElementById('slipSpeed'),
  sizeValue: document.getElementById('sizeValue'),
  leftValue: document.getElementById('leftValue'),
  topValue: document.getElementById('topValue'),
  slipSpeedValue: document.getElementById('slipSpeedValue'),
  save: document.getElementById('save'),
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(DEFAULT_SETTINGS, (stored) => {
      resolve({ ...DEFAULT_SETTINGS, ...stored });
    });
  });
}

function saveSettings(settings) {
  return new Promise((resolve) => {
    chrome.storage.local.set(settings, resolve);
  });
}

function sendUpdate(settings) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const [tab] = tabs;
    if (!tab?.id) {
      return;
    }

    try {
      chrome.tabs.sendMessage(tab.id, {
        type: 'hcf:update-settings',
        settings,
      });
    } catch {
      // Content script may not be loaded on restricted pages.
    }
  });
}

function syncOutputs() {
  elements.sizeValue.value = `${elements.size.value}px`;
  elements.leftValue.value = `${elements.left.value}%`;
  elements.topValue.value = `${elements.top.value}%`;
  elements.slipSpeedValue.value = SLIP_SPEED_LABELS[elements.slipSpeed.value] ?? elements.slipSpeed.value;
}

async function persistAndBroadcast() {
  const settings = {
    enabled: elements.enabled.checked,
    size: clamp(Number(elements.size.value), 120, 320),
    left: clamp(Number(elements.left.value), 0, 100),
    top: clamp(Number(elements.top.value), 0, 100),
    slipSpeed: clamp(Number(elements.slipSpeed.value), 1, 5),
  };

  await saveSettings(settings);
  sendUpdate(settings);
  syncOutputs();
}

async function init() {
  const settings = await loadSettings();

  elements.enabled.checked = settings.enabled;
  elements.size.value = settings.size;
  elements.left.value = settings.left;
  elements.top.value = settings.top;
  elements.slipSpeed.value = settings.slipSpeed;
  syncOutputs();

  elements.enabled.addEventListener('change', persistAndBroadcast);
  elements.size.addEventListener('input', syncOutputs);
  elements.left.addEventListener('input', syncOutputs);
  elements.top.addEventListener('input', syncOutputs);
  elements.slipSpeed.addEventListener('input', syncOutputs);
  elements.size.addEventListener('change', persistAndBroadcast);
  elements.left.addEventListener('change', persistAndBroadcast);
  elements.top.addEventListener('change', persistAndBroadcast);
  elements.slipSpeed.addEventListener('change', persistAndBroadcast);
  elements.save.addEventListener('click', persistAndBroadcast);
}

init();
