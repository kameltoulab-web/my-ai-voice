const SERVER_URL = 'http://127.0.0.1:5000';

const statusBox = document.getElementById('statusBox');
const toggleBtn = document.getElementById('toggleBtn');
const voiceSelect = document.getElementById('voiceSelect');
const rateSelect = document.getElementById('rateSelect');

async function updateState() {
    try {
        const res = await fetch(`${SERVER_URL}/status`);
        if (res.ok) {
            const data = await res.json();
            setUIState(data.enabled);
        } else {
            statusBox.textContent = 'الحالة: الخادم غير متصل';
            statusBox.className = 'status inactive';
        }
    } catch (e) {
        statusBox.textContent = 'الحالة: الخادم غير متصل';
        statusBox.className = 'status inactive';
    }
}

function setUIState(enabled) {
    if (enabled) {
        statusBox.textContent = 'الحالة: يعمل (تشغيل الصوت)';
        statusBox.className = 'status active';
        toggleBtn.textContent = 'إيقاف الصوت';
        toggleBtn.className = '';
    } else {
        statusBox.textContent = 'الحالة: متوقف (صامت)';
        statusBox.className = 'status inactive';
        toggleBtn.textContent = 'تشغيل الصوت';
        toggleBtn.className = 'off';
    }
}

// Load saved settings using chrome.storage.local
chrome.storage.local.get(['selectedVoice', 'selectedRate'], (result) => {
    if (result.selectedVoice) {
        voiceSelect.value = result.selectedVoice;
    }
    if (result.selectedRate) {
        rateSelect.value = result.selectedRate;
    }
    sendSettingsToServer();
});

// Save voice and rate on change and send to server
async function sendSettingsToServer() {
    const voice = voiceSelect.value;
    const rate = rateSelect.value;
    chrome.storage.local.set({ selectedVoice: voice, selectedRate: rate });
    try {
        await fetch(`${SERVER_URL}/config`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ voice, rate })
        });
    } catch (e) {
        console.error('Failed to send settings to server:', e);
    }
}

voiceSelect.addEventListener('change', sendSettingsToServer);
rateSelect.addEventListener('change', sendSettingsToServer);

toggleBtn.addEventListener('click', async () => {
    try {
        const res = await fetch(`${SERVER_URL}/toggle`, { method: 'POST' });
        if (res.ok) {
            const data = await res.json();
            setUIState(data.enabled);
        }
    } catch (e) {
        alert('تعذر الاتصال بخادم الصوت المحلي على http://127.0.0.1:5000');
    }
});

updateState();
setInterval(updateState, 2000);
