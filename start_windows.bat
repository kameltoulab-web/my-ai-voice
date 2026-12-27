@echo off
chcp 65001 > nul
echo ========================================
echo   منظومة الصوت الذكي - تشغيل خادم ويندوز
echo ========================================

cd /d "%~dp0"

if not exist venv (
    echo [INFO] جاري إنشاء البيئة الافتراضية (venv)...
    python -m venv venv
)

echo [INFO] جاري تفعيل البيئة الافتراضية وتثبيت المكتبات...
call venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt

echo [INFO] جاري تشغيل خادم الصوت...
python server.py
pause
