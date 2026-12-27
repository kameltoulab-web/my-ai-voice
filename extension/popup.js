const SERVER_URL = 'http://localhost:5000';

const statusBox = document.getElementById('statusBox');
const toggleBtn = document.getElementById('toggleBtn');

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

toggleBtn.addEventListener('click', async () => {
    try {
        const res = await fetch(`${SERVER_URL}/toggle`, { method: 'POST' });
        if (res.ok) {
            const data = await res.json();
            setUIState(data.enabled);
        }
    } catch (e) {
        alert('تعذر الاتصال بخادم الصوت المحلي على http://localhost:5000');
    }
});

updateState();
setInterval(updateState, 2000);
