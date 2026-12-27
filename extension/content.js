// content.js - Control panel with Play (Green) and Stop (Red) buttons at bottom-left (UTF-8 JSON)
const SPEAK_URL = 'http://127.0.0.1:5000/speak';
const STOP_URL = 'http://127.0.0.1:5000/stop';

function cleanText(text) {
    if (!text) return '';
    text = text.replace(/https?:\/\/[^\s]+/g, '');
    text = text.replace(/[`*#_~\[\]()<>]/g, ' ');
    text = text.replace(/^[\s]*[-*+]\s+/gm, '');
    text = text.replace(/\s+/g, ' ').trim();
    return text;
}

function getLastResponseText() {
    const selectors = [
        '.message-content', '.response', '.markdown', 
        '[data-message-author-role="assistant"]', '.gemini-response',
        'article p', 'div p', 'p'
    ];
    
    for (const selector of selectors) {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
            const lastEl = elements[elements.length - 1];
            const text = lastEl.innerText || lastEl.textContent;
            if (text && text.trim().length > 2) {
                return text.trim();
            }
        }
    }
    
    const bodyText = document.body.innerText || document.body.textContent;
    return bodyText ? bodyText.slice(0, 1000) : '';
}

function createControlPanel() {
    if (document.getElementById('ai-voice-control-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'ai-voice-control-panel';
    panel.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 20px;
        z-index: 999999;
        display: flex;
        gap: 10px;
        background: rgba(15, 23, 42, 0.9);
        padding: 10px 14px;
        border-radius: 16px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
        backdrop-filter: blur(8px);
        font-family: system-ui, -apple-system, sans-serif;
        direction: rtl;
        align-items: center;
    `;

    // Play Button (Green)
    const playBtn = document.createElement('button');
    playBtn.innerHTML = '🔊 تشغيل الصوت';
    playBtn.style.cssText = `
        background: #16a34a;
        color: white;
        border: none;
        outline: none;
        padding: 8px 14px;
        font-size: 13px;
        font-weight: bold;
        border-radius: 10px;
        cursor: pointer;
        transition: all 0.2s ease;
        display: flex;
        align-items: center;
        gap: 6px;
    `;

    playBtn.onmouseover = () => { playBtn.style.background = '#15803d'; playBtn.style.transform = 'scale(1.05)'; };
    playBtn.onmouseout = () => { playBtn.style.background = '#16a34a'; playBtn.style.transform = 'scale(1)'; };

    playBtn.onclick = async () => {
        const selection = window.getSelection();
        const selectedText = selection ? selection.toString().trim() : '';
        const textToRead = selectedText.length > 2 ? selectedText : getLastResponseText();
        const cleaned = cleanText(textToRead);

        if (!cleaned) {
            playBtn.innerHTML = '⚠️ لا يوجد نص';
            setTimeout(() => { playBtn.innerHTML = '🔊 تشغيل الصوت'; }, 1500);
            return;
        }

        playBtn.innerHTML = '⏳ جاري القراءة...';
        
        chrome.storage.local.get(['selectedVoice', 'selectedRate'], async (result) => {
            const voice = result.selectedVoice || 'ar-DZ-AminaNeural';
            const rate = result.selectedRate || '+0%';
            try {
                const response = await fetch(SPEAK_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json; charset=utf-8'
                    },
                    body: JSON.stringify({ text: cleaned, voice: voice, rate: rate })
                });

                if (response.ok) {
                    const audioBlob = await response.blob();
                    const audioUrl = URL.createObjectURL(audioBlob);
                    
                    if (window._currentAudio) {
                        window._currentAudio.pause();
                    }
                    
                    const audio = new Audio(audioUrl);
                    window._currentAudio = audio;
                    audio.play();

                    playBtn.innerHTML = '🔊 تشغيل الصوت';
                } else {
                    playBtn.innerHTML = '❌ خطأ';
                    setTimeout(() => { playBtn.innerHTML = '🔊 تشغيل الصوت'; }, 1500);
                }
            } catch (err) {
                console.error('Failed to play text:', err);
                playBtn.innerHTML = '❌ خطأ';
                setTimeout(() => { playBtn.innerHTML = '🔊 تشغيل الصوت'; }, 1500);
            }
        });
    };

    // Stop Button (Red)
    const stopBtn = document.createElement('button');
    stopBtn.innerHTML = '⏹️ إيقاف الصوت';
    stopBtn.style.cssText = `
        background: #dc2626;
        color: white;
        border: none;
        outline: none;
        padding: 8px 14px;
        font-size: 13px;
        font-weight: bold;
        border-radius: 10px;
        cursor: pointer;
        transition: all 0.2s ease;
        display: flex;
        align-items: center;
        gap: 6px;
    `;

    stopBtn.onmouseover = () => { stopBtn.style.background = '#b91c1c'; stopBtn.style.transform = 'scale(1.05)'; };
    stopBtn.onmouseout = () => { stopBtn.style.background = '#dc2626'; stopBtn.style.transform = 'scale(1)'; };

    stopBtn.onclick = async () => {
        try {
            if (window._currentAudio) {
                window._currentAudio.pause();
                window._currentAudio.currentTime = 0;
            }
            await fetch(STOP_URL, { method: 'POST' });
            stopBtn.innerHTML = '✓ تم الإيقاف';
            setTimeout(() => { stopBtn.innerHTML = '⏹️ إيقاف الصوت'; }, 1000);
        } catch (err) {
            console.error('Failed to stop audio:', err);
        }
    };

    panel.appendChild(playBtn);
    panel.appendChild(stopBtn);
    document.body.appendChild(panel);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createControlPanel);
} else {
    createControlPanel();
}

setInterval(() => {
    if (!document.getElementById('ai-voice-control-panel')) {
        createControlPanel();
    }
}, 2000);
