import os
import subprocess
import re
import json
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import edge_tts
import asyncio

app = Flask(__name__)
CORS(app)

ARABIC_VOICE = "ar-SA-HamedNeural"
ENGLISH_VOICE = "en-US-AndrewNeural"
current_voice = ARABIC_VOICE
current_rate = "-5%"
is_enabled = True

def stop_all_audio():
    for cmd in [
        ["killall", "mpg123"],
        ["killall", "mpv"],
        ["killall", "ffplay"],
        ["killall", "vlc"],
        ["pkill", "-f", "mpg123"],
        ["pkill", "-f", "mpv"],
        ["pkill", "-f", "ffplay"],
        ["pkill", "-f", "vlc"]
    ]:
        try:
            subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception:
            pass

def clean_text_for_tts(text):
    if not text:
        return ""
    if isinstance(text, bytes):
        try:
            text = text.decode('utf-8')
        except UnicodeDecodeError:
            text = text.decode('latin-1', errors='ignore')
    
    if not isinstance(text, str):
        text = str(text)
    
    # Remove Markdown code blocks ``` ... ```
    text = re.sub(r'```[\s\S]*?```', ' ', text)
    # Remove inline code `...`
    text = re.sub(r'`[^`]*`', ' ', text)
    # Remove URLs
    text = re.sub(r'https?:\/\/[^\s]+', ' ', text)
    # Remove markdown headers #, ##, ###
    text = re.sub(r'#+\s*', '', text)
    # Remove markdown links [text](url) -> keep text
    text = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', text)
    # Remove markdown blockquotes >
    text = re.sub(r'^\s*>\s*', '', text, flags=re.MULTILINE)
    # Remove markdown bold/italic symbols *, _, ~, **
    text = re.sub(r'[*_~]', ' ', text)
    
    # Keep Arabic letters, English letters, digits, basic punctuation, and spaces
    text = re.sub(r'[^a-zA-Z0-9\u0600-\u06FF\s.,!?;:]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def get_voice_for_text(text):
    if not text:
        return ARABIC_VOICE
    if re.search(r'[\u0600-\u06FF]', text):
        return ARABIC_VOICE
    return ENGLISH_VOICE

async def generate_speech(text, output_file, voice=None, rate=None):
    global current_voice, current_rate
    if not voice:
        voice = current_voice if current_voice else get_voice_for_text(text)
    if not rate:
        rate = current_rate if current_rate else "-5%"
    print(f"\n[SPEECH GENERATION] 🎙️ Voice: {voice} | ⚡ Rate: {rate} | 📝 Text: {repr(text)}")
    communicate = edge_tts.Communicate(text, voice, rate=rate)
    await communicate.save(output_file)
    print(f"[SUCCESS] Audio successfully generated and saved to {output_file}\n")

@app.route('/config', methods=['POST'])
def update_config():
    global current_voice, current_rate
    data = request.get_json(force=True, silent=True) or {}
    if 'voice' in data and data['voice']:
        current_voice = data['voice']
    if 'rate' in data and data['rate']:
        current_rate = data['rate']
    print(f"[CONFIG UPDATE] ⚙️ New Voice: {current_voice} | New Rate: {current_rate}")
    return jsonify({"status": "success", "voice": current_voice, "rate": current_rate}), 200

@app.route('/speak', methods=['POST'])
def speak():
    global is_enabled, current_voice, current_rate
    if not is_enabled:
        return jsonify({"status": "disabled"}), 200

    try:
        if request.is_json:
            data = request.get_json(silent=True) or {}
        else:
            data = json.loads(request.data.decode('utf-8', errors='ignore'))
    except Exception:
        data = request.get_json(force=True, silent=True) or {}

    raw_text = data.get('text', '')
    if isinstance(raw_text, bytes):
        raw_text = raw_text.decode('utf-8', errors='ignore')

    text = clean_text_for_tts(raw_text)
    if not text:
        return jsonify({"error": "No text provided"}), 400

    requested_voice = data.get('voice') or current_voice
    requested_rate = data.get('rate') or current_rate

    print(f"\n==========================================")
    print(f"[READ REQUEST] 🔔 Received speak request!")
    print(f"🎙️ Voice: {requested_voice}")
    print(f"⚡ Speed/Rate: {requested_rate}")
    print(f"📝 Text: {text[:100]}... (Total: {len(text)} chars)")
    print(f"==========================================")

    try:
        output_file = os.path.abspath("output.mp3")
        asyncio.run(generate_speech(text, output_file, requested_voice, requested_rate))
        return send_file(output_file, mimetype="audio/mpeg", as_attachment=False)
    except Exception as e:
        print(f"Error in speak: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/stop', methods=['POST'])
def stop():
    stop_all_audio()
    return jsonify({"status": "success"}), 200

@app.route('/toggle', methods=['POST'])
def toggle():
    global is_enabled
    data = request.get_json(force=True, silent=True) or {}
    if 'enabled' in data:
        is_enabled = bool(data['enabled'])
    else:
        is_enabled = not is_enabled
    return jsonify({"status": "success", "enabled": is_enabled}), 200

@app.route('/status', methods=['GET'])
def status():
    global is_enabled
    return jsonify({"status": "running", "enabled": is_enabled}), 200

if __name__ == '__main__':
    print("Starting AI Voice Server on http://127.0.0.1:5000")
    app.run(host='0.0.0.0', port=5000, debug=False)
