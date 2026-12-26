@echo off
chcp 65001 >nul
title Kamelya Blok Sunucusu
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js bulunamadi. https://nodejs.org adresinden kurun. & pause & exit /b 1)
if not exist node_modules\ws call npm install
node server.mjs --ac
pause
