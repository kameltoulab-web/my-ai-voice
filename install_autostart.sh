#!/bin/bash
# سكريبت لإنشاء ملف بدء التشغيل التلقائي لخادم الصوت في لينكس مينت

AUTOSTART_DIR="$HOME/.config/autostart"
mkdir -p "$AUTOSTART_DIR"

DESKTOP_FILE="$AUTOSTART_DIR/my_ai_voice.desktop"
PROJECT_DIR="/home/bachir/سطح المكتب/my_ai_voice"
PYTHON_EXEC="$PROJECT_DIR/venv/bin/python"
SERVER_SCRIPT="$PROJECT_DIR/server.py"

cat << EOF > "$DESKTOP_FILE"
[Desktop Entry]
Type=Application
Name=My AI Voice Server
Comment=خادم الصوت الذكي يعمل تلقائياً في الخلفية
Exec=$PYTHON_EXEC -u $SERVER_SCRIPT
Path=$PROJECT_DIR
Terminal=false
Categories=Utility;
X-GNOME-Autostart-enabled=true
EOF

chmod +x "$DESKTOP_FILE"
echo "تم إنشاء ملف بدء التشغيل بنجاح في: $DESKTOP_FILE"

# تشغيل الخادم الآن في الخلفية مع وضع عدم التخزين المؤقت (unbuffered)
pkill -f server.py || true
cd "$PROJECT_DIR"
nohup "$PYTHON_EXEC" -u "$SERVER_SCRIPT" > server.log 2>&1 &
echo "تم تشغيل الخادم في الخلفية."
