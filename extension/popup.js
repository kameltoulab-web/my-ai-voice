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
});

// Save voice on change
voiceSelect.addEventListener('change', () => {
    const voice = voiceSelect.value;
    chrome.storage.local.set({ selectedVoice: voice });
});

// Save rate on change
rateSelect.addEventListener('change', () => {
    const rate = rateSelect.value;
    chrome.storage.local.set({ selectedRate: rate });
});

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
