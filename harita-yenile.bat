@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Harita data\ayarlar.json ile yeniden uretiliyor (yaklasik 2 dakika)...
node --max-old-space-size=12000 tools\build-map.mjs && node tools\yasam.mjs
pause
