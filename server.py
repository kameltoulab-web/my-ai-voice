import os
import subprocess
import re
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
import edge_tts
import asyncio

app = Flask(__name__)
CORS(app)

VOICE = "ar-SA-HamedNeural"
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
    
    # Remove all punctuation and code symbols, keeping only Arabic letters, English letters, digits, and spaces
    text = re.sub(r'[^a-zA-Z0-9\u0600-\u06FF\s]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def play_audio(file_path):
    stop_all_audio()
    print(f"[DEBUG] Playing audio file: {file_path} using mpg123")
    os.system(f"mpg123 -q {file_path}")

async def generate_speech(text, output_file):
    cleaned_text = clean_text_for_tts(text)
    print(f"[DEBUG] edge_tts Input Type: {type(cleaned_text)}, Value (repr): {repr(cleaned_text)}")
    print(f"[DEBUG] edge_tts Input Text (str): {cleaned_text}")
    communicate = edge_tts.Communicate(cleaned_text, VOICE)
    await communicate.save(output_file)
    print(f"[DEBUG] Audio successfully generated and saved to {output_file}")

@app.route('/speak', methods=['POST'])
def speak():
    global is_enabled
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

    print(f"Received raw text type: {type(raw_text)}, value: {repr(raw_text)}")
    text = clean_text_for_tts(raw_text)
    print(f"Cleaned Arabic text type: {type(text)}, value: {repr(text)}")
    
    if not text:
        return jsonify({"error": "No text provided"}), 400

    try:
        output_file = "output.mp3"
        asyncio.run(generate_speech(text, output_file))
        play_audio(output_file)

        return jsonify({"status": "success", "cleaned_text": text}), 200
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
    print("Starting AI Voice Server on http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=False)
